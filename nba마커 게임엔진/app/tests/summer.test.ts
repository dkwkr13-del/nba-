import { expect, it } from 'vitest'
import { createCareer, defaults, player, nextFixture } from '../src/engine/world'
import { act } from '../src/engine/career'
import { freeOffers, agree, installNextSeason } from '../src/engine/market'
import { pack, unpack } from '../src/services/save'

function candidate(seed: string) {
  const w = createCareer({ ...defaults, start: 'college', age: 19 }, seed)
  w.declared = true
  w.day = 328
  w.drafted = '2027년 미지명'
  return w
}
it('미지명 선수가 서머리그 초대에 응해 경기를 뛰고 계약 제안으로 돌아온다', async () => {
  const w = candidate('las-vegas')
  const origin = w.team
  act(w, { type: 'advance', until: 'season' })
  expect(w.pending?.kind).toBe('showcase')
  act(w, { type: 'decide', index: 0 })
  expect(w.teams[w.team].league).toBe('SL')
  expect(w.teams[origin].roster).not.toContain('me')
  act(w, { type: 'advance', until: 'game' })
  expect(nextFixture(w)?.league).toBe('SL')
  act(w, { type: 'play', mode: '직접' })
  expect(w.match?.situation).toBeDefined()
  const a = await unpack(await pack(w))
  act(a, { type: 'play', mode: '자동' })
  act(a, { type: 'advance', until: 'season' })
  expect(a.pending?.kind).toBe('contract')
  expect(a.team).toBe(origin)
  expect(a.gameLog.filter((g) => g.league === 'SL').length).toBeGreaterThanOrEqual(4)
  expect(a.career.gp).toBe(0)
  expect(a.season.gp).toBe(0)
  expect(a.homeTeam).toBe('')
  expect(a.champions.SL).toBeTruthy()
  expect(Object.values(a.teams).filter((t) => t.roster.includes('me'))).toHaveLength(1)
})
it('서머리그를 거절해도 프로 계약을 선택할 수 있다', () => {
  const w = candidate('summer-decline')
  act(w, { type: 'advance', until: 'season' })
  expect(w.pending?.kind).toBe('showcase')
  act(w, { type: 'decide', index: 1 })
  act(w, { type: 'advance', until: 'season' })
  expect(w.pending?.kind).toBe('contract')
  expect(w.pending?.offers?.length).toBeGreaterThan(0)
  expect(w.day).toBe(330)
})
it('컴바인 후 드래프트를 철회할 수 있고 철회한 채 NBA로 건너뛰지 않는다', () => {
  const w = createCareer({ ...defaults, start: 'college', age: 18 }, 'withdraw')
  w.declared = true
  w.day = 308
  act(w, { type: 'advance', until: 'day' })
  expect(w.pending?.kind).toBe('withdraw')
  act(w, { type: 'decide', index: 1 })
  expect(w.declared).toBe(false)
  for (const k of Object.keys(player(w).r) as (keyof typeof w.athletes.me.r)[]) player(w).r[k] = 95
  expect(freeOffers(w).some((o) => w.teams[o.team].league === 'NBA')).toBe(false)
})
it('해외에서 먼저 뛰어도 NBA 신인 계약 권리와 지명 당시 순번을 유지한다', () => {
  const w = candidate('rights')
  w.draftRights = 'BOS'
  w.drafted = '2027년 20순위 · BOS'
  w.draftSlot = 20
  w.day = 330
  const list = freeOffers(w)
  const i = list.findIndex((o) => o.kind === '해외')
  w.pending = { kind: 'contract', title: '계약', body: '', options: list.map((o) => o.team), offers: list }
  agree(w, i)
  installNextSeason(w)
  expect(w.draftRights).toBe('BOS')
  const rights = freeOffers(w).filter((o) => w.teams[o.team].league === 'NBA')
  expect(rights).toHaveLength(1)
  expect(rights[0].kind).toBe('신인')
  expect(rights[0].pay).toBe(Math.round(w.cap * (0.081 - 19 * 0.0021)))
})
