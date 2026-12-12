import { expect, it } from 'vitest'
import { createCareer, defaults, fixturesFor, player } from '../src/engine/world'
import { act } from '../src/engine/career'
import { stats } from '../src/engine/math'
import { addNBA } from '../src/engine/leagueArchive'
import { draft } from '../src/engine/market'

it('GM 로스터 세계에서만 프리시즌 결장 일정을 적용한다', () => {
  const w = createCareer(defaults, 'october')
  w.day = 60
  expect(w.athletes['gsw-jimmy-butler'].out).toBe(0)
  act(w, { type: 'advance', until: 'day' })
  const f = fixturesFor(w, 'GSW')
  expect(w.athletes['gsw-jimmy-butler'].out).toBe(f[21].day + 1 - w.day)
  expect(w.athletes['gsw-jimmy-butler'].nbaDebut).toBe('기존 선수')
  expect(w.athletes['atl-henri-veesaar'].nbaDebut).toBeUndefined()
  const other = createCareer({ ...defaults, year: 2025 }, 'fiction')
  other.year = 2026
  other.day = 327
  draft(other)
  expect(other.draftBoard.some((id) => id.startsWith('d27-'))).toBe(false)
})
it('데뷔 연도는 나이나 계약이 아니라 NBA 정규전 첫 출전에 고정된다', () => {
  const w = createCareer({ ...defaults, start: 'pro', age: 28 }, 'debut')
  const a = player(w)
  const line = { ...stats(), name: a.name, id: a.id, energy: 90, starter: false, pos: a.pos }
  addNBA(w, w.teams.BOS, line)
  expect(a.nbaDebut).toBeUndefined()
  line.gp = 1
  line.sec = 54
  addNBA(w, w.teams.BOS, line)
  expect(a.nbaDebut).toBe(2026)
  w.year = 2027
  addNBA(w, w.teams.BOS, line)
  expect(a.nbaDebut).toBe(2026)
})
it('파이널 MVP는 우승팀 실제 결승전 기록, 신인왕은 첫 시즌 정규전 기록으로만 결정한다', () => {
  const w = createCareer(defaults, 'honors')
  while (w.day < 320) {
    if (w.pending) act(w, { type: 'decide', index: 0 })
    else act(w, { type: 'advance', until: 'day' })
  }
  const a = w.nbaYears[0].awards!
  expect(a.finals.team).toBe(w.champions.NBA)
  expect(w.finals[a.finals.id].stats.gp).toBeGreaterThanOrEqual(1)
  expect(w.athletes[a.rookie!.id].nbaDebut).toBe(w.year)
  expect(a.allLeague).toHaveLength(5)
  expect(w.nbaLines[a.sixth!.id].stats.gs * 2).toBeLessThan(w.nbaLines[a.sixth!.id].stats.gp)
  expect(w.nbaLines[a.defense.id].stats.gp).toBeGreaterThanOrEqual(46)
})
