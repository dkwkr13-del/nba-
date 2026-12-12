import { strict as assert } from 'node:assert'
import { act } from '../src/engine/career'
import { rng } from '../src/engine/math'
import { entryLeague, initialEnergy, rollProfile, usCities } from '../src/engine/profile'
import { createCareer, validateProfile } from '../src/engine/world'
import { validateSave, pack, unpack } from '../src/services/save'
import type { Profile } from '../src/types/game'
import { clubs } from '../src/data/rules'

const seed = 'user-random-usa'
const random = rng(seed)
const starts: Record<string, number> = {}
const positions: Record<string, number> = {}
const cities = new Set<string>()
const names = new Set<string>()
const rosters = new Set<string>()
const samples: Profile[] = []
const count = 10000
let previous = ''
for (let index = 0; index < count; index++) {
  const p = rollProfile(random, undefined, previous)
  validateProfile(p)
  assert.equal(p.country, '미국')
  assert.notEqual(p.name, previous)
  previous = p.name
  starts[p.start] = (starts[p.start] ?? 0) + 1
  positions[p.pos] = (positions[p.pos] ?? 0) + 1
  cities.add(p.hometown)
  names.add(p.name)
  rosters.add(entryLeague(p) + p.startingTeam)
  if (index < 40) samples.push(p)
}
assert.deepEqual(cities, new Set(usCities))
for (const league of ['U14', 'HS', 'NCAA', 'G'] as const) {
  clubs[league].forEach((_, i) => assert.ok(rosters.has(league + i)))
}

const checked: Record<string, number> = {}
const seasons = 2
for (const [index, p] of samples.entries()) {
  const w = createCareer(p, 'full-reroll-' + index)
  const team = entryLeague(p) + p.startingTeam
  assert.equal(w.team, team)
  assert.equal(w.contract.team, team)
  assert.equal(w.teams[w.team].roster.includes(w.rival), false)
  assert.equal(w.academics, p.academics)
  assert.equal(w.difficulty, p.difficulty)
  assert.ok(p.condition)
  assert.equal(w.energy, initialEnergy[p.condition])
  assert.deepEqual(w.profile, p)
  let commands = 0
  while (w.year < p.year + seasons) {
    assert.ok(++commands < 130, '진행 정체 · ' + p.name)
    if (w.pending) act(w, { type: 'decide', index: 0 })
    else act(w, { type: 'advance', until: 'season' })
    validateSave(w)
  }
  assert.equal(w.nbaYears.length, seasons)
  assert.ok(w.nbaYears.every((y) => y.games === 1230))
  assert.equal(JSON.stringify(await unpack(await pack(w))), JSON.stringify(w))
  checked[p.start] = (checked[p.start] ?? 0) + 1
}
console.log(
  JSON.stringify(
    {
      seed,
      count,
      starts,
      positions,
      cities: cities.size,
      names: names.size,
      rosters: rosters.size,
      savedCareers: samples.length,
      seasons,
      checked,
    },
    null,
    2,
  ),
)
