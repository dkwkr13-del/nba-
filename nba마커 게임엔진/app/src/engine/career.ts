import type {
  CareerState,
  PlayerAction,
  SimulationResult,
  League,
  Team,
  Offer,
  Decision,
  Athlete,
} from '../types/game'
import { playPractice, reviewPractice, startPractice } from './scrimmage'
import { changeSignature } from './traits'
import { track } from './progress'
import { drills, modes, pauseOptions, type Drill } from '../types/game'
import { rules, clubs } from '../data/rules'
import { score, clamp, rng, avg } from './math'
import { nextFixture, player, yearDays, note, refreshRole, gameDate, today, birthdayAge } from './world'
import { openMatch, runMatch } from './match'
import { table } from './schedule'
import { playCalendar, stampResult, closeDay } from './season'
import { changePlan, practice, checkInjury, treat } from './growth'
import {
  agree,
  ask,
  aiMarket,
  frontOffice,
  beginGuest,
  endGuest,
  draft,
  freeOffers,
  schoolOffers,
  installNextSeason,
  settleRoster,
  tryTrade,
  canSign,
  interestScore,
} from './market'
import { celebrate } from './awards'
import { captureNBA, refreshAvailability, openingAvailability } from './leagueArchive'
import { scoutOutlook, inviteShowcase, wrapShowcase } from './summer'
import { chooseGoal } from './chronicle'
import { assign, recall, inspectRotation } from './pathways'
import { hire, talk, life, monthly, npcDay, retire, triggerLife, chooseLife } from './life'

