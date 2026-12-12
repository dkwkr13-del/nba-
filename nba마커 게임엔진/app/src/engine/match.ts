import type {
  Athlete,
  CareerState,
  CourtChoice,
  Fixture,
  GameEvent,
  Line,
  Match,
  Mode,
  Report,
  Side,
  Situation,
  Team,
} from '../types/game'
import { modes, positions } from '../types/game'
import { rules } from '../data/rules'
import { clamp, rng, score, stats, sum, weighted, type Random } from './math'
import { modifiers } from './traits'
import { rotationRank } from './players'
import { ballOptions as ball, defensiveFilm, passingLanes } from './tactics'
import { sideOf } from './world'

const sides = [0, 1] as const
const other = (s: Side): Side => (s === 0 ? 1 : 0)
const club = (w: CareerState, m: Match, s: Side) => w.teams[s ? m.fixture.away : m.fixture.home]
const ids = (w: CareerState, m: Match, s: Side) => club(w, m, s).roster
const pos = (a: Athlete) => positions.indexOf(a.pos)
const size = (a: Athlete) => clamp((a.height - 190) / 26, -1.5, 1.5)
const onCourt = (m: Match) => m.lineups.some((l) => l.includes('me'))

function twoWayLimit(w: CareerState, t: Team, stage: Fixture['stage']) {
  return t.league === 'NBA' && w.athletes.me.two && (w.season.gp >= 50 || stage !== '정규')
}
function starters(w: CareerState, t: Team, stage: Fixture['stage']) {
  const candidates = t.roster
    .map((id) => w.athletes[id])
    .filter(
      (p) =>
        p.out <= 0 &&
        !(p.id === 'me' && (w.health.days > 0 || w.health.limit > 0 || twoWayLimit(w, t, stage))),
    )
  if (candidates.length < 5) throw Error('출전 가능한 선수가 다섯 명보다 적습니다.')
  const ranked = candidates.map((a) => ({ a, fit: rotationRank(w, t, a) })).sort((x, y) => y.fit - x.fit)
  const court: string[] = []
  for (const i of [0, 4, 1, 3, 2]) {
    let pick = ranked[0],
      best = -Infinity
    for (const o of ranked) {
      if (court.includes(o.a.id)) continue
      const v = o.fit - Math.abs(i - pos(o.a)) * 4
      if (v > best) {
        best = v
        pick = o
      }
    }
    court[i] = pick.a.id
  }
  return court
}
function makeBox(w: CareerState, f: Fixture, starting: string[][]) {
  const box: Record<string, Line> = {}
  for (const s of sides) {
    for (const id of w.teams[s ? f.away : f.home].roster) {
      const a = w.athletes[id],
        starter = starting[s].includes(id)
      box[id] = {
        id,
        name: a.name,
        pos: a.pos,
        ...stats(),
        energy: id === 'me' ? w.energy : 100,
        starter,
        gs: +starter,
      }
    }
  }
  return box
}
export function openMatch(w: CareerState, f: Fixture, mode: Mode): Match {
  if (f.result || !modes.includes(mode)) throw Error('이미 끝났거나 잘못된 경기입니다.')
  const cfg = rules[f.league]
  const lineups: [string[], string[]] = [
    starters(w, w.teams[f.home], f.stage),
    starters(w, w.teams[f.away], f.stage),
  ]
  const logId = [w.year, f.day, f.home, f.away].join('-')
  const opening = rng(w.seed, 'jump', logId)() < 0.5 ? 0 : 1
  return {
    fixture: f,
    score: [0, 0],
    period: 1,
    clock: cfg.seconds,
    shotClock: cfg.clock,
    opening,
    possession: opening,
    trip: 1,
    lineups,
    box: makeBox(w, f, lineups),
    fouls: [0, 0],
    timeouts: [4, 4],
    actions: [],
    seq: 0,
    logId,
    ended: false,
    mode,
    run: 0,
    streak: opening,
    guide: '점프볼',
    touches: {},
    verdict: 0,
    involved: 0,
    ...defensiveFilm(w, f),
  }
}
function rotate(w: CareerState, m: Match) {
  const cfg = rules[m.fixture.league]
  for (const s of sides) {
    const t = club(w, m, s)
    const available = t.roster.filter(
      (id) =>
        w.athletes[id].out <= 0 &&
        m.box[id].pf < cfg.fouls &&
        !(
          id === 'me' &&
          (twoWayLimit(w, t, m.fixture.stage) ||
            w.health.days > 0 ||
            (w.health.limit > 0 && m.box[id].sec >= 18 * 60))
        ),
    )
    if (available.length < 5) throw Error('출전할 수 있는 선수가 부족합니다.')
    const close = m.period >= cfg.periods && m.clock <= 240 && Math.abs(m.score[0] - m.score[1]) < 12
    const garbage = m.period >= cfg.periods && m.clock <= 280 && Math.abs(m.score[0] - m.score[1]) > 20
    const next: string[] = []
    const value = available.map((id) => {
      const a = w.athletes[id],
        l = m.box[id]
      const rank = rotationRank(w, t, a)
      const fatigue = (100 - l.energy) * (close ? 0.12 : 0.32)
      const penalty = l.pf >= Math.ceil((m.period / cfg.periods) * cfg.fouls) && !close ? 10 : 0
      // Youth coaches rotate the full squad in the regular season. Protect late-game competition.
      const development =
        ['U14', 'HS', 'AAU', 'SL'].includes(t.league) && m.fixture.stage === '정규' && !close
          ? Math.max(0, 320 - l.sec) / 18
          : 0
      // The staff evaluate a newly signed prospect early, then normal selection resumes.
      const evaluation =
        id === 'me' &&
        w.contract.start === w.year &&
        ['신인', '투웨이', '콜업'].includes(w.contract.kind) &&
        m.fixture.stage === '정규' &&
        w.season.gp < 8 &&
        !close &&
        l.sec < 160
          ? 28
          : 0
      const boost = garbage && !l.starter ? 15 : close && l.starter ? 4 : 0
      return { id, p: pos(a), fit: rank - fatigue - penalty + boost + development + evaluation }
    })
    for (const i of [0, 4, 1, 3, 2]) {
      let best = -Infinity
      for (const a of value) {
        if (next.includes(a.id)) continue
        const current = a.fit - Math.abs(i - a.p) * 3
        if (current > best) {
          best = current
          next[i] = a.id
        }
      }
    }
    m.lineups[s] = next
  }
}

