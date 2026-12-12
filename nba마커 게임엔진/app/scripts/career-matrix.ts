import { strict as assert } from 'node:assert'
import { act } from '../src/engine/career'
import { createCareer, defaults } from '../src/engine/world'
import { canSign } from '../src/engine/market'
import { pick, rng } from '../src/engine/math'
import { validateSave, pack, unpack } from '../src/services/save'
import { builds, positions, drills, type Profile } from '../src/types/game'

// Exercise the same player commands as a browser. No direct state mutations.
const count = Number(process.argv[2] ?? 30),
  seasons = Number(process.argv[3] ?? 4)
assert.ok(Number.isSafeInteger(count) && count > 0 && Number.isSafeInteger(seasons) && seasons > 0)
const decisions: Record<string, number> = {}
const entered = new Set<string>()
const starts = [12, 13, 14, 17, 18, 19, 20, 21, 28, 35]
for (let index = 0; index < count; index++) {
  const seed = 'career-matrix-' + index
  const rand = rng(seed, 'agent')
  const age = starts[index % starts.length]
  const start = age < 14 ? 'youth' : age < 18 ? 'high' : age <= 21 ? 'college' : 'pro'
  const profile: Profile = {
    ...defaults,
    start: index % 3 === 1 ? 'free' : start,
    age,
    year: pick(rand, [2000, 2025, 2026, 2027, 2050]),
    pos: pick(rand, positions),
    build: pick(rand, builds),
    experience: pick(rand, ['입문', '학교 대표', '엘리트'] as const),
    difficulty: pick(rand, ['성장', '도전', '표준'] as const),
  }
  let w = createCareer(profile, seed)
  let commands = 0
  act(w, { type: 'agent', name: pick(rand, ['브리지', '리버스', '에코']) })
  while (w.year < profile.year + seasons) {
    assert.ok(++commands < seasons * 80, '진행 정체 · ' + seed)
    entered.add(w.teams[w.team].league)
    const p = w.pending
    if (p) {
      decisions[p.kind] = (decisions[p.kind] ?? 0) + 1
      assert.ok(p.options.length)
      assert.ok(!p.offers || p.offers.every((o) => canSign(w, o)), seed + ' · 서명 불가 ' + JSON.stringify(p))
      const index = Math.floor(rand() * p.options.length)
      const o = p.offers?.[index]
      if (o && ['일반', '해외', '연장'].includes(o.kind) && rand() < 0.55)
        act(w, { type: 'negotiate', index })
      act(w, { type: 'decide', index })
    } else {
      if (!w.retired && w.day === 0)
        act(w, {
          type: 'plan',
          plan: Array.from({ length: 7 }, () => pick(rand, drills)),
          intensity: pick(rand, [1, 2, 3]),
        })
      const year = w.year
      act(w, { type: 'advance', until: 'season' })
      if (w.year !== year) {
        assert.equal(w.nbaYears.length, w.year - profile.year)
        assert.equal(w.nbaYears[0].games, 1230)
        assert.ok(w.retired || w.contract.team === w.team)
      }
    }
    validateSave(w)
  }
  const restored = await unpack(await pack(w))
  assert.equal(JSON.stringify(restored), JSON.stringify(w))
  console.log(
    JSON.stringify({ seed, age, start: profile.start, year: profile.year, retired: w.retired, commands }),
  )
}
console.log(
  JSON.stringify({ count, seasons, worldSeasons: count * seasons, decisions, entered: [...entered] }),
)
