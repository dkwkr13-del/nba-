import { strict as assert } from 'node:assert'
import { createCareer, defaults, player, yearDays } from '../src/engine/world'
import { domainMean, domains, measure } from '../src/engine/progress'
import { practice, developAfterGame } from '../src/engine/growth'
import { avg, round, rng } from '../src/engine/math'
import { skillKeys, translate } from '../src/engine/players'
import { samplePotential, validTalent, createTalent } from '../src/engine/talent'
import type { Drill } from '../src/types/game'

const rand = rng('talent-prior')
const values = Array.from({ length: 10000 }, () => samplePotential(43, '학교 대표', rand()))
const prior = {
  seed: 'talent-prior',
  current: 43,
  experience: '학교 대표',
  count: values.length,
  mean: round(avg(values)),
  min: Math.min(...values),
  max: Math.max(...values),
  lowerBounds: Array.from({ length: 8 }, (_, i) => 60 + 5 * i),
  histogram: Array.from(
    { length: 8 },
    (_, i) => values.filter((n) => n >= 60 + 5 * i && n < 65 + 5 * i).length,
  ),
}
assert.equal(
  prior.histogram.reduce((a, b) => a + b, 0),
  prior.count,
)
const probe = createCareer(defaults, 'compare-growth')
const softCap = [60, 72, 80, 85, 93, 99].map((value) => {
  const w = structuredClone(probe)
  player(w).potential = 72
  w.talent.softCaps.three = 72
  w.skills.three = value
  player(w).r = translate(w.skills)
  practice(w, '슈팅')
  const after = w.skills.three
  developAfterGame(w, { '풀업 3점': 9 }, 960)
  const game = w.skills.three
  assert.ok(value <= after && after <= game && game <= 99)
  return { value, after, game }
})
for (let i = 1; i < softCap.length; i++) {
  const a = softCap[i - 1],
    b = softCap[i]
  assert.ok(a.after - a.value > b.after - b.value)
  assert.ok(a.game - a.after > b.game - b.after)
}
const ages = [12, 15, 18, 21, 24, 27, 30, 33, 36, 39]
const trials = 32
const weekly: Drill[] = ['슈팅', '수비', '웨이트', '패스', '돌파', '전술 영상', '회복']
const samples = ages.map(() => domains.map(() => [] as number[]))
// Controlled practice-only experiment, not a playable save. All variants share
// the same calendar, skills, potential, training, daily noise and hidden draws.
// Only the birth year varies within a trial, even for ages above the start limit.
for (let i = 0; i < trials; i++) {
  const base = createCareer({ ...defaults, birthday: '08-01' }, 'age-curve-' + i)
  for (const key of skillKeys) base.skills[key] = 60
  const a = player(base)
  a.r = translate(base.skills)
  a.potential = 82
  base.targetHeight = a.height
  base.talent = createTalent(base.seed, base.year, 0, a.potential, base.skills)
  assert.ok(validTalent(base.talent))
  const start = measure(base)
  for (const [index, age] of ages.entries()) {
    const w = structuredClone(base)
    w.birthYear = w.year - age
    for (let d = 0; d < yearDays(w.year); d++) {
      w.day = d
      practice(w, weekly[d % 7])
    }
    assert.ok(skillKeys.every((k) => w.skills[k] >= 5 && w.skills[k] <= 99))
    const end = measure(w)
    for (const [j, domain] of domains.entries())
      samples[index][j].push(domainMean(end, domain) - domainMean(start, domain))
  }
}
const annual = ages.map((age, i) => ({
  age,
  changes: Object.fromEntries(domains.map((domain, j) => [domain, round(avg(samples[i][j]))])),
}))
assert.ok(annual[1].changes.burst > annual[8].changes.burst)
assert.ok(annual[8].changes.burst < 0 && annual[8].changes.reading > 0)
console.log(
  JSON.stringify(
    { prior, softCap, control: { trials, weekly, initial: 60, prior: 82, year: 2026 }, annual },
    null,
    2,
  ),
)
