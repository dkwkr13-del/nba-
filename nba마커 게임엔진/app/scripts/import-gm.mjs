// Usage: node scripts/import-gm.mjs /path/to/nba-gm-/data/leagueData.json [target]
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'
const source = 'ea71ee066fdd3ab377b36aebdff812618e1f1650'
const [path, out = 'src/data/league.json'] = process.argv.slice(2)
if (!path) throw Error('2026–27 GM 프로젝트의 data/leagueData.json 경로를 지정하세요.')
const raw = await readFile(path)
const sha = createHash('sha256').update(raw).digest('hex')
assert.equal(
  sha,
  '49e94d07a74151296a629da4bf086b25a4f6e554be326f65286a2c21b7f2addb',
  '원본이 변경됐습니다. 시즌과 스키마, 선수별 결손을 확인하세요.',
)
const data = JSON.parse(raw)
const roster = data.teams.flatMap((t) => t.players)
const people = [...roster, ...data.freeAgents, ...data.draft2027]
assert.equal(data.meta.season, '2026-27')
assert.equal(new Set(data.teams.map((t) => t.id)).size, 30)
assert.equal(new Set(people.map((p) => p.id)).size, people.length)
assert.deepEqual([roster.length, data.freeAgents.length, data.draft2027.length], [523, 43, 101])
function person(p, prospect = false) {
  const { id, name, age } = p
  const ratings = ['off', 'def', 'sht', 'ply', 'ath', 'iq'].map((k) => p.ratings[k])
  const pos = p.pos.split('/')[0]
  assert.ok(id && name && ['PG', 'SG', 'SF', 'PF', 'C'].includes(pos))
  assert.ok(Number.isInteger(age) && ratings.every((n) => Number.isFinite(n) && n >= 0 && n <= 100))
  const pay = prospect ? 0 : (p.salary ?? p.askingSalary)
  assert.ok(Number.isInteger(pay) && pay >= 0)
  return {
    id,
    name,
    pos,
    age,
    pay,
    deal: p.contract ?? '',
    two: !!p.isTwoWay,
    ratings,
    ...(prospect ? { potential: p.potential } : {}),
  }
}
const teams = data.teams.map((t) => ({
  id: t.id,
  name: t.name,
  east: t.conference === 'East',
  color: t.colors.primary,
  coach: t.coach.name,
  style: t.coach.archetype,
  front: { finance: t.gm.financeStyle, dead: t.deadCap, hard: t.hardCap },
  roster: t.players.map((p) => person(p)),
}))
const result = {
  season: data.meta.season,
  source,
  cba: data.cba,
  teams,
  free: data.freeAgents.map((p) => person(p)),
  draft: data.draft2027.map((p) => person(p, true)),
  rookies: roster.filter((p) => p.draft?.startsWith('2026')).map((p) => p.id),
  availability: roster
    .filter((p) => p.injury?.gamesOut > 0)
    .map((p) => ({ id: p.id, games: p.injury.gamesOut })),
}
await writeFile(out, JSON.stringify(result) + '\n')
console.log('GM 2026–27 · 30팀 · 선수 523명 · FA 43명 · 후보 101명 · ' + source)
