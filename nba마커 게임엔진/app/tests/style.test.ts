import { expect, it } from 'vitest'
import { createCareer, defaults } from '../src/engine/world'
import { quickGame } from '../src/engine/match'
import { rng, stats } from '../src/engine/math'
import { positions } from '../src/types/game'
it('배경 경기의 볼 배급과 리바운드에는 신장, 주 포지션, 패스 능력이 반영된다', () => {
  const w = createCareer(defaults, 'shapes')
  const f = w.schedule.find((g) => g.league === 'NBA')!
  for (const club of [f.home, f.away]) {
    const t = w.teams[club]
    for (const [i, id] of t.roster.entries()) {
      const a = w.athletes[id],
        slot = i % 5
      a.r = { off: 78, def: 78, sht: 78, ply: 88 - slot * 5, ath: 78, iq: 68 + slot * 5 }
      a.pos = positions[slot]
      a.height = 185 + slot * 7
    }
  }
  const sums = positions.map(() => stats())
  for (let i = 0; i < 120; i++) {
    const r = quickGame(w, f, rng('distribution', i))
    for (const l of r.box.flat()) {
      const total = sums[positions.indexOf(l.pos)]
      for (const key of ['ast', 'reb', 'sec'] as const) total[key] += l[key]
    }
  }
  const perMinute = (i: number, k: 'ast' | 'reb') => (sums[i][k] / sums[i].sec) * 60
  expect(perMinute(0, 'ast')).toBeGreaterThan(perMinute(4, 'ast') * 2)
  expect(perMinute(4, 'reb')).toBeGreaterThan(perMinute(0, 'reb') * 2)
})

import { act } from '../src/engine/career'
import { signatures } from '../src/data/rules'
import { assess, modifiers } from '../src/engine/traits'

it('새 시그니처를 골라도 기존 숙련도는 별도로 유지하며 다른 기술에 보너스를 옮길 수 없다', () => {
  const w = createCareer(defaults, 'moves')
  const original = w.signature,
    alt = signatures.find((k) => k !== original)!
  w.mastery = 42
  act(w, { type: 'signature', move: alt })
  expect(w.mastery).toBe(0)
  w.mastery = 11
  act(w, { type: 'signature', move: original })
  expect(w.mastery).toBe(42)
  expect(() => act(w, { type: 'signature', move: '다른 선수 기술' })).toThrow()
})
it('특성은 세 경기의 증거와 압박 시험을 모두 거쳐야 활성화되며 결장으로 퇴화하지 않는다', () => {
  const w = createCareer(defaults, 'test-traits')
  const line = { ...stats(), gp: 1, sec: 920, ast: 6, tov: 1 }
  assess(w, line, 'one', true)
  assess(w, line, 'one', true)
  expect(w.traits.creator.success).toBe(1)
  for (const date of ['two', 'three']) assess(w, line, date, false)
  expect(w.traits.creator.stage).toBe('검증 중')
  expect(modifiers(w).pass).toBe(0)
  assess(w, line, 'four', true)
  expect(w.traits.creator.stage).toBe('정착')
  expect(modifiers(w).pass).toBeGreaterThan(0)
  expect(modifiers(w).shoot).toBe(0)
  expect(modifiers(w).defense).toBe(0)
  for (let i = 0; i < 15; i++) assess(w, stats(), 'miss' + i, false)
  expect(w.traits.creator.stage).toBe('정착')
  for (let i = 0; i < 14; i++) assess(w, { ...line, ast: 0 }, 'loss' + i, false)
  expect(modifiers(w).pass).toBe(0)
})
