import type { CareerState, CourtChoice, Drill, Skill } from '../types/game'
import { drills } from '../types/game'
import { growthDomain, training, type GrowthDomain } from '../data/rules'
import { clamp, rng, score, pick, round } from './math'
import { player, gameDate, note, refreshRole, birthdayAge, today, yearDays } from './world'
import { skillKeys, translate } from './players'

export function changePlan(w: CareerState, plan: Drill[], intensity: number) {
  if (plan.length !== 7 || !plan.every((d) => drills.includes(d)) || ![1, 2, 3].includes(intensity))
    throw Error('일주일 훈련 일정을 다시 확인해 주세요.')
  w.plan = [...plan]
  w.intensity = intensity
}
export const weekday = (w: Pick<CareerState, 'year' | 'day'>, day = w.day) =>
  (new Date(Date.UTC(w.year, 7, day + 1)).getUTCDay() + 6) % 7
// Interpolate between actual birthdays, including leap days. A season starts
// in August, so adding day/365 to the integer age would cause two jumps a year.
export function ageInYears(w: CareerState) {
  const now = Date.UTC(w.year, 7, 1 + w.day)
  const [month, day] = w.profile.birthday.split('-').map(Number)
  const birthday = (year: number) => Date.UTC(year, month - 1, day)
  const y = new Date(now).getUTCFullYear()
  const last = now < birthday(y) ? y - 1 : y
  return last - w.birthYear + (now - birthday(last)) / (birthday(last + 1) - birthday(last))
}

// Annual learning units, not guaranteed rating gains. Strength and reading
// remain trainable later than explosive movement.
const ages = [12, 15, 18, 21, 24, 27, 30, 34, 39, 44]
const learningCurves = {
  burst: [4.2, 4.8, 4.4, 3.2, 1.8, 0.75, 0.32, 0.14, 0.08, 0.04],
  strength: [3.6, 4.3, 4.8, 4.3, 2.9, 1.65, 0.86, 0.41, 0.2, 0.1],
  technique: [4.6, 4.9, 4.5, 3.9, 2.6, 1.35, 0.84, 0.54, 0.32, 0.16],
  reading: [3.8, 4.2, 4.3, 4.1, 3.1, 2.1, 1.49, 1.08, 0.72, 0.4],
}
function interpolate(age: number, domain: GrowthDomain) {
  const curve = learningCurves[domain]
  if (age <= ages[0]) return curve[0]
  for (let i = 1; i < ages.length; i++) {
    if (age <= ages[i]) {
      const part = (age - ages[i - 1]) / (ages[i] - ages[i - 1])
      return curve[i - 1] + part * (curve[i] - curve[i - 1])
    }
  }
  return curve[curve.length - 1]
}
const maturation = (age: number, growthAge: number) => 1 + 0.32 * Math.exp(-((age - growthAge) ** 2) / 3.2)
export function ageCurve(age: number, peak: number, growthAge: number) {
  const delay = (peak - 28.5) * 0.48 * clamp((age - 19) / 7, 0, 1)
  const spurt = maturation(age, growthAge)
  function domain(key: GrowthDomain, onset: number, decline: number, boost = 1) {
    const training = interpolate(age - delay, key) * boost
    return {
      training,
      game: clamp(0.18 + training * 0.21, 0.2, 1.08),
      decline: Math.max(0, age - peak - onset) * decline,
    }
  }
  return {
    burst: domain('burst', -1, 0.6, spurt),
    strength: domain('strength', 1, 0.39, 1 + (spurt - 1) * 0.6),
    technique: domain('technique', 1.5, 0.18),
    reading: domain('reading', 4, 0.06),
  }
}

// Diminishing returns on positive work only. Aging remains an independent loss.
export const softCapFactor = (skill: number, softCap: number) =>
  0.045 + 1.035 / (1 + Math.exp((skill - softCap + 4) / 4))