function merit(a: Athlete) {
  const s = a.stats
  return (
    (s.pts + 0.8 * s.reb + 1.3 * s.ast + 1.7 * (s.stl + s.blk) - s.tov - 0.56 * (s.fga - s.fgm)) /
    Math.max(s.gp, 1)
  )
}
function honors(w: CareerState, lg: League) {
  const teams = table(w.teams, lg)
  const ranking = teams
    .flatMap((t) =>
      t.roster
        .map((id) => w.athletes[id])
        .filter((a) => a.stats.gp >= rules[lg].games * 0.55)
        .map((a) => ({ a, t, value: merit(a) + (6 * t.wins) / rules[lg].games })),
    )
    .sort((a, b) => b.value - a.value)
  const top = ranking[0]
  if (!top) return '—'
  const name = rules[lg].label
  if (top.a.id === 'me') w.awards.push(name + ' MVP')
  const team = ranking.slice(0, 5)
  if (team.some((row) => row.a.id === 'me')) w.awards.push(name + ' 베스트 5')
  return top.a.name
}
function recordYear(w: CareerState) {
  captureNBA(w)
  const t = w.teams[w.team],
    mvp = celebrate(w)
  if (!w.retired) {
    if (t.league !== 'NBA') honors(w, t.league)
    w.history.push({
      year: w.year,
      age: player(w).age,
      team: t.id,
      league: t.league,
      stats: { ...w.season },
      post: { ...w.post },
      wins: t.wins,
      losses: t.losses,
      awards: [...w.awards],
      pay: w.contract.pay,
      height: player(w).height,
      overall: score(player(w).r),
      champion: w.champions[t.league] ?? '',
      nbaChampion: w.champions.NBA ?? '',
      mvp,
    })
    note(
      w,
      '커리어',
      '시즌 회고 · ' + t.name,
      `${w.season.gp}경기 출전, ${w.season.pts}득점, ${w.season.ast}도움. ${w.awards.length ? w.awards.join(' · ') : '한 시즌의 훈련 노트를 덮었다.'}`,
      true,
    )
  }
}
function awardAllStars(w: CareerState) {
  const rosters = table(w.teams, 'NBA')
    .flatMap((t) => t.roster.map((id) => ({ a: w.athletes[id], t })))
    .filter((x) => x.a.stats.gp > 25)
  for (const east of [true, false]) {
    const group = rosters
      .filter((x) => x.t.east === east)
      .sort((x, y) => merit(y.a) - merit(x.a))
      .slice(0, 12)
    const me = group.some((x) => x.a.id === 'me')
    if (me) w.awards.push('NBA 올스타')
    note(w, '세계', (east ? '동부' : '서부') + ' 올스타 선정', group.map((x) => x.a.name).join(' · '), me)
  }
}
function proposals(
  w: CareerState,
  kind: Decision['kind'],
  title: string,
  body: string,
  offers: Offer[],
  extra: string[] = [],
) {
  w.pending = {
    kind,
    title,
    body,
    offers,
    options: [...offers.map((o) => w.teams[o.team].name + ' · ' + o.kind), ...extra],
  }
}
function campus(w: CareerState) {
  proposals(
    w,
    'college',
    '다음 시즌, 어느 유니폼을 입을까?',
    '역할은 감독의 예상이다. 출전 시간은 훈련과 경쟁을 통해 결정된다. 현금 제안은 1년 기준이다.',
    schoolOffers(w),
  )
}
function afterDraft(w: CareerState) {
  const list = freeOffers(w)
  proposals(
    w,
    'contract',
    '계약 테이블',
    w.drafted && w.declared
      ? w.drafted + ' · 다음 시즌의 구단을 선택한다.'
      : '새 시즌을 앞두고 에이전트가 구단들의 제안서를 모았다.',
    list,
  )
}
function scout(w: CareerState) {
  const grade = interestScore(w)
  const schools = table(w.teams, 'NCAA')
    .map((t) => ({ id: t.id, strength: avg(t.roster.map((id) => score(w.athletes[id].r))) }))
    .filter((t) => t.strength <= grade + 4)
    .sort((a, b) => b.strength - a.strength)
  const top = schools.find((t) => !w.interest.includes(t.id))
  if (top) {
    w.interest.push(top.id)
    note(
      w,
      '커리어',
      w.teams[top.id].name + '의 관심',
      '스카우트가 경기 영상을 요청했다. 입학 제안은 성적과 시즌 기록을 더 본 뒤 결정된다.',
      true,
    )
  }
}
function proEvents(w: CareerState, t: Team) {
  const d = w.day,
    a = player(w),
    last = w.contract.until === w.year + 1
  if (t.league === 'G' && [95, 151, 211].includes(d) && w.health.days === 0 && w.drafted) {
    const list = freeOffers(w, true)
    if (list.length)
      proposals(
        w,
        'contract',
        'NBA에서 온 전화',
        '시즌 도중 합류할 기회다. 계약을 수락하면 현재 소속이 바뀐다.',
        list,
        ['G리그에 남는다'],
      )
  }
  if (t.league === 'NBA' && d === 143 && last && !a.two && w.trust >= 50) {
    const o: Offer = {
      kind: '연장',
      team: t.id,
      pay: Math.round(Math.min(w.cap * 0.32, Math.max(1500000, w.contract.pay * 1.18))),
      years: 2,
      role: w.rotation,
      option: '선수',
      note: '현재 소속팀의 연장 제안',
    }
    if (canSign(w, o))
      proposals(
        w,
        'contract',
        '연장 계약',
        'FA에 도전할지, 익숙한 동료들과 함께할지 결정한다.',
        [o],
        ['시즌 후 FA 시장을 본다'],
      )
  }
  if (t.league === 'NBA' && d === 294 && w.contract.until === w.year + 2 && w.contract.option !== '없음') {
    if (w.contract.option === '선수')
      w.pending = {
        kind: 'option',
        title: '선수 옵션',
        body: '마지막 1년을 보장받거나 자유 계약 시장으로 나갈 수 있다.',
        options: ['기존 계약을 유지한다', '옵션을 포기하고 FA에 도전한다'],
      }
    else {
      const keep = score(a.r) >= 70 || w.trust >= 60
      if (!keep) {
        w.contract.until = w.year + 1
        a.until = w.year + 1
      }
      note(
        w,
        '커리어',
        '팀 옵션',
        keep ? '구단에서 계약을 유지했다.' : '팀 옵션을 행사하지 않아 여름 FA 자격을 얻었다.',
        true,
      )
      w.contract.option = '없음'
    }
  }
  if (d === 330 && last && !w.nextContract) afterDraft(w)
}
function morning(w: CareerState) {
  const d = w.day
  if (d === 61) openingAvailability(w)
  if (d === 65) settleRoster(w)
  if (d === 155 || d === 189) aiMarket(w)
  if (d === 171) frontOffice(w)
  if (w.preferredTeam && (today(w) - w.lastTrade >= 6 || d === 191)) tryTrade(w)
  if (d === 195) awardAllStars(w)
  if (d === 320) recordYear(w)
  if (d === 327) draft(w)
  if (w.retired) return
  if (w.loan && d >= w.loan.until) recall(w)
  if ([130, 195].includes(d)) inspectRotation(w)
  if (d === 308 && w.homeTeam && w.teams[w.team].league === 'AAU') endGuest(w)
  if (d === 342 && w.homeTeam && w.teams[w.team].league === 'SL') {
    wrapShowcase(w)
    afterDraft(w)
  }
  if (d === 362 && w.homeTeam) endGuest(w)
  const t = w.teams[w.team],
    lg = t.league
  const amateur = lg === 'U14' || lg === 'HS' || lg === 'NCAA'
  if (lg === 'HS' && [100, 167, 221].includes(d)) scout(w)
  if (lg === 'HS' && d === 231)
    w.pending = {
      kind: 'summer',
      title: '봄 서킷 초대',
      body: '대학 스카우트 앞에서 뛸 수 있는 AAU 무대다. 참가하면 개인 훈련과 휴식 시간은 줄어든다.',
      options: ['AAU 서킷에 참가한다', '학교에 남아 개인 훈련을 한다'],
    }
  if (lg === 'U14' && w.grade >= 2 && d === 321) {
    const offers = ['HS0', 'HS2', 'HS5'].map((team) => ({
      team,
      kind: '등록' as const,
      pay: 0,
      years: 4,
      role: '선발 경쟁',
      note: '미국 고교 진학',
      option: '없음' as const,
    }))
    proposals(w, 'school', '고교 진학', '새 학교를 직접 선택한다.', offers)
  }
  if (lg === 'HS' && w.grade >= 4 && d === 321) campus(w)
  const eligible =
    !w.drafted &&
    w.year + 1 - w.birthYear >= 19 &&
    (lg === 'NCAA' || (!amateur && lg !== 'AAU' && lg !== 'INT' && lg !== 'NBA')) &&
    (lg === 'NCAA' || w.contract.until <= w.year + 1)
  if (d === 281 && eligible) {
    const stay = lg === 'NCAA' && w.grade < 4
    w.pending = {
      kind: 'draft',
      title: '드래프트 참가 결정',
      body: '컴바인에서 평가를 받은 뒤 대학 잔여 자격이 있으면 한 번 철회할 수 있다. 미지명 뒤에는 서머리그와 다른 프로 리그에 도전할 수 있다.',
      options: stay
        ? ['NBA 드래프트에 참가한다', '대학에 남거나 편입한다']
        : ['NBA 드래프트에 참가한다', '프로 구단의 제안을 기다린다'],
    }
  }
  if (d === 300 && w.declared) {
    w.pending = {
      kind: 'workout',
      title: '컴바인과 구단 워크아웃',
      body: '신체 측정과 인터뷰를 마쳤다. 마지막 세션에서 강점을 어떻게 보여 줄까?',
      options: ['실전 5대5로 승부한다', '슈팅과 핸들링을 보여 준다', '영상 분석과 수비 판단을 강조한다'],
    }
  }
  if (d === 309 && w.declared && lg === 'NCAA' && w.grade < 4) {
    w.pending = {
      kind: 'withdraw',
      title: '드래프트 최종 결정',
      body:
        scoutOutlook(w) +
        ' 참가를 유지하면 대학 선수 생활을 마친다. 철회하면 이번 여름에 재등록하거나 편입할 수 있다.',
      options: ['드래프트에 남는다', '철회하고 대학에서 더 뛴다'],
    }
  }
  if (d === 329 && w.declared && w.drafted && !w.draftRights && !w.health.days && !w.nextContract)
    inviteShowcase(w)
  if (lg === 'NCAA' && d === 321 && !w.declared && w.grade < 4 && !w.nextContract) campus(w)
  if (lg === 'NCAA' && d === 330 && !w.nextContract) afterDraft(w)
  if (!w.loan && ['NBA', 'G', 'EU', 'KBL', 'B'].includes(lg)) proEvents(w, t)
  if (
    d === 343 &&
    player(w).age >= 18 &&
    score(player(w).r) >= 65 &&
    !w.health.days &&
    clubs.INT.includes(w.profile.country)
  ) {
    w.pending = {
      kind: 'national',
      title: '국가대표 소집',
      body: w.profile.country + ' 대표팀에서 여름 국제 대회에 나설 선수를 찾고 있다.',
      options: ['대표팀에 합류한다', '회복과 다음 시즌 준비에 집중한다'],
    }
  }
  if (d === 322 && player(w).age >= 36 && w.year % 2 === 0) retire(w)
  triggerLife(w)
  checkInjury(w)
}
export function decide(w: CareerState, i: number) {
  const p = w.pending
  if (!p || !Number.isInteger(i) || !p.options[i]) throw Error('결정할 수 없는 선택입니다.')
  if (p.offers?.[i]) {
    agree(w, i)
    return
  }
  switch (p.kind) {
    case 'health':
      treat(w, i)
      return
    case 'retire':
    case 'interview':
    case 'mentor':
    case 'project':
    case 'family':
      chooseLife(w, i)
      return
    case 'challenge':
      chooseGoal(w, i)
      return
    case 'assignment':
      if (i === 0) assign(w)
      break
    case 'showcase':
      if (i === 0) beginGuest(w, 'SL' + Math.floor(rng(w.seed, 'showcase', w.year)() * clubs.SL.length))
      break
    case 'withdraw':
      if (i === 1) {
        w.declared = false
        w.draftBoost = 0
      }
      break
    case 'summer':
      if (i === 0) beginGuest(w, 'AAU' + Math.floor(rng(w.seed, 'AAU', w.year)() * 8))
      break
    case 'national':
      if (i === 0) beginGuest(w, 'INT' + clubs.INT.indexOf(w.profile.country))
      break
    case 'draft':
      w.declared = i === 0
      break
    case 'workout': {
      const a = player(w)
      const ability = [(a.r.ath + a.r.off) / 2, (a.r.sht + a.r.ply) / 2, (a.r.def + a.r.iq) / 2][i]
      w.draftBoost = clamp(
        (ability - score(a.r)) * 0.25 +
          (w.energy - 65) * 0.042 +
          rng(w.seed, 'workout', w.year)() * 3 -
          (w.health.days ? 5 : 0),
        -4,
        6,
      )
      w.energy = clamp(w.energy - (i === 2 ? 3 : 10))
      break
    }
    case 'option':
      if (i === 1) {
        w.contract.until = w.year + 1
        player(w).until = w.year + 1
      }
      w.contract.option = '없음'
      break
    case 'contract':
      break
    default:
      throw Error('처리되지 않은 선택입니다.')
  }
  note(w, '커리어', p.title, p.options[i], true)
  w.pending = undefined
}
function day(w: CareerState, override?: Drill) {
  playCalendar(w)
  closeDay(w)
  refreshAvailability(w)
  practice(w, override)
  if (new Date(gameDate(w, w.day + 1)).getUTCDate() === 1) monthly(w)
  w.day++
  if (w.day === yearDays(w.year)) installNextSeason(w)
  player(w).age = birthdayAge(w)
  npcDay(w)
  morning(w)
  track(w)
  w.playedToday = false
  refreshRole(w)
}
function advance(w: CareerState, until: Extract<PlayerAction, { type: 'advance' }>['until']) {
  const span = { day: 1, week: 7, month: 30, season: yearDays(w.year) - w.day, game: 370, event: 370 }[until]
  if (!Number.isInteger(span)) throw Error('진행 범위를 선택해 주세요.')
  const before = w.journal[0]?.id
  for (let i = 0; i < span; i++) {
    if (!w.retired && (until === 'game' || w.pause !== '결정만')) {
      const f = nextFixture(w)
      if (
        f?.day === w.day &&
        (until === 'game' ||
          w.pause === '모든 경기' ||
          f.stage !== '정규' ||
          !w.gameLog.some((g) => g.year === w.year && g.team === w.team) ||
          w.teams[f.home === w.team ? f.away : f.home].roster.includes(w.rival))
      )
        break
    }
    day(w)
    if (w.pending || (until === 'event' && w.journal[0]?.id !== before)) break
  }
  if (!w.retired && nextFixture(w)?.day === w.day) w.alert = '경기 당일'
}
function play(w: CareerState, a: Extract<PlayerAction, { type: 'play' }>) {
  if (w.match?.practice) {
    if (!modes.includes(a.mode)) throw Error('진행 방식을 확인하세요.')
    const result = playPractice(w, w.match, a.mode, a.choice)
    if (result) {
      reviewPractice(w, result)
      w.match = undefined
      day(w)
    }
    return
  }
  const f = nextFixture(w)
  if (!f || f.day !== w.day || w.retired || !modes.includes(a.mode)) throw Error('출전할 경기가 없습니다.')
  const m = w.match ?? openMatch(w, f, a.mode)
  if (a.choice && !m.situation?.choices.includes(a.choice)) throw Error('허용되지 않은 경기 행동입니다.')
  m.mode = a.mode
  const report = runMatch(w, m, a.choice)
  if (!report) {
    w.match = m
    return
  }
  w.match = undefined
  stampResult(w, report)
  day(w)
}
// Mutate only a worker-owned draft. Publish and persist after the command succeeds.
export function act(w: CareerState, a: PlayerAction): SimulationResult {
  if (w.pending && a.type !== 'decide' && a.type !== 'negotiate')
    throw Error('중요한 결정을 먼저 내려 주세요.')
  if (w.match && a.type !== 'play') throw Error('진행 중인 경기를 마쳐 주세요.')
  w.alert = ''
  switch (a.type) {
    case 'advance':
      advance(w, a.until)
      break
    case 'play':
      play(w, a)
      break
    case 'decide':
      decide(w, a.index)
      break
    case 'negotiate':
      ask(w, a.index)
      break
    case 'signature':
      changeSignature(w, a.move)
      break
    case 'scrimmage':
      startPractice(w)
      break
    case 'today':
      if (w.retired || !drills.includes(a.drill)) throw Error('지금 선택할 수 없는 훈련입니다.')
      if (nextFixture(w)?.day === w.day) throw Error('경기 당일에는 경기 메뉴에서 진행하세요.')
      if (w.health.days && a.drill !== '재활') throw Error('지금은 재활을 먼저 마쳐야 해요.')
      day(w, a.drill)
      break
    case 'plan':
      changePlan(w, a.plan, a.intensity)
      break
    case 'settings':
      if (!modes.includes(a.mode) || !['공격', '균형', '패스'].includes(a.pace))
        throw Error('잘못된 진행 설정입니다.')
      if (a.pause !== undefined && !pauseOptions.includes(a.pause))
        throw Error('지원하지 않는 정지 조건입니다.')
      w.mode = a.mode
      w.pace = a.pace
      w.pause = a.pause ?? w.pause
      break
    case 'talk':
      talk(w, a.id, a.tone)
      break
    case 'agent':
      hire(w, a.name)
      break
    case 'life':
      life(w, a.action, a.target)
      break
    case 'retire':
      retire(w)
      break
    default:
      throw Error('선수 권한 밖의 행동입니다.')
  }
  w.rev++
  w.lastAction = a.type
  return { state: w, stop: w.pending?.title ?? w.match?.situation?.kind ?? w.alert }
}
