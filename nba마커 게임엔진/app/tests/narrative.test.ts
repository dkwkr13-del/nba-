import { it, expect } from 'vitest'
import { summary, interpret, storyRequest, validateNarration } from '../src/narrative/story'
import { createCareer, defaults, project } from '../src/engine/world'
it('1인칭 서사는 공개 기록만 보내고 없는 숫자는 채택하지 않는다', () => {
  const w = project(createCareer(defaults, 'never-publish'))
  const e = {
    id: 32,
    date: '2026-12-05',
    cat: '경기' as const,
    title: '시합',
    body: '나는 10득점을 기록했다.',
  }
  const context = storyRequest(e)
  expect(JSON.stringify(context)).not.toContain('never-publish')
  expect(Object.keys(context)).toEqual(['id', 'date', 'cat', 'title', 'body'])
  expect(validateNarration(e, '나는 41득점을 올렸다.')).toBe(false)
  expect(validateNarration(e, '내 기록은 10득점이었다.')).toBe(true)
  expect(summary(w)).toContain('나')
})
it('모호한 명령은 진행하지 않고 한 가지 선수 행동만 제안한다', () => {
  expect(interpret('다음 경기까지 가자')).toEqual({ type: 'advance', until: 'game' })
  expect(interpret('훈련하거나 경기하자')).toBeUndefined()
  expect(interpret('상대 에이스를 트레이드한다')).toBeUndefined()
  expect(interpret('훈련 계획을 보자')).toEqual({ tab: '훈련' })
})
