import { buildOffices } from './office'
import { initialTraits } from './traits'
import { track } from './progress'
import { observeRatings } from './leagueArchive'
import type { CareerState, Entry, Fixture, Profile, Contact, Contract, Athlete } from '../types/game'
import { positions, builds, conditions, motivations } from '../types/game'
import { entryLeague, entryTeam, initialEnergy, startRanges } from './profile'
import { clubs, rules, levels, signatures } from '../data/rules'
import data from '../data/league.json' with { type: 'json' }
import { athlete, makeSkills, newWorld, translate, rotationRank } from './players'
import { createTalent, samplePotential } from './talent'
import { buildSchedule } from './schedule'
import { clamp, pick, rng, score, stats } from './math'
export { defaults } from '../data/rules'

export const VERSION = 581
export const player = (w: CareerState) => w.athletes.me
export const gameDate = (w: Pick<CareerState, 'year' | 'day'>, day = w.day) =>
  new Date(Date.UTC(w.year, 7, 1 + day)).toISOString().slice(0, 10)
export const yearDays = (year: number) => (Date.UTC(year + 1, 7, 1) - Date.UTC(year, 7, 1)) / 86400000
export const birthdayAge = (w: CareerState) =>
  Number(gameDate(w).slice(0, 4)) - w.birthYear - Number(gameDate(w).slice(5) < w.profile.birthday)
export const today = (w: Pick<CareerState, 'year' | 'day' | 'profile'>) =>
  (Date.UTC(w.year, 7, 1) - Date.UTC(w.profile.year, 7, 1)) / 86400000 + w.day
export const fixturesFor = (w: Pick<CareerState, 'schedule'>, team: string) =>
  w.schedule.filter((f) => f.home === team || f.away === team)
export const nextFixture = (w: Pick<CareerState, 'schedule' | 'day' | 'team'>) =>
  w.schedule.find((f) => f.day >= w.day && !f.result && (f.home === w.team || f.away === w.team))
