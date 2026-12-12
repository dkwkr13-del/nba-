import { it, expect, describe } from 'vitest'
import { createCareer, defaults, player } from '../src/engine/world'
import { practice, treat, injury, changePlan, developAfterGame } from '../src/engine/growth'
import { score } from '../src/engine/math'

describe('개인의 시간과 성장', () => {
  it('훈련 종목, 연습 기회와 휴식에 따라 성장 경로가 달라진다', () => {
    const a = createCareer(defaults, 'gym'),
      b = createCareer(defaults, 'gym')
    changePlan(a, Array(7).fill('슈팅'), 2)
    changePlan(b, Array(7).fill('수비'), 2)
    for (let i = 0; i < 360; i++) {
      a.day = b.day = i
      practice(a)
      practice(b)
    }
    expect(a.skills.three).toBeGreaterThan(b.skills.three + 3)
    expect(a.skills.on).toBeLessThan(b.skills.on - 3)
    expect(player(a).height).toBeGreaterThan(defaults.height)
    expect(player(a).height).toBeLessThanOrEqual(a.targetHeight)
    expect(score(player(a).r)).toBeGreaterThan(40)
    expect(score(player(a).r)).toBeLessThan(60)
    expect(() => changePlan(a, ['수비'], 2)).toThrow()
    expect(() => changePlan(a, Array(7).fill('수비'), 4)).toThrow()
  })
  it('재활 기간과 복귀 제한은 치료 선택에 의존한다', () => {
    const a = createCareer(defaults, 'ankle')
    injury(a, '발목 접질림', '발목', 10)
    expect(a.pending?.kind).toBe('health')
    const b = structuredClone(a)
    treat(a, 0)
    treat(b, 1)
    expect(a.health.days).toBeGreaterThan(b.health.days)
    const recovery = a.health.days
    for (let i = 0; i < recovery; i++) {
      a.day = i
      practice(a)
    }
    expect(a.health.days).toBe(0)
    expect(player(a).out).toBe(0)
    expect(a.health.limit).toBeGreaterThan(0)
  })
  it('강행군으로 피로가 쌓이고 휴식하면 회복한다', () => {
    const w = createCareer(defaults, 'rest')
    w.energy = 44
    changePlan(w, Array(7).fill('회복'), 1)
    practice(w)
    expect(w.energy).toBeGreaterThan(44)
    const before = w.skills.three
    developAfterGame(w, { '풀업 3점': 6, 패스: 2 }, 900)
    expect(w.skills.three).toBeGreaterThan(before)
  })
  it('베테랑의 신체 능력은 젊은 선수와 다르게 변한다', () => {
    const w = createCareer({ ...defaults, age: 35, start: 'free' }, 'veteran')
    const speed = w.skills.speed
    for (let i = 0; i < 365; i++) {
      w.day = i
      practice(w)
    }
    expect(w.skills.speed).toBeLessThan(speed)
    expect(player(w).height).toBe(defaults.height)
  })
})

import { act } from '../src/engine/career'
import { today, yearDays } from '../src/engine/world'
import { rng } from '../src/engine/math'
it('생일 당일 아침에 나이가 바뀌고 평년과 윤년의 경과 일수가 이어진다', () => {
  const w = createCareer({ ...defaults, birthday: '08-02' }, 'birthday-check')
  act(w, { type: 'advance', until: 'day' })
  expect(player(w).age).toBe(defaults.age + 1)
  for (const year of [2026, 2027, 2028]) {
    w.year = year
    w.day = yearDays(year) - 1
    const last = today(w)
    w.year++
    w.day = 0
    expect(today(w) - last).toBe(1)
  }
})
it('실전 부하를 부상 판정 전에 지우지 않고 그 다음날에는 초기화한다', () => {
  const seed = Array.from({ length: 5000 }, (_, i) => 'load' + i).find((s) => {
    const v = rng(s, 'injury', 1)()
    return v > 0.001 && v < 0.005
  })!
  const a = createCareer(defaults, seed),
    b = createCareer(defaults, seed)
  a.playedToday = true
  for (const w of [a, b]) act(w, { type: 'advance', until: 'day' })
  expect(a.pending?.kind).toBe('health')
  expect(b.pending).toBeUndefined()
  expect(a.playedToday).toBe(false)
})
