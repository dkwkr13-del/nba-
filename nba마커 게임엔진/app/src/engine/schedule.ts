import { leagues, type Team, type Fixture, type League } from '../types/game'
import { rules } from '../data/rules'
import { range, shuffle, rng } from './math'

// Circle method, odd conferences sit one team each round.
function pairs(ids: string[]) {
  const a = ids.slice()
  if (a.length % 2) a.push('')
  return range(a.length - 1).map((round) => {
    const games = range(a.length / 2)
      .map((i) => [a[i], a[a.length - 1 - i]])
      .filter(([x, y]) => x && y)
    a.splice(1, 0, a.pop()!)
    return games.map(([x, y], i) => ((i + round) % 2 ? [x, y] : [y, x]))
  })
}
function nbaRounds(teams: Team[], year: number) {
  const e = teams.filter((t) => t.east).map((t) => t.id),
    w = teams.filter((t) => !t.east).map((t) => t.id)
  const rounds: string[][][] = []
  // Two home-and-away cycles except for four rotating non-division opponents.
  for (const conf of [e, w]) {
    pairs(conf).forEach((pairs, index) => {
      for (const cycle of range(4)) {
        const slot = index + cycle * 15
        rounds[slot] ??= []
        for (const [a, b] of pairs) {
          const x = conf.indexOf(a),
            y = conf.indexOf(b)
          const diff = (x - y + 15) % 15
          const neighbor = Math.min(diff, 15 - diff)
          // Orient the omitted edges as two directed cycles for equal home totals.
          const offset = 5 + (year % 3)
          const skip = neighbor >= 5 && neighbor !== offset
          const reversed = diff > 7
          if (skip && cycle === (reversed ? 2 : 3)) continue
          rounds[slot].push(cycle % 2 ? [a, b] : [b, a])
        }
      }
    })
  }
  for (const i of range(30))
    rounds.push(e.map((a, j) => (i < 15 ? [a, w[(i + j) % 15]] : [w[(i + j) % 15], a])))
  return rounds
}

export function buildSchedule(teams: Record<string, Team>, year: number, seed: string) {
  const list: Fixture[] = []
  for (const league of leagues) {
    const r = rules[league],
      group = Object.values(teams).filter((t) => t.league === league)
    const rand = rng(seed, 'calendar', year, league)
    const base = pairs(
      shuffle(
        rand,
        group.map((t) => t.id),
      ),
    )
    const rounds =
      league === 'NBA'
        ? shuffle(rand, nbaRounds(group, year))
        : range(r.games).map((i) =>
            base[i % base.length].map(([a, b]) => (Math.floor(i / base.length) % 2 ? [b, a] : [a, b])),
          )
    rounds.forEach((games, i) => {
      const day = Math.round(r.start + (i * (r.end - r.start)) / (rounds.length - 1))
      for (const [home, away] of games)
        list.push({ day, league, home, away, stage: league === 'INT' ? '평가전' : '정규' })
    })
  }
  return list.sort((a, b) => a.day - b.day)
}
export const table = (teams: Record<string, Team>, league: League) =>
  Object.values(teams)
    .filter((t) => t.league === league)
    .sort(
      (a, b) =>
        b.wins / Math.max(1, b.wins + b.losses) - a.wins / Math.max(1, a.wins + a.losses) ||
        b.pf - b.pa - (a.pf - a.pa) ||
        a.id.localeCompare(b.id),
    )
