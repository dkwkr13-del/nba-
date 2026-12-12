import { it, expect, describe } from 'vitest'
import { createCareer, defaults, fixturesFor, nextFixture } from '../src/engine/world'
import { leagues } from '../src/types/game'
import { playCalendar, closeDay, stampResult } from '../src/engine/season'
import { quickGame } from '../src/engine/match'
import { rng, sum } from '../src/engine/math'
import { table } from '../src/engine/schedule'
import { rules } from '../src/data/rules'

describe('달력과 포스트시즌', () => {
  it('모든 리그에서 시즌을 마치고 1팀만 우승한다', () => {
    const w = createCareer(defaults, 'bracket')
    for (let d = 0; d < 365; d++) {
      w.day = d
      playCalendar(w)
      closeDay(w)
    }
    expect(w.schedule.every((f) => f.result)).toBe(true)
    for (const league of leagues) {
      const teams = table(w.teams, league)
      expect(teams.find((t) => t.id === w.champions[league])).toBeDefined()
      expect(sum(teams.map((t) => t.wins))).toEqual(sum(teams.map((t) => t.losses)))
      expect(sum(teams.map((t) => t.pa))).toEqual(sum(teams.map((t) => t.pf)))
      for (const t of teams) expect(t.wins + t.losses).toBe(rules[league].games)
      expect(w.series.filter((s) => s.league === league && s.stage === '결승')).toHaveLength(1)
    }
    expect(w.schedule.filter((f) => f.stage === '플레이인')).toHaveLength(6)
    expect(w.series.filter((s) => s.league === 'NBA' && s.stage !== '플레이인')).toHaveLength(15)
    const finals = w.schedule.filter((f) => f.league === 'NBA' && f.stage === '결승')
    expect(finals.length).toBeGreaterThanOrEqual(4)
    expect(finals.length).toBeLessThanOrEqual(7)
    for (const t of Object.values(w.teams)) {
      const games = fixturesFor(w, t.id)
      expect(games).toHaveLength(new Set(games.map((f) => f.day)).size)
    }
    expect(w.season.gp).toBeGreaterThan(0)
    expect(w.reports.at(0)?.year).toBe(2026)
  }, 20000)
  it('같은 경기 재등록을 거부하며 확정 기록은 한 번만 더한다', () => {
    const w = createCareer(defaults, 'no-repeat')
    const f = w.schedule.find((f) => f.league === 'NBA')!
    w.day = f.day
    const report = quickGame(w, f, rng('abc'))
    stampResult(w, report)
    expect(() => stampResult(w, report)).toThrow()
    expect(w.teams[f.home].pf).toBe(report.score[0])
  })
  it('진행 중인 경기와 같은 날짜의 다른 팀 승패도 반영한다', () => {
    const w = createCareer(defaults, 'once')
    w.day = nextFixture(w)!.day
    playCalendar(w)
    expect(w.schedule.filter((f) => f.day === w.day && f.result)).toHaveLength(8)
    playCalendar(w)
    expect(w.teams[w.team].wins + w.teams[w.team].losses).toBe(1)
  })
})
