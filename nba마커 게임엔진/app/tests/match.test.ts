import { describe, it, expect } from 'vitest'
import { createCareer, defaults, nextFixture, player } from '../src/engine/world'
import { openMatch, runMatch, validateBox, parseChoice, quickGame } from '../src/engine/match'
import { rng, sum } from '../src/engine/math'
import { rules } from '../src/data/rules'
import type { CareerState, Report, League } from '../src/types/game'

function verify(r: Report) {
  const cfg = rules[r.fixture.league]
  expect(r.score[0]).not.toBe(r.score[1])
  for (const side of [0, 1] as const) {
    const box = r.box[side]
    expect(box.filter((l) => l.gs === 1)).toHaveLength(5)
    expect(sum(box.map((l) => l.sec))).toBe(5 * (cfg.periods * cfg.seconds + (r.period - cfg.periods) * 300))
    expect(sum(box.map((l) => l.pts))).toBe(r.score[side])
    expect(sum(box.map((l) => l.pm))).toBe(5 * (r.score[side] - r.score[1 - side]))
    expect(sum(box.map((l) => l.ast))).toBeLessThanOrEqual(sum(box.map((l) => l.fgm)))
    for (const l of box) {
      expect(l.pts).toBe(2 * l.fgm + l.tm + l.fm)
      expect(l.fga).toBeGreaterThanOrEqual(l.fgm)
      expect(l.ta).toBeGreaterThanOrEqual(l.tm)
      expect(l.fa).toBeGreaterThanOrEqual(l.fm)
      expect(l.reb).toBeGreaterThanOrEqual(l.orb)
    }
  }
}
function setup(seed = '1') {
  const w = createCareer(defaults, seed)
  w.day = nextFixture(w)!.day
  return w
}
function game(w: CareerState) {
  const m = openMatch(w, nextFixture(w)!, '자동')
  const result = runMatch(w, m)
  if (!result) throw Error('자동 모드가 멈춤')
  return result
}
describe('5대5 공격권 계산', () => {
  it('선발, 교체, 득점, 리바운드, 실제 출전 시간을 같은 사건에서 집계한다', () => {
    const w = setup(),
      r = game(w)
    verify(r)
    expect(r.box[0].filter((l) => l.sec > 0).length).toBeGreaterThan(5)
    expect(r.box.flat().find((l) => l.id === 'me')!.sec).toBeGreaterThan(0)
    expect(r.highlights.length).toBeGreaterThan(0)
    const corrupt = structuredClone(r)
    corrupt.box[0][0].pts++
    expect(() => validateBox(corrupt)).toThrow()
  })
  it('중간 복구 후 재현되며 출전 중일 때만 내 선택을 기다린다', () => {
    const w = setup('f'),
      m = openMatch(w, nextFixture(w)!, '직접')
    expect(runMatch(w, m)).toBeUndefined()
    expect(m.lineups.flat()).toContain('me')
    expect(m.situation?.choices.length).toBeGreaterThan(2)
    const copy = JSON.parse(JSON.stringify(m))
    expect(() => runMatch(w, m, '임의' as never)).toThrow()
    expect(m).toEqual(copy)
    m.mode = copy.mode = '자동'
    const a = runMatch(w, m, m.situation!.choices[0])
    expect(a).toEqual(runMatch(w, copy, copy.situation.choices[0]))
    expect(m.actions.find((e) => e.action)).toBeDefined()
    expect(() => runMatch(w, m)).toThrow()
  })
  it('코트에서 가능한 자유 입력만 받는다', () => {
    expect(parseChoice('스크린을 받고 풀업 3점슛', ['풀업 3점', '돌파'])).toBe('풀업 3점')
    expect(parseChoice('상대를 방출한다', ['돌파', '패스'])).toBeUndefined()
    expect(parseChoice('패스 또는 돌파', ['패스', '돌파'])).toBeUndefined()
  })
  it('부상 중에는 감독과 플레이어 모두 나를 출전시킬 수 없다', () => {
    const w = setup()
    player(w).out = 11
    w.health.days = 11
    const m = openMatch(w, nextFixture(w)!, '직접')
    const r = runMatch(w, m)!
    expect(r.box.flat().find((l) => l.id === 'me')!.sec).toBe(0)
    verify(r)
  })
  it('반복 선택, 반칙, 수비, 자유투, 타임아웃을 기록하고 농구 규칙을 지킨다', () => {
    const w = setup('self'),
      m = openMatch(w, nextFixture(w)!, '직접')
    let count = 0,
      result = runMatch(w, m)
    while (!result && count < 500) {
      count++
      result = runMatch(w, m, m.situation!.choices[0])
    }
    expect(count).toBeGreaterThan(4)
    verify(result!)
    expect(m.actions.some((e) => e.action === '압박')).toBe(true)
    expect(m.actions.some((e) => e.text.includes('자유투'))).toBe(true)
    expect(m.actions.some((e) => e.text.includes('타임아웃'))).toBe(true)
    expect(m.actions.every((e) => e.clock >= 0)).toBe(true)
  })
  it('모든 리그의 축약 경기에서도 출전 시간과 양 팀 기록이 일치한다', () => {
    const w = setup()
    for (const league of Object.keys(rules) as League[]) {
      const f = w.schedule.find((f) => f.league === league)!
      const r = quickGame(w, f, rng('a', league))
      verify(r)
    }
  })
  it('NBA 정규시간 동점이면 연장전으로 우승 팀을 결정한다', () => {
    const w = setup(),
      f = w.schedule.find((f) => f.league === 'NBA')!
    let ot = false
    for (let i = 0; i < 200; i++) {
      const result = quickGame(w, f, rng('ot', i))
      if (result.period > 4) {
        ot = true
        verify(result)
        break
      }
    }
    expect(ot).toBe(true)
  })
})
