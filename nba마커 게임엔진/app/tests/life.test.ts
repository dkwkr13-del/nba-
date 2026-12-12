import { it, expect } from 'vitest'
import { createCareer, defaults, player } from '../src/engine/world'
import { hire, talk, monthly, life, retire, npcDay, netWorth, chooseLife } from '../src/engine/life'
const pro = { ...defaults, age: 24, start: 'pro' as const }

it('급여, 세금, 수수료, 소비, 자산 이동이 현금 원장과 일치한다', () => {
  const w = createCareer(pro, 'money')
  hire(w, '리버스')
  const cash = w.wallet.cash
  monthly(w)
  expect(w.wallet.income).toBe(3750)
  expect(w.wallet.tax).toBeGreaterThan(0)
  expect(w.wallet.fees).toBeGreaterThan(0)
  expect(w.wallet.cash - cash).toBe(w.wallet.ledger.reduce((n, l) => n + l.amount, 0))
  const before = netWorth(w)
  life(w, '투자')
  expect(w.wallet.invested).toBeGreaterThan(0)
  expect(netWorth(w)).toBe(before)
  life(w, '회수')
  expect(netWorth(w)).toBe(before)
  expect(() => life(w, '주택')).toThrow()
  expect(() => life(w, '미등록')).toThrow()
})
it('대화를 기억하고 같은 날 대화 도배로 신뢰를 얻을 수 없다', () => {
  const w = createCareer(defaults, 'talk')
  const target = w.contacts[1]
  const before = w.trust
  talk(w, target.id, '조언 요청')
  expect(target.memory[0]).toBeTruthy()
  expect(w.trust).toBeGreaterThan(before)
  expect(() => talk(w, target.id, '조언 요청')).toThrow()
  w.day = 25
  npcDay(w)
  expect(w.contacts.some((c) => c.memory.length)).toBe(true)
})
it('미성년과 루키에게 같은 광고와 가족 이벤트를 강요하지 않는다', () => {
  const w = createCareer(defaults, 'life')
  expect(() => life(w, '파트너')).toThrow()
  expect(() => life(w, '주택')).toThrow()
  w.fans = 200
  expect(() => life(w, '광고')).toThrow()
  const adult = createCareer(pro, 'life')
  adult.fans = 50000
  life(adult, '광고')
  expect(adult.pending?.kind).toBe('project')
  expect(adult.wallet.income).toBe(0)
  chooseLife(adult, 0)
  monthly(adult)
  expect(adult.wallet.income).toBeGreaterThan(3750)
})
it('은퇴는 명시적 확정이 있어야 하고 코치를 선택한 뒤에는 선수 급여가 없다', () => {
  const w = createCareer(pro, 'retire')
  retire(w)
  expect(w.retired).toBe(false)
  chooseLife(w, 0)
  expect(w.retired).toBe(false)
  retire(w)
  chooseLife(w, 1)
  expect(w.retired).toBe(true)
  expect(w.job).toContain('코치')
  expect(w.teams[w.team].roster).not.toContain('me')
  expect(player(w).pay).toBe(0)
  monthly(w)
  expect(w.wallet.income).toBeGreaterThan(0)
})

it('일주일 훈련 약속은 정확히 7일 진행한 다음 날 아침에 판정한다', async () => {
  const { act } = await import('../src/engine/career')
  const w = createCareer(defaults, 'promise-time')
  talk(w, w.contacts[1].id, '약속')
  act(w, { type: 'advance', until: 'week' })
  expect(w.lastPromise).toBeUndefined()
  expect(w.journal[0].body).toContain('지켰다')
})
