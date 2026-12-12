import { it, expect } from 'vitest'
import { createCareer, defaults } from '../src/engine/world'
import { act } from '../src/engine/career'
import { captureNBA, refreshAvailability, observeRatings } from '../src/engine/leagueArchive'
import { stats } from '../src/engine/math'
it('리그 시즌 합계와 선수의 팀 이동 전후 경기 기록을 따로 보관한다', () => {
  const w = createCareer(defaults, 'archive')
  while (w.day < 320) {
    if (w.pending) act(w, { type: 'decide', index: 0 })
    else act(w, { type: 'advance', until: 'month' })
  }
  const season = w.nbaYears[0]
  expect(season.year).toBe(2026)
  expect(season.games).toBe(1230)
  expect(season.teams.length).toBe(30)
  expect(season.teams.reduce((s, t) => s + t.wins, 0)).toBe(1230)
  expect(season.leaders.pts.length).toBe(5)
  expect(season.teamPpg).toBeGreaterThan(98)
  expect(season.teamPpg).toBeLessThan(132)
  const total = Object.values(w.nbaCareers).reduce((n, row) => n + row.stats.pts, 0)
  expect(total).toBe(season.points)
  expect(() => captureNBA(w)).toThrow()
}, 10000)
it('다른 선수도 회복하기 전에는 출전할 수 없고 회복 시점은 재현된다', () => {
  const w = createCareer(defaults, 'medical')
  const a = w.athletes['bos-jayson-tatum']
  a.out = 2
  const active = Object.values(w.athletes).filter((p) => p.out > 0).length
  refreshAvailability(w)
  expect(a.out).toBe(1)
  w.day++
  refreshAvailability(w)
  expect(a.out).toBe(0)
  for (let i = 0; i < 20; i++) {
    w.day++
    refreshAvailability(w)
  }
  expect(Object.values(w.athletes).filter((p) => p.out > 0).length).toBeGreaterThan(active)
  expect(Object.values(w.teams).every((t) => t.roster.filter((id) => !w.athletes[id].out).length >= 9)).toBe(
    true,
  )
})
it('관측 정보가 부족한 선수는 추정 오차가 있고 동일 시드로 조회할 때 재추첨하지 않는다', () => {
  const w = createCareer(defaults, 'observe')
  const a = w.athletes['bos-jayson-tatum']
  const view = observeRatings(w, a)
  expect(view).toEqual(observeRatings(w, a))
  expect(view).not.toEqual(a.r)
  a.stats = { ...stats(), gp: 82, sec: 148000 }
  const later = observeRatings(w, a)
  const diff = (v: typeof a.r) =>
    Object.keys(v).reduce((n, key) => n + Math.abs(v[key as keyof typeof v] - a.r[key as keyof typeof v]), 0)
  expect(diff(later)).toBeLessThan(diff(view))
})
it('배경 NBA 시즌의 확정된 순위와 개인 통산 득점은 다음 해에도 공개된다', async () => {
  const { project } = await import('../src/engine/world')
  const w = createCareer(defaults, 'records')
  while (w.year === 2026) {
    if (w.pending) act(w, { type: 'decide', index: 0 })
    else act(w, { type: 'advance', until: 'season' })
  }
  const { careerBoard, leagueRecords } = await import('../src/engine/records')
  const top = careerBoard(project(w), 'pts')
  expect(top.length).toBe(10)
  expect(top[0].stats.pts).toBeGreaterThanOrEqual(top[1].stats.pts)
  expect(leagueRecords(project(w), 2026)?.champion).toBe(w.nbaYears[0].champion)
  expect(leagueRecords(project(w), 2027)).toBeUndefined()
})
it('지명자 60명의 ID를 원래 클래스에 남겨 여러 시즌 후에도 진출 여부를 추적한다', () => {
  const w = createCareer(defaults, 'cohort')
  while (w.year === 2026) {
    if (w.pending) act(w, { type: 'decide', index: 0 })
    else act(w, { type: 'advance', until: 'season' })
  }
  const ids = w.nbaYears[0].draftIds
  expect(ids).toHaveLength(60)
  expect(new Set(ids).size).toBe(60)
  expect(ids.some((id) => w.teams.BOS.roster.includes(id) || w.teams.MIA.roster.includes(id))).toBe(true)
})
