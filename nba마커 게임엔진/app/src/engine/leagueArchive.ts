import type { Athlete, CareerState, Line, Ratings, Stats, Team } from '../types/game'
import { addStats, clamp, hash, pick, rng, round, stats, sum } from './math'
import { table } from './schedule'
import { rules } from '../data/rules'
import data from '../data/league.json' with { type: 'json' }
import { salaryReport } from './office'
import { seasonAwards, type Honors } from './awards'

export type LeagueLine = { id: string; name: string; team: string; stats: Stats }
export type NBASeason = {
  awards: Honors
  draftIds: string[]
  year: number
  champion: string
  games: number
  points: number
  teamPpg: number
  fieldPct: number
  threePct: number
  teams: { id: string; wins: number; losses: number; pf: number; pa: number; payroll: number; tax: number }[]
  leaders: Record<'pts' | 'ast' | 'reb', { id: string; name: string; team: string; average: number }[]>
}
export function observeRatings(w: CareerState, a: Athlete) {
  if (a.id === 'me') return a.r
  // Stable scout error. More minutes shrink the spread; opening a tab cannot reroll it.
  const spread = 6 / Math.sqrt(1 + a.stats.sec / 4800)
  const r = { ...a.r }
  for (const k of Object.keys(r) as (keyof Ratings)[]) {
    const jitter = (hash(w.seed + '|scout|' + a.id + '|' + k) / 4294967296 - 0.5) * 2
    r[k] = clamp(Math.round(r[k] + jitter * spread), 1, 99)
  }
  return r
}
// The GM snapshot starts on October 1, two months after the career calendar.
export function openingAvailability(w: CareerState) {
  if (w.year !== 2026 || w.originYear !== 2026 || w.day !== 61) return
  for (const { id, games } of data.availability) {
    const team = Object.values(w.teams).find((t) => t.roster.includes(id))
    const last =
      team &&
      w.schedule.filter((f) => f.stage === '정규' && (f.home === team.id || f.away === team.id))[games - 1]
    if (last) w.athletes[id].out = last.day + 1 - w.day
  }
}
export function addNBA(w: CareerState, t: Team, l: Line, final = false) {
  if (!l.gp) return
  if (!final) w.athletes[l.id].nbaDebut ??= w.year
  const box = final ? w.finals : w.nbaLines
  const row = (box[l.id] ??= { id: l.id, name: l.name, team: t.id, stats: stats() })
  row.team = t.id
  addStats(row.stats, l)
}
export function captureNBA(w: CareerState) {
  if (w.nbaYears[0]?.year === w.year) throw Error('이미 기록된 시즌입니다.')
  const teams = table(w.teams, 'NBA').map(({ id, wins, losses, pf, pa }) => {
    const { payroll, tax } = salaryReport(w, id)
    return { id, wins, losses, pf, pa, payroll, tax }
  })
  const games = sum(teams.map((t) => t.wins)),
    points = sum(teams.map((t) => t.pf))
  const rows = Object.values(w.nbaLines)
  const total = stats()
  for (const row of rows) addStats(total, row.stats)
  if (games !== 1230 || points !== total.pts || points !== sum(teams.map((t) => t.pa)) || !w.champions.NBA)
    throw Error('NBA 경기 수 또는 득점 합계가 일치하지 않습니다.')
  const leaders = (k: 'pts' | 'ast' | 'reb') =>
    rows
      .filter((l) => l.stats.gp >= 50)
      .map((l) => ({ id: l.id, name: l.name, team: l.team, average: round(l.stats[k] / l.stats.gp) }))
      .sort((a, b) => b.average - a.average)
      .slice(0, 5)
  w.nbaYears.unshift({
    draftIds: [],
    awards: seasonAwards(w),
    year: w.year,
    teams,
    champion: w.champions.NBA,
    games,
    points,
    teamPpg: round(points / (games * 2)),
    fieldPct: round((100 * total.fgm) / total.fga),
    threePct: round((100 * total.tm) / total.ta),
    leaders: { pts: leaders('pts'), reb: leaders('reb'), ast: leaders('ast') },
  })
  for (const line of rows) {
    const career = (w.nbaCareers[line.id] ??= {
      id: line.id,
      name: line.name,
      team: line.team,
      stats: stats(),
    })
    career.team = line.team
    addStats(career.stats, line.stats)
  }
}
export function refreshAvailability(w: CareerState) {
  for (const t of Object.values(w.teams)) {
    let healthy = 0
    for (const id of t.roster) {
      const a = w.athletes[id]
      if (id !== 'me' && a.out > 0) a.out--
      if (!a.out && id !== 'me') healthy++
    }
    const cfg = rules[t.league]
    if (w.day < cfg.start || w.day > cfg.end || healthy <= 9) continue
    const r = rng(w.seed, 'team-health', w.year, w.day, t.id)
    if (r() > (t.league === 'NBA' ? 0.035 : 0.012)) continue
    const a = w.athletes[pick(r, t.roster)]
    if (a.id === 'me' || a.out > 0) continue
    const long = r() < 0.075
    a.out = Math.round((long ? 34 : 2) + r() * (long ? 60 : 11) + Math.max(0, a.age - 32) * 0.5)
  }
}
