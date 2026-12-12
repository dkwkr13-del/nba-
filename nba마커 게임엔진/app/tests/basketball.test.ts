import { it, expect, describe } from 'vitest'
import { createCareer, defaults, nextFixture } from '../src/engine/world'
import { openMatch, runMatch } from '../src/engine/match'

import { stampResult } from '../src/engine/season'
describe('공격권 인과와 개인 기록', () => {
  function play(seed: string) {
    const w = createCareer(defaults, seed),
      f = nextFixture(w)!
    w.day = f.day
    const m = openMatch(w, f, '직접')
    let report = runMatch(w, m)
    while (!report) {
      const choices = m.situation!.choices
      report = runMatch(
        w,
        m,
        choices.includes('패스') ? '패스' : choices.includes('스크린') ? '스크린' : '마크 유지',
      )
    }
    return { m, w, report }
  }
  it('플레이별 득점, 슈팅, 도움, 리바운드가 박스스코어와 맞는다', () => {
    const { m, report } = play('play-tracker')
    for (const l of report.box.flat()) {
      const shots = report.shots.filter((s) => s.id === l.id)
      expect(shots.length).toBe(l.fga)
      expect(shots.filter((s) => s.made).length).toBe(l.fgm)
      expect(shots.filter((s) => s.zone === '3점').length).toBe(l.ta)
      expect(m.actions.filter((e) => e.assist === l.id).length).toBe(l.ast)
      expect(m.actions.filter((e) => e.rebound === l.id).length).toBe(l.reb)
      expect(m.actions.filter((e) => e.foul === l.id).length).toBe(l.pf)
      expect(m.actions.filter((e) => e.scorer === l.id).reduce((v, e) => v + (e.points ?? 0), 0)).toBe(l.pts)
    }
    expect(report.usage['패스']).toBe(m.actions.filter((e) => e.action === '패스').length)
    expect(m.actions.find((e) => e.action)?.feedback).toBeTruthy()
  })
  it('공격 리바운드는 같은 공격권에 속하고 상황별 제한 시간을 지킨다', () => {
    const { m } = play('board')
    const i = m.actions.findIndex((e) => e.kept)
    expect(i).toBeGreaterThanOrEqual(0)
    expect(m.actions[i].trip).toBe(m.actions[i + 1].trip)
    expect(m.actions[i + 1].side).toBe(m.actions[i].side)
    expect(m.actions[i].clock - m.actions[i + 1].clock).toBeLessThanOrEqual(20)
    expect(m.actions.every((e) => e.trip > 0)).toBe(true)
  })
  it('득점이 없는 파울과 팀 파울 보너스, 제한 시간 위반을 구분한다', () => {
    const events = Array.from({ length: 16 }, (_, i) => play('violations' + i).m.actions).flat()
    expect(events.some((e) => e.text.includes('공격 제한 시간 초과'))).toBe(true)
    expect(events.some((e) => e.text.includes('사이드라인'))).toBe(true)
    expect(events.some((e) => e.text.includes('팀 파울 보너스'))).toBe(true)
  })
  it('복귀 직후 18분 제한을 초과하지 않으며 경기 직후 기록을 보관한다', () => {
    const w = createCareer(defaults, 'limit')
    const f = nextFixture(w)!
    w.day = f.day
    w.health.limit = 3
    const m = openMatch(w, f, '자동')
    const report = runMatch(w, m)!
    stampResult(w, report)
    const line = report.box.flat().find((l) => l.id === 'me')!
    expect(line.sec).toBeLessThanOrEqual(1080)
    expect(w.gameLog.at(-1)?.line.pts).toBe(line.pts)
    expect(w.gameLog.at(-1)?.team).toBe(w.team)
  })
})
