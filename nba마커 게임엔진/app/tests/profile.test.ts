import { describe, it, expect } from 'vitest'
import { positions, builds, type Profile } from '../src/types/game'
import { clubs, defaults } from '../src/data/rules'
import { rng } from '../src/engine/math'
import { createCareer, validateProfile, birthdayAge } from '../src/engine/world'
import { validateSave } from '../src/services/save'
import { rollProfile, entryLeague, startRanges, randomBody, usCities } from '../src/engine/profile'

describe('미국 선수 올랜덤 프로필', () => {
  it('국적 외의 모든 프로필 항목을 새로 뽑고 실제로 시작 가능한 선수를 만든다', () => {
    const r = rng('usa-variety')
    let prior = ''
    const seen = new Map<string, Set<unknown>>()
    for (let i = 0; i < 2500; i++) {
      const p = rollProfile(r, undefined, prior)
      validateProfile(p)
      expect(p.name).not.toBe(prior)
      expect(p.name).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+$/)
      expect(p.country).toBe('미국')
      expect(usCities).toContain(p.hometown)
      expect(p.startingTeam).toBeGreaterThanOrEqual(0)
      expect(p.startingTeam).toBeLessThan(clubs[entryLeague(p)].length)
      expect(p.height).toBeGreaterThanOrEqual(148)
      expect(p.height).toBeLessThanOrEqual(222)
      expect(p.wingspan - p.height).toBeGreaterThanOrEqual(-2)
      expect(p.wingspan - p.height).toBeLessThanOrEqual(18)
      const bmi = p.weight / (p.height / 100) ** 2
      expect(bmi).toBeGreaterThan(15)
      expect(bmi).toBeLessThan(31)
      prior = p.name
      for (const [k, v] of Object.entries(p)) {
        if (!seen.has(k)) seen.set(k, new Set())
        seen.get(k)!.add(v)
      }
    }
    for (const k of [...Object.keys(defaults), 'startingTeam', 'academics', 'condition', 'motivation'])
      if (k !== 'country') expect(seen.get(k)!.size, k).toBeGreaterThan(1)
    expect(seen.get('name')!.size).toBeGreaterThan(1500)
    expect(seen.get('pos')!.size).toBe(positions.length)
    expect(seen.get('build')!.size).toBe(builds.length)
    expect(seen.get('year')!.size).toBe(51)
    expect(seen.get('age')!.size).toBe(24)
    expect(seen.get('number')!.size).toBe(100)
    expect(seen.get('difficulty')).toEqual(new Set(['도전', '성장', '표준']))
    expect(seen.get('start')).toEqual(new Set(['youth', 'high', 'college', 'pro']))
    expect(defaults.name).toBe('한지우')
  })
  it('나이와 포지션에 맞는 체격을 만들고 범위의 양끝과 같은 이름 연속 생성도 처리한다', () => {
    const sample = (pos: Profile['pos'], age: number) => randomBody(pos, age, rng('frame'))
    expect(sample('C', 20).height).toBeGreaterThan(sample('PG', 20).height + 15)
    expect(sample('PG', 14).height).toBeLessThan(sample('PG', 20).height)
    for (const n of [0, 0.99999999]) {
      const p = rollProfile(() => n)
      validateProfile(p)
      expect(rollProfile(() => n, undefined, p.name).name).not.toBe(p.name)
      expect(p.number).toBe(n ? 99 : 0)
      expect(p.year).toBe(n ? 2050 : 2000)
    }
    expect(rollProfile(rng('replay'))).toEqual(rollProfile(rng('replay')))
  })
  it('다음 세대는 세계의 연도를 지키고 나머지 선수 조건은 계속 달라진다', () => {
    const r = rng('next-gen')
    const names = new Set<string>()
    for (let i = 0; i < 100; i++) {
      const p = rollProfile(r, 2077)
      expect(p.year).toBe(2077)
      expect(p.country).toBe('미국')
      validateProfile(p, true)
      names.add(p.name)
    }
    expect(names.size).toBeGreaterThan(90)
  })
  it('소속·학업·몸 상태·계기가 실제 커리어에 반영되고 다른 팀에서 라이벌을 찾는다', () => {
    for (const [start, age] of [
      ['youth', 13],
      ['high', 17],
      ['college', 20],
      ['pro', 21],
      ['free', 22],
    ] as const) {
      const profile = {
        ...rollProfile(rng('enter', age)),
        start,
        age,
        birthday: '03-12',
        startingTeam: start === 'college' ? 14 : 1,
        academics: 68,
        condition: '가벼운 피로' as const,
      }
      const w = createCareer(profile, 'roster-' + age)
      expect(w.team).toBe(entryLeague(profile) + profile.startingTeam)
      expect(w.contract.team).toBe(w.team)
      expect(w.teams[w.team].roster).toContain('me')
      expect(w.teams[w.team].roster).not.toContain(w.rival)
      expect(w.academics).toBe(68)
      expect(w.energy).toBeLessThan(94)
      expect(w.journal[0].body).toContain(profile.motivation!)
      expect(w.athletes.me.name).toBe(profile.name)
      expect(birthdayAge(w)).toBe(age)
      validateSave(w)
    }
  })
  it('자유 설정과 기존 세이브의 범위는 유지하고 유효하지 않은 추가 값은 거부한다', () => {
    const w = createCareer(defaults, 'original')
    expect(w.team).toBe('HS0')
    expect(w.academics).toBe(75)
    expect(w.energy).toBe(94)
    validateSave(w)
    for (const bad of [
      { startingTeam: 16 },
      { startingTeam: -1 },
      { startingTeam: 0.5 },
      { academics: 101 },
      { academics: -2 },
      { condition: 'unknown' },
      { motivation: 'unknown' },
    ]) {
      expect(() => validateProfile({ ...defaults, ...bad } as Profile)).toThrow()
    }
    for (const age of startRanges.free) validateProfile({ ...defaults, start: 'free', age })
  })
})
