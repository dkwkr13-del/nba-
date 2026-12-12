import type { PublicView } from './world'
export function careerBoard(w: PublicView, k: 'pts' | 'ast' | 'reb' | 'blk' | 'stl') {
  return Object.values(w.nbaCareers)
    .sort((a, b) => b.stats[k] - a.stats[k])
    .slice(0, 10)
}
export function leagueRecords(w: PublicView, year: number) {
  return w.nbaYears.find((s) => s.year === year)
}

import { reportSeasons } from './pathways'
import { gameDate } from './world'
import { addStats, stats } from './math'
import type { Stats } from '../types/game'
// Allowlist individual fields. A backup and a shareable stat line serve different purposes.
export function publicRecord(w: PublicView) {
  const line = (s: Stats) => {
    const result = stats()
    addStats(result, s)
    return result
  }
  const games = w.gameLog.map(({ date, year, team, opponent, league, stage, pts, against, line: l }) => ({
    date,
    year,
    league,
    stage,
    team: w.teams[team].name,
    opponent: w.teams[opponent].name,
    pts,
    against,
    line: line(l),
  }))
  return {
    format: 'COURTSIDE public stats 1',
    asOf: gameDate(w),
    player: { name: w.profile.name, position: w.profile.pos, number: w.profile.number },
    draft: w.drafted,
    totals: line(w.career),
    exhibitionsExcluded: ['AAU', 'SL', 'INT'],
    seasons: reportSeasons(w.gameLog).map((row) => ({ ...row, team: w.teams[row.team].name })),
    awards: w.history.map(({ year, awards }) => ({ year, awards: [...awards] })),
    games,
  }
}