export const opponent = (f: Fixture, team: string) => (f.home === team ? f.away : f.home)
export const sideOf = (f: Fixture, t: string) => (f.home === t ? 0 : 1)
export function note(w: CareerState, cat: Entry['cat'], title: string, body: string, save = false) {
  const event = { id: ++w.serial, date: gameDate(w), cat, title, body }
  w.news.unshift(event)
  if (w.news.length > 100) w.news.pop()
  if (save) w.journal.unshift(event)
}
export function contact(id: string, name: string, role: string, bond = 50): Contact {
  return {
    id,
    name,
    role,
    bond,
    trust: 50,
    trait: pick(rng('npc', id, name), ['솔직함', '신중함', '야심가', '다정함']),
    memory: [],
    last: -100,
  }
}
export function role(w: CareerState, t = w.teams[w.team]) {
  if (w.retired) return '은퇴'
  if (w.health.days > 0) return '재활 중'
  if (w.health.limit > 0) return '시간 제한'
  const me = player(w)
  const rank = rotationRank(w, t, me)
  const higher = t.roster
    .map((id) => w.athletes[id])
    .filter((a) => a.id !== 'me' && rotationRank(w, t, a) > rank)
  if (!higher.some((a) => a.pos === me.pos) || higher.length < 4) return '선발 경쟁'
  return higher.length < 10 ? '로테이션' : '벤치 경쟁'
}
export function refreshRole(w: CareerState) {
  w.rotation = role(w)
  const me = player(w)
  w.coachGoal = w.health.days
    ? '건강을 회복하고 팀 훈련에 돌아오기'
    : w.energy < 50
      ? '휴식으로 체력 70 이상 회복'
      : w.trust < 45
        ? '감독의 작전을 따라 신뢰 회복'
        : me.r.def + 2 < me.r.off
          ? '수비 로테이션과 박스아웃에 집중'
          : me.r.ply > me.r.sht
            ? '동료에게 오픈 슛 기회 만들기'
            : '빈 공간을 찾아 좋은 슛 시도하기'
}
export function validateProfile(p: Profile, continuing = false) {
  const bounded = (v: number, min: number, max: number) => Number.isInteger(v) && v >= min && v <= max
  const valid =
    typeof p.name === 'string' &&
    p.name.trim().length >= 1 &&
    p.name.length <= 24 &&
    !!p.country.trim() &&
    !!p.hometown.trim() &&
    bounded(p.age, 12, 35) &&
    bounded(p.year, 2000, continuing ? 9997 : 2050) &&
    bounded(p.height, 135, 235) &&
    bounded(p.weight, 35, 160) &&
    bounded(p.wingspan, 130, 260) &&
    bounded(p.number, 0, 99) &&
    positions.includes(p.pos) &&
    builds.includes(p.build) &&
    Object.hasOwn(startRanges, p.start) &&
    (p.startingTeam === undefined || bounded(p.startingTeam, 0, clubs[entryLeague(p)].length - 1)) &&
    (p.academics === undefined || bounded(p.academics, 0, 100)) &&
    (p.condition === undefined || conditions.includes(p.condition)) &&
    (p.motivation === undefined || motivations.includes(p.motivation)) &&
    ['오른손', '왼손', '양손'].includes(p.hand) &&
    ['차분함', '승부사', '리더', '자유로움'].includes(p.personality) &&
    p.hometown.length <= 24 &&
    p.country.length <= 40 &&
    ['입문', '학교 대표', '엘리트'].includes(p.experience) &&
    ['빠듯함', '보통', '여유'].includes(p.family) &&
    ['성장', '표준', '도전'].includes(p.difficulty) &&
    /^#[a-f0-9]{6}$/i.test(p.color) &&
    /^\d\d-\d\d$/.test(p.birthday)
  if (!valid) throw Error('프로필의 이름, 나이, 신체와 배경을 확인해 주세요.')
  const year = p.year - p.age - Number(p.birthday > '08-01')
  const date = new Date(year + '-' + p.birthday + 'T00:00:00Z')
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(5, 10) !== p.birthday)
    throw Error('유효한 생일을 입력해 주세요.')
  const [min, max] = startRanges[p.start]
  if (!bounded(p.age, min, max)) throw Error('시작 단계에 맞는 나이를 선택해 주세요.')
  return year
}
export function createCareer(profile: Profile, seed: string, carry?: CareerState): CareerState {
  const p = { ...profile, name: profile.name.trim() }
  const birthYear = validateProfile(p, !!carry)
  const r = carry ? rng(seed, 'my-player', carry.legacy.length + 1, p.year) : rng(seed, 'my-player')
  const year = p.year
  if (carry && (!carry.retired || carry.day !== 0 || carry.year !== year))
    throw Error('은퇴 이후 새 시즌에서만 이어갈 수 있습니다.')
  const { teams, athletes, free } = carry ?? newWorld(seed, year)
  const lg = entryLeague(p)
  const grade = lg === 'G' ? 1 : p.age - levels[lg] + 1
  const teamIndex = entryTeam(p)
  const team = lg + teamIndex
  const club = teams[team]
  const initial =
    rules[lg].base +
    (grade - 1) * 2 +
    { 입문: -6, '학교 대표': 0, 엘리트: 5 }[p.experience] +
    { 성장: 4, 표준: 0, 도전: -3 }[p.difficulty] +
    (r() - 0.5) * 4
  const a = athlete('me', p.name, p.age, p.pos, initial, r, p.build)
  const skills = makeSkills(p, initial, r)
  a.r = translate(skills)
  a.height = p.height
  a.potential = samplePotential(score(a.r), p.experience, r())
  const generation = carry ? carry.legacy.length + 1 : 0
  const targetHeight = clamp(a.height + Math.round(Math.max(0, 19 - p.age) * (1 + r() * 2.8)), a.height, 235)
  const registration = lg === 'HS' ? 5 - grade : lg === 'U14' ? 3 - grade : 1
  const annual = lg === 'G' ? 45000 : 0
  const contract: Contract = {
    kind: lg === 'G' ? 'G리그' : '등록',
    team,
    pay: annual,
    start: year,
    until: year + registration,
    option: '없음',
    role: '출전 경쟁',
  }
  a.pay = annual
  a.until = contract.until
  athletes.me = a
  club.roster.push('me')
  const rival = teams[lg + (teamIndex % 2 ? teamIndex - 1 : teamIndex + 1)].roster[positions.indexOf(a.pos)]
  const friend = club.roster[(positions.indexOf(a.pos) + 1) % 5]
  const w: CareerState = {
    offices: carry?.offices ?? buildOffices(seed, year),
    claims: carry?.claims ?? [],
    pickLog: carry?.pickLog ?? [],
    originYear: carry?.originYear ?? year,
    nominees: carry?.nominees ?? [],
    legacy: carry?.legacy ?? [],
    version: VERSION,
    measurements: [],
    pause: '결정만',
    nbaYears: carry?.nbaYears ?? [],
    finals: {},
    nbaLines: {},
    nbaCareers: carry?.nbaCareers ?? {},
    seed,
    rev: 0,
    profile: p,
    team,
    homeTeam: '',
    year,
    day: 0,
    teams,
    athletes,
    free,
    grade,
    birthYear,
    schedule: carry?.schedule ?? buildSchedule(teams, year, seed),
    series: [],
    champions: {},
    cap: carry?.cap ?? data.cba.salaryCap,
    picks: {},
    draftBoard: [],
    honors: carry?.honors ?? [],
    retiredStars: carry?.retiredStars ?? [],
    traits: initialTraits(),
    techniques: {},
    targetHeight,
    growthAge: 15 + r() * 3,
    talent: createTalent(seed, year, generation, a.potential, skills),
    skills,
    signature: pick(r, signatures),
    mastery: 0,
    weight: p.weight,
    wingspan: p.wingspan,
    energy: initialEnergy[p.condition ?? '양호'],
    stress: 15,
    confidence: 52,
    trust: 45,
    teamwork: 45,
    exposure: lg === 'G' ? 36 : lg === 'NCAA' ? 25 : 5,
    academics: p.academics ?? 75,
    fans: 82,
    health: { name: '', area: '', days: 0, duration: 0, limit: 0, rehab: '', history: [] },
    plan: ['슈팅', '수비', '웨이트', '패스', '돌파', p.age < 22 ? '학업' : '합동 훈련', '회복'],
    focus: '슈팅',
    intensity: 2,
    trainer: false,
    camp: false,
    rotation: '',
    coachGoal: '',
    milestones: [],
    press: [],
    topics: [],
    season: stats(),
    post: stats(),
    career: stats(),
    gameLog: [],
    history: [],
    awards: [],
    reports: [],
    news: [],
    journal: [],
    serial: 0,
    contacts: [
      contact('family', '가족', '가족', 78),
      contact('coach' + team, club.coach, '감독', 45),
      contact(friend, athletes[friend].name, '동료', 56),
      contact(rival, athletes[rival].name, '라이벌', 35),
      contact('press', '서지민', '지역 기자', 42),
    ],
    rival,
    rivalry: { wins: 0, losses: 0 },
    agent: '',
    wallet: {
      cash: { 빠듯함: 300, 보통: 1800, 여유: 12000 }[p.family] + (lg === 'G' ? 7000 : 0),
      invested: 0,
      income: 0,
      expenses: 0,
      tax: 0,
      fees: 0,
      sponsor: '',
      royalty: 0,
      assets: [],
      ledger: [],
    },
    contract,
    contracts: [contract],
    interest: [],
    mode: '주요 장면',
    pace: '균형',
    difficulty: p.difficulty,
    preferredTeam: '',
    declared: false,
    drafted: '',
    draftBoost: 0,
    draftHistory: carry?.draftHistory ?? [],
    invited: false,
    retired: false,
    job: '',
    partner: '',
    children: 0,
    lastTalk: -1,
    lastAd: -500,
    lastSocial: -90,
    lastTrade: -400,
    lastAction: '',
    lastMedia: -80,
    workload: 0,
    playedToday: false,
    practiceCount: 0,
    alert: '',
  }
  refreshRole(w)
  track(w)
  note(
    w,
    '커리어',
    club.name + '에서 첫날',
    (p.motivation ? p.motivation + '. 내가 농구를 시작한 계기다. ' : '') +
      `유니폼 등판을 손으로 쓸어 본다. ${p.number}번. ${p.hometown}에서부터 상상해 온 코트가 눈앞에 있다. 오늘부터 내 자리를 직접 만들어야 한다.`,
    true,
  )
  return w
}

export function publicAthlete(w: CareerState, a: Athlete) {
  const { potential, peak, morale, ...visible } = a
  return { ...visible, r: observeRatings(w, a) }
}
export function project(w: CareerState) {
  const { seed, targetHeight, growthAge, talent, athletes, free, draftBoard, teams, nominees, ...state } = w
  const players = Object.fromEntries(Object.values(athletes).map((a) => [a.id, publicAthlete(w, a)]))
  const visible = Object.fromEntries(Object.values(teams).map(({ youth, ...t }) => [t.id, t]))
  return {
    ...state,
    teams: visible,
    athletes: players,
    nominees: nominees.map(({ id, name, year }) => ({ id, name, year })),
  }
}
export type PublicView = ReturnType<typeof project>
