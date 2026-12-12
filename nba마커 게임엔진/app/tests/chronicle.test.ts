import { it, expect } from 'vitest'
import { createCareer, defaults } from '../src/engine/world'
import { stats } from '../src/engine/math'
import { coachMeeting, recordGoals, mediaQuestion, headline, careerMilestones } from '../src/engine/chronicle'
import { act } from '../src/engine/career'
import { installNextSeason } from '../src/engine/market'

it('감독과 정한 목표는 결장 및 짧은 복귀전에서 소진되지 않고 같은 경기에서 보상이 반복되지 않는다', () => {
  const w = createCareer(defaults, 'promise')
  coachMeeting(w)
  expect(w.pending?.kind).toBe('challenge')
  act(w, { type: 'decide', index: 0 })
  const base = w.trust
  recordGoals(w, stats(), 'a')
  recordGoals(w, { ...stats(), gp: 1, sec: 75 }, 'b')
  expect(w.goal?.games).toBe(0)
  const line = { ...stats(), gp: 1, sec: 680, ast: 4 }
  recordGoals(w, line, 'c')
  const hits = w.goal?.progress
  recordGoals(w, line, 'c')
  expect(w.goal?.progress).toBe(hits)
  recordGoals(w, line, 'd')
  recordGoals(w, line, 'e')
  expect(w.trust).toBeGreaterThan(base)
  expect(w.goal?.result).toBe('달성')
  const after = w.trust
  recordGoals(w, line, 'f')
  expect(w.trust).toBe(after)
})
it('선수의 기록과 역할에 따라 다른 인터뷰를 고르고, 사건이 없으면 중단하지 않는다', () => {
  const w = createCareer(defaults, 'press')
  expect(mediaQuestion(w)).toBeUndefined()
  w.season.gp = 8
  w.season.gs = 8
  w.season.pts = 184
  const attack = mediaQuestion(w)!
  expect(attack.body).toContain('23')
  w.season.pts = 29
  w.season.gs = 0
  expect(mediaQuestion(w)?.body).not.toBe(attack.body)
  w.season.pts = 184
  w.season.gs = 8
  w.topics = [attack.title]
  expect(mediaQuestion(w)?.title).not.toBe(attack.title)
})
it('선수의 통산 이정표는 한 번만 발생하고 개인 기사에 실제 선택과 기록이 남는다', () => {
  const w = createCareer(defaults, 'story')
  const line = { ...stats(), gp: 1, pts: 17, ast: 8, sec: 720 }
  w.career.pts = 1005
  careerMilestones(w, line)
  const len = w.journal.length
  careerMilestones(w, line)
  expect(w.journal.length).toBe(len)
  expect(w.journal.find((e) => e.title.includes('1,000'))).toBeDefined()
  headline(w, '지역지', '내 역할', line)
  expect(w.press[0].body).toContain('17')
  expect(w.press[0].body).toContain('8')
})
it('고교 라이벌의 졸업과 진학은 이름과 과거 관계를 보존한다', () => {
  const w = createCareer({ ...defaults, age: 17 }, 'class')
  const id = w.rival,
    a = w.athletes[id]
  a.age = 17
  installNextSeason(w)
  expect(w.athletes[id]?.name).toBe(a.name)
  expect(Object.values(w.teams).find((t) => t.roster.includes(id))?.league).toBe('NCAA')
  expect(w.contacts.find((c) => c.id === id)?.memory.length).toBeGreaterThan(0)
})
