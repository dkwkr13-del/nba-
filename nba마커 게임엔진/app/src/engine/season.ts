import { assess } from './traits'
import { addNBA } from './leagueArchive'
import { recordGoals, careerMilestones, headline } from './chronicle'
import { developAfterGame } from './growth'
import type { CareerState, Fixture, League, Report, Series, Team } from '../types/game'
import { leagues } from '../types/game'
import { rules } from '../data/rules'
import { addStats, clamp, rng, round, stats } from './math'
import { table } from './schedule'
import { note, opponent, sideOf, gameDate } from './world'
import { openMatch, quickGame, runMatch, validateBox } from './match'

const winner = (s: Series) => (s.wins[0] > s.wins[1] ? s.a : s.b)
const loser = (s: Series) => (s.wins[0] > s.wins[1] ? s.b : s.a)
const completed = (s: Series) => Math.max(...s.wins) > s.best / 2

function schedule(w: CareerState, s: Series) {
  const n = s.wins[0] + s.wins[1]
  const first = s.best === 7 ? [0, 1, 4, 6].includes(n) : n % 2 === 0
  const f: Fixture = {
    league: s.league,
    home: first ? s.a : s.b,
    away: first ? s.b : s.a,
    stage: s.stage,
    day: s.next,
  }
  let lo = 0,
    hi = w.schedule.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (w.schedule[mid].day <= f.day) lo = mid + 1
    else hi = mid
  }
  w.schedule.splice(lo, 0, f)
}
function series(w: CareerState, league: League, round: number, a: string, b: string, stage: Series['stage']) {
  const best = league === 'NBA' && stage !== '플레이인' ? 7 : ['EU', 'B', 'KBL'].includes(league) ? 3 : 1
  const s: Series = { league, round, a, b, stage, best, wins: [0, 0], next: w.day + 2 }
  w.series.push(s)
  schedule(w, s)
}
function seeded(a: string[]): string[] {
  let order = [1, 2]
  while (order.length < a.length) order = order.flatMap((i) => [i, order.length * 2 + 1 - i])
  return order.map((i) => a[i - 1])
}
function startRound(w: CareerState, league: League, round: number, teams: string[]) {
  for (let i = 0; i < teams.length; i += 2) {
    const x = w.teams[teams[i]],
      y = w.teams[teams[i + 1]]
    const reverse = round > 0 && y.wins > x.wins
    series(w, league, round, reverse ? y.id : x.id, reverse ? x.id : y.id, teams.length === 2 ? '결승' : 'PO')
  }
}
function playIn(w: CareerState, current: Series[], rank: Team[]) {
  const round = current[0].round
  const field: string[] = []
  for (const east of [true, false]) {
    const t = rank.filter((a) => a.east === east)
    const games = w.series.filter((s) => s.stage === '플레이인' && w.teams[s.a].east === east)
    if (round === -2) series(w, 'NBA', -1, loser(games[0]), winner(games[1]), '플레이인')
    else field.push(...seeded([...t.slice(0, 6).map((a) => a.id), winner(games[0]), winner(games[2])]))
  }
  if (field.length) startRound(w, 'NBA', 0, field)
}
export function closeDay(w: CareerState) {
  for (const league of leagues) {
    const cfg = rules[league]
    if (w.day < cfg.end || w.champions[league]) continue
    if (w.day === cfg.end) {
      const rank = table(w.teams, league)
      if (league === 'NBA') {
        for (const east of [true, false]) {
          const t = rank.filter((t) => t.east === east)
          series(w, league, -2, t[6].id, t[7].id, '플레이인')
          series(w, league, -2, t[8].id, t[9].id, '플레이인')
        }
      } else startRound(w, league, 0, seeded(rank.slice(0, cfg.post).map((t) => t.id)))
      continue
    }
    const all = w.series.filter((s) => s.league === league)
    if (!all.length) continue
    const latest = all[all.length - 1].round
    const current = all.filter((s) => s.round === latest)
    if (!current.every(completed)) continue
    if (latest < 0) playIn(w, current, table(w.teams, league))
    else if (current.length > 1) startRound(w, league, latest + 1, current.map(winner))
    else {
      const team = winner(current[0]),
        ours = team === w.team && !w.retired
      w.champions[league] = team
      if (ours) w.awards.push(cfg.label + ' 우승')
      note(
        w,
        '세계',
        cfg.label + ' 챔피언 · ' + w.teams[team].name,
        ours
          ? '끝을 알리는 버저가 울렸다. 동료들에게 달려가 함께 트로피를 들어 올렸다.'
          : w.teams[team].name + ' 팀이 결승에서 ' + w.teams[loser(current[0])].name + ' 팀을 꺾었다.',
        ours || league === 'NBA',
      )
    }
  }
}

