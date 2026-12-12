import 'fake-indexeddb/auto'
import { expect, it } from 'vitest'
import { defaults, createCareer, project } from '../src/engine/world'
import { publicRecord } from '../src/engine/records'
import { act } from '../src/engine/career'
import { dispatch } from '../src/services/runtime'
import { loadSlot } from '../src/services/save'

it('공개 기록은 내 이름과 경기 성적만 포함하며 사생활과 내부 계산을 제외한다', () => {
  const w = createCareer({ ...defaults, hometown: '비공개 출생지' }, 'classified-012')
  act(w, { type: 'advance', until: 'game' })
  act(w, { type: 'play', mode: '자동' })
  const data = publicRecord(project(w))
  expect(data.player.name).toBe('한지우')
  expect(data.games).toHaveLength(1)
  expect(data.games[0].line.pts).toBe(w.career.pts)
  expect(data.totals).toEqual(w.career)
  for (const value of [
    '비공개 출생지',
    'classified-012',
    'seed',
    'potential',
    'growthAge',
    'wallet',
    'stress',
    'contacts',
    'health',
    'birthday',
    'family',
    'trust',
    'journal',
    'contract',
    'cash',
  ])
    expect(JSON.stringify(data)).not.toContain(value)
})

it('단일 파일 실행기는 이전 화면을 수정하지 않고 실패 시 직전 저장본으로 복귀한다', async () => {
  const start = await dispatch({ kind: 'start', p: defaults }, true)
  const id = start.id!
  const w = start.data!
  expect(w.day).toBe(0)
  const next = await dispatch(
    { kind: 'act', id, rev: w.rev, action: { type: 'advance', until: 'day' } },
    true,
  )
  expect(next.data?.day).toBe(1)
  expect(w.day).toBe(0)
  expect(w.athletes.me.stats.gp).toBe(0)
  const stale = await dispatch({ kind: 'act', id, rev: 0, action: { type: 'advance', until: 'day' } }, true)
  expect(stale.error).toBeTruthy()
  expect((await loadSlot(id)).day).toBe(1)
})
