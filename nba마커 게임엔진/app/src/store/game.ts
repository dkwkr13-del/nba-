import { create } from 'zustand'
import type { PlayerAction } from '../types/game'
import type { PublicView } from '../engine/world'
import type { Request, Response } from '../services/session'
import type { Slot } from '../services/save'
import Simulation from '../services/worker?worker&inline'

export const tabs = [
  '홈',
  '내 선수',
  '훈련',
  '경기',
  '소속팀',
  '리그',
  '세계 농구',
  '스카우팅',
  '에이전트',
  '인간관계',
  '건강',
  '재산',
  '미디어',
  '스토리',
  '역사관',
  '설정',
] as const
export type Tab = (typeof tabs)[number]
type Model = {
  generation?: boolean
  startingNew?: boolean
  w?: PublicView
  id: string
  slots: Slot[]
  busy: boolean
  boot: boolean
  error: string
  info: string
  tab: Tab
  drawer: boolean
  nav: (t: Tab) => void
  menu: (open: boolean) => void
  message: (msg: string) => void
  newGame: () => void
  closeError: () => void
  request: (req: Request) => Promise<void>
  send: (action: PlayerAction) => Promise<void>
}
let worker: Worker | undefined
function execute(req: Request) {
  // file: workers can have an opaque origin. Keep IndexedDB on the document origin.
  if (
    import.meta.env.MODE === 'standalone' ||
    location.protocol === 'file:' ||
    typeof Worker === 'undefined'
  ) {
    return import('../services/runtime').then(({ dispatch }) => dispatch(req, true))
  }
  return new Promise<Response>((resolve, reject) => {
    worker ??= new Simulation()
    worker.onmessage = ({ data }) => resolve(data)
    worker.onerror = () => {
      worker?.terminate()
      worker = undefined
      reject(Error('게임 엔진을 불러오지 못했습니다. 브라우저에서 로컬 저장 권한을 확인해 주세요.'))
    }
    worker.postMessage(req)
  })
}
export function download(raw: string, name: string) {
  const a = document.createElement('a'),
    url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }))
  a.href = url
  a.download = name + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export const useGame = create<Model>((set, get) => ({
  id: '',
  slots: [],
  busy: false,
  boot: true,
  error: '',
  info: '',
  tab: '홈',
  drawer: false,
  nav: (tab) => {
    set({ tab, drawer: false })
    window.scrollTo(0, 0)
  },
  menu: (drawer) => set({ drawer }),
  message: (info) => set({ info }),
  closeError: () => set({ error: '' }),
  newGame: () => {
    set({
      startingNew: true,
      generation: false,
      w: undefined,
      id: '',
      drawer: false,
      tab: '홈',
      error: '',
      info: '',
    })
    try {
      localStorage.removeItem('court-slot')
    } catch {}
    window.scrollTo(0, 0)
  },
  request: async (req) => {
    if (get().busy) return
    set({ busy: true, info: '', error: '' })
    try {
      const res = await execute(req)
      if (res.error) throw Error(res.error)
      if (res.list) set({ slots: res.list })
      if (res.file)
        download(res.file, 'MYCAREER-' + (get().w?.profile.name ?? 'save') + '-' + get().id.slice(0, 6))
      if (req.kind === 'delete' && get().id === req.id) get().newGame()
      if (res.id && res.data) {
        const w = res.data
        const tab = w.match
          ? '경기'
          : get().w?.match?.practice && req.kind === 'act'
            ? '훈련'
            : req.kind !== 'act'
              ? '홈'
              : req.action.type === 'play' ||
                  (req.action.type === 'advance' &&
                    w.alert === '경기 당일' &&
                    (w.pause !== '결정만' || req.action.until === 'game'))
                ? '경기'
                : get().tab
        try {
          localStorage.setItem('court-slot', res.id)
        } catch {}
        set({ w, id: res.id, tab, drawer: false, generation: false, startingNew: false })
        if (req.kind !== 'act' || req.action.type === 'play') window.scrollTo(0, 0)
      }
      set({
        info:
          req.kind === 'checkpoint'
            ? '체크포인트 저장 완료'
            : req.kind === 'act'
              ? res.stop || '자동 저장 완료'
              : '',
      })
    } catch (err) {
      set({ error: err instanceof Error ? err.message : '요청을 처리할 수 없습니다.' })
    } finally {
      set({ busy: false })
    }
  },
  send: async (action) => {
    const { request, id, w } = get()
    if (w) await request({ kind: 'act', id, rev: w.rev, action })
  },
}))
export async function boot() {
  const { request } = useGame.getState()
  let id = ''
  try {
    id = localStorage.getItem('court-slot') ?? ''
  } catch {}
  try {
    if (id) await request({ kind: 'open', id })
    if (!useGame.getState().w) {
      const failed = !!useGame.getState().error
      await request({ kind: 'list', id: '' })
      if (failed && !useGame.getState().error)
        useGame.setState({ error: '최근 세이브를 열 수 없어. 이전 저장이나 체크포인트에서 복원해 줘.' })
    }
  } finally {
    // Recoverable slots must be available when the creation screen first mounts.
    useGame.setState({ boot: false })
  }
}
export const useWorld = () => useGame((s) => s.w!)
