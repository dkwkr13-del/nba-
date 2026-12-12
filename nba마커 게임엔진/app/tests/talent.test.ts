import 'fake-indexeddb/auto'
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { createCareer, defaults, player, project } from '../src/engine/world'
import { practice, developAfterGame } from '../src/engine/growth'
import { createTalent, samplePotential, validTalent } from '../src/engine/talent'
import { skillKeys } from '../src/engine/players'
import { rng, avg } from '../src/engine/math'
import { exportSave, importSave, loadSlot, pack, unpack, validateSave } from '../src/services/save'
import { publicRecord } from '../src/engine/records'
import { nextCareer } from '../src/engine/legacy'
import { act } from '../src/engine/career'

describe('비공개 재능과 스킬별 성장 여지', () => {
  it('잠재력이 중앙에 모이고 양끝은 드물며 현재 기량 근처에 표본을 몰아넣지 않는다', () => {
    const r = rng('talent-prior')
    const values = Array.from({ length: 10000 }, () => samplePotential(43, '학교 대표', r()))
    expect(Math.min(...values)).toBeGreaterThanOrEqual(60)
    expect(Math.max(...values)).toBeLessThanOrEqual(99)
    expect(avg(values)).toBeGreaterThan(78)
    expect(avg(values)).toBeLessThan(82)
    expect(values.filter((n) => n >= 75 && n < 85).length).toBeGreaterThan(4000)
    expect(values.filter((n) => n >= 95).length).toBeLessThan(400)
    expect(values.some((n) => n >= 95)).toBe(true)
    expect(values.some((n) => n < 65)).toBe(true)
    const high = Array.from({ length: 1000 }, () => samplePotential(86, '엘리트', r()))
    expect(Math.min(...high)).toBeGreaterThanOrEqual(88)
    expect(high.filter((n) => n === 88).length).toBeLessThan(20)
    expect(samplePotential(98, '입문', 0)).toBe(99)
  })
  it('동일 시드·세대는 같은 재능을 받고 다음 세대는 다시 뽑는다', () => {
    const w = createCareer(defaults, 'one-world')
    const initial = w.measurements[0].skills
    const expected = createTalent(w.seed, w.profile.year, 0, player(w).potential, initial)
    expect(w.talent).toEqual(expected)
    expect(validTalent(w.talent)).toBe(true)
    expect(Object.keys(w.talent.softCaps)).toHaveLength(skillKeys.length)
    expect(new Set(Object.values(w.talent.softCaps)).size).toBeGreaterThan(20)
    expect(createCareer({ ...defaults, name: '다른 이름', family: '여유' }, w.seed).talent).toEqual(expected)
    expect(createCareer(defaults, 'next-world').talent).not.toEqual(expected)
    act(w, { type: 'retire' })
    act(w, { type: 'decide', index: 1 })
    const child = nextCareer(w, defaults)
    expect(child.talent).not.toEqual(expected)
    expect(child.talent).toEqual(
      createTalent(child.seed, child.profile.year, 1, player(child).potential, child.measurements[0].skills),
    )
    expect(w.talent).toEqual(expected)
  })
  it('재능과 스킬별 캡은 플레이 화면과 공개 기록에 나타나지 않는다', () => {
    const w = createCareer(defaults, 'hidden-talent-test')
    const v = project(w)
    for (const data of [v, publicRecord(v)]) {
      const json = JSON.stringify(data)
      for (const key of [
        'talent',
        'potential',
        'peak',
        'growthAge',
        'targetHeight',
        ...Object.keys(w.talent),
      ])
        expect(json).not.toContain('"' + key + '"')
    }
    w.talent.softCaps.three = 55
    w.talent.learningRate = 1.1
    expect(project(w)).toEqual(v)
  })
  it('저장·복원 후 훈련과 경기 성장이 동일하고 손상된 숨은 값은 거부한다', async () => {
    const w = createCareer(defaults, 'resume-talent')
    practice(w, '수비')
    const copy = await unpack(await pack(w))
    for (const s of [w, copy]) {
      s.day++
      practice(s, '슈팅')
      developAfterGame(s, { '풀업 3점': 6, 패스: 3 }, 900)
    }
    expect(copy.talent).toEqual(w.talent)
    expect(copy.skills).toEqual(w.skills)
    const saved = structuredClone(w.talent)
    for (const bad of [
      null,
      undefined,
      { ...saved, recoveryRate: NaN },
      { ...saved, learningRate: 10 },
      { ...saved, softCaps: {} },
      { ...saved, softCaps: { ...saved.softCaps, three: 110 } },
    ]) {
      w.talent = bad as typeof saved
      expect(() => validateSave(w)).toThrow()
    }
  })
  it('580 세이브의 체크섬·기존 기량·잠재력을 보존하며 다른 시점에도 같은 캡을 부여한다', async () => {
    const w = createCareer(defaults, 'legacy-580')
    const old = () => {
      const { talent, ...state } = w
      void talent
      state.version = 580
      const checksum = 'sha256:' + createHash('sha256').update(JSON.stringify(state)).digest('hex')
      return JSON.stringify({ state, checksum })
    }
    const raw = old()
    const a = await loadSlot(await importSave(raw))
    expect(a.version).toBe(581)
    expect(a.skills).toEqual(w.skills)
    expect(player(a)).toEqual(player(w))
    expect(a.talent).toEqual(w.talent)
    act(w, { type: 'advance', until: 'week' })
    const id = await importSave(old())
    const b = await loadSlot(id)
    expect(b.talent).toEqual(a.talent)
    expect(b.skills).toEqual(w.skills)
    expect(b.journal).toEqual(w.journal)
    expect(JSON.parse(await exportSave(id)).state.talent).toEqual(a.talent)
    await expect(importSave(raw.replace('한지우', '오류'))).rejects.toThrow('무결성')
  })
})