const defense: CourtChoice[] = ['압박', '헬프', '스위치', '리바운드', '마크 유지', '작전 수행']
const offball: CourtChoice[] = ['컷인', '스크린', '외곽 대기', '작전 수행']
export function parseChoice(input: string, options: CourtChoice[]) {
  const text = input.trim()
  if (!text) return
  if (options.includes(text as CourtChoice)) return text as CourtChoice
  const synonyms: Partial<Record<CourtChoice, RegExp>> = {
    돌파: /돌파|드라이브|레이업/,
    '풀업 3점': /3점|삼점|풀업/,
    미드레인지: /미드|중거리/,
    패스: /패스|킥아웃/,
    '롤맨 패스': /롤맨|롤인|포켓 패스/,
    킥아웃: /킥아웃|코너.*패스/,
    아이솔레이션: /아이솔|일대일|1대1/,
    포스트업: /포스트/,
    시그니처: /시그니처/,
    컷인: /컷|백도어/,
    '외곽 대기': /외곽|코너/,
    '마크 유지': /마크|붙어서/,
    헬프: /도움|헬프/,
    압박: /압박|프레스/,
    '작전 수행': /감독|작전/,
  }
  const matches = options.filter((o) => synonyms[o]?.test(text) ?? text.includes(o))
  if (matches.includes('패스') && (matches.includes('롤맨 패스') || matches.includes('킥아웃')))
    matches.splice(matches.indexOf('패스'), 1)
  return matches.length === 1 ? matches[0] : undefined
}
function context(w: CareerState, m: Match, random: Random): Situation {
  const s = m.possession,
    attack = club(w, m, s),
    guard = club(w, m, other(s))
  const offense = m.lineups[s],
    opponents = m.lineups[other(s)]
  const handler = weighted(random, offense, (id) => {
    const a = w.athletes[id]
    const primary = attack.offense === '포스트업' ? pos(a) > 2 : pos(a) < 2
    const usage =
      id === 'me' ? (w.pace === '공격' ? 1.3 : w.pace === '패스' ? 0.92 : 1) * (w.trust / 200 + 0.75) : 1
    return (
      Math.exp((a.r.ply + a.r.off - 2 * rules[m.fixture.league].base) / 42) * (primary ? 1.45 : 0.8) * usage
    )
  })
  const marker = opponents[offense.indexOf(handler)]
  const me = sideOf(m.fixture, w.team)
  const kind = s !== me ? '수비' : handler === 'me' ? '볼 핸들러' : '오프볼'
  const choices = kind === '수비' ? defense : kind === '오프볼' ? offball : ball
  let call: CourtChoice
  if (kind === '수비')
    call =
      guard.defense === '스위치'
        ? '스위치'
        : ['프레스', '블리츠'].includes(guard.defense)
          ? '압박'
          : marker === 'me'
            ? '마크 유지'
            : '헬프'
  else if (kind === '오프볼')
    call = attack.offense === '모션' ? '컷인' : attack.offense === '픽앤팝' ? '외곽 대기' : '스크린'
  else if (m.period >= rules[m.fixture.league].periods && m.clock < 20 && m.score[other(s)] - m.score[s] >= 3)
    call = '풀업 3점'
  else if (m.defensiveRead > 3) call = m.lastChoice === '킥아웃' ? '돌파' : '킥아웃'
  else if (['더블팀', '블리츠'].includes(guard.defense)) call = '롤맨 패스'
  else if (['헬프', '지역방어'].includes(guard.defense)) call = '킥아웃'
  else if (guard.defense === '스위치') call = '아이솔레이션'
  else if (guard.defense === '드롭') call = '미드레인지'
  else if (attack.offense === '포스트업') call = '포스트업'
  else if (attack.offense === '속공' || attack.offense === '아이솔레이션') call = '돌파'
  else call = '스크린 요청'
  const clue =
    kind === '수비'
      ? `${w.athletes[handler].name}이 공을 잡았다. 상대의 ${attack.offense} 전개에 대비한다.`
      : kind === '오프볼'
        ? `${w.athletes[handler].name}과 눈이 마주쳤다. 빈 공간으로 움직일 순간이다.`
        : m.defensiveRead > 3
          ? '수비가 내 패턴을 읽고 미리 길을 막는다. 반대편이 비어 있다.'
          : `${w.athletes[marker].name}이 거리를 좁힌다. 상대는 ${guard.defense} 수비다.`
  const read = kind === '볼 핸들러' ? passingLanes(w, m, offense, guard.defense) : undefined
  return { handler, marker, kind, choices, call, clue, read }
}
function pause(m: Match) {
  const cfg = rules[m.fixture.league]
  const clutch = m.period >= cfg.periods && m.clock <= 120 && Math.abs(m.score[0] - m.score[1]) <= 6
  return (
    onCourt(m) &&
    (m.mode === '직접' ||
      (m.mode === '클러치' && clutch) ||
      (m.mode === '주요 장면' && (m.involved === 0 || m.seq % 23 === 0 || clutch)))
  )
}
function accountTime(w: CareerState, m: Match, elapsed: number) {
  for (const s of sides)
    for (const id of ids(w, m, s)) {
      const a = w.athletes[id],
        l = m.box[id]
      if (m.lineups[s].includes(id)) {
        l.sec += elapsed
        l.gp = 1
        l.energy = clamp(l.energy - elapsed * (0.046 - a.r.ath * 0.00022))
      } else l.energy = clamp(l.energy + elapsed * 0.043)
    }
}
function applyPoints(m: Match, s: Side, n: number) {
  m.score[s] += n
  for (const id of m.lineups[s]) m.box[id].pm += n
  for (const id of m.lineups[other(s)]) m.box[id].pm -= n
  if (n) {
    m.run = m.streak === s ? m.run + n : n
    m.streak = s
  }
}
function shotSkill(w: CareerState, a: Athlete, zone: string) {
  if (a.id !== 'me') return zone === '3점' ? a.r.sht : zone === '중거리' ? (a.r.sht + a.r.off) / 2 : a.r.off
  const k = w.skills
  switch (zone) {
    case '3점':
      return 0.55 * k.three + 0.35 * k.pull + 0.1 * k.deep
    case '중거리':
      return 0.5 * k.mid + 0.3 * k.pull + 0.2 * k.float
    case '포스트':
      return 0.6 * k.post + 0.25 * k.contact + 0.15 * k.power
    default:
      return 0.4 * k.lay + 0.2 * k.dunk + 0.2 * k.contact + 0.1 * k.weak + 0.1 * k.handle
  }
}
function resolve(w: CareerState, m: Match, c: Situation, r: Random, manual?: CourtChoice) {
  const cfg = rules[m.fixture.league],
    s = m.possession,
    d = other(s),
    off = m.lineups[s],
    def = m.lineups[d]
  const t = club(w, m, s),
    guard = club(w, m, d),
    has = onCourt(m)
  const bonusSkill = modifiers(w)
  const late = m.period >= cfg.periods && m.clock < 35
  const acting = manual === '작전 수행' ? c.call : manual
  const order = has ? (acting ?? (m.mode === '감독 위임' ? c.call : undefined)) : undefined
  const defend = order && c.kind === '수비' ? order : undefined
  const drive = order && c.kind === '볼 핸들러' ? order : undefined
  const moving = order && c.kind === '오프볼' ? order : undefined
  const speed = t.offense === '속공' ? 3 : 0
  const remaining = w.health.limit > 0 && onCourt(m) ? 18 * 60 - m.box.me.sec : Infinity
  const stalled = r() < 0.011 + (guard.defense === '프레스' ? 0.014 : 0)
  const elapsed = Math.min(
    remaining,
    m.clock,
    m.shotClock,
    stalled
      ? m.shotClock
      : Math.max(2, Math.round(((late && m.score[s] < m.score[d] ? 4 : 9) + r() * 12 - speed) / t.pace)),
  )
  accountTime(w, m, elapsed)
  m.clock -= elapsed
  const shotClockFoul = elapsed === m.shotClock && m.clock > 0 && (stalled || r() < 0.13)
  const h = w.athletes[c.handler],
    marker = w.athletes[c.marker]
  const trapping =
    guard.defense === '더블팀' || guard.defense === '블리츠' || (m.defensiveRead >= 5 && c.handler === 'me')
  const under = guard.defense === '드롭'
  const roll = drive === '롤맨 패스',
    kick = drive === '킥아웃',
    isolate = drive === '아이솔레이션'
  const swing = roll || kick || drive === '패스' || (drive === '시그니처' && w.signature === '노룩 패스')
  const pass =
    swing ||
    (!drive &&
      r() <
        0.61 +
          (t.offense === '모션' ? 0.12 : 0) +
          (trapping ? 0.13 : 0) +
          (h.style === '플레이메이커' ? 0.1 : 0)) ||
    (drive === '스크린 요청' && r() < 0.48)
  const directed = roll ? c.read?.roller : kick ? c.read?.wing : undefined
  const receiver =
    directed ??
    weighted(
      r,
      off.filter((id) => id !== h.id),
      (id) => {
        const a = w.athletes[id]
        return (
          Math.exp((a.r.off + a.r.sht - 2 * cfg.base) / 36) *
          (id === 'me' ? (moving === '컷인' ? 3 : moving === '스크린' ? 0.35 : 1 + w.teamwork / 150) : 1)
        )
      },
    )
  const shooter = w.athletes[pass ? receiver : h.id]
  const id = shooter.id
  const target = w.athletes[def[off.indexOf(id)]]
  const line = m.box[id],
    dl = m.box[target.id]
  const same = drive && drive === m.lastChoice
  if (drive) {
    m.defensiveRead = clamp(m.defensiveRead + (same ? 2 : -1), 0, 9)
    m.lastChoice = drive
  }
  const withBall = h.id === 'me' || id === 'me'
  const seam = roll
    ? under
      ? 0.03
      : trapping
        ? -0.018
        : 0
    : kick
      ? guard.defense === '헬프'
        ? -0.02
        : 0.01
      : isolate
        ? 0.018
        : 0
  const handle =
    h.id === 'me'
      ? swing
        ? 0.52 * w.skills.accuracy + 0.32 * w.skills.vision + 0.16 * w.skills.read
        : 0.8 * w.skills.handle + 0.2 * w.skills.weak
      : h.r.ply
  const turnover = clamp(
    0.115 +
      seam -
      (pass && h.id === 'me' ? bonusSkill.pass : 0) +
      (marker.r.def - handle) * 0.002 +
      (trapping ? 0.038 : 0) +
      (defend === '압박' ? 0.055 : 0) +
      (guard.defense === '프레스' ? 0.018 : 0) +
      (drive === '돌파' ? 0.018 : 0) +
      (pass ? 0.008 : 0),
    0.035,
    0.31,
  )
  let assist: string | undefined,
    rebounder: string | undefined,
    foulBy: string | undefined,
    shot: GameEvent['shot']
  let points = 0,
    text = '',
    zone: string | undefined,
    made: boolean | undefined,
    retain = false
  let judgment = order === c.call ? 1.3 : order ? -0.35 : 0
  const reach = !shotClockFoul && r() < (defend === '압박' ? 0.075 : 0.036)
  const bonus = reach && m.fouls[d] >= (cfg.periods === 2 ? 6 : 4)
  if (reach && !bonus && m.clock > 0) {
    m.box[marker.id].pf++
    m.fouls[d]++
    foulBy = marker.id
    retain = true
    text = marker.name + ' 수비 파울 · 사이드라인에서 공격 재개'
    if (marker.id === 'me') judgment -= 0.6
  } else if (shotClockFoul || (!bonus && r() < turnover)) {
    m.box[h.id].tov++
    const steal = !shotClockFoul && r() < 0.58
    if (steal) m.box[marker.id].stl++
    text =
      h.name +
      (shotClockFoul ? ' 공격 제한 시간 초과' : steal ? '의 공을 ' + marker.name + '이 가로챘다' : ' 턴오버')
    if (h.id === 'me') judgment -= 0.65
    if (marker.id === 'me' && steal) judgment += 1
  } else {
    let three =
      r() <
      clamp(
        0.37 +
          0.018 * (shooter.r.sht - shooter.r.off) +
          (shooter.style === '슈터' ? 0.1 : 0) +
          (t.offense === '픽앤팝' ? 0.1 : 0) -
          (pos(shooter) === 4 ? 0.12 : 0),
        0.1,
        0.68,
      )
    zone = three ? '3점' : r() < 0.29 ? '중거리' : t.offense === '포스트업' ? '포스트' : '골밑'
    if (id === 'me') {
      if (drive === '풀업 3점' || moving === '외곽 대기') zone = '3점'
      if (drive === '미드레인지') zone = '중거리'
      if (drive === '돌파' || moving === '컷인') zone = '골밑'
      if (drive === '포스트업') zone = '포스트'
      if (drive === '시그니처')
        zone = w.signature.includes('3점') ? '3점' : /유로|플로터/.test(w.signature) ? '골밑' : '중거리'
    }
    if (roll) zone = '골밑'
    if (kick) zone = '3점'
    if (isolate) zone = h.r.sht > h.r.off ? '중거리' : '골밑'
    if (late && m.clock < 7 && m.score[d] - m.score[s] === 3 && !drive) zone = '3점'
    three = zone === '3점'
    const rim = zone === '골밑' || zone === '포스트'
    const value = three ? 3 : 2
    let quality = pass ? 0.03 : 0
    if (roll) quality += trapping ? 0.043 : under ? -0.035 : guard.defense === '스위치' ? -0.025 : 0.01
    if (kick) quality += guard.defense === '헬프' || guard.defense === '지역방어' ? 0.04 : under ? -0.022 : 0
    if (isolate) quality += guard.defense === '스위치' ? 0.044 : trapping ? -0.055 : -0.017
    if (directed) {
      quality += clamp((w.skills.vision + w.skills.accuracy - cfg.base * 2) * 0.0009, -0.045, 0.045)
      if (same) quality -= 0.011 * m.defensiveRead
    }
    if (under) quality += rim ? -0.035 : 0.022
    if (trapping) quality += pass ? 0.035 : -0.07
    if (guard.defense === '지역방어') quality += three ? 0.02 : -0.025
    if (guard.defense === '스위치' && t.offense.includes('픽')) quality -= 0.025
    if (guard.defense === '헬프') quality += rim ? -0.04 : 0.02
    if (t.offense === '스크린' && three) quality += 0.022
    if (t.offense === '핸드오프' && pass) quality += 0.015
    if (moving === '스크린') quality += 0.027
    if (defend === '압박') quality += rim ? 0.05 : -0.055
    if (defend === '헬프') quality += rim ? -0.07 : 0.045
    if (defend === '스위치') quality += t.offense.includes('픽') ? -0.055 : 0.012
    if (defend === '리바운드') quality += 0.028
    if (defend === '마크 유지' && target.id === 'me') quality -= 0.035
    if (drive === '스크린 요청') quality += guard.defense === '스위치' ? -0.02 : 0.04
    if (id === 'me') {
      quality += (w.confidence - 50) * 0.00045 + (w.skills.offball - w.athletes.me.r.iq) * 0.001
      if (drive === '시그니처') quality += w.mastery * 0.0011 - 0.045
      if (late) quality += (w.skills.clutch - cfg.base) * 0.002
      if (same) quality -= 0.012 * m.defensiveRead
    }
    if (id === 'me' && three) quality += bonusSkill.shoot
    if (target.id === 'me') quality -= bonusSkill.defense
    const talent = (shotSkill(w, shooter, zone) - target.r.def) * 0.004
    const contact = rim ? (size(shooter) - size(target)) * 0.023 : 0
    const fatigue = (line.energy - dl.energy) * 0.0009 - (100 - line.energy) * 0.00034
    let chance =
      (three ? 0.342 : rim ? 0.593 : 0.419) + quality + talent + contact + fatigue + (s === 0 ? 0.008 : 0)
    if (m.clock === 0 && elapsed < 3) chance -= 0.15
    const foulChance = (three ? 0.023 : rim ? 0.174 : 0.069) + (defend === '압박' ? 0.047 : 0)
    const foul = bonus || r() < foulChance
    const block =
      !foul && r() < (rim ? 0.08 : three ? 0.014 : 0.038) * clamp(1 + size(target) * 0.22, 0.65, 1.4)
    made = !bonus && !block && r() < clamp(chance, 0.11, 0.88) * (foul ? 0.36 : 1)
    const fg = made || !foul
    if (fg) {
      shot = { id, zone, made, seq: m.seq + 1, side: s }
      line.fga++
      if (three) line.ta++
      if (block) dl.blk++
      if (made) {
        line.fgm++
        if (three) line.tm++
        points = value
        if (pass) {
          m.box[h.id].ast++
          assist = h.id
        }
      }
    }
    text =
      (pass ? h.name + ' → ' : '') +
      shooter.name +
      ' ' +
      zone +
      ' ' +
      (made ? '성공' : block ? '시도, ' + target.name + ' 블록' : foul ? '시도 중 파울' : '실패')
    let loose = !made
    if (foul) {
      dl.pf++
      m.fouls[d]++
      foulBy = target.id
      if (bonus) {
        text = target.name + ' 수비 파울 · 팀 파울 보너스 · ' + shooter.name
        zone = undefined
      }
      const attempts = bonus ? 2 : made ? 1 : value
      line.fa += attempts
      let hits = 0
      for (let i = 0; i < attempts; i++) {
        loose =
          r() >= clamp(0.755 + ((id === 'me' ? w.skills.ft : shooter.r.sht) - cfg.base) * 0.006, 0.43, 0.96)
        if (!loose) {
          hits++
          points++
          line.fm++
        }
      }
      text += ' · 자유투 ' + hits + '/' + attempts
      if (dl.pf >= cfg.fouls) text += ' · ' + target.name + ' 퇴장'
    }
    if (loose && m.clock > 0) {
      retain =
        r() <
        clamp(
          0.245 + (shooter.r.ath - target.r.ath) * 0.002 - (defend === '리바운드' ? 0.085 : 0),
          0.12,
          0.38,
        )
      const rebound = weighted(
        r,
        retain ? off : def,
        (k) =>
          (pos(w.athletes[k]) + 1) *
          (k === 'me' ? bonusSkill.rebound * (defend === '리바운드' ? 2 : 1) : 1) *
          (1 + size(w.athletes[k]) * 0.2),
      )
      rebounder = rebound
      m.box[rebound].reb++
      if (retain) m.box[rebound].orb++
      text += ' · ' + w.athletes[rebound].name + (retain ? ' 공격' : ' 수비') + ' 리바운드'
    }
    if (swing && quality > 0) judgment += 0.6
    if (id === 'me' && quality < -0.06) judgment -= 0.75
    if (id === 'me' && made) judgment += 0.35
    if (target.id === 'me' && block) judgment += 0.7
    line.pts += points
  }
  applyPoints(m, s, points)
  if (has) {
    m.involved++
    m.verdict += judgment
  }
  m.seq++
  m.touches[h.id] = (m.touches[h.id] ?? 0) + 1
  if (
    m.clock > 0 &&
    m.timeouts[d] &&
    (m.run >= 9 ||
      (m.period === cfg.periods && m.clock < cfg.seconds / 2 && m.timeouts[d] === 4) ||
      (late && points > 0 && Math.abs(m.score[s] - m.score[d]) < 5))
  ) {
    m.timeouts[d]--
    m.run = 0
    text += ' · ' + guard.name + ' 타임아웃'
    for (const key of m.lineups.flat()) m.box[key].energy = clamp(m.box[key].energy + 4)
  }
  const feedback = manual
    ? (order === c.call
        ? '감독의 주문을 따랐다.'
        : judgment < -0.5
          ? '수비가 내 다음 행동을 읽었다.'
          : '내 판단대로 움직였다.') +
      (assist === 'me'
        ? ' 내 패스가 득점으로 이어졌다.'
        : swing && shot && !made
          ? ' 동료의 슛이 빗나가 도움은 기록되지 않았다.'
          : rebounder === 'me'
            ? ' 박스아웃 끝에 공을 잡았다.'
            : foulBy === 'me'
              ? ' 다음 수비에서는 손을 조심해야 한다.'
              : defend && !points
                ? ' 이번에는 득점을 허용하지 않았다.'
                : points && id === 'me'
                  ? ' 내가 ' + points + '점을 보탰다.'
                  : '')
    : undefined
  const event: GameEvent = {
    seq: m.seq,
    trip: m.trip,
    kept: retain,
    assist,
    rebound: rebounder,
    foul: foulBy,
    scorer: points ? id : undefined,
    shot,
    feedback,
    period: m.period,
    clock: m.clock,
    side: s,
    score: [...m.score],
    text,
    me: has && (withBall || marker.id === 'me' || !!manual || rebounder === 'me' || foulBy === 'me'),
    action: manual,
    player: id,
    zone,
    made,
    points,
  }
  m.actions.push(event)
  m.guide = text
  if (!retain) m.trip++
  m.possession = retain ? s : d
  m.shotClock = retain ? Math.max(reach ? m.shotClock - elapsed : 0, cfg.clock === 24 ? 14 : 20) : cfg.clock
  if (m.practice) {
    m.ended = m.clock === 0
    return
  }
  const expired = m.clock === 0
  if (expired) {
    if (m.period >= cfg.periods && m.score[0] !== m.score[1]) {
      m.ended = true
      return
    }
    m.period++
    m.clock = m.period > cfg.periods ? 300 : cfg.seconds
    m.possession =
      m.period > cfg.periods ? (r() < 0.5 ? 0 : 1) : m.period === 4 ? m.opening : other(m.opening)
    m.shotClock = cfg.clock
    m.fouls = [0, 0]
    if (m.period > cfg.periods) m.timeouts = [1, 1]
    for (const l of Object.values(m.box)) l.energy = clamp(l.energy + 7)
  }
  const needsSub = m.lineups
    .flat()
    .some((k) => m.box[k].pf >= cfg.fouls || (k === 'me' && w.health.limit > 0 && m.box[k].sec >= 18 * 60))
  const periodLength = m.period > cfg.periods ? 300 : cfg.seconds
  const timeInto = periodLength - m.clock
  if (expired || needsSub || Math.floor(timeInto / 155) !== Math.floor((timeInto - elapsed) / 155))
    rotate(w, m)
}

