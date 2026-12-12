import { avg, clamp, pick, range, rng, round, score, stats, type Random } from './math'
import { attacks, colors, rules, schemes, skills, clubs, levels } from '../data/rules'
import {
  builds,
  positions,
  type Athlete,
  type Build,
  type CareerState,
  type League,
  type Position,
  type Profile,
  type Ratings,
  type Skill,
  type Team,
} from '../types/game'
import data from '../data/league.json' with { type: 'json' }

const first =
  'Miles Evan Isaac Blake Jalen Isaiah Luke Tyrese Luca Owen Kenny Malik Sam Nate Jay Luis Daniel Logan Wade Elijah Eli Jordan Diego Avery Mason Hugo Jonas Noah Will Marcus Jamal Victor Liam Deon Quincy Aaron Cole Ben Zion'.split(
    ' ',
  )
const last =
  'Mills Sutton Flores Barnes Walker Reed Carson Kelly Hill Brooks Warren Woods Green Dunn Grant Price Moore Austin Ellis Tucker Murray Fields Brown Carter Thomas Davis Taylor King Jones Lewis Clark Burke Gibson Moreno Wilson Young White Porter Scott Boyd Edwards Foster Hall Day West Hart Perry Page Dawson Murphy Stewart Banks Dorsey'.split(
    ' ',
  )
const surname = [...'김박이전윤권임안유조오정홍서이강최한']
const given =
  '지훈 민수 도윤 시우 현준 준호 정우 은성 준서 윤재 정빈 재호 태현 수혁 동현 지한 성준 승호 민재 유찬 도현 주원 민규 서진 지성 세준 태호 지환'.split(
    ' ',
  )
