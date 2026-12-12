export const positions = ['PG', 'SG', 'SF', 'PF', 'C'] as const
export type Position = (typeof positions)[number]
export const leagues = ['U14', 'HS', 'AAU', 'NCAA', 'NBA', 'G', 'EU', 'KBL', 'B', 'SL', 'INT'] as const
export type League = (typeof leagues)[number]
export const pauseOptions = ['결정만', '중요 경기', '모든 경기'] as const
export const modes = ['주요 장면', '자동', '클러치', '직접', '감독 위임'] as const
export type Mode = (typeof modes)[number]
export const drills = [
  '슈팅',
  '돌파',
  '볼 핸들링',
  '패스',
  '수비',
  '웨이트',
  '전술 영상',
  '합동 훈련',
  '시그니처',
  '재활',
  '회복',
  '학업',
  '가족',
] as const
export type Drill = (typeof drills)[number]
export const builds = ['올라운더', '슈터', '슬래셔', '플레이메이커', '수비형', '포스트'] as const
export type Build = (typeof builds)[number]
export type Start = 'youth' | 'high' | 'college' | 'pro' | 'free'
export type Difficulty = '성장' | '표준' | '도전'
export const motivations = [
  '형과 함께한 첫 일대일',
  '친구들과 뛰던 동네 코트',
  'TV로 본 파이널',
  '체육 시간에 넣은 첫 슛',
  '동네 코치의 권유',
  '가족과 처음 본 프로 경기',
  '여름 농구 캠프',
  '학교 대표팀 선발전',
] as const
export const conditions = ['최상', '양호', '가벼운 피로'] as const
export interface Profile {
  name: string
  country: string
  hometown: string
  birthday: string
  age: number
  year: number
  start: Start
  height: number
  weight: number
  wingspan: number
  pos: Position
  number: number
  hand: '오른손' | '왼손' | '양손'
  build: Build
  family: '빠듯함' | '보통' | '여유'
  experience: '입문' | '학교 대표' | '엘리트'
  personality: '차분함' | '승부사' | '리더' | '자유로움'
  difficulty: Difficulty
  color: string
  // Optional to preserve career files made before the profile generator.
  startingTeam?: number
  academics?: number
  condition?: (typeof conditions)[number]
  motivation?: (typeof motivations)[number]
}
export interface Ratings {
  off: number
  def: number
  sht: number
  ply: number
  ath: number
  iq: number
}
export type Skill =
  | 'ft'
  | 'mid'
  | 'three'
  | 'pull'
  | 'deep'
  | 'lay'
  | 'dunk'
  | 'contact'
  | 'float'
  | 'post'
  | 'handle'
  | 'weak'
  | 'vision'
  | 'accuracy'
  | 'on'
  | 'help'
  | 'steal'
  | 'block'
  | 'box'
  | 'rebound'
  | 'speed'
  | 'power'
  | 'jump'
  | 'stamina'
  | 'read'
  | 'offball'
  | 'focus'
  | 'clutch'
  | 'lead'
  | 'discipline'
export type Stats = {
  gp: number
  gs: number
  sec: number
  pts: number
  fgm: number
  fga: number
  tm: number
  ta: number
  fm: number
  fa: number
  reb: number
  orb: number
  ast: number
  stl: number
  blk: number
  tov: number
  pf: number
  pm: number
}
export interface Athlete {
  nbaDebut?: number | '기존 선수'
  id: string
  name: string
  pos: Position
  age: number
  height: number
  r: Ratings
  potential: number
  peak: number
  style: Build
  pay: number
  until: number
  two: boolean
  out: number
  stats: Stats
  morale: number
}
export type Tactic =
  '픽앤롤' | '픽앤팝' | '아이솔레이션' | '포스트업' | '모션' | '속공' | '스크린' | '핸드오프'
export type Scheme = '드롭' | '스위치' | '더블팀' | '지역방어' | '헬프' | '로테이션' | '프레스' | '블리츠'
export interface Team {
  id: string
  name: string
  league: League
  east: boolean
  color: string
  coach: string
  offense: Tactic
  defense: Scheme
  pace: number
  youth: number
  roster: string[]
  wins: number
  losses: number
  pf: number
  pa: number
}
export interface Fixture {
  day: number
  home: string
  away: string
  league: League
  stage: '정규' | '플레이인' | 'PO' | '결승' | '평가전'
  result?: [number, number]
}
export interface Series {
  league: League
  round: number
  a: string
  b: string
  wins: [number, number]
  best: number
  next: number
  stage: Fixture['stage']
}
export type CourtChoice =
  | '롤맨 패스'
  | '킥아웃'
  | '아이솔레이션'
  | '돌파'
  | '풀업 3점'
  | '미드레인지'
  | '스크린 요청'
  | '패스'
  | '포스트업'
  | '시그니처'
  | '컷인'
  | '스크린'
  | '외곽 대기'
  | '압박'
  | '헬프'
  | '스위치'
  | '리바운드'
  | '마크 유지'
  | '작전 수행'