export function runMatch(w: CareerState, m: Match, choice?: CourtChoice): Report | undefined {
  if (m.ended) throw Error('이미 경기 종료')
  if (choice && (!m.situation || !m.situation.choices.includes(choice)))
    throw Error('지금 선택할 수 없는 행동입니다.')
  while (!m.ended) {
    const c = m.situation ?? context(w, m, rng(w.seed, 'situation', m.logId, m.seq))
    if (!choice && pause(m)) {
      m.situation = c
      return
    }
    m.situation = undefined
    resolve(w, m, c, rng(w.seed, 'possession', m.logId, m.seq), choice)
    choice = undefined
  }
  const box: [Line[], Line[]] = [ids(w, m, 0).map((id) => m.box[id]), ids(w, m, 1).map((id) => m.box[id])]
  const highlights = m.actions.filter((e) => e.me || e.seq > m.seq - 5)
  const usage: Report['usage'] = {}
  for (const e of m.actions) {
    const skill =
      e.action ??
      (e.shot?.id === 'me'
        ? e.zone === '3점'
          ? '풀업 3점'
          : e.zone === '중거리'
            ? '미드레인지'
            : '돌파'
        : e.assist === 'me'
          ? '패스'
          : e.rebound === 'me'
            ? '리바운드'
            : undefined)
    if (skill) usage[skill] = (usage[skill] ?? 0) + 1
  }
  const report: Report = {
    practice: m.practice,
    usage,
    shots: m.actions.flatMap((e) => (e.shot ? [e.shot] : [])),
    year: w.year,
    fixture: m.fixture,
    box,
    score: m.score,
    period: m.period,
    highlights: [...highlights.slice(0, 3), ...highlights.slice(Math.max(3, highlights.length - 17))],
    verdict: m.verdict,
    reason: !m.box.me?.sec
      ? twoWayLimit(w, w.teams[w.team], m.fixture.stage)
        ? '투웨이 출전 제한'
        : w.health.days
          ? '부상으로 결장'
          : '감독의 로테이션 결정'
      : w.health.limit
        ? '재활 복귀 후 제한 출전'
        : m.box.me.pf >= rules[m.fixture.league].fouls
          ? '파울 아웃'
          : w.rotation,
  }
  validateBox(report)
  return report
}

