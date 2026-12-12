import type { CareerState } from '../types/game'
import { createCareer, project } from '../engine/world'
import { nextCareer } from '../engine/legacy'
import { act } from '../engine/career'
import { commit, listSlots, loadSlot, checkpoint, removeSlot, exportSave, importSave, restore } from './save'
import type { Request, Response } from './session'

let active: { id: string; world: CareerState } | undefined
async function handle(req: Request): Promise<Response> {
  let data: CareerState | undefined, id: string | undefined, stop: string | undefined
  switch (req.kind) {
    case 'start':
      data = createCareer(req.p, Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'))
      id = await commit(data)
      break
    case 'successor': {
      const original = await loadSlot(req.id)
      if (original.rev !== req.rev)
        throw Error('이전 선수 기록이 바뀌었습니다. 저장 목록에서 다시 열어 주세요.')
      data = nextCareer(original, req.p)
      id = await commit(data)
      break
    }
    case 'open':
      id = req.id
      break
    case 'act': {
      id = req.id
      data = active?.id === id ? active.world : await loadSlot(id)
      if (data.rev !== req.rev) throw Error('세이브를 다시 열어 주세요.')
      stop = act(data, req.action).stop
      await commit(data, id, req.rev)
      break
    }
    case 'restore':
      id = await restore(req.id, req.source)
      break
    case 'import':
      id = await importSave(req.raw)
      break
    case 'checkpoint':
      await checkpoint(req.id)
      break
    case 'delete':
      await removeSlot(req.id)
      if (active?.id === req.id) active = undefined
      break
    case 'export':
      return { file: await exportSave(req.id) }
    case 'list':
      break
  }
  if (id) {
    data ??= await loadSlot(id)
    active = { id, world: data }
  }
  return { id, data: data ? project(data) : undefined, list: await listSlots(), stop }
}

export async function dispatch(req: Request, isLocal = false): Promise<Response> {
  try {
    const result = await handle(req)
    // Preserve the worker's message isolation when running from a single HTML file.
    return isLocal ? structuredClone(result) : result
  } catch (err) {
    active = undefined
    return { error: err instanceof Error ? err.message : '저장소를 열 수 없습니다.' }
  }
}
