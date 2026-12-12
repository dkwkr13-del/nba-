import { describe, it, expect } from 'vitest'
import { createCareer, defaults, player } from '../src/engine/world'
import {
  schoolOffers,
  freeOffers,
  ask,
  agree,
  requestTrade,
  tryTrade,
  draft,
  installNextSeason,
  changeTeam,
  settleRoster,
  capRoom,
  beginGuest,
  endGuest,
  teamPayroll,
  canSign,
} from '../src/engine/market'
import { score } from '../src/engine/math'
import type { Offer } from '../src/types/game'

const senior = { ...defaults, age: 17 }
const pro = { ...defaults, age: 22, start: 'pro' as const }
describe('선수의 소속과 계약', () => {
  it('학교의 관심과 내 학업에 따라 장학금과 다른 경로가 열리고 선택은 다음 시즌에 적용된다', () => {
    const w = createCareer(senior, 'school')
    w.exposure = 90
    const offers = schoolOffers(w)
    expect(offers.some((o) => w.teams[o.team].league === 'NCAA')).toBe(true)
    const o = offers.find((o) => o.kind === '장학금')!
    w.pending = { kind: 'college', title: '', body: '', options: [], offers }
    agree(w, offers.indexOf(o))
    expect(w.nextContract?.team).toBe(o.team)
    expect(w.team).toBe('HS0')
    installNextSeason(w)
    expect(w.team).toBe(o.team)
    expect(w.teams.HS0.roster).not.toContain('me')
    expect(w.grade).toBe(1)
    expect(w.year).toBe(2027)
    expect(w.pending).toBeUndefined()
    w.academics = 12
    expect(schoolOffers(w).every((o) => o.kind !== '장학금')).toBe(true)
  })
  it('강한 후보와 미지명 선수에게 다른 경로를 준다', () => {
    const a = createCareer(pro, 'prospect'),
      b = createCareer(pro, 'prospect')
    for (const w of [a, b]) {
      w.declared = true
      w.day = 327
    }
    for (const k of Object.keys(player(a).r) as (keyof ReturnType<typeof player>['r'])[]) player(a).r[k] = 95
    for (const k of Object.keys(player(b).r) as (keyof ReturnType<typeof player>['r'])[]) player(b).r[k] = 40
    a.exposure = 100
    b.exposure = 0
    draft(a)
    draft(b)
    expect(a.drafted).toContain('순위')
    expect(b.drafted).toContain('미지명')
    expect(a.draftBoard).toHaveLength(60)
    expect(new Set(a.draftBoard).size).toBe(60)
    expect(freeOffers(a).some((o) => o.kind === '신인')).toBe(true)
    expect(freeOffers(b).some((o) => o.kind === '해외')).toBe(true)
    expect(freeOffers(b).some((o) => o.kind === 'G리그')).toBe(true)
  })
  it('비현실적인 샐러리캡 초과 계약을 막고 에이전트 협상은 제안당 한 번만 허용한다', () => {
    const w = createCareer(pro, 'cap')
    expect(capRoom(w, 'BOS')).toBe(0)
    const o: Offer = {
      kind: '일반',
      team: 'BOS',
      pay: 57e6,
      years: 3,
      role: '선발',
      option: '선수',
      note: '',
    }
    expect(canSign(w, o)).toBe(false)
    w.pending = { kind: 'contract', title: '', body: '', options: [], offers: [o] }
    expect(() => agree(w, 0)).toThrow()
    w.agent = '에이전트'
    w.pending.offers = freeOffers(w)
    const i = w.pending.offers.findIndex((o) => o.kind === '해외')
    ask(w, i)
    expect(w.pending.offers[i].asked).toBe(true)
    expect(() => ask(w, i)).toThrow()
  })
  it('임시 대표팀에 합류해도 팀이 중복 등록되지 않고 원소속으로 복귀한다', () => {
    const w = createCareer(pro, 'guest')
    beginGuest(w, 'INT0')
    expect(w.team).toBe('INT0')
    expect(w.teams.G0.roster).not.toContain('me')
    endGuest(w)
    expect(w.team).toBe('G0')
    expect(w.contract.team).toBe('G0')
  })
  it('선수의 트레이드 요청은 단장 결정 전에 팀을 바꾸지 않는다', () => {
    const w = createCareer(pro, 'trade')
    expect(() => requestTrade(w, 'LAL')).toThrow()
    changeTeam(w, 'BOS')
    w.contract = {
      team: 'BOS',
      kind: '일반',
      start: w.year - 1,
      until: w.year + 2,
      pay: 5500000,
      role: '로테이션',
      option: '없음',
    }
    player(w).pay = w.contract.pay
    requestTrade(w, 'LAL')
    expect(w.team).toBe('BOS')
    expect(w.preferredTeam).toBe('LAL')
    tryTrade(w)
    expect(Object.values(w.teams).filter((t) => t.roster.includes('me'))).toHaveLength(1)
    expect(w.contract.team).toBe(w.team)
  })
  it('세대교체를 거쳐도 각 구단의 인원, 선수 소속, 급여가 유효하다', () => {
    const w = createCareer(defaults, 'roll')
    w.day = 327
    draft(w)
    installNextSeason(w)
    settleRoster(w)
    const all = Object.values(w.teams).flatMap((t) => t.roster)
    expect(new Set(all).size).toBe(all.length)
    for (const team of Object.values(w.teams)) {
      expect(team.roster.length).toBeGreaterThanOrEqual(10)
      if (team.league === 'NBA') {
        expect(team.roster.filter((id) => !w.athletes[id].two).length).toBeLessThanOrEqual(15)
        expect(team.roster.filter((id) => w.athletes[id].two).length).toBeLessThanOrEqual(3)
        expect(teamPayroll(w, team.id)).toBeGreaterThan(0)
        expect(team.roster.every((id) => Number.isFinite(score(w.athletes[id].r)))).toBe(true)
      }
    }
  })
})
it('내 드래프트 평가는 숨은 잠재력 대신 출전 표본과 과거 측정 기록에 반응한다', async () => {
  const { draftGrade } = await import('../src/engine/market')
  const w = createCareer({ ...pro, age: 19 }, 'observe')
  w.day = 280
  w.season.gp = 24
  player(w).potential = 70
  const first = draftGrade(w)
  player(w).potential = 96
  w.talent.softCaps.three = 92
  expect(draftGrade(w)).toBe(first)
  w.measurements[0].overall -= 5
  expect(draftGrade(w)).toBeGreaterThan(first)
})
it('노출도와 워크아웃만으로 평균 수준의 후보가 최상위 기량을 뛰어넘지 않는다', async () => {
  const { draftGrade } = await import('../src/engine/market')
  const w = createCareer({ ...pro, age: 19 }, 'board')
  const a = player(w)
  for (const k of Object.keys(a.r) as (keyof typeof a.r)[]) a.r[k] = 70
  w.exposure = 100
  w.draftBoost = 6
  a.potential = 86
  w.season.gp = 30
  w.season.pts = 375
  expect(draftGrade(w)).toBeLessThan(79)
  const prior = draftGrade(w)
  w.season.pts += 140
  expect(draftGrade(w)).toBeGreaterThan(prior)
})
it('비슷한 기량의 후보를 구단별 포지션 수요와 전술 적합도로 구분한다', async () => {
  const { clubGrade } = await import('../src/engine/market')
  const w = createCareer(pro, 'club')
  const t = w.teams.BOS
  for (const k of t.roster) w.athletes[k].pos = 'PG'
  const a = player(w)
  a.pos = 'C'
  const need = clubGrade(w, t, a, 72)
  a.pos = 'PG'
  expect(clubGrade(w, t, a, 72)).toBeLessThan(need)
})
