import { createCareer, defaults, player } from '../src/engine/world'
import { act } from '../src/engine/career'
import { score, avg, round } from '../src/engine/math'
import { teamPayroll } from '../src/engine/market'
import { table } from '../src/engine/schedule'
import { positions } from '../src/types/game'
import { pack, unpack, validateSave } from '../src/services/save'
import { strict as ok } from 'node:assert'
import type { CareerState, Profile } from '../src/types/game'

const runs: { seed: string; p: Profile; track: string }[] = [
  { seed: 'east-26', p: { ...defaults }, track: 'college' },
  {
    seed: 'west-26',
    p: { ...defaults, start: 'youth', age: 12, difficulty: '성장', build: '슈터', experience: '엘리트' },
    track: 'early',
  },
  {
    seed: 'harbor-26',
    p: { ...defaults, start: 'pro', age: 21, build: '수비형', difficulty: '도전', experience: '입문' },
    track: 'abroad',
  },
]
function pickDecision(w: CareerState, track: string) {
  const p = w.pending!
  const selection = (index: number) => act(w, { type: 'decide', index })
  if (p.kind === 'contract' && track === 'abroad' && w.year < 2031 && p.offers) {
    const alt = p.offers.findIndex((o) => w.teams[o.team].league === 'KBL')
    if (alt >= 0) return selection(alt)
  }
  if (p.kind === 'draft')
    return selection(track === 'college' && w.grade < 3 && w.teams[w.team].league === 'NCAA' ? 1 : 0)
  if (p.kind === 'retire') return selection(w.athletes.me.age >= 37 ? 1 : 0)
  if (p.offers?.length) {
    const leagues =
      p.kind === 'college'
        ? ['NCAA', 'EU']
        : track === 'abroad'
          ? ['NBA', 'KBL', 'EU', 'G']
          : ['NBA', 'G', 'NCAA', 'EU']
    for (const league of leagues) {
      const i = p.offers.findIndex((o) => w.teams[o.team].league === league)
      if (i >= 0) return selection(i)
    }
  }
  return selection(0)
}
const count = Number(process.argv[2] ?? 50)
ok(Number.isInteger(count) && count > 0 && count <= 200, '시즌 수는 1~200 사이의 정수')
for (const { seed, p, track } of runs) {
  const w = createCareer(p, seed)
  const start = performance.now()
  const totals = []
  for (let i = 1; i <= count; i++) {
    const year = w.year
    let cmd = 0
    const end = () => w.year === year
    while (end()) {
      ok(++cmd < 100, '결정 무한 반복')
      if (w.pending) pickDecision(w, track)
      else act(w, { type: 'advance', until: 'season' })
    }
    validateSave(w)
    ok.equal(w.honors.length, i)
    const rosters = Object.values(w.teams).flatMap((t) => t.roster)
    ok.equal(new Set(rosters).size, rosters.length)
    ok.equal(rosters.includes('me'), !w.retired)
    ok(w.wallet.cash >= 0 && Number.isFinite(w.wallet.cash))
    ok(w.retired || w.contract.team === w.team)
    const nba = table(w.teams, 'NBA')
    for (const t of nba) {
      ok(t.roster.filter((id) => !w.athletes[id].two).length <= 15)
      ok(t.roster.length >= 12)
      ok(t.roster.filter((id) => w.athletes[id].two).length <= 3)
    }
    const all = nba.flatMap((t) => t.roster.map((id) => w.athletes[id]))
    ok(all.every((a) => Number.isFinite(score(a.r)) && a.age >= 18 && a.age < 46))
    const season = w.history.at(-1)
    if (season?.year === year) ok(season.nbaChampion, '챔피언 누락')
    const record = w.nbaYears[0]
    ok.equal(record.games, 1230)
    ok.equal(new Set(record.draftIds).size, 60)
    ok(record.teams.every((t) => t.wins + t.losses === 82 && t.tax >= 0 && t.payroll >= 0))
    ok(record.awards.finals.team === record.champion)
    const rosterIds = new Set(all.map((a) => a.id))
    const retention = (years: number) => {
      const picks = w.nbaYears[years]?.draftIds
      return picks ? picks.filter((id) => rosterIds.has(id)).length : null
    }
    ok(record.teamPpg > 95 && record.teamPpg < 135)
    ok(record.fieldPct > 38 && record.fieldPct < 55)
    ok(record.threePct > 26 && record.threePct < 45)
    ok(w.nbaYears.length === i)
    ok(!w.loan && !w.guest)
    totals.push({
      year,
      ppg: record.teamPpg,
      fg: record.fieldPct,
      three: record.threePct,
      age: player(w).age,
      level: season?.year === year ? season.league : 'retired',
      ovr: score(player(w).r),
      gp: season?.year === year ? season.stats.gp : 0,
      positions: positions.map((pos) => all.filter((a) => a.pos === pos).length),
      year3: retention(3),
      year5: retention(5),
      year10: retention(10),
      claims: w.claims.length,
      trades: w.pickLog.length,
      taxTeams: record.teams.filter((t) => t.tax > 0).length,
      missed: w.gameLog.filter((g) => g.year === year && !g.line.gp && g.reason.includes('부상')).length,
      players: all.length,
      mean: round(avg(all.map((a) => score(a.r)))),
      avgAge: round(avg(all.map((a) => a.age))),
      youth: all.filter((a) => a.age <= 22).length,
      old: all.filter((a) => a.age >= 34).length,
      payroll: round(avg(nba.map((t) => teamPayroll(w, t.id) / w.cap))),
      injuries: w.health.history.length,
    })
    if ([1, 5, 10, 20, 30, 50, count].includes(i)) {
      const json = JSON.stringify(w)
      const compressed = await pack(w)
      const t0 = performance.now()
      const resume = await unpack(compressed)
      const parseMs = round(performance.now() - t0)
      ok.equal(resume.rev, w.rev)
      ok.equal(JSON.stringify(resume), json)
      console.log(
        JSON.stringify({
          seed,
          i,
          ...totals.at(-1),
          draft: w.drafted,
          raw: Buffer.byteLength(json),
          packed: compressed.byteLength,
          parseMs,
          seconds: round((performance.now() - start) / 1000),
        }),
      )
    }
  }
  const samples = [...totals]
  const range = (a: number[]) => [Math.min(...a), round(avg(a)), Math.max(...a)]
  console.log(
    JSON.stringify({
      seed,
      summary: {
        teamPoints: range(samples.map((t) => t.ppg)),
        fg: range(samples.map((t) => t.fg)),
        three: range(samples.map((t) => t.three)),
        payroll: range(samples.map((t) => t.payroll)),
        taxTeams: range(samples.map((t) => t.taxTeams)),
        rosterSize: range(samples.map((t) => t.players)),
        positionRange: positions.map((_, i) => range(samples.map((t) => t.positions[i]))),
        age: range(samples.map((t) => t.avgAge)),
        missed: totals.reduce((n, t) => n + t.missed, 0),
        settled: w.pickLog.length,
        cohorts: ['year3', 'year5', 'year10'].map((key) => {
          const numbers = samples
            .map((t) => t[key as 'year3' | 'year5' | 'year10'])
            .filter((n): n is number => n !== null)
          return numbers.length ? range(numbers) : null
        }),
      },
      career: samples.map((t) => [t.level, t.ovr, t.gp]),
      max: Math.max(...samples.map((t) => t.mean)),
      min: Math.min(...samples.map((t) => t.mean)),
      honors: w.honors.length,
    }),
  )
}
