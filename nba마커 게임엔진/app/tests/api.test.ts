import { it, expect } from 'vitest'
import { composePayload, readPublic, readChoice, configured } from '../server/narrative'
const entry = { id: 1, date: '2026-08-01', cat: '경기', title: '개막전', body: '나는 12점을 올렸다.' }
it('요청 본문은 공개 기록 1건만 허용하고 임의 명령과 숨은 상태를 배제한다', () => {
  expect(readPublic(entry)).toEqual(entry)
  expect(() => readPublic({ ...entry, seed: 'x', world: {} })).toThrow()
  expect(() => readPublic({ ...entry, body: '긴 문장'.repeat(1000) })).toThrow()
  const payload = composePayload(readPublic(entry), 'my-model')
  expect(payload.messages).toHaveLength(2)
  expect(payload.model).toBe('my-model')
  expect(JSON.parse(payload.messages[1].content)).toEqual(entry)
})
it('AI가 만든 숫자와 잘못된 응답은 거절하며 기본값은 비활성이다', () => {
  expect(configured({})).toBe(false)
  expect(() => readChoice(entry, { choices: [] })).toThrow()
  expect(() =>
    readChoice(entry, { choices: [{ message: { content: '나는 22득점 신기록을 세웠다.' } }] }),
  ).toThrow()
  expect(
    readChoice(entry, { choices: [{ message: { content: '나는 12점을 올리고 숨을 골랐다.' } }] }),
  ).toContain('12')
})
