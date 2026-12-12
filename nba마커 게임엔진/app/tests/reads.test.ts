import { it, expect } from 'vitest'
import { createCareer, defaults, opponent, nextFixture } from '../src/engine/world'
import { openMatch, runMatch, parseChoice } from '../src/engine/match'
import type { CourtChoice, Scheme } from '../src/types/game'

function situation(scheme: Scheme = '드롭') {
  const w = createCareer(defaults, 'tactical')
  const f = nextFixture(w)!
  w.teams[opponent(f, w.team)].defense = scheme
  w.day = f.day
  const m = openMatch(w, f, '직접')
  let rep = runMatch(w, m)
  while (!rep && m.situation?.kind !== '볼 핸들러') rep = runMatch(w, m, '작전 수행')
  if (rep) throw Error('볼 핸들러 장면 없음')
  return { w, m, f, c: m.situation! }
}

it('볼 핸들러가 사용하는 두 패스의 실제 대상, 슛 위치와 어시스트가 구분된다', () => {
  const { w, m, c } = situation()
  expect(c.choices).toContain('롤맨 패스')
  expect(c.choices).toContain('킥아웃')
  expect(c.choices).toContain('아이솔레이션')
  expect(c.read!.roller).not.toBe(c.read!.wing)
  for (const action of ['롤맨 패스', '킥아웃'] as const) {
    const target = action === '킥아웃' ? c.read!.wing : c.read!.roller
    let seen = 0
    for (let i = 0; i < 28; i++) {
      const copy = structuredClone(m),
        seq = m.seq
      copy.logId += '-' + i
      runMatch(w, copy, action)
      const e = copy.actions[seq]
      if (!e.shot) continue
      expect(e.shot.id).toBe(target)
      expect(e.shot.zone).toBe(action === '킥아웃' ? '3점' : '골밑')
      expect(e.assist).toBe(e.made ? 'me' : undefined)
      seen++
    }
    expect(seen).toBeGreaterThan(10)
  }
})
it('드롭과 블리츠에서 감독 주문, 패스 길과 수비 단서가 달라진다', () => {
  const drop = situation().c,
    blitz = situation('블리츠').c
  expect(drop.call).toBe('미드레인지')
  expect(['롤맨 패스', '킥아웃']).toContain(blitz.call)
  expect(drop.read?.detail).not.toBe(blitz.read?.detail)
})
it('구체적인 패스 입력을 구분하고 상충하는 선택은 거절한다', () => {
  const actions: CourtChoice[] = ['패스', '롤맨 패스', '킥아웃', '아이솔레이션', '돌파']
  expect(parseChoice('롤맨에게 패스해', actions)).toBe('롤맨 패스')
  expect(parseChoice('코너로 킥아웃 패스', actions)).toBe('킥아웃')
  expect(parseChoice('아이솔로 가자', actions)).toBe('아이솔레이션')
  expect(parseChoice('킥아웃 혹은 돌파', actions)).toBeUndefined()
})
it('같은 상대가 반복한 공격을 기억하고 다른 구단에는 전이하지 않는다', () => {
  const { w, f, m } = situation()
  m.mode = '자동'
  const report = runMatch(w, m)!
  report.usage = { 돌파: 9, '풀업 3점': 1 }
  w.reports = [report]
  const again = openMatch(w, { ...f, day: f.day + 7 }, '직접')
  expect(again.defensiveRead).toBeGreaterThan(0)
  expect(again.lastChoice).toBe('돌파')
  const other = w.schedule.find(
    (g) =>
      g.league === f.league &&
      [g.home, g.away].includes(w.team) &&
      opponent(g, w.team) !== opponent(f, w.team),
  )!
  expect(openMatch(w, other, '직접').defensiveRead).toBe(0)
})
