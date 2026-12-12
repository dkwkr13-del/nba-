import { it, expect } from 'vitest'
import { createCareer, defaults, nextFixture } from '../src/engine/world'
import { act } from '../src/engine/career'
import { pack, unpack } from '../src/services/save'
import { practiceBlocker } from '../src/engine/scrimmage'
it('팀 내 5대5에서 사용한 기술과 체력, 정규전 기록을 구분하고 중간 저장을 지원한다', async () => {
  const w = createCareer(defaults, 'practice')
  const roster = [...w.teams[w.team].roster],
    before = w.teamwork
  const challenge = nextFixture(w)!
  act(w, { type: 'scrimmage' })
  expect(w.match?.practice).toBe(true)
  expect(w.match?.clock).toBe(240)
  expect(w.match?.lineups[0]).toContain('me')
  expect(new Set(w.match?.lineups.flat()).size).toBe(10)
  expect(w.match?.lineups.flat().every((id) => roster.includes(id))).toBe(true)
  act(w, { type: 'play', choice: '작전 수행', mode: '직접' })
  const other = await unpack(await pack(w))
  for (const v of [w, other]) {
    act(v, { type: 'play', mode: '자동' })
    expect(v.day).toBe(1)
    expect(v.scrimmage?.line.sec).toBe(240)
    expect(v.match).toBeUndefined()
    expect(v.reports).toHaveLength(0)
    expect(v.gameLog).toHaveLength(0)
    expect(v.season.gp).toBe(0)
    expect(v.career.gp).toBe(0)
    expect(v.teams[v.team].wins + v.teams[v.team].losses).toBe(0)
    expect(v.teams[v.team].roster).toEqual(roster)
    expect(v.teamwork).toBeGreaterThan(before)
    expect(v.focus).toBe('합동 훈련')
    expect(v.mode).toBe('주요 장면')
    expect(() => act(v, { type: 'scrimmage' })).toThrow()
    expect(nextFixture(v)?.day).toBe(challenge.day)
  }
  expect(w.scrimmage).toEqual(other.scrimmage)
  expect(w.skills).toEqual(other.skills)
})
it('공식 경기 당일과 부상, 회복, 훈련 인원 부족 상태를 구분해 차단한다', () => {
  const w = createCareer(defaults, 'blocked')
  expect(practiceBlocker(w)).toBe('')
  w.day = nextFixture(w)!.day
  expect(() => act(w, { type: 'scrimmage' })).toThrow(/경기/)
  w.day = 1
  w.health.limit = 2
  expect(() => act(w, { type: 'scrimmage' })).toThrow(/회복/)
  w.health.limit = 0
  for (const id of w.teams[w.team].roster.slice(0, 5)) w.athletes[id].out = 7
  expect(() => act(w, { type: 'scrimmage' })).toThrow(/인원/)
})