function personal(w: CareerState, r: Report, regular: boolean) {
  const f = r.fixture,
    us = sideOf(f, w.team),
    them = opponent(f, w.team)
  const line = r.box[us].find((l) => l.id === 'me')
  if (!line) throw Error('내 팀의 출전 명단에 선수가 없습니다.')
  const win = r.score[us] > r.score[1 - us]
  const exhibition = f.league === 'AAU' || f.league === 'INT' || f.league === 'SL'
  if (!exhibition) {
    addStats(regular ? w.season : w.post, line)
    addStats(w.career, line)
  }
  if (w.teams[them].roster.includes(w.rival)) {
    if (win) w.rivalry.wins++
    else w.rivalry.losses++
    const rival = w.contacts.find((c) => c.id === w.rival)
    if (rival)
      rival.memory = [(win ? '내 승리' : '상대 승리') + ' · ' + r.score.join('–'), ...rival.memory].slice(
        0,
        4,
      )
  }
  if (!exhibition) {
    assess(w, line, gameDate(w), !regular || Math.abs(r.score[0] - r.score[1]) <= 5)
    recordGoals(w, line, gameDate(w))
    careerMilestones(w, line)
  }
  const saved = stats()
  addStats(saved, line)
  w.gameLog.push({
    date: gameDate(w),
    year: w.year,
    team: w.team,
    opponent: them,
    league: f.league,
    stage: f.stage,
    pts: r.score[us],
    against: r.score[1 - us],
    line: saved,
    reason: r.reason,
  })
  w.playedToday = line.sec > 0
  const grade =
    line.pts +
    0.8 * line.reb +
    1.5 * line.ast +
    1.8 * (line.blk + line.stl) -
    1.9 * line.tov -
    0.7 * (line.fga - line.fgm)
  if (line.sec) {
    developAfterGame(w, r.usage, line.sec)
    const factor = clamp(grade - line.sec / 70, -12, 18)
    w.trust = round(clamp(w.trust + clamp(r.verdict * 0.12, -2, 2) + factor * 0.11 + (win ? 0.3 : -0.1)))
    w.teamwork = round(clamp(w.teamwork + line.ast * 0.28 - line.tov * 0.13))
    w.confidence = clamp(w.confidence + factor * 0.35 + (win ? 2 : -1))
    w.energy = clamp(w.energy - 5 - line.sec / 82)
    w.workload += line.sec / 140
    w.exposure = clamp(w.exposure + Math.max(0.08, grade * 0.048) * (exhibition ? 1.6 : 1))
    w.fans += Math.round(Math.max(0, grade + 3) * (f.league === 'NBA' ? 180 : 1) * (regular ? 1 : 3))
    if (w.health.limit > 0) w.health.limit--
  }
  const title =
    (win ? '승리' : '패배') + ' · ' + r.score[us] + '–' + r.score[1 - us] + ' ' + w.teams[them].name
  if (line.sec && (line.pts >= 20 || line.ast >= 6 || line.reb >= 9 || w.season.gp % 5 === 1 || !regular))
    headline(w, f.league === 'NBA' ? '전국 농구 뉴스' : '지역 스포츠면', title, line)
  const first = !w.reports.some((p) => p.fixture.league === f.league) && w.season.gp <= 1
  const summary = line.sec
    ? `나는 ${Math.round(line.sec / 60)}분 동안 ${line.pts}득점, ${line.reb}리바운드, ${line.ast}도움을 남겼다.`
    : '나는 벤치에서 종료 버저를 들었다. ' + r.reason + '.'
  const moment = r.highlights.find((e) => e.me && e.made)
  note(
    w,
    '경기',
    title,
    summary + (moment ? ' ' + moment.text + '.' : ''),
    first || line.pts >= 35 || f.stage === '결승',
  )
  w.reports.unshift(r)
  if (w.reports.length > 24) w.reports.pop()
  w.alert = title
}
export function stampResult(w: CareerState, r: Report) {
  const f = r.fixture
  if (r.practice || f.result || r.year !== w.year || f.day !== w.day)
    throw Error('같은 경기 결과를 다시 반영할 수 없습니다.')
  const canonical = w.schedule.includes(f)
    ? f
    : w.schedule.find((x) => x.day === f.day && x.home === f.home && x.away === f.away)
  if (!canonical || canonical.result) throw Error('등록되지 않았거나 종료된 경기입니다.')
  validateBox(r)
  canonical.result = f.result = r.score
  const regular = f.stage === '정규' || f.stage === '평가전'
  const winnerSide = r.score[0] > r.score[1] ? 0 : 1
  for (const side of [0, 1] as const) {
    const t = w.teams[side === 0 ? f.home : f.away]
    if (regular) {
      t.wins += +(side === winnerSide)
      t.losses += +(side !== winnerSide)
      t.pf += r.score[side]
      t.pa += r.score[1 - side]
      for (const l of r.box[side])
        if (l.gp) {
          addStats(w.athletes[l.id].stats, l)
          if (f.league === 'NBA') addNBA(w, t, l)
        }
    }
  }
  if (!regular) {
    if (f.league === 'NBA' && f.stage === '결승') {
      for (const side of [0, 1] as const)
        for (const l of r.box[side]) addNBA(w, w.teams[side ? f.away : f.home], l, true)
    }
    const s = w.series.find(
      (s) =>
        s.next === w.day && !completed(s) && [f.home, f.away].includes(s.a) && [f.home, f.away].includes(s.b),
    )
    if (!s) throw Error('시리즈를 찾을 수 없습니다.')
    s.wins[(winnerSide === 0 ? f.home : f.away) === s.a ? 0 : 1]++
    if (!completed(s)) {
      s.next += 2
      schedule(w, s)
    }
  }
  if (!w.retired && (f.home === w.team || f.away === w.team)) personal(w, r, regular)
}

export function playCalendar(w: CareerState) {
  // Scheduled series may insert future games. Iterate today's immutable list.
  const games = w.schedule.filter((f) => f.day === w.day && !f.result)
  for (const f of games) {
    const mine = !w.retired && (f.home === w.team || f.away === w.team)
    const report = mine
      ? runMatch(w, openMatch(w, f, '자동'))!
      : quickGame(w, f, rng(w.seed, 'box', w.year, f.day, f.home, f.away))
    stampResult(w, report)
  }
}
