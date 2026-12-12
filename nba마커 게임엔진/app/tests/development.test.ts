import { it, expect } from 'vitest'
import { createCareer, defaults, player } from '../src/engine/world'
import { changeTeam, freeOffers } from '../src/engine/market'
import { openMatch, runMatch } from '../src/engine/match'

import { practice } from '../src/engine/growth'
it('기본 고교 일정은 학업과 훈련을 병행하며 졸업 전까지 성적을 유지할 수 있다', () => {
  const w = createCareer(defaults, 'class')
  for (let y = 0; y < 4; y++) {
    w.year += 1
    for (let day = 0; day < 365; day++) {
      w.day = day
      practice(w)
    }
  }
  expect(w.academics).toBeGreaterThan(50)
})
it('신인 계약을 맺은 벤치 선수는 초반 정규전에서 테스트할 기회가 있다', () => {
  const w = createCareer({ ...defaults, start: 'pro', age: 19 }, 'evaluation')
  changeTeam(w, 'BOS')
  w.contract = {
    team: 'BOS',
    kind: '신인',
    role: '벤치 경쟁',
    start: w.year,
    until: w.year + 2,
    pay: 1000000,
    option: '팀',
  }
  const f = w.schedule.find((f) => f.home === 'BOS' || f.away === 'BOS')!
  w.day = f.day
  const report = runMatch(w, openMatch(w, f, '자동'))!
  expect(report.box.flat().find((l) => l.id === 'me')!.sec).toBeGreaterThan(0)
})
it('벤치 장기 결장은 시장 수요에 영향을 주고 출전 확보 수단을 남긴다', () => {
  const w = createCareer({ ...defaults, age: 31, start: 'pro' }, 'offers')
  changeTeam(w, 'BOS')
  w.exposure = 100
  w.trust = 22
  for (const key of Object.keys(player(w).r) as (keyof ReturnType<typeof player>['r'])[])
    player(w).r[key] = 72
  w.day = 330
  const offers = freeOffers(w)
  expect(offers.some((o) => w.teams[o.team].league === 'NBA')).toBe(false)
  expect(offers.some((o) => w.teams[o.team].league === 'G')).toBe(true)
})
