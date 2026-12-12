import 'fake-indexeddb/auto'
import { it, expect } from 'vitest'
import { createCareer, defaults } from '../src/engine/world'
import { act } from '../src/engine/career'
import { stats } from '../src/engine/math'
import { nextCareer } from '../src/engine/legacy'
import { dispatch } from '../src/services/runtime'
import { commit, loadSlot } from '../src/services/save'
import { installNextSeason } from '../src/engine/market'
it('현역은 같은 리그에서 주인공을 바꿀 수 없고, 은퇴 후에는 원본을 보존한 새 슬롯으로 시작한다', async () => {
  const w = createCareer({ ...defaults, age: 30, start: 'pro' }, 'legacy')
  expect(() => nextCareer(w, defaults)).toThrow(/은퇴/)
  act(w, { type: 'advance', until: 'week' })
  act(w, { type: 'retire' })
  act(w, { type: 'decide', index: 2 })
  const parent = await commit(w)
  const before = JSON.stringify(w)
  const v = await dispatch(
    { kind: 'successor', id: parent, rev: w.rev, p: { ...defaults, name: '서하준' } },
    true,
  )
  expect(v.error).toBeUndefined()
  expect(v.id).not.toBe(parent)
  expect(JSON.stringify(await loadSlot(parent))).toEqual(before)
  const child = await loadSlot(v.id!)
  expect(child.year).toBe(2027)
  expect(child.day).toBe(0)
  expect(child.nbaYears[0].year).toBe(2026)
  expect(child.nbaYears[0].games).toBe(1230)
  expect(child.profile.name).toBe('서하준')
  expect(child.legacy[0].name).toBe(defaults.name)
  expect(child.athletes.me.age).toBe(defaults.age)
  expect(child.seed).toBe(w.seed)
  expect(child.career.gp).toBe(0)
  expect(child.retired).toBe(false)
  expect(
    Object.values(child.teams)
      .flatMap((t) => t.roster)
      .filter((id) => id === 'me'),
  ).toHaveLength(1)
  const a = await dispatch({ kind: 'successor', id: parent, rev: w.rev - 1, p: defaults }, true)
  expect(a.error).toBeTruthy()
})
it('이름이 같아도 이전 선수와 다음 선수의 NBA 누적 기록을 합치지 않는다', () => {
  const w = createCareer({ ...defaults, year: 2050, age: 30, start: 'pro' }, 'two')
  w.nbaCareers.me = {
    id: 'me',
    name: defaults.name,
    team: 'BOS',
    stats: { ...stats(), gp: 3, pts: 8, fgm: 4, fga: 6 },
  }
  act(w, { type: 'retire' })
  act(w, { type: 'decide', index: 3 })
  installNextSeason(w)
  const q = nextCareer(w, defaults)
  expect(q.year).toBe(2051)
  expect(q.nbaCareers.me).toBeUndefined()
  expect(q.nbaCareers[q.legacy[0].id].stats.pts).toBe(8)
  expect(q.teams.BOS.roster).toEqual(w.teams.BOS.roster)
  expect(q.legacy[0].job).toBe('개인 사업')
  expect(w.nbaCareers.me.stats.pts).toBe(8)
})
it('명예의 전당은 은퇴 시 후보로 남기고 3시즌 뒤 한 번만 심사한다', () => {
  const w = createCareer(defaults, 'hall')
  w.awards = ['NBA MVP', 'NBA 파이널 MVP']
  act(w, { type: 'retire' })
  act(w, { type: 'decide', index: 1 })
  expect(w.retiredStars).toHaveLength(0)
  expect(w.nominees.some((n) => n.id === 'me')).toBe(true)
  for (let i = 0; i < 4; i++) installNextSeason(w)
  expect(w.retiredStars.filter((s) => s.includes(defaults.name))).toHaveLength(1)
  expect(w.nominees.some((n) => n.id === 'me')).toBe(false)
})
