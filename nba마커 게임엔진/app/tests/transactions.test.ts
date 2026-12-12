import { it, expect } from 'vitest'
import { createCareer, defaults, player } from '../src/engine/world'
import { changeTeam, settleRoster, frontOffice, requestTrade } from '../src/engine/market'
import { act } from '../src/engine/career'
import { openMatch, runMatch } from '../src/engine/match'
import { stats } from '../src/engine/math'
function pro() {
  const w = createCareer({ ...defaults, age: 22, start: 'pro' }, 'cut')
  changeTeam(w, 'BOS')
  w.contract = {
    kind: '투웨이',
    team: 'BOS',
    start: w.year,
    until: w.year + 1,
    pay: 670000,
    option: '없음',
    role: '벤치 경쟁',
  }
  w.drafted = '미지명'
  w.day = 171
  w.trust = 15
  player(w).two = true
  player(w).pay = w.contract.pay
  settleRoster(w)
  return w
}
it('저신뢰 투웨이 선수가 방출되면 진로 결정을 기다린 뒤 선택한 G리그에 즉시 등록한다', () => {
  const w = pro()
  frontOffice(w)
  expect(w.pending?.kind).toBe('release')
  expect(() => act(w, { type: 'advance', until: 'day' })).toThrow()
  const i = w.pending!.offers!.findIndex((o) => o.kind === 'G리그')
  act(w, { type: 'decide', index: i })
  expect(w.teams[w.team].league).toBe('G')
  expect(w.contract.team).toBe(w.team)
  expect(w.teams.BOS.roster.includes('me')).toBe(false)
  expect(w.nextContract).toBeUndefined()
})
it('이미 다음 계약에 합의한 뒤에는 이적 요청과 자동 방출을 막는다', () => {
  const w = pro()
  w.nextContract = { ...w.contract, start: w.year + 1, until: w.year + 3 }
  expect(() => requestTrade(w, 'LAL')).toThrow()
  frontOffice(w)
  expect(w.pending).toBeUndefined()
})
it('투웨이 출전 상한을 넘기면 코트에 들어갈 수 없다', () => {
  const w = pro()
  w.season = { ...stats(), gp: 50 }
  const f = w.schedule.find((f) => f.day >= w.day && (f.home === 'BOS' || f.away === 'BOS'))!
  w.day = f.day
  const m = openMatch(w, f, '직접')
  const r = runMatch(w, m)!
  expect(r.reason).toContain('투웨이')
  expect(r.box.flat().find((l) => l.id === 'me')?.sec).toBe(0)
})
it('일반 계약의 선수를 구단이 독립적으로 거래해도 계약과 신원이 유지된다', () => {
  const w = pro()
  w.contract.kind = '일반'
  player(w).two = false
  w.contract.pay = player(w).pay = 2200000
  w.trust = 8
  for (const t of Object.values(w.teams))
    if (t.league === 'NBA') {
      for (const id of t.roster)
        if (id !== 'me') {
          const a = w.athletes[id]
          a.pay = 2200000
          if (t.id !== 'BOS' && !a.two) a.r = { ...player(w).r }
        }
    }
  frontOffice(w)
  expect(w.team).not.toBe('BOS')
  expect(w.contract.team).toBe(w.team)
  expect(player(w).pay).toBe(2200000)
  expect(w.teams.BOS.roster).not.toContain('me')
  expect(w.teams[w.team].roster.includes('me')).toBe(true)
})
