import type { CareerState, CourtChoice, Match, Mode, Report, Team } from '../types/game'
import { positions } from '../types/game'
import { openMatch, runMatch } from './match'
import { clamp, round, rng, shuffle } from './math'
import { gameDate, nextFixture, note, today, type PublicView } from './world'
import { developAfterGame } from './growth'

export function practiceBlocker(w: CareerState | PublicView) {
  if (w.retired) return '은퇴한 선수야.'
  if (w.pending || w.match) return '진행 중인 결정을 먼저 마쳐야 해.'
  if (w.health.days || w.health.limit || w.energy < 55)
    return '몸을 먼저 회복하자. 체력 55 이상이고 출전 제한이 없어야 해.'
  if (nextFixture(w)?.day === w.day) return '공식 경기 당일에는 쉴 시간을 확보하자.'
  const rest = 7 - (today(w) - (w.scrimmage?.day ?? -7))
  if (rest > 0) return '다음 팀 연습경기까지 ' + rest + '일 남았어.'
  if (w.teams[w.team].roster.filter((k) => !w.athletes[k].out).length < 10)
    return '훈련에 참가할 수 있는 인원이 부족해.'
  return ''
}

// A transient roster gives the match engine two disjoint lineups. The league never
// sees a second registration or an artificial fixture on the official calendar.
function practiceWorld(w: CareerState, teams: [string[], string[]]): CareerState {
  const club = w.teams[w.team]
  const side = (id: string, roster: string[], name: string): Team => ({ ...club, id, name, roster })
  return {
    ...w,
    teams: { [club.id]: side(club.id, teams[0], '우리 조'), practice: side('practice', teams[1], '상대 조') },
    reports: [],
  }
}
export function startPractice(w: CareerState) {
  const reason = practiceBlocker(w)
  if (reason) throw Error(reason)
  const t = w.teams[w.team],
    pool = shuffle(
      rng(w.seed, 'scrimmage', today(w)),
      t.roster.filter((k) => k !== 'me' && !w.athletes[k].out),
    )
  const same = w.profile.pos
  const choose = (position: string) => {
    const i = pool.findIndex((k) => w.athletes[k].pos === position)
    return pool.splice(i < 0 ? 0 : i, 1)[0]
  }
  const lineups: [string[], string[]] = [
    positions.map((p) => (p === same ? 'me' : choose(p))),
    positions.map(choose),
  ]
  const local = practiceWorld(w, lineups)
  const m = openMatch(
    local,
    { league: t.league, day: w.day, home: t.id, away: 'practice', stage: '평가전' },
    '직접',
  )
  m.practice = true
  m.clock = 240
  m.timeouts = [0, 0]
  w.match = m
  runMatch(local, m)
}
export function playPractice(w: CareerState, m: Match, mode: Mode, choice?: CourtChoice) {
  m.mode = mode
  return runMatch(practiceWorld(w, m.lineups), m, choice)
}
export function reviewPractice(w: CareerState, r: Report) {
  if (!r.practice || w.scrimmage?.day === today(w)) throw Error('유효한 연습 기록이 아닙니다.')
  const line = r.box[0].find((l) => l.id === 'me')!
  const trust = clamp(round(r.verdict * 0.15), -1, 1.5)
  const feedback =
    trust >= 0.5
      ? '코치가 내 작전 수행을 칭찬했다.'
      : trust < 0
        ? '다음 연습 때 수비와 패스 선택을 다시 보자.'
        : '동료의 움직임과 패스 타이밍을 맞췄다.'
  w.scrimmage = { day: today(w), date: gameDate(w), score: r.score, line, feedback }
  w.energy = clamp(w.energy - 12)
  w.workload += 8
  w.teamwork = clamp(w.teamwork + 0.65)
  w.trust = clamp(w.trust + trust)
  developAfterGame(w, r.usage, line.sec)
  note(
    w,
    '성장',
    '팀 연습경기 · ' + r.score.join('–'),
    line.pts + '득점, ' + line.ast + '도움, ' + line.reb + '리바운드. ' + feedback,
  )
  w.alert = '팀 연습을 마쳤어.'
}