function addSkill(w: CareerState, k: Skill, earned: number, decline = 0) {
  const current = w.skills[k]
  const gain = earned * softCapFactor(current, w.talent.softCaps[k])
  const room = Math.max(0, 99 - current)
  w.skills[k] = Math.max(Math.min(5, current), current + Math.min(gain, room) - decline)
}
export function practice(w: CareerState, override?: Drill) {
  const a = player(w)
  a.age = birthdayAge(w)
  if (w.retired) return
  const age = ageInYears(w)
  const curve = ageCurve(age, a.peak, w.growthAge)
  const daysInSeason = yearDays(w.year)
  const talent = w.talent
  const r = rng(w.seed, 'practice', w.year, w.day)
  const before = score(a.r)
  const hurt = w.health.days > 0
  const focus = (w.focus = hurt
    ? '재활'
    : w.scrimmage?.day === today(w)
      ? '합동 훈련'
      : (override ?? w.plan[weekday(w)]))
  const rest = focus === '회복' || focus === '가족' || focus === '학업' || hurt
  const light = focus === '전술 영상' || focus === '재활'
  const scale = (w.intensity === 1 ? 0.72 : w.intensity === 2 ? 1 : 1.22) * (w.playedToday ? 0.44 : 1)
  const load = (rest ? 0 : light ? 4 : 9) * scale
  w.workload = round(clamp(w.workload * 0.86 + load, 0, 130))
  const recovery = talent.recoveryRate * clamp(1 - Math.max(0, age - a.peak) * 0.014, 0.76, 1)
  w.energy = round(clamp(w.energy + (rest ? 19 : 11.5) * recovery - load - (w.workload > 70 ? 4 : 0)))
  w.stress = round(clamp(w.stress + (rest ? -5 : w.energy < 50 ? 4 : scale - 0.84), 0, 100))
  if (focus === '가족') w.contacts[0].bond = clamp(w.contacts[0].bond + 2)
  if (focus === '학업') w.academics = clamp(w.academics + 2.7)
  else if (['U14', 'HS', 'NCAA'].includes(w.teams[w.team].league))
    w.academics = clamp(w.academics - (w.intensity === 3 ? 0.1 : 0.022))
  if (focus === '합동 훈련') w.teamwork = clamp(w.teamwork + 0.36)
  if (focus === '시그니처') w.mastery = round(clamp(w.mastery + 0.7 * scale))
  if (!rest) {
    w.practiceCount++
    w.trust = clamp(w.trust + (w.energy > 45 ? 0.038 : -0.04))
  }
  if (hurt) {
    if (w.lastPromise) w.lastPromise.due++
    w.health.days--
    a.out = w.health.days
    if (!w.health.days) {
      w.health.limit = w.health.rehab === '신중한 재활' ? 2 : 4
      note(
        w,
        '건강',
        '복귀 허가',
        w.health.name + ' 재활을 마쳤다. ' + w.health.limit + '경기는 출전 시간이 제한된다.',
        true,
      )
    }
  }
  const learning =
    talent.learningRate *
    (w.difficulty === '성장' ? 1.14 : w.difficulty === '도전' ? 0.93 : 1) *
    (w.trainer ? 1.1 : 1) *
    (w.camp ? 1.09 : 1) *
    (0.75 + w.energy * 0.0025) *
    (0.9 + w.skills.discipline * 0.0016) *
    (1 - w.stress * 0.002) *
    (hurt ? 0.26 : 1)
  const selected = training[focus]
  // A lighter day can consolidate recent training or game work. Schoolwork
  // can still improve discipline, and a teenager can physically mature at rest.
  const recentWork = rest ? clamp(w.workload / 24, 0, 1) : 1
  const naturalGrowth = 0.48 * clamp((20 - age) / 3, 0, 1)
  for (const k of skillKeys) {
    const group = growthDomain[k]
    const rate = curve[group]
    const foundation =
      group === 'burst' || group === 'strength' ? Math.max(recentWork, naturalGrowth) : recentWork
    const practiceGain = selected.includes(k)
      ? Math.min(4.6, 15 / selected.length) * scale * talent.practiceResponse
      : 0
    const gain = rate.training * learning * (0.72 * foundation + practiceGain) * (0.65 + r() * 0.7)
    addSkill(w, k, gain / daysInSeason, (rate.decline * talent.agingSensitivity) / daysInSeason)
  }
  if (a.age < 20 && a.height < w.targetHeight) {
    const days = Math.max(1, Math.round((20 - a.age) * 365))
    if (r() < clamp(((w.targetHeight - a.height) * maturation(age, w.growthAge)) / days, 0, 1)) {
      a.height++
      w.wingspan++
      w.weight = round(clamp(w.weight + 0.55, 35, 165))
      note(
        w,
        '성장',
        '신체 측정 · ' + a.height + ' cm',
        '훈련 전 측정에서 키가 1cm 자랐다. 발의 간격과 릴리스 높이를 다시 점검한다.',
        true,
      )
    }
  }
  if (focus === '웨이트' && w.weight < (a.height - 100) * 1.2) w.weight = round(w.weight + 0.035 * scale)
  a.r = translate(w.skills)
  if (before !== score(a.r))
    note(
      w,
      '성장',
      score(a.r) > before ? '기량 상승' : '기량 변화',
      '훈련 코치의 현재 종합 평가가 ' + before + '에서 ' + score(a.r) + '로 바뀌었다.',
    )
  if (gameDate(w).slice(5) === w.profile.birthday)
    note(
      w,
      '커리어',
      a.age + '번째 생일',
      '새해가 아닌 오늘, 농구 노트를 한 장 넘겼다. 올해도 코트에 내 흔적을 남기고 싶다.',
    )
  refreshRole(w)
}