export interface Line extends Stats {
  id: string
  pos: Position
  name: string
  energy: number
  starter: boolean
}
export type Side = 0 | 1
export interface GameEvent {
  seq: number
  period: number
  clock: number
  side: Side
  score: [number, number]
  text: string
  me: boolean
  trip: number
  kept: boolean
  assist?: string
  rebound?: string
  foul?: string
  scorer?: string
  feedback?: string
  shot?: Shot
  action?: CourtChoice
  player?: string
  zone?: string
  made?: boolean
  points?: number
}
export interface Match {
  practice?: boolean
  fixture: Fixture
  score: [number, number]
  period: number
  clock: number
  shotClock: number
  possession: Side
  opening: Side
  lineups: [string[], string[]]
  box: Record<string, Line>
  fouls: [number, number]
  timeouts: [number, number]
  trip: number
  actions: GameEvent[]
  seq: number
  logId: string
  ended: boolean
  mode: Mode
  run: number
  streak: Side
  guide: string
  touches: Record<string, number>
  verdict: number
  involved: number
  defensiveRead: number
  lastChoice?: CourtChoice
  situation?: Situation
}
export interface Situation {
  kind: '볼 핸들러' | '오프볼' | '수비'
  handler: string
  marker: string
  choices: CourtChoice[]
  call: CourtChoice
  clue: string
  read?: import('../engine/tactics').CourtRead
}
export interface Shot {
  id: string
  zone: string
  made: boolean
  seq: number
  side: Side
}
export interface PersonalGame {
  date: string
  year: number
  team: string
  opponent: string
  pts: number
  against: number
  league: League
  stage: Fixture['stage']
  line: Stats
  reason: string
}
export interface Report {
  practice?: boolean
  shots: Shot[]
  usage: Partial<Record<CourtChoice, number>>
  year: number
  fixture: Fixture
  score: [number, number]
  period: number
  box: [Line[], Line[]]
  highlights: GameEvent[]
  verdict: number
  reason: string
}
export type DealKind =
  '등록' | '신인' | '일반' | '투웨이' | '콜업' | 'G리그' | '해외' | '장학금' | '캠프' | '연장'