export function nameFor(r: Random, lg: League, id = '') {
  if (lg === 'KBL' || id === 'INT0') return pick(r, surname) + pick(r, given)
  if (lg === 'B' || id === 'INT2')
    return (
      pick(r, ['다나카', '사토', '와타나베', '기무라', '고바야시', '가토', '야마다', '마에다', '다카하시']) +
      ' ' +
      pick(r, [
        '유키',
        '렌',
        '쇼',
        '하루',
        '아키라',
        '유타',
        '신',
        '하야토',
        '루이',
        '겐',
        '다이키',
        '이치로',
      ])
    )
  if (lg === 'EU' || ['INT5', 'INT6', 'INT7'].includes(id))
    return (
      pick(r, [
        'Mario',
        'Sasha',
        'Pablo',
        'Alex',
        'Luka',
        'Jakub',
        'Leo',
        'Nikola',
        'Oscar',
        'Enzo',
        'Nico',
        'Milan',
        'Raul',
      ]) +
      ' ' +
      pick(r, [
        'Costa',
        'Popovic',
        'Perez',
        'Rossi',
        'Petrov',
        'Nikolic',
        'Garcia',
        'Kovac',
        'Diaz',
        'Dubois',
        'Martin',
        'Benoit',
        'Silva',
        'Calvo',
        'Reyes',
        'Fischer',
        'Blanco',
      ])
    )
  return pick(r, first) + ' ' + pick(r, last)
}
export const skillKeys = Object.keys(skills) as Skill[]
const groups: Record<keyof Ratings, Skill[]> = {
  off: ['lay', 'dunk', 'contact', 'float', 'post', 'handle', 'weak'],
  def: ['on', 'help', 'steal', 'block', 'box', 'rebound'],
  sht: ['ft', 'mid', 'three', 'pull', 'deep'],
  ply: ['vision', 'accuracy', 'handle', 'weak'],
  ath: ['speed', 'jump', 'power', 'stamina'],
  iq: ['read', 'offball', 'focus', 'clutch', 'lead', 'discipline'],
}
const ratingKeys = Object.keys(groups) as (keyof Ratings)[]
const offsets: Record<Build, number[]> = {
  올라운더: [1, 1, 1, 1, 1, 1],
  슈터: [1, -3, 10, 0, -2, 1],
  슬래셔: [7, 0, -5, -1, 6, 0],
  플레이메이커: [0, -2, 1, 9, -1, 4],
  수비형: [-3, 10, -2, -1, 4, 1],
  포스트: [6, 5, -5, -2, 3, 1],
}
export function translate(s: Record<Skill, number>): Ratings {
  const out = {} as Ratings
  for (const k of ratingKeys) out[k] = round(avg(groups[k].map((key) => s[key])))
  return out
}
export function makeSkills(p: Profile, base: number, r: Random) {
  const out = {} as Record<Skill, number>
  const shape = positions.indexOf(p.pos) - 2
  ratingKeys.forEach((g, i) => {
    const n = base + offsets[p.build][i] + [0, shape, -shape, -shape, 0, 0][i]
    for (const k of groups[g]) {
      const z = ['power', 'box', 'post', 'block', 'rebound', 'contact'].includes(k)
        ? shape
        : ['speed', 'handle', 'pull', 'accuracy', 'on'].includes(k)
          ? -shape
          : 0
      out[k] = clamp(Math.round(n + (r() - 0.5) * 12 + z * 2), 5, 98)
    }
  })
  out.weak = clamp(out.weak + (p.hand === '양손' ? 6 : -3))
  const k = ({ 차분함: 'focus', 승부사: 'clutch', 리더: 'lead', 자유로움: 'handle' } as const)[p.personality]
  out[k] = clamp(out[k] + 5)
  return out
}
export function athlete(
  id: string,
  name: string,
  age: number,
  pos: Position,
  base: number,
  r: Random,
  style = pick(r, builds),
): Athlete {
  const ratings = {} as Ratings
  const h = positions.indexOf(pos)
  ratingKeys.forEach(
    (k, i) => (ratings[k] = clamp(Math.round(base + offsets[style][i] + (r() - 0.5) * 9), 12, 98)),
  )
  return {
    id,
    name,
    age,
    pos,
    style,
    height: Math.round(187 + h * 6 + (r() - 0.5) * 13 - Math.max(0, 19 - age) * 3),
    r: ratings,
    peak: 26 + Math.floor(r() * 6),
    potential: clamp(base + (age < 22 ? 7 + r() * 14 : 2 + r() * 6), 10, 99),
    pay: 0,
    until: 0,
    two: false,
    out: 0,
    stats: stats(),
    morale: 50,
  }
}
export function gmPlayer(
  p: (typeof data.teams)[number]['roster'][number] & { potential?: number },
  r: Random,
) {
  const a = athlete(
    p.id,
    p.name,
    p.age,
    positions.includes(p.pos as Position) ? (p.pos as Position) : 'SF',
    avg(p.ratings),
    r,
  )
  const [off, def, sht, ply, ath, iq] = p.ratings
  a.r = { off, def, sht, ply, ath, iq }
  a.pay = p.pay
  a.two = p.two
  a.until = 2000 + Number(p.deal.match(/20\d{2}-(\d{2})/)?.[1] ?? 27)
  a.potential = p.potential ?? Math.max(a.potential, score(a.r))
  a.style =
    sht > off + 3
      ? '슈터'
      : def > off + 3
        ? '수비형'
        : ply > sht + 4
          ? '플레이메이커'
          : off > def + 4
            ? '슬래셔'
            : '올라운더'
  return a
}
export function rookie(
  league: League,
  team: string,
  id: string,
  i: number,
  r: Random,
  level?: number,
  young = false,
) {
  const youth = ['U14', 'HS', 'AAU', 'NCAA'].includes(league)
  const age =
    league === 'SL'
      ? 19 + Math.floor(r() * 6)
      : levels[league] + (young ? 0 : Math.floor(r() * (youth ? (league === 'U14' ? 2 : 4) : 15)))
  const base = level ?? rules[league].base + (r() - 0.5) * 13 + (youth ? (age - levels[league] - 1) * 2 : 0)
  const a = athlete(id, nameFor(r, league, team), age, positions[i % 5], base, r)
  if (!youth && league !== 'INT' && league !== 'SL')
    a.pay = league === 'G' ? 45000 : Math.round(Math.max(45, base - 55) * 10000 * r() + 60000)
  return a
}
export const gmIDs = data.teams.map((t) => t.id)
export function newWorld(seed: string, year: number) {
  const teams: Record<string, Team> = {},
    athletes: Record<string, Athlete> = {}
  const baseTeam = (
    id: string,
    name: string,
    league: League,
    east: boolean,
    color: string,
    coach: string,
    r: Random,
  ): Team => ({
    id,
    name,
    league,
    east,
    color,
    coach,
    offense: pick(r, attacks),
    defense: pick(r, schemes),
    pace: round(0.92 + r() * 0.16),
    youth: Math.floor(20 + r() * 65),
    roster: [],
    wins: 0,
    losses: 0,
    pf: 0,
    pa: 0,
  })
  const current = year === 2026
  data.teams.forEach((t) => {
    const r = rng(seed, t.id)
    const club = baseTeam(t.id, t.name, 'NBA', t.east, t.color, current ? t.coach : nameFor(r, 'NBA'), r)
    if (current && /Analytics/.test(t.style)) club.offense = '픽앤팝'
    teams[t.id] = club
    for (const [j, p] of t.roster.entries()) {
      const a = current
        ? gmPlayer(p, r)
        : rookie('NBA', t.id, t.id + '-' + j, j, r, clamp(88 - j * 1.25 + (r() - 0.5) * 10, 64, 95))
      if (!current) {
        a.pay = Math.round(2e6 + (16 - j) ** 2 * 100000)
        a.until = year + 1 + (j % 4)
        a.two = j >= 15
      }
      if (current ? !data.rookies.includes(a.id) : a.age > 21) a.nbaDebut = '기존 선수'
      athletes[a.id] = a
      club.roster.push(a.id)
    }
  })
  for (const [key, names] of Object.entries(clubs)) {
    const league = key as League
    names.forEach((name, i) => {
      const id = league + i,
        r = rng(seed, id)
      const t = baseTeam(
        id,
        name,
        league,
        i < names.length / 2,
        colors[i % colors.length],
        nameFor(r, league, id),
        r,
      )
      teams[id] = t
      const bias =
        league === 'NCAA'
          ? 9 - i * 0.5
          : league === 'INT'
            ? i === 1
              ? 11
              : i === 0
                ? -5
                : 1
            : (r() - 0.5) * 9
      for (const j of range(league === 'G' ? 12 : 11)) {
        const a = rookie(league, id, id + '-' + j, j, r)
        for (const k of ratingKeys) a.r[k] = clamp(Math.round(a.r[k] + bias), 10, 99)
        a.until = year + 1 + (j % 2)
        if (t.roster.some((pid) => athletes[pid].name === a.name)) a.name += ' ' + (j + 1)
        athletes[a.id] = a
        t.roster.push(a.id)
      }
    })
  }
  const free: string[] = []
  if (current)
    for (const p of data.free) {
      const a = gmPlayer(p, rng(seed, p.id))
      a.nbaDebut = '기존 선수'
      athletes[a.id] = a
      free.push(a.id)
    }
  return { teams, athletes, free }
}
export function rotationRank(w: CareerState, t: Team, a: Athlete) {
  const playfit =
    t.offense === '픽앤팝'
      ? a.r.sht
      : t.offense === '포스트업'
        ? a.r.off
        : t.offense === '속공'
          ? a.r.ath
          : a.r.ply
  const fit = (playfit - score(a.r)) * 0.18
  const youth = a.age < 24 ? (t.youth - 50) * 0.06 : 0
  const user = a.id === 'me' ? (w.trust - 50) * 0.13 + (w.energy - 70) * 0.042 + (w.teamwork - 50) * 0.04 : 0
  return a.out > 0 ? -999 : score(a.r) + youth + fit + user + (a.morale - 50) * 0.04
}
