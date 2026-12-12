import type { Athlete, CareerState, Contract, DealKind, Offer, Team } from '../types/game'
import {
  canPromise,
  describeClaim,
  payroll,
  promisePick,
  salaryReport,
  settlePicks,
  type Claim,
} from './office'
import { nominate, vote } from './hall'
import { positions } from '../types/game'
import data from '../data/league.json' with { type: 'json' }
import { rules, levels, attacks, schemes } from '../data/rules'
import { buildSchedule, table } from './schedule'
import { avg, pick, clamp, rng, score, stats, sum, round, shuffle, range } from './math'
import { gmIDs, gmPlayer, nameFor, rookie } from './players'
import { player, refreshRole, contact, note, today, birthdayAge } from './world'

export const teamPayroll = payroll
export const capRoom = (w: CareerState, id: string) => Math.max(0, w.cap - teamPayroll(w, id))
const scale = (w: CareerState) => w.cap / data.cba.salaryCap
const minPay = (w: CareerState) => Math.round(data.cba.vetMinCapHit * scale(w))
const twoWay = (w: CareerState) => Math.round(data.cba.twoWaySalary * scale(w))
const replaceable = (w: CareerState, t: Team) => t.roster.filter((k) => k !== 'me').map((k) => w.athletes[k])
function ability(w: CareerState, t: Team) {
  const list = replaceable(w, t)
    .map((a) => score(a.r))
    .sort((a, b) => b - a)
  return avg(list.slice(0, 8))
}
function need(w: CareerState, t: Team) {
  const same = replaceable(w, t).filter((a) => a.pos === player(w).pos)
  return score(player(w).r) - Math.max(...same.map((a) => score(a.r)), rules[t.league].base - 10)
}
function roleFor(w: CareerState, t: Team) {
  const edge = need(w, t)
  return edge >= 2 ? '선발 후보' : edge >= -7 ? '로테이션' : '벤치 경쟁'
}
function offer(
  w: CareerState,
  team: string,
  kind: DealKind,
  pay: number,
  years: number,
  note: string,
  option: Offer['option'] = '없음',
): Offer {
  return {
    team,
    kind,
    pay: Math.max(0, Math.round(pay)),
    years,
    role: roleFor(w, w.teams[team]),
    note,
    option,
  }
}
export const interestScore = (w: CareerState) =>
  score(player(w).r) +
  w.exposure * 0.07 +
  w.academics * 0.04 +
  (w.season.gp ? (w.season.pts / w.season.gp) * 0.18 : 0)
