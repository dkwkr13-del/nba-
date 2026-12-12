import type { CareerState } from '../types/game'
import { clamp, score } from './math'
import { note, player, type PublicView } from './world'
import { endGuest } from './market'

// Only a range based on observable data. Do not read hidden ceilings or the draft board.
export function scoutOutlook(w: PublicView | CareerState) {
  const me = w.athletes.me,
    s = w.season
  const production = (s.pts + 0.75 * s.reb + 1.3 * s.ast - s.tov) / Math.max(1, s.gp)
  const value =
    score(me.r) +
    (clamp((production - 12) * 0.2, -2, 3) * s.gp) / (s.gp + 12) +
    w.draftBoost * 0.47 +
    clamp(21 - me.age, -4, 3) * 0.6 -
    (w.health.days ? 3 : 0)
  const band =
    value >= 82
      ? '상위 지명 경쟁'
      : value >= 78
        ? '1라운드 경합'
        : value >= 74
          ? '2라운드 경합'
          : '미지명 위험'
  return (
    '스카우트 예상 · ' +
    band +
    '. ' +
    (s.gp < 10 ? '출전 표본이 적어 변동 폭이 크다.' : '구단별 평가와 경쟁자에 따라 결과가 달라질 수 있다.')
  )
}
export function inviteShowcase(w: CareerState) {
  if (w.invited || w.pending || w.retired) return
  w.invited = true
  w.pending = {
    kind: 'showcase',
    title: '드래프트가 끝난 뒤의 전화',
    body: '이름이 불리지는 않았다. 서머리그 초청팀에서 네 경기와 토너먼트를 뛸 기회가 생겼다. 참가하면 대회가 끝난 뒤 프로 제안을 검토한다. 출전과 계약은 보장되지 않는다.',
    options: ['서머리그에서 한 번 더 보여 준다', '바로 다른 구단과 협상한다'],
  }
}
export function wrapShowcase(w: CareerState) {
  const s = player(w).stats
  const sample = s.gp / (s.gp + 3)
  const rate = (s.pts + 0.7 * s.reb + 1.4 * s.ast + 1.5 * (s.stl + s.blk) - 1.5 * s.tov) / Math.max(1, s.gp)
  const impact = clamp((rate - 9) * 0.66, -3, 7) * sample
  w.draftBoost = clamp(w.draftBoost + impact, -5, 10)
  note(
    w,
    '커리어',
    '서머리그 리포트',
    '예선 ' +
      s.gp +
      '경기에서 ' +
      s.pts +
      '득점, ' +
      s.ast +
      '도움. ' +
      (impact > 1
        ? '몇몇 스카우트가 대회 영상을 추가로 요청했다.'
        : '영상을 정리하고 다음 제안을 기다리기로 했다.'),
    true,
  )
  endGuest(w)
}
