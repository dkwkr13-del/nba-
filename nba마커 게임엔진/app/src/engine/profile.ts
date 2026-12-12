import { clubs, colors } from '../data/rules'
import {
  builds,
  positions,
  motivations,
  conditions,
  type Position,
  type Profile,
  type Start,
} from '../types/game'
import { pick, type Random } from './math'

export const startRanges = {
  youth: [12, 13],
  high: [14, 17],
  college: [18, 21],
  pro: [19, 35],
  free: [12, 35],
} as const satisfies Record<Start, readonly [number, number]>

// A free start resolves to an actual league. Use the same rule in the editor and the simulation.
export function entryLeague({ age, start }: Pick<Profile, 'age' | 'start'>) {
  if (age < 14) return 'U14'
  if (age < 18) return 'HS'
  if (start === 'college' || (age < 21 && start !== 'pro')) return 'NCAA'
  return 'G'
}
export function entryTeam(p: Profile) {
  return p.startingTeam ?? (entryLeague(p) === 'NCAA' ? 15 : 0)
}

const firstNames =
  'Andre Adrian Aaron Anthony Ashton Austin Blake Bryce Caleb Cameron Carter Chase Chris Cole Connor Corey Damian Devin Dominic Dylan Elias Elijah Eric Evan Gabriel Garrett Grant Hunter Isaiah Isaac Jackson Jalen James Jayden Jordan Josiah Justin Kaleb Kevin Liam Logan Lucas Marcus Mason Micah Miles Nathan Noah Oliver Owen Parker Patrick Quincy Roman Ryan Sean Seth Taylor Theo Tyler Wesley Xavier Zachary'.split(
    ' ',
  )
const lastNames =
  'Allen Baker Banks Bell Bennett Brooks Brown Butler Campbell Carter Clark Coleman Collins Cooper Davis Edwards Evans Fisher Ford Foster Garcia Grant Gray Green Griffin Hall Harris Hayes Hill Howard Hughes Jackson Johnson Jones King Lee Lewis Marshall Martin Miller Mitchell Moore Morgan Morris Nelson Parker Patterson Perry Phillips Porter Price Reed Reyes Rivera Robinson Ross Sanders Scott Simmons Smith Stewart Taylor Thomas Thompson Turner Walker Ward Washington Watson White Williams Wilson Wood Wright Young'.split(
    ' ',
  )
export const usCities = [
  '애틀랜타, GA',
  '오스틴, TX',
  '볼티모어, MD',
  '보스턴, MA',
  '버펄로, NY',
  '샬럿, NC',
  '시카고, IL',
  '신시내티, OH',
  '클리블랜드, OH',
  '콜럼버스, OH',
  '댈러스, TX',
  '덴버, CO',
  '디트로이트, MI',
  '엘패소, TX',
  '포트워스, TX',
  '호놀룰루, HI',
  '휴스턴, TX',
  '인디애나폴리스, IN',
  '잭슨빌, FL',
  '캔자스시티, MO',
  '라스베이거스, NV',
  '렉싱턴, KY',
  '롱비치, CA',
  '로스앤젤레스, CA',
  '루이빌, KY',
  '멤피스, TN',
  '마이애미, FL',
  '밀워키, WI',
  '미니애폴리스, MN',
  '내슈빌, TN',
  '뉴올리언스, LA',
  '뉴욕, NY',
  '뉴어크, NJ',
  '오클랜드, CA',
  '오클라호마시티, OK',
  '올랜도, FL',
  '필라델피아, PA',
  '피닉스, AZ',
  '피츠버그, PA',
  '포틀랜드, OR',
  '롤리, NC',
  '새크라멘토, CA',
  '솔트레이크시티, UT',
  '샌안토니오, TX',
  '샌디에이고, CA',
  '샌프란시스코, CA',
  '시애틀, WA',
  '세인트루이스, MO',
  '탬파, FL',
  '워싱턴, DC',
]
export const initialEnergy = { 최상: 100, 양호: 94, '가벼운 피로': 80 }

function integer(r: Random, min: number, max: number) {
  return min + Math.floor(r() * (max - min + 1))
}

export function randomBody(pos: Position, age: number, r: Random) {
  const i = positions.indexOf(pos)
  const mature = [186, 193, 199, 205, 211][i]
  const growth = Math.max(0, 19 - age)
  const height = Math.round(mature - growth * 3.1 + (r() + r() - 1) * 10)
  const bmi = 22.9 + i * 0.68 - growth * 0.69 + (r() + r() - 1) * 2.2
  const weight = Math.round((height / 100) ** 2 * bmi)
  const wingspan = height + integer(r, -2, 12) + i
  return { height, weight, wingspan }
}

function playerName(r: Random, previous?: string) {
  const first = pick(r, firstNames)
  const valid = lastNames.filter((last) => last !== first && first + ' ' + last !== previous)
  return first + ' ' + pick(r, valid)
}

// Draw only when creating a new profile or deliberately rerolling it. The simulation
// obtains its own seed when the player actually starts the career.
export function rollProfile(r: Random = Math.random, worldYear?: number, previousName?: string): Profile {
  const year = worldYear ?? integer(r, 2000, 2050)
  const start = pick(r, ['youth', 'high', 'college', 'pro'] as const)
  const [lo, hi] = startRanges[start]
  const age = integer(r, lo, hi)
  const month = integer(r, 1, 12)
  const lastDay = new Date(Date.UTC(year - age, month, 0)).getUTCDate()
  const birthday = [month, integer(r, 1, lastDay)].map((n) => String(n).padStart(2, '0')).join('-')
  const pos = pick(r, positions)
  return {
    name: playerName(r, previousName),
    country: '미국',
    hometown: pick(r, usCities),
    year,
    start,
    age,
    birthday,
    pos,
    number: integer(r, 0, 99),
    ...randomBody(pos, age, r),
    hand: pick(r, ['오른손', '왼손', '양손'] as const),
    family: pick(r, ['빠듯함', '보통', '여유'] as const),
    experience: pick(r, ['입문', '학교 대표', '엘리트'] as const),
    personality: pick(r, ['차분함', '승부사', '리더', '자유로움'] as const),
    difficulty: pick(r, ['성장', '표준', '도전'] as const),
    color: pick(r, colors),
    build: pick(r, builds),
    startingTeam: integer(r, 0, clubs[entryLeague({ age, start })].length - 1),
    academics: integer(r, 45, 98),
    condition: pick(r, conditions),
    motivation: pick(r, motivations),
  }
}
