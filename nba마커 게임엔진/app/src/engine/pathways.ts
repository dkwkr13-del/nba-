import type { CareerState, PersonalGame, Stats, League } from '../types/game'
import { gmIDs } from './players'
import { addStats, stats, clamp } from './math'
import { changeTeam } from './market'
import { note, player, refreshRole } from './world'

export function inspectRotation(w: CareerState) {
  const t = w.teams[w.team]
  if (w.pending || w.loan || w.retired || w.health.days || t.league !== 'NBA' || w.preferredTeam) return
  if (!player(w).two && w.history.filter((h) => h.league === 'NBA').length >= 3) return
  const n = t.wins + t.losses
  if (n > 0 && w.season.sec / (60 * n) > 12) return
  const affiliate = w.teams['G' + gmIDs.indexOf(t.id)]
  w.pending = {
    kind: 'assignment',
    title: '실전이 필요한 시기',
    body: `“여기서 기다릴 수도 있지만, ${affiliate.name}에서 볼을 더 많이 만질 기회가 있어.” 감독이 35일간의 G리그 파견을 제안했다. 기존 계약과 NBA 성적은 유지된다.`,
    options: ['G리그에서 실전을 뛴다', '남아서 출전 경쟁을 한다'],
  }
}
export function assign(w: CareerState) {
  if (w.loan || w.homeTeam || w.retired || w.teams[w.team]?.league !== 'NBA' || w.health.days || w.day > 199)
    throw Error('파견 대상이 아닙니다.')
  const id = 'G' + gmIDs.indexOf(w.team)
  w.loan = {
    team: w.team,
    until: w.day + 35,
    trust: w.trust,
    teamwork: w.teamwork,
    season: { ...w.season },
    stats: { ...player(w).stats },
  }
  w.season = stats()
  player(w).stats = stats()
  changeTeam(w, id)
  note(w, '커리어', 'G리그 파견', w.teams[id].name + '에서 35일 동안 실전 감각을 끌어올린다.', true)
}
export function recall(w: CareerState) {
  if (!w.loan) throw Error('진행 중인 파견이 없습니다.')
  const { team, trust, teamwork, stats, season } = w.loan
  const influence = w.season.gp ? clamp((w.season.pts + w.season.ast * 2) / w.season.gp / 3, 0, 8) : 0
  const body =
    '파견 중 ' +
    w.season.gp +
    '경기 ' +
    w.season.pts +
    '득점. 다시 ' +
    w.teams[team].name +
    '의 유니폼을 꺼냈다.'
  changeTeam(w, team)
  w.season = season
  player(w).stats = stats
  w.trust = clamp(trust + influence)
  w.teamwork = teamwork
  w.loan = undefined
  refreshRole(w)
  note(w, '커리어', 'NBA 복귀', body, true)
}
export function reportSeasons(log: PersonalGame[]) {
  type Segment = { team: string; year: number; league: League; regular: Stats; post: Stats }
  const result = new Map<string, Segment>()
  for (const g of log) {
    const key = g.year + '|' + g.team
    const row = result.get(key) ?? {
      team: g.team,
      league: g.league,
      year: g.year,
      regular: stats(),
      post: stats(),
    }
    addStats(['정규', '평가전'].includes(g.stage) ? row.regular : row.post, g.line)
    result.set(key, row)
  }
  return [...result.values()].reverse()
}