const transfer: Partial<Record<CourtChoice, Skill[]>> = {
  '롤맨 패스': ['accuracy', 'read'],
  킥아웃: ['accuracy', 'vision'],
  아이솔레이션: ['handle', 'speed', 'pull'],
  '풀업 3점': ['three', 'pull'],
  돌파: ['lay', 'weak', 'handle'],
  패스: ['accuracy', 'vision'],
  포스트업: ['post', 'power'],
  미드레인지: ['mid', 'float'],
  '스크린 요청': ['read'],
  스크린: ['power', 'offball'],
  컷인: ['offball', 'lay'],
  '외곽 대기': ['offball', 'three'],
  헬프: ['help'],
  압박: ['on', 'steal'],
  스위치: ['on', 'read'],
  리바운드: ['rebound', 'box'],
  '마크 유지': ['on'],
  '작전 수행': ['read'],
  시그니처: ['handle', 'clutch'],
}
export function developAfterGame(w: CareerState, usage: Partial<Record<CourtChoice, number>>, sec: number) {
  const me = player(w)
  if (!(sec > 0) || w.retired || w.health.days) return
  const curve = ageCurve(ageInYears(w), me.peak, w.growthAge)
  const scale = w.talent.gameTransfer * w.talent.learningRate
  const gain = (key: Skill, value: number) => addSkill(w, key, value * scale * curve[growthDomain[key]].game)
  for (const [action, n] of Object.entries(usage)) {
    const keys = transfer[action as CourtChoice] ?? []
    const impact = 0.018 * Math.sqrt(n)
    for (const k of keys) gain(k, impact)
    if (action === '시그니처') w.mastery = clamp(w.mastery + 0.12 * Math.sqrt(n))
  }
  for (const key of ['read', 'focus', 'stamina', 'offball'] as Skill[]) gain(key, clamp(sec / 30000, 0, 0.06))
  me.r = translate(w.skills)
}
export function injury(w: CareerState, name: string, area: string, duration: number) {
  if (w.health.days || w.retired || w.pending) throw Error('부상 사건을 중복할 수 없습니다.')
  w.health = {
    name,
    area,
    days: duration,
    duration,
    limit: 0,
    rehab: '',
    history: [gameDate(w) + ' ' + name, ...w.health.history],
  }
  player(w).out = duration
  w.pending = {
    kind: 'health',
    title: '의무실 · ' + name,
    body: `오늘 ${area}에 통증이 왔다. 팀 의료진이 약 ${duration}일의 재활을 제안했다. 복귀 후에는 출전 시간이 제한된다.`,
    options: ['신중한 재활 · 더 긴 회복 기간', '표준 재활 · 점진적인 복귀'],
  }
  note(w, '건강', name, '정밀 검진을 마쳤다. 재활 일정을 정할 차례다.', true)
}
export function treat(w: CareerState, i: number) {
  if (w.pending?.kind !== 'health' || ![0, 1].includes(i)) throw Error('선택할 재활 계획이 없습니다.')
  w.health.rehab = i ? '표준 재활' : '신중한 재활'
  w.health.days = player(w).out = Math.ceil(w.health.duration * (i ? 1 : 1.24))
  w.pending = undefined
  refreshRole(w)
}
export function checkInjury(w: CareerState) {
  if (w.pending || w.retired || w.health.days || w.day > 320) return
  const r = rng(w.seed, 'injury', today(w))
  const chance =
    ((w.playedToday ? 0.006 : 0.00036) / w.talent.durability) *
    (1 +
      Math.max(0, w.workload - 58) * 0.035 +
      Math.max(0, 50 - w.energy) * 0.036 +
      Math.max(0, player(w).age - 30) * 0.07 +
      (w.health.limit ? 1.3 : 0))
  if (r() > chance) return
  const area = pick(r, ['발목', '무릎', '종아리', '허리', '어깨'])
  const big = r() < 0.055,
    medium = r() < 0.29
  injury(
    w,
    area + (big ? ' 인대 손상' : medium ? ' 염좌' : ' 통증'),
    area,
    Math.round(big ? 68 + r() * 102 : medium ? 12 + r() * 24 : 3 + r() * 6),
  )
}
