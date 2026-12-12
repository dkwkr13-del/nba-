import { it, expect } from 'vitest'
import { createCareer, defaults, nextFixture, today, player } from '../src/engine/world'
import { act } from '../src/engine/career'
import { injury } from '../src/engine/growth'
import { talk } from '../src/engine/life'
import { domainMean, domains, progress, seriesData, track } from '../src/engine/progress'
import { growthDomain } from '../src/data/rules'
import { skillKeys } from '../src/engine/players'
import { pack, unpack } from '../src/services/save'
it('3월 1일의 한 달 비교는 28일이나 29일 전인 2월 측정값을 사용한다', () => {
  for (const year of [2027, 2028]) {
    const w = createCareer({ ...defaults, year: year - 1 }, 'february')
    for (const month of [0, 1, 2]) {
      w.day = (Date.UTC(year, month, 1) - Date.UTC(year - 1, 7, 1)) / 86400000
      track(w)
    }
    expect(progress(w, 30).base.date).toBe(year + '-02-01')
    expect(progress(w, Infinity).base.day).toBe(0)
  }
})
it('4개 영역의 평균 변화는 공개 측정값만으로 계산한다', () => {
  const w = createCareer(defaults, 'domain-trend')
  const atStart = structuredClone(w.measurements[0])
  expect(domains).toHaveLength(4)
  expect(skillKeys.every((k) => domains.includes(growthDomain[k]))).toBe(true)
  const updated = structuredClone(atStart)
  updated.skills.speed += 3
  for (const domain of domains)
    expect(domainMean(updated, domain) - domainMean(atStart, domain)).toBeCloseTo(
      domain === 'burst' ? 1 : 0,
      2,
    )
})
it('일괄 진행을 쓰더라도 설정한 경기 전에는 멈추고 중복 경기나 확정을 만들지 않는다', () => {
  const w = createCareer(defaults, 'stops')
  act(w, { type: 'settings', mode: '직접', pace: '균형', pause: '모든 경기' })
  const fixture = nextFixture(w)!
  act(w, { type: 'advance', until: 'season' })
  expect(w.day).toBe(fixture.day)
  expect(w.alert).toBe('경기 당일')
  expect(w.gameLog).toHaveLength(0)
  act(w, { type: 'advance', until: 'week' })
  expect(w.day).toBe(fixture.day)
  act(w, { type: 'play', mode: '자동' })
  expect(w.gameLog).toHaveLength(1)
  act(w, { type: 'settings', mode: '직접', pace: '균형', pause: '결정만' })
  act(w, { type: 'advance', until: 'week' })
  expect(w.day).toBe(fixture.day + 8)
})
it('고교 첫 달의 기량과 신체 변화를 과거 측정값과 비교하며 복원해도 같다', async () => {
  const w = createCareer(defaults, 'tracking')
  const first = { ...w.skills }
  expect(progress(w).days).toBe(0)
  act(w, { type: 'advance', until: 'month' })
  expect(w.measurements[0].day).toBe(0)
  expect(w.measurements[0].skills.three).toBeCloseTo(first.three, 2)
  expect(progress(w).days).toBe(30)
  expect(progress(w).games).toBe(w.gameLog.filter((g) => g.line.sec > 0).length)
  expect(progress(w).changed.length).toBeGreaterThan(0)
  expect(seriesData(w).at(-1)?.height).toBe(player(w).height)
  expect(progress(await unpack(await pack(w)))).toEqual(progress(w))
  expect(JSON.stringify(w.measurements)).not.toContain('potential')
})
it('장기 부상과 재활일에는 훈련 약속의 기한이 늘어나고 재활 중 미달 판정이 생기지 않는다', () => {
  const w = createCareer(defaults, 'promise-injury')
  talk(w, w.contacts[1].id, '약속')
  injury(w, '발목 염좌', '발목', 12)
  act(w, { type: 'decide', index: 1 })
  act(w, { type: 'advance', until: 'week' })
  expect(w.lastPromise?.due).toBe(today(w) + 7)
  expect(w.journal.find((e) => e.title === '약속을 돌아보며')).toBeUndefined()
})
it('학년이 올라가도 졸업 전 등록 기간은 남고 만료된 계약으로 표시하지 않는다', () => {
  const w = createCareer(defaults, 'active-school')
  expect(w.contract.until).toBe(w.year + 4)
  expect(w.contract.until).toBe(player(w).until)
  const junior = createCareer({ ...defaults, start: 'youth', age: 12 }, 'active-academy')
  expect(junior.contract.until).toBe(junior.year + 2)
})
it('오늘만 훈련 종목을 바꿔도 주간 일정은 유지하고 경기 당일에는 경기를 넘기지 않는다', async () => {
  const { interpret } = await import('../src/narrative/story')
  const w = createCareer(defaults, 'one-day')
  const plan = [...w.plan]
  const rest = interpret('하루 쉬기')
  expect(rest).toEqual({ type: 'today', drill: '회복' })
  expect(interpret('오늘 슈팅 훈련')).toEqual({ type: 'today', drill: '슈팅' })
  act(w, { type: 'today', drill: '회복' })
  expect(w.focus).toBe('회복')
  expect(w.day).toBe(1)
  expect(w.plan).toEqual(plan)
  w.day = nextFixture(w)!.day
  expect(() => act(w, { type: 'today', drill: '슈팅' })).toThrow(/경기/)
  expect(w.gameLog).toHaveLength(0)
})
it('한 경기에서 자동 전환하더라도 이후 기본 설정은 바꾸지 않는다', () => {
  const w = createCareer(defaults, 'settings')
  act(w, { type: 'advance', until: 'game' })
  act(w, { type: 'play', mode: '직접' })
  act(w, { type: 'play', mode: '자동' })
  expect(w.mode).toBe('주요 장면')
})