export function validateBox(rep: Report) {
  const cfg = rules[rep.fixture.league]
  if (!rep.practice && (rep.score[0] === rep.score[1] || rep.period < cfg.periods))
    throw Error('종료 조건 오류')
  for (const side of sides) {
    const box = rep.box[side]
    const total = (key: keyof ReturnType<typeof stats>) => sum(box.map((l) => l[key]))
    if (
      total('pts') !== rep.score[side] ||
      total('sec') !==
        5 * (rep.practice ? 240 : cfg.seconds * cfg.periods + 300 * (rep.period - cfg.periods)) ||
      total('gs') !== 5 ||
      total('pm') !== 5 * (rep.score[side] - rep.score[other(side)]) ||
      total('ast') > total('fgm')
    )
      throw Error('팀 기록 검증 실패')
    for (const l of box)
      if (
        l.pts !== 2 * l.fgm + l.tm + l.fm ||
        l.tm > l.ta ||
        l.fgm > l.fga ||
        l.fm > l.fa ||
        l.fgm < l.tm ||
        l.reb < l.orb ||
        (!rep.practice && l.pf > cfg.fouls)
      )
        throw Error('개인 기록 검증 실패')
  }
}

// Pick a teammate already on the floor, excluding the shooter for assisted baskets.
function credit(unit: number[], factors: number[], draw: number, except = -1) {
  let total = 0
  for (let i = 0; i < unit.length; i++) if (unit[i] !== except) total += factors[unit[i]]
  let cursor = draw * total
  for (let i = 0; i < unit.length; i++) {
    if (unit[i] !== except && (cursor -= factors[unit[i]]) <= 0) return unit[i]
  }
  return unit[0] === except ? unit[1] : unit[0]
}
// Background games share the scoring identities, with 4 shifts per period.
// No possession narrative is invented for these aggregate simulations.
export function quickGame(w: CareerState, f: Fixture, r: Random): Report {
  const cfg = rules[f.league]
  const teams = [w.teams[f.home], w.teams[f.away]]
  const orders = teams.map((t) =>
    t.roster
      .filter((id) => w.athletes[id].out === 0)
      .map((id) => ({ id, rank: score(w.athletes[id].r) + r() * 3 }))
      .sort((a, b) => b.rank - a.rank)
      .map((x) => x.id),
  )
  if (orders.some((a) => a.length < 5)) throw Error('로스터 출전 인원 부족')
  const lines: [Line[], Line[]] = [[], []]
  const scoreline: [number, number] = [0, 0]
  const attrs = orders.map((o, s) =>
    o.map((id, i) => {
      const a = w.athletes[id]
      lines[s].push({ id, name: a.name, pos: a.pos, energy: 100, starter: i < 5, ...stats(), gs: +(i < 5) })
      return a.r
    }),
  )
  const distribution = orders.map((order) =>
    order.map((id) => {
      const a = w.athletes[id]
      return [2.55, 1.3, 1, 0.75, 0.65][pos(a)] * clamp(1 + (a.r.ply - cfg.base) * 0.039, 0.45, 2.2)
    }),
  )
  const boards = orders.map((order) =>
    order.map((id) => {
      const a = w.athletes[id]
      return (
        [0.64, 0.8, 1, 1.26, 1.55][pos(a)] *
        clamp(1 + size(a) * 0.35 + (a.r.ath + a.r.def - cfg.base * 2) * 0.007, 0.55, 1.8)
      )
    }),
  )
  let period = 0
  const shifts = [
    [0, 1, 2, 3, 4],
    [0, 2, 4, 5, 7],
    [1, 3, 5, 6, 8],
    [0, 1, 2, 3, 4],
  ]
  while (period < cfg.periods || scoreline[0] === scoreline[1]) {
    period++
    const seconds = period > cfg.periods ? 300 : cfg.seconds
    const pieces = period > cfg.periods ? 1 : 4
    for (let j = 0; j < pieces; j++) {
      const length = Math.floor(((j + 1) * seconds) / pieces) - Math.floor((j * seconds) / pieces)
      const lineup = orders.map((o, s) => {
        const used: number[] = []
        for (let index of shifts[j]) {
          if (index === 8 && o.length >= 10 && r() < 0.55) index = 9
          if (index >= o.length || used.includes(index) || lines[s][index].pf >= cfg.fouls)
            index = lines[s].findIndex((l, k) => !used.includes(k) && l.pf < cfg.fouls)
          if (index < 0) throw Error('출전 인원 부족')
          used.push(index)
          const l = lines[s][index]
          l.sec += length
          l.gp = 1
        }
        return used
      })
      const pace = (teams[0].pace + teams[1].pace) / 2
      const trips = Math.max(
        1,
        Math.round((length / (cfg.clock === 24 ? 28.7 : 33)) * pace + (r() - 0.5) * 2),
      )
      const startDiff = scoreline[0] - scoreline[1]
      for (let n = 0; n < trips; n++)
        for (const s of sides) {
          const d = other(s),
            off = lineup[s],
            def = lineup[d]
          let rebound = false
          do {
            const index = off[Math.floor(r() ** 1.28 * 5)]
            const marker = def[Math.floor(r() * 5)]
            const l = lines[s][index],
              dl = lines[d][marker]
            const a = attrs[s][index],
              b = attrs[d][marker]
            const margin = clamp((a.off - b.def) * 0.0037 + (s === 0 ? 0.007 : 0), -0.11, 0.11)
            if (r() < 0.126 - margin * 0.27) {
              l.tov++
              if (r() < 0.56) dl.stl++
              break
            }
            const three = r() < 0.38 + (a.sht - a.off) * 0.009
            const foul = r() < (three ? 0.024 : 0.157) && dl.pf < cfg.fouls - 1
            let pts = 0
            rebound = false
            if (foul) {
              dl.pf++
              const count = three ? 3 : 2
              for (let k = 0; k < count; k++) {
                l.fa++
                if (r() < clamp(0.756 + (a.sht - cfg.base) * 0.005, 0.48, 0.96)) {
                  l.fm++
                  pts++
                }
              }
            } else {
              l.fga++
              if (three) l.ta++
              if (r() < (three ? 0.35 + (a.sht - a.off) * 0.003 : 0.538) + margin) {
                l.fgm++
                pts = three ? 3 : 2
                if (three) l.tm++
                if (r() < 0.64) {
                  const partner = credit(off, distribution[s], r(), index)
                  lines[s][partner].ast++
                }
              } else {
                if (r() < (three ? 0.037 : 0.13)) dl.blk++
                rebound = r() < 0.245
                const reb = rebound ? s : d
                const rebLine = lines[reb][credit(lineup[reb], boards[reb], r())]
                rebLine.reb++
                if (rebound) rebLine.orb++
              }
            }
            l.pts += pts
            scoreline[s] += pts
          } while (rebound)
        }
      const pm = scoreline[0] - scoreline[1] - startDiff
      for (const s of sides) for (const i of lineup[s]) lines[s][i].pm += s === 0 ? pm : -pm
    }
  }
  return {
    usage: {},
    shots: [],
    year: w.year,
    fixture: f,
    period,
    box: lines,
    score: scoreline,
    highlights: [],
    verdict: 0,
    reason: '축약 경기',
  }
}
