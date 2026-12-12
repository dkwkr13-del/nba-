import type { CareerState, Stats } from '../types/game'
import { signatures } from '../data/rules'
import { note } from './world'

export const traits = {
  shooter: {
    title: '리듬 슈터',
    goal: '3점 2개 이상, 3점 성공률 35% 이상',
    effect: '내 3점 슛 성공 확률 보정',
    ok: (s: Stats) => s.tm >= 2 && s.tm >= s.ta * 0.35,
  },
  creator: {
    title: '패스 마에스트로',
    goal: '도움 4개 이상, 턴오버의 2배 이상',
    effect: '내 패스 턴오버 확률 완화',
    ok: (s: Stats) => s.ast >= 4 && s.ast >= s.tov * 2,
  },
  stopper: {
    title: '볼 스토퍼',
    goal: '스틸과 블록 합계 2개 이상, 3파울 이하',
    effect: '내가 직접 막는 슛의 컨테스트 강화',
    ok: (s: Stats) => s.stl + s.blk >= 2 && s.pf < 4,
  },
  glass: {
    title: '박스아웃',
    goal: '공격 리바운드 2개 또는 총 8리바운드',
    effect: '내 리바운드 경합 가중치 증가',
    ok: (s: Stats) => s.orb >= 2 || s.reb >= 8,
  },
}
type Key = keyof typeof traits
export const traitKeys = Object.keys(traits) as Key[]
export type Traits = Record<
  Key,
  { success: number; idle: number; stage: '탐색' | '검증 중' | '정착' | '보류'; last: string }
>
export function initialTraits() {
  return Object.fromEntries(
    traitKeys.map((k) => [k, { success: 0, idle: 0, stage: '탐색', last: '' }]),
  ) as Traits
}
export function changeSignature(w: CareerState, move: string) {
  if (w.retired || !signatures.includes(move) || move === w.signature)
    throw Error('시그니처를 선택할 수 없습니다.')
  w.techniques[w.signature] = w.mastery
  w.signature = move
  w.mastery = w.techniques[move] ?? 0
  note(w, '성장', '시그니처 변경', move + ' 동작을 집중적으로 다듬기로 했다.')
}
export function modifiers(w: CareerState) {
  const active = (k: Key) => w.traits[k].stage === '정착'
  return {
    shoot: active('shooter') ? 0.014 : 0,
    pass: active('creator') ? 0.016 : 0,
    defense: active('stopper') ? 0.014 : 0,
    rebound: active('glass') ? 1.15 : 1,
  }
}
export function assess(w: CareerState, s: Stats, key: string, pressure: boolean) {
  if (!s.gp || s.sec < 300) return
  for (const k of traitKeys) {
    const rec = w.traits[k],
      def = traits[k]
    if (rec.last === key) continue
    rec.last = key
    const prior = rec.stage
    if (def.ok(s)) {
      rec.idle = 0
      if (prior === '검증 중' && pressure) rec.stage = '정착'
      rec.success = Math.min(3, rec.success + 1)
      if (rec.success >= 3 && rec.stage !== '정착') rec.stage = '검증 중'
    } else {
      rec.idle++
      if (rec.idle >= 12 && rec.stage !== '탐색') {
        rec.stage = '보류'
        rec.success = 0
      }
      if (rec.idle >= 12) rec.success = 0
    }
    if (rec.stage !== prior) {
      const message =
        rec.stage === '정착'
          ? '압박감 속에서도 같은 판단을 해냈다. ' + def.effect + '.'
          : rec.stage === '검증 중'
            ? '접전이나 포스트시즌에 다시 보여 주자.'
            : '최근 12경기 동안 조건을 채우지 못했다. 기본기부터 다시 점검한다.'
      note(w, '성장', def.title + ' · ' + rec.stage, message, rec.stage === '정착')
    }
  }
}
