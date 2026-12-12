import { it, expect } from 'vitest'
import { createCareer, defaults, project } from '../src/engine/world'
import { canPromise, promisePick, settlePicks, salaryReport, taxBill } from '../src/engine/office'
import { gmIDs } from '../src/engine/players'
import { draft, teamPayroll } from '../src/engine/market'
import { validateSave } from '../src/services/save'

const claim = { owner: 'BOS', to: 'BKN', year: 2027, round: 1 as const, protect: 4 as const, swap: false }
it('중복 양도와 보호 이월, 연속 연도 1라운드 공백을 거래 체결 전에 막는다', () => {
  const w = createCareer(defaults, 'office')
  expect(canPromise(w, claim)).toBe(true)
  promisePick(w, claim)
  const before = JSON.stringify(w.claims)
  expect(() => promisePick(w, { ...claim, to: 'NYK' })).toThrow()
  expect(canPromise(w, { ...claim, year: 2028 })).toBe(false)
  expect(canPromise(w, { ...claim, year: 2029 })).toBe(false)
  expect(canPromise(w, { ...claim, year: 2030 })).toBe(true)
  expect(JSON.stringify(w.claims)).toBe(before)
  expect(() => validateSave({ ...w, claims: [claim, claim] })).toThrow()
  const first = settlePicks(w, [...gmIDs, ...gmIDs])
  expect(first[0]).toBe('BOS')
  expect(w.claims).toEqual([{ ...claim, year: 2028, protect: 0 }])
  w.year++
  const second = settlePicks(w, [...gmIDs, ...gmIDs])
  expect(second[0]).toBe('BKN')
  expect(w.claims).toHaveLength(0)
})
it('스왑은 유리할 때만 두 순번을 맞바꾸고 2라운드 양도는 1라운드 순서를 바꾸지 않는다', () => {
  const w = createCareer(defaults, 'swap')
  promisePick(w, { ...claim, protect: 0, swap: true })
  promisePick(w, { ...claim, to: 'LAL', round: 2, protect: 0 })
  const order = settlePicks(w, [...gmIDs, ...gmIDs])
  expect(order).toHaveLength(60)
  expect(order.slice(0, 2)).toEqual(['BKN', 'BOS'])
  expect(order[30]).toBe('LAL')
  expect(w.claims).toHaveLength(0)
})
it('실제 드래프트에 소유 구단 변경을 반영하고 한 권리를 한 번만 쓴다', () => {
  const w = createCareer(defaults, 'order')
  w.day = 110
  promisePick(w, { ...claim, protect: 0 })
  w.day = 327
  draft(w)
  const first = w.draftHistory.slice(-30)
  expect(first.filter((line) => line.includes(' · BOS · '))).toHaveLength(0)
  expect(first.filter((line) => line.includes(' · BKN · '))).toHaveLength(2)
  expect(w.claims).toHaveLength(0)
  expect(w.pickLog).toHaveLength(1)
})
it('캡·고정 비용·사치세와 구단별 지출 상한을 구분하고 공개 보고서와 대조한다', () => {
  const w = createCareer(defaults, 'salary')
  const team = w.teams.CLE
  const payable = team.roster.filter((id) => !w.athletes[id].two).reduce((s, id) => s + w.athletes[id].pay, 0)
  expect(teamPayroll(w, 'CLE')).toBe(payable + 1820000)
  const report = salaryReport(w, 'CLE')
  expect(report).toEqual(salaryReport(project(w), 'CLE'))
  expect(report.payroll).toBe(teamPayroll(w, 'CLE'))
  expect(report.apron2).toBeGreaterThan(report.apron1)
  expect(salaryReport(w, 'BOS').budget).toBeGreaterThan(salaryReport(w, 'BKN').budget)
  expect(taxBill(0, false)).toBe(0)
  expect(taxBill(10000000, false)).toBeGreaterThan(10000000)
  expect(taxBill(10000000, true)).toBeGreaterThan(taxBill(10000000, false))
})
