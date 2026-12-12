import type { CareerState } from '../types/game'
import type { LeagueLine } from './leagueArchive'
import { note } from './world'

type Winner = Pick<LeagueLine, 'name' | 'team' | 'id'>
export interface Honors {
  mvp: Winner
  rookie?: Winner
  scorer: Winner
  defense: Winner
  sixth?: Winner
  finals: Winner
  allLeague: Winner[]
}
function performance({ stats: s }: LeagueLine) {
  return (
    (s.pts + 0.8 * s.reb + 1.3 * s.ast + 1.7 * (s.stl + s.blk) - s.tov - 0.56 * (s.fga - s.fgm)) /
    Math.max(s.gp, 1)
  )
}
export function seasonAwards(w: CareerState): Honors {
  const starters = Object.values(w.nbaLines).filter((a) => a.stats.gp >= 46)
  const champion = w.champions.NBA
  const finalists = Object.values(w.finals).filter((a) => a.team === champion && a.stats.gp > 0)
  const value = (l: LeagueLine) => performance(l) + (6 * w.teams[l.team].wins) / 82
  const defense = ({ stats: s, team }: LeagueLine) =>
    (2.6 * s.stl + 2.9 * s.blk + 0.47 * (s.reb - s.orb)) / s.gp - (1.5 * w.teams[team].pa) / 820
  const pick = ({ id, team, name }: LeagueLine): Winner => ({ id, team, name })
  const ranked = starters.sort((a, b) => value(b) - value(a))
  const rookie = ranked.find((l) => w.athletes[l.id]?.nbaDebut === w.year)
  const sixth = ranked.find((l) => l.stats.gs * 2 < l.stats.gp)
  const scorer = ranked.toSorted((a, b) => b.stats.pts / b.stats.gp - a.stats.pts / a.stats.gp)[0]
  const anchor = ranked.toSorted((a, b) => defense(b) - defense(a))[0]
  const finals = finalists.sort((a, b) => performance(b) - performance(a))[0]
  if (!ranked.length || !finals) throw Error('수상자 선정에 필요한 리그 기록이 부족합니다.')
  return {
    mvp: pick(ranked[0]),
    defense: pick(anchor),
    sixth: sixth && pick(sixth),
    rookie: rookie && pick(rookie),
    scorer: pick(scorer),
    finals: pick(finals),
    allLeague: ranked.slice(0, 5).map(pick),
  }
}
export const awardNames = {
  mvp: 'MVP',
  rookie: '신인왕',
  scorer: '득점왕',
  defense: '올해의 수비수',
  sixth: '식스맨',
  finals: '파이널 MVP',
}
export const awardKeys = Object.keys(awardNames) as (keyof typeof awardNames)[]
export function celebrate(w: CareerState) {
  const a = w.nbaYears[0].awards
  for (const key of awardKeys) if (a[key]?.id === 'me') w.awards.push('NBA ' + awardNames[key])
  if (a.allLeague.some((l) => l.id === 'me')) w.awards.push('NBA 베스트 5')
  w.honors.unshift(
    w.year +
      '–' +
      String(w.year + 1).slice(-2) +
      ' · 우승 ' +
      w.champions.NBA +
      ' · MVP ' +
      a.mvp.name +
      ' · 신인왕 ' +
      (a.rookie?.name ?? '없음') +
      ' · 파이널 MVP ' +
      a.finals.name,
  )
  note(
    w,
    '세계',
    'NBA MVP · ' + a.mvp.name,
    a.mvp.team + ' 소속으로 정규시즌 총 ' + w.nbaLines[a.mvp.id].stats.gp + '경기에 출전했다.',
    true,
  )
  return a.mvp.name
}