export function schoolOffers(w: CareerState) {
  const r = rng(w.seed, 'college', w.year)
  const available = Object.values(w.teams)
    .filter((t) => t.league === 'NCAA')
    .map((t) => ({
      t,
      fit: interestScore(w) - ability(w, t) + r() * 5 + (w.interest.includes(t.id) ? 4 : 0),
    }))
    .sort((a, b) => a.fit - b.fit)
  const list: Offer[] = []
  if (w.academics >= 48) {
    for (const { t, fit } of available.filter((x) => x.fit >= -4 && x.t.id !== w.team).slice(0, 4)) {
      const nil = Math.max(0, fit + 2) * (w.fans * 0.18 + 280)
      list.push(offer(w, t.id, '장학금', nil, 1, '학비 지원 · 연간 NIL 예상액 포함'))
    }
    if (!list.length) list.push(offer(w, available.at(-1)!.t.id, '등록', 0, 1, '워크온 · 장학금 없이 경쟁'))
  }
  if (w.teams[w.team].league === 'NCAA' && w.grade < 4)
    list.unshift(
      offer(
        w,
        w.team,
        w.academics >= 48 ? w.contract.kind : '등록',
        w.academics >= 48 ? w.contract.pay : 0,
        1,
        w.academics >= 48 ? '현재 학교에서 계속 뛴다.' : '학업 기준 미달 · 지원 없이 재등록',
      ),
    )
  const overseas = offer(
    w,
    'KBL' + Math.floor(r() * 10),
    '해외',
    Math.max(25000, (interestScore(w) - 42) * 4100),
    1,
    '프로 육성 계약 · 대학 경로 종료',
  )
  list.push(overseas)
  return list
}
export function canSign(w: CareerState, o: Offer) {
  const t = w.teams[o.team]
  if (!t || !Number.isFinite(o.pay) || o.pay < 0 || !Number.isInteger(o.years) || o.years < 1 || o.years > 5)
    return false
  if (t.league !== 'NBA') return true
  if (o.kind === '콜업') {
    const policy = salaryReport(w, t.id)
    if (policy.hard && policy.payroll + o.pay > policy.hard) return false
  }
  if (o.kind === '신인') return w.draftRights === o.team && o.pay <= w.cap * 0.1
  if (o.kind === '투웨이') return o.pay <= twoWay(w) && w.history.filter((h) => h.league === 'NBA').length < 4
  if (o.pay > w.cap * 0.35 + 1) return false
  if (o.kind === '연장')
    return w.contract.team === o.team && !player(w).two && o.pay <= Math.max(w.contract.pay * 1.4, minPay(w))
  if (o.pay <= minPay(w)) return true
  // Own-player exception after three consecutive seasons. Other bidders need current room.
  const bird = w.team === t.id && w.history.slice(-3).filter((h) => h.team === t.id).length === 3
  return bird || o.pay <= capRoom(w, t.id) + (w.team === t.id ? player(w).pay : 0)
}
export function draftGrade(w: CareerState) {
  const me = player(w),
    s = w.season
  const production = (s.pts + 0.75 * s.reb + 1.3 * s.ast + 1.5 * (s.stl + s.blk) - s.tov) / Math.max(1, s.gp)
  const sample = s.gp / (s.gp + 15)
  const base = score(me.r)
  const translation = clamp((rules[w.teams[w.team].league].base - 61) * 0.08, -1, 1)
  const performance = clamp((production - 17) * 0.19, -2, 3.5) * sample
  // Teams can credit observed progress, never inspect the user's talent roll.
  const day = today(w)
  const prior = w.measurements.findLast((m) => m.day <= day - 365) ?? w.measurements[0]
  const scouting = clamp((base - prior.overall) * 0.35, 0, 3) * sample * clamp((day - prior.day) / 180, 0, 1)
  return round(
    base +
      scouting +
      translation +
      clamp(21 - me.age, -4, 3) * 0.6 +
      performance +
      (w.exposure - 60) * 0.013 +
      w.draftBoost * 0.47 -
      (w.health.days ? 3 : 0),
  )
}
export function clubGrade(w: CareerState, t: Team, a: Athlete, estimate: number) {
  const same = replaceable(w, t).filter((p) => p.pos === a.pos && !p.two && p.until > w.year + 1)
  const need =
    same.length === 0
      ? 1.25
      : same.length === 1
        ? 0.5
        : clamp((estimate - Math.max(...same.map((p) => score(p.r)))) * 0.07, -1.6, 0.45)
  const fit =
    t.offense === '포스트업'
      ? a.r.off
      : t.offense === '픽앤팝'
        ? a.r.sht
        : t.offense === '속공'
          ? a.r.ath
          : a.r.ply
  return (
    estimate +
    need +
    clamp((fit - score(a.r)) * 0.08, -1, 1) +
    clamp((t.youth - 50) * (21 - a.age) * 0.009, -1, 1)
  )
}
export function draft(w: CareerState) {
  if (w.draftBoard.length) throw Error('드래프트가 이미 확정됐습니다.')
  const r = rng(w.seed, w.year, 'draft')
  const pool: { id: string; estimate: number }[] = []
  if (w.year === 2026 && w.originYear === 2026) {
    for (const [i, p] of data.draft.entries()) {
      const a = gmPlayer(p, r)
      w.athletes[a.id] = a
      pool.push({ id: a.id, estimate: 84 - i * 0.22 + r() * 3 })
    }
  } else {
    for (const t of Object.values(w.teams).filter((t) =>
      ['NCAA', 'EU', 'G', 'KBL', 'B'].includes(t.league),
    )) {
      for (const a of replaceable(w, t)) {
        if (a.age < 19 || a.age > 22 || a.id.startsWith('pick')) continue
        const rating = score(a.r)
        if (rating < 60 && a.age < 21) continue
        pool.push({
          id: a.id,
          estimate: rating + (a.potential - rating) * 0.35 + (22 - a.age) * 0.9 + (r() - 0.5) * 6,
        })
      }
    }
    for (const i of range(82)) {
      const id = 'pick-' + w.year + '-' + i
      const a = rookie('NBA', 'NBA', id, i, r, Math.round(77 - i * 0.24 + (r() - 0.5) * 6), true)
      a.age = 19 + Math.floor(r() * 4)
      w.athletes[id] = a
      pool.push({ id, estimate: score(a.r) + (22 - a.age) + (r() - 0.5) * 5 })
    }
  }
  const eligible = w.declared && !w.drafted && !w.retired
  if (eligible) pool.push({ id: 'me', estimate: draftGrade(w) + (r() - 0.5) * 5 })
  pool.sort((a, b) => b.estimate - a.estimate)
  // Lottery order is a weighted draw without replacement among non-playoff teams.
  const standings = table(w.teams, 'NBA').reverse()
  const post = new Set(w.series.filter((s) => s.league === 'NBA' && s.round === 0).flatMap((s) => [s.a, s.b]))
  const lottery = standings.filter((t) => !post.has(t.id)).slice(0, 14)
  const lotteryTeams = new Set(lottery.map((t) => t.id))
  const drawn: string[] = []
  for (let i = 0; i < 4; i++) {
    const weights = lottery.map(
      (t) =>
        [140, 140, 140, 125, 105, 90, 75, 60, 45, 30, 20, 15, 10, 5][
          standings.filter((c) => !post.has(c.id)).indexOf(t)
        ] ?? 5,
    )
    let draw = r() * sum(weights)
    const index = weights.findIndex((n) => (draw -= n) <= 0)
    drawn.push(lottery.splice(index, 1)[0].id)
  }
  const order = settlePicks(w, [
    ...drawn,
    ...lottery.map((t) => t.id),
    ...standings.filter((t) => !lotteryTeams.has(t.id)).map((t) => t.id),
    ...standings.map((t) => t.id),
  ])
  for (let i = 0; i < 60; i++) {
    const t = w.teams[order[i]]
    let best = 0,
      bestGrade = -Infinity
    for (let j = 0; j < Math.min(pool.length, 12); j++) {
      const target = pool[j]
      const evaluation = clubGrade(w, t, w.athletes[target.id], target.estimate)
      if (evaluation > bestGrade) {
        best = j
        bestGrade = evaluation
      }
    }
    const [p] = pool.splice(best, 1)
    w.draftBoard.push(p.id)
    const a = w.athletes[p.id]
    w.draftHistory.unshift(`${w.year + 1} · ${i + 1}순위 · ${t.id} · ${a.name}`)
    if (p.id === 'me') {
      w.drafted = `${w.year + 1}년 ${i + 1}순위 · ${t.id}`
      w.draftRights = t.id
      w.draftSlot = i + 1
      w.awards.push(w.drafted)
    } else {
      a.pay = Math.round(w.cap * (i < 30 ? 0.081 - i * 0.0021 : 0.011))
      a.until = w.year + (i < 30 ? 5 : 3)
      a.two = false
      // Bind rights now. Actual team changes wait for the next league year.
      w.picks[p.id] = t.id
    }
  }
  if (w.nbaYears[0]?.year === w.year) w.nbaYears[0].draftIds = [...w.draftBoard]
  if (eligible && !w.drafted) w.drafted = w.year + 1 + '년 미지명'
  if (eligible)
    note(
      w,
      '커리어',
      w.drafted,
      w.draftRights
        ? '내 이름이 불렸다. 모자를 건네받고 무대 위로 걸어 나갔다.'
        : '마지막 순번까지 내 이름은 없었다. 에이전트와 다시 통화할 시간이다.',
      true,
    )
  note(
    w,
    '세계',
    w.year + 1 + ' NBA 드래프트 1순위',
    order[0] + ' · ' + w.athletes[w.draftBoard[0]].name,
    true,
  )
  // Keep only unsigned invitees who already have a club.
  for (const p of pool) if (p.id.startsWith('pick-') || p.id.startsWith('d27-')) delete w.athletes[p.id]
}
export function freeOffers(w: CareerState, midseason = false) {
  const a = player(w),
    rating = score(a.r)
  const r = rng(w.seed, 'free', w.year, w.day)
  const list: Offer[] = []
  if (w.draftRights) {
    if (midseason) return []
    const i = w.draftSlot ? w.draftSlot - 1 : Math.max(0, w.draftBoard.indexOf('me'))
    list.push(
      offer(
        w,
        w.draftRights,
        '신인',
        w.cap * (i < 30 ? 0.081 - i * 0.0021 : 0.011),
        i < 30 ? 4 : 2,
        '드래프트 권리를 보유한 구단의 신인 계약',
        i < 30 ? '팀' : '없음',
      ),
    )
  } else if (w.drafted || w.teams[w.team].league === 'NBA') {
    const candidates = table(w.teams, 'NBA')
      .map((t) => {
        const treasury = salaryReport(w, t.id)
        const pressure = clamp(((treasury.payroll - treasury.budget) / w.cap) * 5, 0, 2)
        const timeline =
          treasury.policy === '우승 도전' && a.age >= 25 && rating >= 78
            ? 1
            : treasury.policy === '자산 수집' && a.age <= 23
              ? 0.9
              : 0
        const recentRole =
          w.teams[w.team].league === 'NBA' && !midseason
            ? clamp((w.season.gp - 40) / 4 + (w.trust - 50) * 0.05, -10, 2)
            : 0
        const value =
          rating +
          timeline -
          pressure +
          recentRole +
          need(w, t) * 0.15 +
          w.exposure * 0.044 +
          w.draftBoost * 0.4 +
          (w.agent === '리버스' ? 1.2 : w.agent ? 0.6 : 0) +
          (w.teams[w.team].league === 'NBA' ? 2 : 0) +
          r() * 3 -
          (a.age > 32 ? (a.age - 32) * 0.65 : 0) -
          (w.health.days > 0 ? 4 : 0)
        return { t, value }
      })
      .filter((x) => x.value >= (midseason ? 75 : 73))
      .sort((x, y) => y.value - x.value)
    for (const { t, value } of candidates.slice(0, 4)) {
      const pay = Math.min(0.335 * w.cap, Math.max(minPay(w), w.cap * 0.013 * Math.pow(1.18, value - 74)))
      const isTwo = value < 76 && w.history.filter((h) => h.league === 'NBA').length < 4
      const kind = isTwo ? '투웨이' : midseason ? '콜업' : '일반'
      const o = offer(
        w,
        t.id,
        kind,
        isTwo ? twoWay(w) : pay,
        isTwo || midseason ? 1 : value >= 88 ? 4 : 2,
        midseason ? '시즌 중 합류' : isTwo ? 'G리그 연계 계약' : 'FA 시장 제안',
        value >= 87 && !midseason ? '선수' : '없음',
      )
      if (!canSign(w, o)) {
        o.pay = Math.max(minPay(w), capRoom(w, t.id))
        o.years = 1
        o.option = '없음'
        o.note = '남은 샐러리캡 또는 최저 연봉 제안'
      }
      if (canSign(w, o)) list.push(o)
    }
  }
  if (midseason) return list
  for (const lg of ['EU', 'KBL', 'B', 'G'] as const) {
    const t = pick(r, table(w.teams, lg))
    const pay =
      lg === 'G'
        ? 47000
        : Math.round((lg === 'EU' ? 280000 : 135000) * Math.pow(1.08, rating - rules[lg].base))
    list.push(
      offer(w, t.id, lg === 'G' ? 'G리그' : '해외', pay, 1, lg === 'G' ? 'NBA 콜업 기회' : '해외 프로 계약'),
    )
  }
  return list
}
export function ask(w: CareerState, i: number) {
  const o = w.pending?.offers?.[i]
  if (!o || o.asked || !w.agent || !['일반', '해외', '연장'].includes(o.kind))
    throw Error('에이전트가 협상 가능한 제안이 아닙니다.')
  const counter = { ...o, pay: Math.round(o.pay * 1.08) }
  const accepts = rng(w.seed, 'ask', w.year, w.day, o.team)() < 0.56 && canSign(w, counter)
  o.asked = true
  if (accepts) o.pay = counter.pay
  o.note = accepts ? '연봉 8% 인상에 합의' : '구단이 원안을 유지했다.'
}
export function agree(w: CareerState, i: number) {
  const o = w.pending?.offers?.[i]
  if (!o || !canSign(w, o)) throw Error('유효한 제안이 아닙니다.')
  const now = w.pending?.kind === 'release' || (['콜업', '투웨이'].includes(o.kind) && w.day < 260)
  const start = w.year + (now ? 0 : 1)
  const contract: Contract = {
    team: o.team,
    kind: o.kind,
    pay: o.pay,
    start,
    until: start + o.years,
    option: o.option,
    role: o.role,
  }
  if (now) {
    if (w.teams[w.team].league !== w.teams[o.team].league) {
      w.season = stats()
      player(w).stats = stats()
    }
    changeTeam(w, o.team)
    w.contract = contract
    const a = player(w)
    a.pay = o.pay
    a.until = contract.until
    a.two = o.kind === '투웨이'
    settleRoster(w)
  } else w.nextContract = contract
  w.contracts.unshift({ ...contract })
  w.pending = undefined
  if (w.teams[o.team].league === 'NBA') w.draftRights = undefined
  note(
    w,
    '커리어',
    w.teams[o.team].name + ' · ' + o.kind,
    '계약서에 서명했다. ' +
      o.years +
      '년, ' +
      o.role +
      '. ' +
      (now ? '바로 팀에 합류한다.' : '다음 시즌에 합류한다.'),
    true,
  )
}
export function changeTeam(w: CareerState, team: string) {
  if (!w.teams[team]) throw Error('팀을 찾을 수 없습니다.')
  if (team === w.team) return
  const old = w.teams[w.team],
    t = w.teams[team]
  old.roster = old.roster.filter((id) => id !== 'me')
  if (!t.roster.includes('me')) t.roster.push('me')
  const before = w.contacts.find((c) => c.id === 'coach' + old.id)
  if (before) before.role = '이전 감독'
  w.team = team
  w.trust = 45
  w.teamwork = 43
  const current = w.contacts.find((c) => c.id === 'coach' + team)
  if (current) {
    current.role = '감독'
    current.name = t.coach
    w.trust = current.trust
  } else w.contacts.push(contact('coach' + team, t.coach, '감독', 45))
  for (const c of w.contacts) if (c.role === '동료' && !t.roster.includes(c.id)) c.role = '옛 동료'
  const friend = t.roster.find((id) => id !== 'me' && id !== w.rival)
  if (friend && !w.contacts.some((c) => c.id === friend))
    w.contacts.push(contact(friend, w.athletes[friend].name, '동료'))
  refreshRole(w)
}
export function beginGuest(w: CareerState, team: string) {
  if (w.homeTeam || w.loan || !['AAU', 'SL', 'INT'].includes(w.teams[team]?.league))
    throw Error('임시 등록 불가')
  w.homeTeam = w.team
  w.guest = { trust: w.trust, teamwork: w.teamwork, stats: player(w).stats }
  player(w).stats = stats()
  changeTeam(w, team)
}
export function endGuest(w: CareerState) {
  if (!w.homeTeam) return
  changeTeam(w, w.homeTeam)
  if (w.guest) {
    w.trust = w.guest.trust
    w.teamwork = w.guest.teamwork
    player(w).stats = w.guest.stats
  }
  w.guest = undefined
  w.homeTeam = ''
}