export interface Offer {
  team: string
  kind: DealKind
  pay: number
  years: number
  role: string
  option: '팀' | '선수' | '없음'
  asked?: boolean
  note: string
}
export interface Decision {
  kind:
    | 'showcase'
    | 'withdraw'
    | 'release'
    | 'challenge'
    | 'assignment'
    | 'college'
    | 'draft'
    | 'workout'
    | 'contract'
    | 'health'
    | 'family'
    | 'interview'
    | 'school'
    | 'summer'
    | 'national'
    | 'retire'
    | 'option'
    | 'mentor'
    | 'recruit'
    | 'project'
  title: string
  body: string
  options: string[]
  offers?: Offer[]
}
export type Category = '경기' | '세계' | '커리어' | '성장' | '관계' | '경제' | '미디어' | '건강'
export interface Entry {
  id: number
  date: string
  cat: Category
  title: string
  body: string
}
export interface Contact {
  id: string
  name: string
  role: string
  bond: number
  trust: number
  trait: string
  last: number
  memory: string[]
}
export interface RecordYear {
  year: number
  age: number
  team: string
  league: League
  stats: Stats
  post: Stats
  wins: number
  losses: number
  awards: string[]
  pay: number
  overall: number
  height: number
  champion: string
  nbaChampion: string
  mvp: string
}
export interface Wallet {
  cash: number
  invested: number
  income: number
  expenses: number
  tax: number
  fees: number
  sponsor: string
  royalty: number
  assets: string[]
  ledger: { date: string; label: string; amount: number }[]
}
export interface Contract {
  kind: DealKind
  team: string
  pay: number
  start: number
  until: number
  option: Offer['option']
  role: string
}
export interface Health {
  name: string
  area: string
  days: number
  duration: number
  limit: number
  rehab: string
  history: string[]
}
export interface WorldState {
  offices: Record<string, import('../engine/office').Office>
  claims: import('../engine/office').Claim[]
  pickLog: string[]
  originYear: number
  nominees: import('../engine/hall').Nominee[]
  legacy: import('../engine/legacy').Legacy[]
  finals: Record<string, import('../engine/leagueArchive').LeagueLine>
  nbaLines: Record<string, import('../engine/leagueArchive').LeagueLine>
  nbaCareers: Record<string, import('../engine/leagueArchive').LeagueLine>
  nbaYears: import('../engine/leagueArchive').NBASeason[]
  year: number
  day: number
  teams: Record<string, Team>
  athletes: Record<string, Athlete>
  schedule: Fixture[]
  series: Series[]
  champions: Partial<Record<League, string>>
  cap: number
  picks: Record<string, string>
  draftBoard: string[]
  free: string[]
  honors: string[]
  retiredStars: string[]
}
export interface CareerState extends WorldState {
  scrimmage?: { day: number; date: string; score: [number, number]; line: Line; feedback: string }
  version: number
  seed: string
  rev: number
  profile: Profile
  team: string
  loan?: { team: string; until: number; trust: number; teamwork: number; stats: Stats; season: Stats }
  guest?: { trust: number; teamwork: number; stats: Stats }
  homeTeam: string
  grade: number
  birthYear: number
  traits: import('../engine/traits').Traits
  techniques: Record<string, number>
  targetHeight: number
  growthAge: number
  talent: import('../engine/talent').Talent
  skills: Record<Skill, number>
  signature: string
  mastery: number
  weight: number
  wingspan: number
  energy: number
  stress: number
  confidence: number
  trust: number
  teamwork: number
  exposure: number
  academics: number
  fans: number
  rotation: string
  coachGoal: string
  health: Health
  plan: Drill[]
  focus: Drill
  intensity: number
  trainer: boolean
  camp: boolean
  goal?: {
    kind: number
    title: string
    team: string
    games: number
    threshold: number
    progress: number
    keys: string[]
    result?: string
  }
  milestones: string[]
  topics: string[]
  press: { date: string; title: string; source: string; body: string; reaction: string }[]
  season: Stats
  post: Stats
  career: Stats
  gameLog: PersonalGame[]
  history: RecordYear[]
  awards: string[]
  reports: Report[]
  news: Entry[]
  journal: Entry[]
  serial: number
  contacts: Contact[]
  rival: string
  rivalry: { wins: number; losses: number }
  agent: string
  wallet: Wallet
  contract: Contract
  nextContract?: Contract
  draftRights?: string
  draftSlot?: number
  contracts: Contract[]
  interest: string[]
  pending?: Decision
  match?: Match
  measurements: import('../engine/progress').Measurement[]
  pause: (typeof pauseOptions)[number]
  mode: Mode
  pace: '공격' | '균형' | '패스'
  difficulty: Difficulty
  preferredTeam: string
  declared: boolean
  drafted: string
  draftBoost: number
  draftHistory: string[]
  invited: boolean
  retired: boolean
  retiredAt?: number
  job: string
  partner: string
  children: number
  lastTalk: number
  lastAd: number
  lastSocial: number
  lastPromise?: { id: string; due: number; count: number }
  lastTrade: number
  lastAction: string
  lastMedia: number
  workload: number
  playedToday: boolean
  practiceCount: number
  alert: string
}
export type PlayerAction =
  | { type: 'today'; drill: Drill }
  | { type: 'scrimmage' }
  | { type: 'signature'; move: string }
  | { type: 'advance'; until: 'day' | 'week' | 'month' | 'game' | 'event' | 'season' }
  | { type: 'play'; mode: Mode; choice?: CourtChoice }
  | { type: 'decide'; index: number }
  | { type: 'negotiate'; index: number }
  | { type: 'plan'; plan: Drill[]; intensity: number }
  | { type: 'settings'; mode: Mode; pause?: CareerState['pause']; pace: CareerState['pace'] }
  | { type: 'talk'; id: string; tone: '경청' | '조언 요청' | '도전' | '약속' }
  | { type: 'agent'; name: string }
  | { type: 'life'; action: string; target?: string }
  | { type: 'retire' }
export interface SimulationResult {
  state: CareerState
  stop: string
}
