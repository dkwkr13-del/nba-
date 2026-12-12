import type { CareerState, CourtChoice, Drill, Skill } from '../types/game'
import { drills } from '../types/game'
import { training } from '../data/rules'
import { clamp, rng, score, pick, round } from './math'
import { player, gameDate, note, refreshRole, birthdayAge, today } from './world'
import { skillKeys, translate } from './players'

export function changePlan(w: CareerState, plan: Drill[], intensity: number) {
  if (plan.length !== 7 || !plan.every((d) => drills.includes(d)) || ![1, 2, 3].includes(intensity))
    throw Error('일주일 훈련 일정을 다시 확인해 주세요.')
  w.plan = [...plan]
  w.intensity = intensity
}
export const weekday = (w: Pick<CareerState, 'year' | 'day'>, day = w.day) =>
  (new Date(Date.UTC(w.year, 7, day + 1)).getUTCDay() + 6) % 7
const physical: Skill[] = ['speed', 'jump', 'stamina', 'power', 'dunk']
function addSkill(w: CareerState, k: Skill, v: number) {
  w.skills[k] = clamp(w.skills[k] + v, 5, Math.min(99, player(w).potential + 13))
}
export function practice(w: CareerState, override?: Drill) {
  const a = player(w)
  a.age = birthdayAge(w)
  if (w.retired) return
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
  w.energy = round(clamp(w.energy + (rest ? 19 : 11.5) - load - (w.workload > 70 ? 4 : 0)))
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
  const age = a.age + w.day / 365
  const gap = a.potential - before
  const ceiling = clamp(gap / 12, 0.03, 1.08)
  const growth = a.age < 18 ? 4.65 : a.age < 22 ? 3.9 : a.age < 25 ? 2.45 : a.age < a.peak ? 0.9 : 0.18
  const learning =
    ceiling *
    (w.difficulty === '성장' ? 1.14 : w.difficulty === '도전' ? 0.93 : 1) *
    (w.trainer ? 1.1 : 1) *
    (w.camp ? 1.09 : 1) *
    (0.75 + w.energy * 0.0025) *
    (0.9 + w.skills.discipline * 0.0016) *
    (1 - w.stress * 0.002) *
    (hurt ? 0.26 : 1)
  const progress = (growth * learning) / 365
  const maturation = a.age < 19 ? 1 + 0.36 * Math.cos((age - w.growthAge) * 0.92) : 1
  const selected = training[focus]
  for (const k of skillKeys) {
    const motor = physical.includes(k)
    const decay =
      (Math.max(0, a.age - a.peak) * (motor ? 0.66 : ['read', 'lead', 'focus'].includes(k) ? 0.05 : 0.21)) /
      365
    const practiceGain = selected.includes(k) ? Math.min(4.6, 15 / selected.length) * scale : 0
    const delta = progress * (0.72 + practiceGain) * (motor ? maturation : 1) * (0.65 + r() * 0.7) - decay
    addSkill(w, k, delta)
  }
  if (a.age < 20 && a.height < w.targetHeight) {
    const days = Math.max(1, Math.round((20 - a.age) * 365))
    if (r() < clamp(((w.targetHeight - a.height) * maturation) / days, 0, 1)) {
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
  if (!sec) return
  const scale = clamp((me.potential - score(me.r)) / 12, 0.015, 1) * (me.age < 24 ? 1 : 0.28)
  for (const [action, n] of Object.entries(usage)) {
    const keys = transfer[action as CourtChoice] ?? []
    const impact = 0.018 * Math.sqrt(n) * scale
    for (const k of keys) addSkill(w, k, impact)
    if (action === '시그니처') w.mastery = clamp(w.mastery + 0.12 * Math.sqrt(n))
  }
  for (const key of ['read', 'focus', 'stamina', 'offball'] as Skill[])
    addSkill(w, key, clamp(sec / 30000, 0, 0.06) * scale)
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
    (w.playedToday ? 0.006 : 0.00036) *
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
