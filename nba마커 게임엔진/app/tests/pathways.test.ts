import { expect, it } from 'vitest'
import { act } from '../src/engine/career'
import { createCareer, defaults, player } from '../src/engine/world'
import { beginGuest, changeTeam, endGuest, settleRoster } from '../src/engine/market'
import { assign, recall, inspectRotation, reportSeasons } from '../src/engine/pathways'
import { stats } from '../src/engine/math'
function rookie() {
  const w = createCareer({ ...defaults, age: 20, start: 'pro' }, 'tw')
  changeTeam(w, 'BOS')
  w.contract = {
    kind: '투웨이',
    team: 'BOS',
    until: w.year + 1,
    start: w.year,
    option: '없음',
    role: '벤치 경쟁',
    pay: 670000,
  }
  player(w).two = true
  player(w).pay = w.contract.pay
  settleRoster(w)
  return w
}
it('NBA 벤치 선수에게 G리그 실전 제안을 주고 계약을 보존한다', () => {
  const w = rookie()
  w.day = 130
  inspectRotation(w)
  expect(w.pending?.kind).toBe('assignment')
  act(w, { type: 'decide', index: 0 })
  expect(w.team).toBe('G0')
  expect(w.contract.team).toBe('BOS')
  expect(w.teams.BOS.roster).not.toContain('me')
  expect(w.teams.G0.roster).toContain('me')
  const start = w.day
  while (w.loan && w.day < start + 50) {
    if (w.pending) act(w, { type: 'decide', index: 0 })
    else act(w, { type: 'advance', until: 'day' })
  }
  expect(w.team).toBe('BOS')
  expect(w.teams.G0.roster).not.toContain('me')
  expect(w.gameLog.some((g) => g.league === 'G')).toBe(true)
  expect(w.loan).toBeUndefined()
  expect(player(w).stats.gp).toBe(w.gameLog.filter((g) => g.league === 'NBA' && g.line.sec).length)
}, 10000)
it('임시 파견, AAU, 대표팀 기간의 기록은 본 소속과 섞이지 않는다', () => {
  const w = rookie()
  player(w).stats.pts = 89
  const baseline = structuredClone(player(w).stats)
  assign(w)
  expect(player(w).stats.pts).toBe(0)
  player(w).stats.pts = 42
  recall(w)
  expect(player(w).stats).toEqual(baseline)
  beginGuest(w, 'INT0')
  expect(player(w).stats.pts).toBe(0)
  endGuest(w)
  expect(player(w).stats.pts).toBe(89)
  expect(() => recall(w)).toThrow()
})
it('연도별 팀 이동을 한 시즌 안에서 구분해 집계한다', () => {
  const w = rookie()
  const line = { ...stats(), gp: 1, pts: 7, fgm: 3, fga: 5, tm: 1, ta: 2 }
  const g = {
    date: '2026-12-24',
    year: w.year,
    team: 'BOS',
    opponent: 'ATL',
    league: 'NBA' as const,
    pts: 103,
    against: 91,
    stage: '정규' as const,
    line,
    reason: '출장',
  }
  w.gameLog = [g, { ...g, league: 'G', team: 'G0' }, { ...g, stage: 'PO' }]
  const summary = reportSeasons(w.gameLog)
  expect(summary.length).toBe(2)
  expect(summary.find((t) => t.team === 'BOS')?.regular.pts).toBe(7)
  expect(summary.find((t) => t.team === 'BOS')?.post.pts).toBe(7)
  expect(summary.find((t) => t.team === 'G0')?.regular.gp).toBe(1)
})
it('무단 파견이나 중복 등록을 금지한다', () => {
  const w = createCareer(defaults, 'bad')
  expect(() => assign(w)).toThrow()
  const a = rookie()
  assign(a)
  expect(() => assign(a)).toThrow()
  expect(() => beginGuest(a, 'INT0')).toThrow()
})