export function requestTrade(w: CareerState, target: string) {
  if (
    w.teams[w.team].league !== 'NBA' ||
    w.retired ||
    w.nextContract ||
    w.teams[target]?.league !== 'NBA' ||
    w.team === target ||
    today(w) - w.lastTrade < 80 ||
    w.day > 190
  )
    throw Error('이 시점에 요청할 수 없는 트레이드입니다.')
  w.preferredTeam = target
  w.lastTrade = today(w)
  note(
    w,
    '커리어',
    '이적 요청',
    '에이전트가 ' + w.teams[target].name + ' 이적 의사를 전달했다. 구단이 제안을 검토한다.',
    true,
  )
}
function tradeAllowed(w: CareerState, a: Team, b: Team, x: Athlete, y: Athlete) {
  if (x.two !== y.two || x.out > 0 || y.out > 0) return false
  const fits = (team: Team, out: number, incoming: number) => {
    const { payroll: total, hard } = salaryReport(w, team.id)
    if (hard && total + incoming - out > hard && incoming > out) return false
    if (total + incoming - out <= w.cap) return true
    if (total > data.cba.firstApron * scale(w)) return incoming <= out
    return incoming <= out * 1.25 + 250000
  }
  return fits(a, x.pay, y.pay) && fits(b, y.pay, x.pay)
}
function exchangePlayer(w: CareerState, team: Team, dest: Team, b: Athlete) {
  dest.roster = dest.roster.filter((id) => id !== b.id)
  team.roster.push(b.id)
  changeTeam(w, dest.id)
  w.contract = { ...w.contract, team: dest.id }
  w.contracts.unshift({ ...w.contract })
  w.lastTrade = today(w)
  note(w, '커리어', '트레이드 성사', b.name + '과 유니폼을 맞바꿨다. 새 팀은 ' + dest.name + '.', true)
}
// The front office can move the player independently, but only with a legal salary match.
export function frontOffice(w: CareerState) {
  const a = player(w),
    t = w.teams[w.team]
  if (
    w.retired ||
    w.pending ||
    w.loan ||
    w.nextContract ||
    w.preferredTeam ||
    today(w) - w.lastTrade < 80 ||
    t.league !== 'NBA' ||
    a.out ||
    w.day > 190
  )
    return
  const r = rng(w.seed, 'office', w.year, w.day)
  if (a.two) {
    if (w.season.gp < 9 && (w.trust < 25 || (w.trust < 46 && r() < 0.23))) {
      const offers = freeOffers(w).filter((o) => w.teams[o.team].league !== 'NBA')
      w.pending = {
        kind: 'release',
        title: '투웨이 계약 종료',
        body: t.name + '에서 계약 종료를 알렸다. 새 구단을 선택하면 즉시 합류한다.',
        offers,
        options: offers.map((o) => w.teams[o.team].name + ' · ' + o.kind),
      }
      note(
        w,
        '커리어',
        '투웨이 계약 종료',
        '프런트에서 전화를 받았다. 새로운 팀에서 실전을 이어갈 기회를 찾는다.',
        true,
      )
    }
    return
  }
  if (w.contract.kind === '신인' && w.year === w.contract.start) return
  const risk = w.trust < 12 ? 1 : w.trust < 40 ? 0.27 : t.wins < t.losses && a.age > 28 ? 0.11 : 0.045
  if (r() > risk) return
  const partners = gmIDs.filter((id) => id !== t.id).map((id) => w.teams[id])
  const candidates = partners.flatMap((other) =>
    replaceable(w, other)
      .filter((p) => Math.abs(score(p.r) - score(a.r)) <= 5 && tradeAllowed(w, t, other, a, p))
      .map((p) => ({
        other,
        p,
        fit: need(w, other) + (t.wins < t.losses ? (a.age - p.age) * 0.65 : score(p.r) - score(a.r)),
      })),
  )
  const best = candidates.sort((x, y) => y.fit - x.fit)[0]
  if (best && (best.fit >= -4 || w.trust < 12)) exchangePlayer(w, t, best.other, best.p)
}
export function tryTrade(w: CareerState) {
  if (!w.preferredTeam) return
  const team = w.teams[w.team],
    dest = w.teams[w.preferredTeam],
    a = player(w)
  w.preferredTeam = ''
  const suitable = replaceable(w, dest).filter(
    (b) => Math.abs(score(a.r) - score(b.r)) < 6 && tradeAllowed(w, team, dest, a, b),
  )
  const r = rng(w.seed, 'request', today(w))
  if (!suitable.length || r() > 0.5) {
    note(
      w,
      '커리어',
      '거래 결렬',
      '양쪽 구단의 조건이 맞지 않았다. 감독과 남은 시즌의 역할을 논의한다.',
      true,
    )
    w.trust = clamp(w.trust - 4)
    return
  }
  exchangePlayer(w, team, dest, pick(r, suitable))
}
export function aiMarket(w: CareerState) {
  const r = rng(w.seed, 'market', today(w))
  const list = shuffle(r, gmIDs)
  let n = 0
  for (let i = 0; i < list.length; i += 2) {
    const a = w.teams[list[i]],
      b = w.teams[list[i + 1]]
    const candidates = replaceable(w, a).filter((p) => !p.two)
    const incoming = replaceable(w, b).filter((p) => !p.two)
    const contender = a.wins > a.losses
    const x = pick(r, candidates)
    const y = incoming.find(
      (p) =>
        Math.abs(score(p.r) - score(x.r)) <= 4 &&
        tradeAllowed(w, a, b, x, p) &&
        (contender ? score(p.r) > score(x.r) : p.age < x.age),
    )
    if (!y) continue
    const gain = score(y.r) - score(x.r)
    const buyer = gain > 0 ? a : b,
      seller = gain > 0 ? b : a
    let claim: Claim | undefined
    if (Math.abs(gain) >= 2 && buyer.wins >= buyer.losses) {
      const offer: Claim = {
        owner: buyer.id,
        to: seller.id,
        year: w.year + 1,
        round: Math.abs(gain) >= 3 ? 1 : 2,
        protect: Math.abs(gain) >= 3 ? 14 : 0,
        swap: false,
      }
      if (offer.round === 1 && w.offices[buyer.id].policy === '우승 도전' && r() < 0.4) {
        offer.swap = true
        offer.protect = 0
      }
      if (!canPromise(w, offer)) continue
      claim = offer
    }
    if (claim) promisePick(w, claim)
    a.roster[a.roster.indexOf(x.id)] = y.id
    b.roster[b.roster.indexOf(y.id)] = x.id
    note(
      w,
      '세계',
      '트레이드 · ' + a.id + ' ↔ ' + b.id,
      x.name + ' → ' + b.id + ' / ' + y.name + ' → ' + a.id + (claim ? ' · ' + describeClaim(claim) : ''),
    )
    if (++n >= 2) break
  }
}
export function settleRoster(w: CareerState) {
  const free = new Set(w.free)
  for (const id of gmIDs) {
    const t = w.teams[id]
    for (const two of [false, true]) {
      const group = t.roster.filter((k) => w.athletes[k].two === two)
      const limit = two ? 3 : 15
      const byMerit = group
        .filter((k) => k !== 'me')
        .sort((x, y) => score(w.athletes[x].r) - score(w.athletes[y].r))
      for (let i = 0; i < group.length - limit; i++) {
        const key = byMerit[i]
        t.roster.splice(t.roster.indexOf(key), 1)
        free.add(key)
      }
    }
  }
  const pool = Array.from(free)
    .filter((id) => w.athletes[id] && id !== 'me')
    .sort((a, b) => score(w.athletes[b].r) - score(w.athletes[a].r))
  // A capped-out team can still add a player at the model's minimum salary.
  for (const id of shuffle(rng(w.seed, 'fa', w.year), gmIDs)) {
    const t = w.teams[id],
      r = rng(w.seed, 'vacancy', id, w.year)
    const standard = () => t.roster.filter((k) => !w.athletes[k].two).length
    while (standard() < 14) {
      const slot = standard()
      let a: Athlete
      if (pool.length) {
        const need = positions.find((p) => t.roster.filter((k) => w.athletes[k].pos === p).length < 2)
        const i = pool
          .slice(0, 12)
          .findIndex(
            (id) =>
              w.athletes[id].pos === need && w.athletes[id].pay <= Math.max(minPay(w), capRoom(w, t.id)),
          )
        const key = pool.splice(Math.max(0, i), 1)[0]
        a = w.athletes[key]
      } else {
        const key = 'walk-' + w.year + '-' + id + '-' + slot
        a = rookie('NBA', id, key, slot, r, 65 + r() * 8)
        w.athletes[key] = a
      }
      a.pay = Math.round(
        clamp(
          w.cap * Math.max(0.015, (score(a.r) - 64) * 0.007),
          minPay(w),
          Math.max(capRoom(w, id), minPay(w)),
        ),
      )
      a.two = false
      a.until = w.year + 1 + Math.floor(r() * 3)
      t.roster.push(a.id)
    }
  }
  for (const k of pool.slice(55)) delete w.athletes[k]
  w.free = pool.slice(0, 55)
}
function ageClubs(w: CareerState) {
  const r = rng(w.seed, 'age', w.year)
  const free = new Set<string>()
  const alumni: { a: Athlete; to: 'HS' | 'NCAA' | 'G' }[] = []
  for (const k of w.free)
    if (w.athletes[k] && w.athletes[k].age < 36) free.add(k)
    else delete w.athletes[k]
  for (const a of Object.values(w.athletes)) {
    a.stats = stats()
    if (a.id === 'me') continue
    a.age++
    a.out = 0
    const delta = a.age < 23 ? 2.15 : a.age <= a.peak ? 0.68 : -(a.age - a.peak) * 0.38
    for (const k of Object.keys(a.r) as (keyof typeof a.r)[]) {
      a.r[k] = clamp(
        Math.round(a.r[k] + Math.min(delta, Math.max(0, a.potential - score(a.r))) + (r() - 0.5) * 3),
        10,
        99,
      )
    }
  }
  for (const t of Object.values(w.teams)) {
    const league = t.league
    const retained: string[] = []
    const budget = league === 'NBA' ? salaryReport(w, t.id) : undefined
    const youth = ['U14', 'HS', 'AAU', 'NCAA'].includes(league)
    for (const id of t.roster) {
      if (id === 'me') {
        if (!w.retired) retained.push(id)
        continue
      }
      const a = w.athletes[id]
      if (w.picks[id]) continue
      if (league === 'SL') {
        delete w.athletes[id]
        continue
      }
      const graduate = youth && a.age >= levels[league] + (league === 'U14' ? 2 : 4)
      if (
        graduate &&
        league !== 'AAU' &&
        (id === w.rival || w.contacts.some((c) => c.id === id) || score(a.r) >= rules[league].base + 6)
      ) {
        alumni.push({ a, to: league === 'U14' ? 'HS' : league === 'HS' ? 'NCAA' : 'G' })
        continue
      }
      if (graduate || a.age >= 43 || (a.age >= 35 && r() < (a.age - 34) * 0.105)) {
        if (league === 'NBA') nominate(w, a.id, a.name)
        delete w.athletes[id]
        continue
      }
      if (league === 'NBA' && a.until <= w.year) {
        const renew = Math.round(clamp(w.cap * (score(a.r) - 65) * 0.008, minPay(w), w.cap * 0.35))
        const costly = budget && budget.payroll - a.pay + renew > budget.budget
        if (r() < (costly ? 0.75 : 0.42) || a.two) {
          free.add(id)
          continue
        }
        a.pay = renew
        a.until = w.year + 1 + Math.floor(r() * 4)
      }
      retained.push(id)
    }
    t.roster = retained
    const loses = t.wins < t.losses
    if (r() < (loses ? 0.25 : 0.055)) {
      t.coach = nameFor(r, league, t.id)
      t.offense = pick(r, attacks)
      t.defense = pick(r, schemes)
      t.youth = 25 + Math.floor(r() * 61)
      if (t.id === w.team && !w.retired) {
        w.trust = 46
        for (const c of w.contacts)
          if (c.role === '감독') {
            c.role = '이전 감독'
            c.id += '-' + w.year
          }
        w.contacts.push(contact('coach' + w.team, t.coach, '감독'))
        note(
          w,
          '커리어',
          '감독 교체',
          '새 감독 ' + t.coach + '의 첫 주문은 ' + t.offense + '. 출전 경쟁이 다시 시작됐다.',
          true,
        )
      }
    }
    t.wins = t.losses = t.pf = t.pa = 0
    if (league === 'NBA') continue
    let count = 0
    while (t.roster.filter((id) => id !== 'me').length < (league === 'G' ? 12 : 11)) {
      const id = t.id + '-' + w.year + '-' + count++
      const slot = positions.findIndex((p) => t.roster.filter((k) => w.athletes[k].pos === p).length < 2)
      const bias =
        league === 'NCAA'
          ? 9 - Number(t.id.slice(4)) * 0.5
          : league === 'INT'
            ? t.id === 'INT1'
              ? 11
              : 0
            : 0
      const base = rules[league].base + bias + (r() - 0.5) * 13 - (youth ? 3 : 0)
      const a = rookie(league, t.id, id, slot < 0 ? Math.floor(r() * 5) : slot, r, base, youth)
      a.until = w.year + 1
      t.roster.push(id)
      w.athletes[id] = a
    }
  }
  for (const { a, to } of alumni) {
    const teams = Object.values(w.teams)
      .filter((t) => t.league === to && t.roster.length < 15)
      .map((t) => ({ t, fit: Math.abs(ability(w, t) - score(a.r)) + r() * 4 }))
    const next = teams.sort((x, y) => x.fit - y.fit)[0]?.t
    if (!next) {
      delete w.athletes[a.id]
      continue
    }
    a.pay = to === 'G' ? 47000 : 0
    a.until = w.year + 1
    next.roster.push(a.id)
    const known = w.contacts.find((c) => c.id === a.id)
    if (known) {
      const text = w.year + '년 ' + next.name + ' 합류'
      known.memory.unshift(text)
      note(w, '관계', a.name + '의 새 출발', text + '. 코트에서 다시 만날 날을 기다린다.', true)
    }
  }
  for (const [key, team] of Object.entries(w.picks)) {
    w.teams[team].roster.push(key)
    free.delete(key)
  }
  w.free = Array.from(free)
  w.retiredStars = w.retiredStars.slice(0, 200)
}
export function installNextSeason(w: CareerState) {
  endGuest(w)
  const old = w.teams[w.team].league
  w.year++
  w.day = 0
  for (const club of Object.values(w.offices)) {
    club.dead = 0
    club.hard = null
  }
  vote(w)
  w.cap = Math.round(w.cap * (1.02 + rng(w.seed, 'salary', w.year)() * 0.05))
  ageClubs(w)
  if (!w.retired) {
    if (w.nextContract) {
      const o = w.nextContract
      changeTeam(w, o.team)
      w.contract = { ...o }
      const a = player(w)
      a.pay = o.pay
      a.two = o.kind === '투웨이'
      a.until = o.until
    }
    w.grade = old === w.teams[w.team].league ? w.grade + 1 : 1
    player(w).age = birthdayAge(w)
    if (w.teams[w.team].league === 'NBA') w.invited = false
  }
  w.nextContract = undefined
  settleRoster(w)
  w.goal = undefined
  w.finals = {}
  w.nbaLines = {}
  w.picks = {}
  w.draftBoard = []
  w.declared = false
  w.draftBoost = 0
  w.invited = false
  w.schedule = buildSchedule(w.teams, w.year, w.seed)
  w.series = []
  w.champions = {}
  w.awards = []
  w.interest = []
  w.season = stats()
  w.post = stats()
  w.camp = false
  w.playedToday = false
  w.preferredTeam = ''
  w.energy = clamp(w.energy + 12)
  w.trust = 50 + (w.trust - 50) * 0.78
  w.confidence = 50 + (w.confidence - 50) * 0.68
  refreshRole(w)
  note(
    w,
    '세계',
    w.year + '–' + String(w.year + 1).slice(-2) + ' 시즌 개막',
    w.retired
      ? '새 세대의 도전이 시작된다.'
      : w.teams[w.team].name + '에서 새 시즌을 맞는다. 감독의 첫 주문은 ' + w.coachGoal + '.',
    true,
  )
}
