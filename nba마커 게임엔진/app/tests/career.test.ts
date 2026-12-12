import { it, expect, describe } from 'vitest'
import { createCareer, defaults, nextFixture, player } from '../src/engine/world'
import { act } from '../src/engine/career'

import type { CareerState } from '../src/types/game'

export function resolve(w: CareerState) {
  const p = w.pending!
  const team = p.offers?.findIndex((o) => w.teams[o.team].league === 'NBA')
  const index = team !== undefined && team >= 0 ? team : p.kind === 'retire' ? 0 : p.kind === 'summer' ? 1 : 0
  act(w, { type: 'decide', index })
}
function seasons(w: CareerState, n: number) {
  const target = w.year + n
  let steps = 0
  while (w.year < target && steps++ < n * 80) {
    if (w.pending) resolve(w)
    else act(w, { type: 'advance', until: 'season' })
  }
  expect(w.year).toBe(target)
}
describe('한 세이브의 시간과 진로', () => {
  it('경기 직전까지 진행하고 직접 입력을 자동 진행이 건너뛰지 않는다', () => {
    const w = createCareer(defaults, 'one')
    const upcoming = nextFixture(w)!
    act(w, { type: 'advance', until: 'game' })
    expect(w.day).toBe(upcoming.day)
    expect(w.season.gp).toBe(0)
    act(w, { type: 'play', mode: '직접' })
    expect(w.match?.situation?.choices.length).toBeGreaterThan(1)
    expect(() => act(w, { type: 'advance', until: 'week' })).toThrow()
    act(w, { type: 'play', mode: '자동' })
    expect(w.reports.length).toBe(1)
    expect(w.match).toBeUndefined()
    expect(w.day).toBe(upcoming.day + 1)
    expect(w.reports[0].box.flat().find((l) => l.id === 'me')?.pts).toBe(w.season.pts)
  })
  it('결정 전 정지, 같은 결정의 중복 적용 거부, GM 권한 거부', () => {
    const w = createCareer(defaults, 'decide')
    act(w, { type: 'advance', until: 'season' })
    expect(w.pending).toBeDefined()
    const day = w.day
    expect(() => act(w, { type: 'advance', until: 'day' })).toThrow()
    expect(w.day).toBe(day)
    expect(() => act(w, { type: 'decide', index: 100 })).toThrow()
    resolve(w)
    expect(() => act(w, { type: 'decide', index: 0 })).toThrow()
    expect(() => act(w, { type: 'waive', id: 'me' } as never)).toThrow()
  })
  it('고교 졸업부터 대학, 드래프트, 프로 생활이 이어진다', () => {
    const w = createCareer({ ...defaults, age: 17, experience: '엘리트' }, 'student')
    seasons(w, 1)
    expect(w.teams[w.team].league).toBe('NCAA')
    expect(w.history[0].league).toBe('HS')
    seasons(w, 2)
    expect(w.history[1].league).toBe('NCAA')
    expect(w.drafted.length).toBeGreaterThan(0)
    expect(['NBA', 'G', 'KBL', 'EU', 'B']).toContain(w.teams[w.team].league)
    expect(w.history).toHaveLength(3)
    expect(w.history.filter((h) => h.nbaChampion)).toHaveLength(3)
    expect(w.wallet.income).toBeGreaterThan(0)
  }, 30000)
  it('NBA 진출 뒤에도 세계, 기록, 커리어가 이어지고 은퇴 이후에도 리그가 열린다', () => {
    const w = createCareer(
      { ...defaults, start: 'pro', age: 19, experience: '엘리트', difficulty: '성장' },
      'nba',
    )
    for (const k of Object.keys(w.skills) as (keyof typeof w.skills)[]) w.skills[k] = 92
    player(w).potential = 96
    seasons(w, 2)
    expect(w.history[1].league).toBe('NBA')
    expect(w.history[1].stats.gp).toBeGreaterThan(0)
    expect(w.teams[w.team].league).toBe('NBA')
    act(w, { type: 'retire' })
    act(w, { type: 'decide', index: 2 })
    const pts = w.career.pts
    seasons(w, 1)
    expect(w.career.pts).toBe(pts)
    expect(w.honors.length).toBeGreaterThanOrEqual(3)
    expect(w.teams[w.team].roster).not.toContain('me')
  }, 30000)
})
