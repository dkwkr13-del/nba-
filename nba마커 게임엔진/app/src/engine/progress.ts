import { avg, round, score } from './math'
import { growthDomain, growthLabels, type GrowthDomain } from '../data/rules'
import { skillKeys } from './players'
import { gameDate, today, type PublicView } from './world'
import type { CareerState, Skill } from '../types/game'

type View = CareerState | PublicView
export interface Measurement {
  day: number
  date: string
  overall: number
  height: number
  weight: number
  wingspan: number
  practice: number
  games: number
  skills: Record<Skill, number>
}
// Derive these series from recorded skills only. This also works for the
// original saves without backfilling a historical projection of hidden talent.
export const domains = Object.keys(growthLabels) as GrowthDomain[]
const members = Object.fromEntries(
  domains.map((domain) => [domain, skillKeys.filter((key) => growthDomain[key] === domain)]),
) as Record<GrowthDomain, Skill[]>
export function domainMean(row: Measurement, domain: GrowthDomain) {
  return round(avg(members[domain].map((k) => row.skills[k])))
}
export function measure(w: View): Measurement {
  const me = w.athletes.me
  return {
    day: today(w),
    date: gameDate(w),
    overall: score(me.r),
    height: me.height,
    weight: round(w.weight),
    wingspan: w.wingspan,
    practice: w.practiceCount,
    games: w.gameLog.filter((g) => g.line.sec > 0).length,
    skills: Object.fromEntries(skillKeys.map((k) => [k, round(w.skills[k])])) as Record<Skill, number>,
  }
}
export function track(w: CareerState) {
  if (w.retired || w.measurements.at(-1)?.day === today(w)) return
  if (!w.measurements.length || gameDate(w).endsWith('-01')) w.measurements.push(measure(w))
}
export function seriesData(w: View) {
  if (w.retired || w.measurements.at(-1)?.day === today(w)) return w.measurements
  return [...w.measurements, measure(w)]
}
export function progress(w: View, range = 30, selectedDay?: number) {
  const history = seriesData(w)
  const latest = history.at(-1)!
  // Month lengths differ. Use the nearest actual reading, so a February
  // comparison doesn't accidentally include all of January as well.
  const target = Math.max(0, latest.day - range)
  const base = history.reduce((best, row) =>
    Math.abs(row.day - target) < Math.abs(best.day - target) ? row : best,
  )
  const rows = history.filter((row) => row.day >= base.day)
  const end = rows.find((row) => row.day === selectedDay) ?? latest
  const changed = skillKeys
    .map((k) => ({ k, delta: round(end.skills[k] - base.skills[k]) }))
    .filter((s) => s.delta !== 0)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
  return {
    base,
    end,
    rows,
    days: end.day - base.day,
    games: end.games - base.games,
    practice: end.practice - base.practice,
    changed,
  }
}
