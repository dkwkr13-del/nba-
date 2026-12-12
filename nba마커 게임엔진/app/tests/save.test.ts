import 'fake-indexeddb/auto'
import { it, expect } from 'vitest'
import { createCareer, defaults } from '../src/engine/world'
import { act } from '../src/engine/career'
import {
  commit,
  loadSlot,
  importSave,
  exportSave,
  listSlots,
  pack,
  unpack,
  checkpoint,
  restore,
  removeSlot,
  validateSave,
} from '../src/services/save'
it('복수 슬롯 충돌을 감지하고 잘못된 저장의 덮어쓰기를 차단한다', async () => {
  const a = createCareer(defaults, 'vault')
  const id = await commit(a)
  const b = await loadSlot(id)
  act(b, { type: 'advance', until: 'week' })
  await commit(b, id, 0)
  await expect(commit(b, id, 0)).rejects.toThrow()
  expect((await loadSlot(id)).day).toBe(7)
  const fork = await restore(id, 'previous')
  expect((await loadSlot(fork)).day).toBe(0)
  expect((await loadSlot(id)).day).toBe(7)
  expect((await listSlots()).length).toBeGreaterThanOrEqual(2)
  await removeSlot(fork)
  await expect(loadSlot(fork)).rejects.toThrow()
})
it('직접 진행 중 세이브에 체크섬을 적용하고 복원 뒤 점수와 난수 흐름이 같다', async () => {
  const a = createCareer(defaults, 'vault2')
  act(a, { type: 'advance', until: 'game' })
  act(a, { type: 'play', mode: '직접' })
  const id = await commit(a)
  await checkpoint(id)
  const raw = await exportSave(id)
  const imported = await importSave(raw)
  expect(imported).not.toBe(id)
  const b = await loadSlot(imported)
  expect(b.match?.situation).toEqual(a.match?.situation)
  act(a, { type: 'play', mode: '자동' })
  act(b, { type: 'play', mode: '자동' })
  expect(a.reports[0]).toEqual(b.reports[0])
  expect(a.season).toEqual(b.season)
  await commit(a, id, a.rev - 1)
  const manual = await restore(id, 'manual')
  expect((await loadSlot(manual)).match).toBeDefined()
  const tamper = JSON.parse(raw)
  tamper.state.day = 365
  await expect(importSave(JSON.stringify(tamper))).rejects.toThrow()
})
it('다른 엔진 버전, 불완전한 로스터, 파일 손상을 거부한다', async () => {
  const a = createCareer(defaults, 'bad')
  const packed = await pack(a)
  expect((await unpack(packed)).profile).toEqual(a.profile)
  const version = a.version
  a.version = 999
  expect(() => validateSave(a)).toThrow()
  a.version = version
  a.teams.HS0.roster.push('me')
  expect(() => validateSave(a)).toThrow()
  await expect(importSave('{"state":null}')).rejects.toThrow()
})
it('훈련, 선택지, 숙련도 또는 오늘의 대진이 잘못된 상태로 재개하지 않는다', () => {
  const w = createCareer(defaults, 'broken-fields')
  const corrupt = (change: (v: typeof w) => void) => {
    const b = structuredClone(w)
    change(b)
    expect(() => validateSave(b)).toThrow()
  }
  corrupt((v) => {
    v.plan[0] = '영화' as never
  })
  corrupt((v) => {
    v.skills.deep = Infinity
  })
  corrupt((v) => {
    v.athletes.me.stats.pts = -1
  })
  corrupt((v) => {
    v.schedule[0].home = 'missing-team'
  })
  corrupt((v) => {
    v.pending = { kind: 'school', title: '무효', body: '', options: [] }
  })
  corrupt((v) => {
    v.profile.hand = '모름' as never
  })
})
