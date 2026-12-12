import { describe, it, expect } from 'vitest'
import {
  createCareer,
  defaults,
  project,
  player,
  gameDate,
  birthdayAge,
  fixturesFor,
  nextFixture,
} from '../src/engine/world'

describe('독립적인 커리어와 리그 생성', () => {
  it('입력한 신체와 나이를 보존하며 2026 GM 로스터를 중복 없이 연결한다', () => {
    const w = createCareer({ ...defaults, name: '유민', height: 179, age: 14 }, 'draft')
    expect(player(w)).toMatchObject({ name: '유민', height: 179 })
    expect(birthdayAge(w)).toBe(14)
    expect(gameDate(w)).toBe('2026-08-01')
    const nba = Object.values(w.teams).filter((t) => t.league === 'NBA')
    expect(nba.length).toBe(30)
    expect(new Set(nba.flatMap((t) => t.roster)).size).toBe(523)
    expect(w.athletes['bos-jayson-tatum'].name).toBe('Jayson Tatum')
    expect(w.teams[w.team].league).toBe('HS')
    expect(nextFixture(w)?.day).toBeGreaterThanOrEqual(0)
  })
  it('공개 뷰에서 미래 능력, 난수, 내부 평가를 감춘다', () => {
    const w = createCareer(defaults, 'secret-test-seed')
    const json = JSON.stringify(project(w))
    for (const key of [
      'secret-test-seed',
      '"potential"',
      '"ceiling"',
      '"growthAge"',
      '"seed"',
      '"targetHeight"',
      '"bias"',
    ])
      expect(json).not.toContain(key)
  })
  it('동일한 입력에서 같은 세계가 생성되고 다른 시드는 별도 세계를 만든다', () => {
    const a = createCareer(defaults, 'a')
    const b = createCareer(defaults, 'a')
    const c = createCareer(defaults, 'b')
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
    expect(player(a)).not.toEqual(player(c))
  })
  it('30개 구단별 82경기, 동서 교차 30경기, 홈 41경기, 같은 날 중복 없음', () => {
    const w = createCareer(defaults, 'schedule')
    for (const t of Object.values(w.teams).filter((t) => t.league === 'NBA')) {
      const list = fixturesFor(w, t.id)
      expect(list).toHaveLength(82)
      expect(new Set(list.map((f) => f.day)).size).toBe(82)
      expect(list.filter((f) => f.home === t.id)).toHaveLength(41)
      expect(list.filter((f) => w.teams[f.home].east !== w.teams[f.away].east)).toHaveLength(30)
    }
  })
  it('잘못된 캐릭터와 날짜를 거절하고 자유 시작을 지원한다', () => {
    expect(() => createCareer({ ...defaults, name: ' ' }, 'a')).toThrow()
    expect(() => createCareer({ ...defaults, height: NaN }, 'a')).toThrow()
    expect(() => createCareer({ ...defaults, birthday: '02-30' }, 'a')).toThrow()
    for (const [age, league] of [
      [12, 'U14'],
      [17, 'HS'],
      [18, 'NCAA'],
      [21, 'G'],
    ] as const) {
      const w = createCareer({ ...defaults, age, start: 'free' }, 'b')
      expect(w.teams[w.team].league).toBe(league)
      expect(birthdayAge(w)).toBe(age)
    }
  })
})
