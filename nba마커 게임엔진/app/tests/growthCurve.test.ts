import { it, expect, describe } from 'vitest'
import { createCareer, player, defaults, yearDays } from '../src/engine/world'
import {
  practice,
  developAfterGame,
  ageInYears,
  ageCurve,
  softCapFactor,
  checkInjury,
} from '../src/engine/growth'
import { rng } from '../src/engine/math'
import { translate, skillKeys } from '../src/engine/players'
import { growthDomain } from '../src/data/rules'
import { validateSave } from '../src/services/save'

describe('연령별·스킬별 성장', () => {
  it('훈련도 경기도 없이 회복만 하면 기술이 저절로 늘지 않고 성장기 신체 변화는 이어진다', () => {
    const w = createCareer(defaults, 'idle')
    const start = { ...w.skills }
    for (let day = 0; day < 365; day++) {
      w.day = day
      practice(w, '회복')
    }
    expect(w.practiceCount).toBe(0)
    expect(w.skills.three).toBe(start.three)
    expect(w.skills.read).toBe(start.read)
    expect(w.skills.power).toBeGreaterThan(start.power)
    practice(w, '슈팅')
    const trained = w.skills.three
    practice(w, '회복')
    expect(w.skills.three).toBeGreaterThan(trained)
  })
  it('소프트 캡은 초과한 수치도 보존하고 추가 성장량만 연속적으로 낮춘다', () => {
    const multipliers = [55, 70, 79.99, 80, 80.01, 90, 99].map((x) => softCapFactor(x, 80))
    expect(multipliers.every((m, i) => m > 0 && (!i || m < multipliers[i - 1]))).toBe(true)
    expect(multipliers[2] - multipliers[4]).toBeLessThan(0.003)
    const w = createCareer(defaults, 'compare-growth')
    player(w).potential = 72
    w.talent.softCaps.three = 72
    w.skills.three = 93
    player(w).r = translate(w.skills)
    practice(w, '슈팅')
    expect(w.skills.three).toBeGreaterThan(93)
    expect(w.skills.three).toBeLessThan(93.01)
    const before = w.skills.three
    developAfterGame(w, { '풀업 3점': 9 }, 960)
    expect(w.skills.three).toBeGreaterThan(before)
    w.skills.three = 99
    developAfterGame(w, { '풀업 3점': 9 }, 960)
    expect(w.skills.three).toBe(99)
  })
  it('한 스킬의 캡만 바꾸면 훈련과 실전에서 해당 스킬의 성장량만 달라진다', () => {
    const a = createCareer(defaults, 'per-skill')
    a.skills.three = 78
    a.talent.softCaps.three = 70
    const b = structuredClone(a)
    b.talent.softCaps.three = 91
    for (const s of [a, b]) practice(s, '슈팅')
    expect(b.skills.three - 78).toBeGreaterThan((a.skills.three - 78) * 5)
    const shotA = a.skills.three,
      shotB = b.skills.three
    for (const s of [a, b]) developAfterGame(s, { '풀업 3점': 12, 패스: 5 }, 900)
    expect(b.skills.three - shotB).toBeGreaterThan((a.skills.three - shotA) * 5)
    for (const k of skillKeys) if (k !== 'three') expect(a.skills[k]).toBe(b.skills[k])
    const copy = { ...a.skills }
    developAfterGame(a, { 패스: 5 }, 0)
    expect(a.skills).toEqual(copy)
  })
  it('생일과 시즌 전환, 2월 29일 전후에 연령과 훈련 반응이 연속이다', () => {
    const w = createCareer({ ...defaults, birthday: '02-29' }, 'leap-day')
    for (const year of [2026, 2027, 2028]) {
      w.year = year
      for (const day of [0, yearDays(year) - 1]) {
        w.day = day
        const prev = ageInYears(w)
        w.day++
        expect(ageInYears(w) - prev).toBeCloseTo(1 / 365, 4)
      }
      w.day = yearDays(year)
      const aug = ageInYears(w)
      w.year++
      w.day = 0
      expect(ageInYears(w)).toBe(aug)
    }
    for (const year of [2027, 2028]) {
      w.year = year - 1
      w.day = (Date.UTC(year, 1, 29) - Date.UTC(w.year, 7, 1)) / 86400000
      expect(ageInYears(w)).toBe(year - w.birthYear)
    }
    for (const age of [14, 15, 16, 18, 19, 20, 21, 22, 23, 24, 25, 27, 28, 30, 34, 38]) {
      const early = ageCurve(age - 0.001, 28, 16.5)
      const after = ageCurve(age + 0.001, 28, 16.5)
      for (const key of new Set(Object.values(growthDomain)))
        expect(Math.abs(early[key].training - after[key].training)).toBeLessThan(0.01)
    }
  })
  it('노장의 순발력은 먼저 줄고 판단력은 같은 날에도 보완할 수 있다', () => {
    const w = createCareer({ ...defaults, age: 35, start: 'pro' }, 'smart-vet')
    player(w).peak = 28
    w.skills.read = 60
    w.skills.speed = 80
    w.talent.softCaps.read = 86
    for (let d = 0; d < 365; d++) {
      w.day = d
      practice(w, '전술 영상')
    }
    expect(w.skills.speed).toBeLessThan(78)
    expect(w.skills.read).toBeGreaterThan(60)
    expect(ageCurve(18, 28, 16).burst.training).toBeGreaterThan(ageCurve(29, 28, 16).burst.training)
    expect(ageCurve(34, 28, 16).burst.decline).toBeGreaterThan(ageCurve(34, 28, 16).strength.decline)
    expect(ageCurve(34, 28, 16).strength.decline).toBeGreaterThan(ageCurve(34, 28, 16).technique.decline)
    expect(ageCurve(34, 28, 16).technique.decline).toBeGreaterThan(ageCurve(34, 28, 16).reading.decline)
  })
  it('학습률은 훈련과 실전 양쪽에 영향을 주고 체력 소모는 바꾸지 않는다', () => {
    const slow = createCareer(defaults, 'learning-isolated')
    const fast = structuredClone(slow)
    slow.talent.learningRate = 0.85
    fast.talent.learningRate = 1.15
    const shot = slow.skills.three
    for (const w of [slow, fast]) practice(w, '슈팅')
    expect(slow.skills.three).toBeGreaterThan(shot)
    expect(fast.skills.three).toBeGreaterThan(slow.skills.three)
    expect(fast.energy).toBe(slow.energy)
    const gameGain = (w: typeof slow) => {
      const before = w.skills.accuracy
      developAfterGame(w, { 패스: 9 }, 720)
      return w.skills.accuracy - before
    }
    expect(gameGain(fast)).toBeGreaterThan(gameGain(slow))
  })
  it('노화 민감도는 하락 시점 전의 상태나 소프트 캡에 영향을 주지 않는다', () => {
    const slow = createCareer({ ...defaults, start: 'pro', age: 35 }, 'age-isolated')
    player(slow).peak = 28
    const fast = structuredClone(slow)
    slow.talent.agingSensitivity = 0.75
    fast.talent.agingSensitivity = 1.25
    const initial = slow.skills.speed
    for (const w of [slow, fast]) {
      w.birthYear += 12
      practice(w, '회복')
      expect(w.skills.speed).toBe(initial)
      w.birthYear -= 12
      w.day++
      practice(w, '회복')
    }
    expect(initial - slow.skills.speed).toBeGreaterThan(0)
    expect((initial - fast.skills.speed) / (initial - slow.skills.speed)).toBeCloseTo(1.25 / 0.75, 6)
    expect(fast.talent.softCaps).toEqual(slow.talent.softCaps)
  })
  it('같은 경기 부하와 난수에서 내구성이 강한 선수는 부상 위험이 낮다', () => {
    const seed = Array.from({ length: 5000 }, (_, i) => 'durability-' + i).find((s) => {
      const draw = rng(s, 'injury', 0)()
      return draw > 0.006 / 1.2 && draw < 0.006 / 0.8
    })
    if (!seed) throw Error('부상 경계 표본이 없습니다.')
    const fragile = createCareer(defaults, seed)
    fragile.playedToday = true
    fragile.energy = 80
    const sturdy = structuredClone(fragile)
    fragile.talent.durability = 0.8
    sturdy.talent.durability = 1.2
    checkInjury(fragile)
    checkInjury(sturdy)
    expect(fragile.pending?.kind).toBe('health')
    expect(fragile.health.days).toBeGreaterThan(0)
    expect(sturdy.pending).toBeUndefined()
    expect(sturdy.health.days).toBe(0)
  })
  it('훈련 반응·실전 전이·회복의 효과를 각 경로에서 분리한다', () => {
    const a = createCareer(defaults, 'separate')
    a.energy = 51
    const b = structuredClone(a)
    a.talent.practiceResponse = 0.85
    b.talent.practiceResponse = 1.15
    for (const w of [a, b]) practice(w, '슈팅')
    expect(a.skills.three).toBeLessThan(b.skills.three)
    expect(a.skills.on).toBe(b.skills.on)
    const c = structuredClone(a)
    a.talent.gameTransfer = 0.8
    c.talent.gameTransfer = 1.2
    for (const w of [a, c]) developAfterGame(w, { 패스: 10 }, 1000)
    expect(a.skills.accuracy).toBeLessThan(c.skills.accuracy)
    expect(a.skills.three).toBe(c.skills.three)
    a.talent.recoveryRate = 0.9
    c.talent.recoveryRate = 1.1
    for (const w of [a, c]) {
      w.day++
      practice(w, '회복')
      validateSave(w)
    }
    expect(c.energy).toBeGreaterThan(a.energy)
  })
})
