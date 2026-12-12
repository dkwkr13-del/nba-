import type { CareerState } from '../types/game'
import type { PublicView } from './world'
import { gmIDs } from './players'
import data from '../data/league.json' with { type: 'json' }
import { rng } from './math'

type View = CareerState | PublicView
export interface Claim {
  owner: string
  to: string
  year: number
  round: 1 | 2
  protect: 0 | 4 | 14
  swap: boolean
}
export type Office = {
  policy: '우승 도전' | '자산 수집' | '균형' | '절세'
  dead: number
  hard: '1st' | '2nd' | null
}
export function buildOffices(seed: string, year: number) {
  const offices: Record<string, Office> = {}
  for (const t of data.teams) {
    const front = t.front
    const style =
      year === 2026
        ? front.finance
        : ['Win-Now Spender', 'Cap Maximizer', 'Balanced', 'Tax Conscious'][
            Math.floor(rng(seed, 'owner', t.id)() * 4)
          ]
    const policy =
      style === 'Win-Now Spender'
        ? '우승 도전'
        : style === 'Tax Conscious'
          ? '절세'
          : style === 'Balanced'
            ? '균형'
            : '자산 수집'
    offices[t.id] = {
      policy,
      hard: year !== 2026 ? null : front.hard === '1st' ? '1st' : front.hard === '2nd' ? '2nd' : null,
      dead: year === 2026 ? front.dead : 0,
    }
  }
  return offices
}
export function payroll(w: View, id: string) {
  let p = w.offices[id]?.dead ?? 0
  for (const key of w.teams[id].roster) {
    const a = w.athletes[key]
    if (!a.two) p += a.pay
  }
  // A player's NBA salary is still owed during a G League assignment.
  if (w.loan?.team === id && !w.athletes.me.two) p += w.contract.pay
  return p
}
// Game tax model in $5m bands. Rates are simulation parameters.
export function taxBill(excess: number, repeat: boolean) {
  let tax = 0,
    band = 0
  while (excess > 0 && band < 4) {
    const x = Math.min(excess, 5e6)
    tax += x * ([1, 1.25, 2.5, 3.5][band] + (repeat ? 1 : 0))
    excess -= x
    band++
  }
  return Math.round(tax + Math.max(0, excess) * (repeat ? 5.5 : 4.5))
}
export function salaryReport(w: View, id: string) {
  const club = w.offices[id]
  const current = payroll(w, id)
  const scaled = (x: number) => Math.round((x * w.cap) / data.cba.salaryCap)
  const apron1 = scaled(data.cba.firstApron),
    apron2 = scaled(data.cba.secondApron)
  const floor = scaled(data.cba.salaryFloor),
    line = scaled(data.cba.luxuryTax)
  const repeat =
    w.nbaYears
      .filter((s) => s.year < w.year)
      .slice(0, 4)
      .filter((s) => s.teams.some((t) => t.id === id && t.tax > 0)).length >= 3
  const hard = club.hard === '1st' ? apron1 : club.hard === '2nd' ? apron2 : undefined
  const willing = { '우승 도전': 1.44, 균형: 1.23, '자산 수집': 1.07, 절세: 1.17 }[club.policy]
  return {
    policy: club.policy,
    payroll: current,
    dead: club.dead,
    room: Math.max(0, w.cap - current),
    floor,
    line,
    apron1,
    apron2,
    hard,
    repeat,
    tax: taxBill(current - line, repeat),
    budget: Math.round(w.cap * (willing - (repeat ? 0.035 : 0))),
  }
}

const claimsOverlap = (a: Claim, b: Claim) => {
  if (a.round !== b.round) return false
  const aTeams = a.swap ? [a.owner, a.to] : [a.owner],
    bTeams = b.swap ? [b.owner, b.to] : [b.owner]
  if (!aTeams.some((id) => bTeams.includes(id))) return false
  // A protected first can roll forward once. Refuse overlapping or back-to-back
  // outgoing firsts, including the possible roll. Swaps retain a first-round slot.
  const gap = a.round === 1 && !a.swap && !b.swap ? 1 : 0
  return a.year <= b.year + Number(!!b.protect) + gap && b.year <= a.year + Number(!!a.protect) + gap
}
function validClaim(w: CareerState, c: Claim) {
  return (
    gmIDs.includes(c.owner) &&
    gmIDs.includes(c.to) &&
    c.to !== c.owner &&
    Number.isInteger(c.year) &&
    c.year > w.year &&
    c.year <= w.year + 7 &&
    [1, 2].includes(c.round) &&
    typeof c.swap === 'boolean' &&
    [0, 4, 14].includes(c.protect) &&
    !(c.protect && (c.round === 2 || c.swap || c.year === w.year + 7))
  )
}
export function validClaims(w: CareerState) {
  return (
    Array.isArray(w.claims) &&
    w.claims.length <= 420 &&
    w.claims.every((c, i) => validClaim(w, c) && !w.claims.slice(0, i).some((a) => claimsOverlap(a, c)))
  )
}
export function canPromise(w: CareerState, c: Claim) {
  return w.day <= 190 && validClaim(w, c) && !w.claims.some((a) => claimsOverlap(a, c))
}
export function promisePick(w: CareerState, c: Claim) {
  if (!canPromise(w, c)) throw Error('중복되거나 양도할 수 없는 지명권입니다.')
  w.claims.push({ ...c })
}
export function describeClaim(c: Claim) {
  return (
    c.year +
    '년 ' +
    c.round +
    '라운드 · ' +
    c.owner +
    ' → ' +
    c.to +
    (c.swap ? ' 스왑' : c.protect ? ' 상위 ' + c.protect + '순위 보호' : ' 무보호')
  )
}
export function settlePicks(w: CareerState, order: string[]) {
  if (!validClaims(w) || order.length !== 60) throw Error('지명권 원장을 확인하세요.')
  for (const start of [0, 30])
    if (!gmIDs.every((k) => order.slice(start, start + 30).includes(k)))
      throw Error('구단별 원래 순번이 중복되었습니다.')
  const assigned = [...order],
    next: Claim[] = [],
    history: string[] = []
  for (const c of w.claims) {
    if (c.year !== w.year + 1) {
      next.push(c)
      continue
    }
    const offset = c.round === 1 ? 0 : 30
    const i = order.indexOf(c.owner, offset),
      j = order.indexOf(c.to, offset)
    let result = ''
    if (c.protect && i + 1 <= c.protect) {
      next.push({ ...c, year: c.year + 1, protect: 0 })
      result = '보호 발동 · 다음 해 무보호 이월'
    } else if (c.swap) {
      if (i < j) {
        assigned[i] = c.to
        assigned[j] = c.owner
        result = i + 1 + '번과 ' + (j + 1) + '번 교환'
      } else result = '교환 미행사'
    } else {
      assigned[i] = c.to
      result = i + 1 + '번 양도'
    }
    history.push(describeClaim(c) + ' · ' + result)
  }
  w.claims = next
  w.pickLog.unshift(...history)
  return assigned
}
