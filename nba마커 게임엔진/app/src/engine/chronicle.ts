import type { CareerState, Decision, Stats } from '../types/game'
import { clamp, rng, pick } from './math'
import { gameDate, note, player } from './world'

const targets = ['동료의 득점 기회를 만든다', '수비에서 흐름을 바꾼다', '내 득점 기회를 살린다']
export function coachMeeting(w: CareerState) {
  if (w.pending || w.retired || w.health.days || (w.goal && !w.goal.result)) return
  const t = w.teams[w.team]
  w.pending = {
    kind: 'challenge',
    title: '다음 세 경기의 역할',
    body: `${t.coach} 감독이 훈련을 마치고 나를 불렀다. “${w.rotation} 단계인 지금, 어떤 장면에서 네 역할을 찾고 싶어?” 3분 이상 출전한 경기만 센다.`,
    options: [
      targets[0] + ' · 도움 5개',
      targets[1] + ' · 리바운드·스틸·블록 합계 8개',
      targets[2] + ' · 18득점',
      '목표를 정하지 않고 훈련한다',
    ],
  }
}
export function chooseGoal(w: CareerState, index: number) {
  if (index < 3) {
    w.goal = {
      kind: index,
      title: targets[index],
      team: w.team,
      threshold: [5, 8, 18][index],
      games: 0,
      progress: 0,
      keys: [],
    }
    note(w, '커리어', '감독과의 약속', targets[index] + '. 다음 세 번의 출전에서 보여 주기로 했다.')
  } else w.goal = undefined
  w.pending = undefined
}
export function recordGoals(w: CareerState, line: Stats, key: string) {
  const g = w.goal
  if (!g || g.result || g.team !== w.team || g.keys.includes(key) || line.sec < 180) return
  g.games++
  g.keys.push(key)
  g.progress += [line.ast, line.reb + line.stl + line.blk, line.pts][g.kind]
  if (g.games === 3) {
    const met = g.progress >= g.threshold
    g.result = met ? '달성' : '미달'
    w.trust = clamp(w.trust + (met ? 5 : -1))
    w.confidence = clamp(w.confidence + (met ? 4 : -1))
    note(
      w,
      '커리어',
      '세 경기 목표 · ' + g.result,
      `${g.title}. 결과는 ${g.progress}/${g.threshold}. ${met ? '코치가 다음 로테이션 회의에서 내 이름을 꺼내겠다고 했다.' : '부족했던 장면을 코치와 다시 보기로 했다.'}`,
      true,
    )
  }
}
export function careerMilestones(w: CareerState, line: Stats) {
  if (!line.gp) return
  const t = w.teams[w.team],
    league = t.league
  const add = (key: string, title: string, body: string) => {
    if (w.milestones.includes(key)) return
    w.milestones.push(key)
    note(w, '커리어', title, body, true)
  }
  add(
    'first' + league,
    league + ' 데뷔',
    '벤치에서 내 번호가 불렸다. ' +
      t.name +
      ' 유니폼으로 처음 밟은 코트, ' +
      line.pts +
      '득점과 ' +
      line.ast +
      '도움을 남겼다.',
  )
  if (line.gs)
    add(
      'start' + league,
      league + ' 첫 선발',
      '오늘은 감독이 첫 다섯 명에 나를 넣었다. 공이 올라오기 전부터 심장이 뛰었다.',
    )
  if ([line.pts, line.reb, line.ast, line.stl, line.blk].filter((n) => n >= 10).length >= 2)
    add(
      'double' + league,
      league + ' 첫 더블더블',
      `${line.pts}득점 · ${line.reb}리바운드 · ${line.ast}도움 · ${line.stl}스틸 · ${line.blk}블록`,
    )
  for (const n of [100, 500, 1000, 2000, 5000, 10000, 15000, 20000, 25000, 30000, 35000, 40000]) {
    if (w.career.pts >= n && w.career.pts - line.pts < n)
      add(
        'pts' + n,
        '통산 ' + n.toLocaleString('en-US') + '득점 돌파',
        '내 커리어 통산 득점이 ' + w.career.pts + '점이 됐다. 첫 득점 때의 마음을 다시 떠올린다.',
      )
  }
}
export function headline(w: CareerState, source: string, title: string, line: Stats) {
  const a = player(w)
  const angle =
    line.ast >= 6
      ? '동료에게 연결한 패스가 돋보였다.'
      : line.blk + line.stl >= 4
        ? '수비에서 존재감을 보였다.'
        : line.pts >= 20
          ? '공격을 이끈 하루였다.'
          : line.tov >= 4
            ? '볼 관리가 다음 과제다.'
            : '다음 경기에서의 역할을 지켜볼 만하다.'
  const text = `${a.name} · ${line.pts}득점 ${line.reb}리바운드 ${line.ast}도움. ${angle}`
  const reaction =
    line.ast >= 6
      ? '패스를 보는 눈이 인상 깊었어.'
      : line.pts > 15
        ? '다음 경기에서도 이 감각을 보고 싶다.'
        : '눈에 띄는 한 장면보다 꾸준한 출전이 먼저야.'
  w.press.unshift({ date: gameDate(w), title, source, body: text, reaction })
  w.press = w.press.slice(0, 40)
}
export function mediaQuestion(w: CareerState): Decision | undefined {
  const s = w.season
  if (s.gp < 3) return
  const t = w.teams[w.team]
  const questions: [string, string][] = []
  if (s.pts / s.gp >= 15)
    questions.push([
      '득점의 무게',
      `평균 ${(s.pts / s.gp).toFixed(1)}득점이에요. 감독이 다음 경기에서도 공격을 맡긴다면요?`,
    ])
  if (s.gs / s.gp < 0.36)
    questions.push([
      '벤치에서 보낸 시간',
      `${s.gp}경기 중 선발은 ${s.gs}번이었어요. 기다리는 동안 어떤 준비를 했나요?`,
    ])
  if (s.ast / s.gp >= 3)
    questions.push([
      '한 번 더 건넨 공',
      '동료에게 슈팅 기회를 만드는 모습이 눈에 띄는데요. 앞으로 더 보여 주고 싶은 모습은요?',
    ])
  if (w.health.history.length)
    questions.push(['다시 코트에서', '부상을 겪은 뒤 플레이에 어떤 변화를 주고 싶나요?'])
  if (t.wins < t.losses)
    questions.push([
      '반등의 실마리',
      `팀이 지금 ${t.wins}승 ${t.losses}패예요. 흐름을 바꾸려면 무엇이 필요할까요?`,
    ])
  if (w.grade === 1) questions.push(['새 팀의 일원', t.name + '에서 맡고 싶은 역할은 무엇인가요?'])
  questions.push([
    '다음 경기를 앞두고',
    t.coach + ' 감독과 나눈 이야기 가운데 가장 기억나는 주문은 무엇인가요?',
  ])
  const item = questions.find(([topic]) => !w.topics.includes(topic))
  if (!item) return
  return {
    kind: 'interview',
    title: item[0],
    body: '기자가 물었다. “' + item[1] + '”',
    options: [
      '동료를 살리는 패스에 집중한다',
      '공격에서 더 적극적으로 나선다',
      '수비부터 다지겠다는 약속을 전한다',
    ],
  }
}
export function mentor(w: CareerState) {
  const mate = w.contacts.find((c) => c.role === '동료')
  if (!mate) return
  const start = pick(rng(w.seed, 'first-drill', w.year), [
    '연습이 끝나고',
    '라커룸으로 향하는데',
    '슈팅 머신을 정리하는데',
  ])
  w.pending = {
    kind: 'mentor',
    title: '훈련 뒤에 남은 동료',
    body: start + ' ' + mate.name + '의 목소리가 들린다. “시간 있으면 패스 타이밍을 맞춰 볼래?”',
    options: ['패스와 컷인을 맞춘다', '혼자 슈팅을 더 한다', '오늘은 먼저 돌아가 쉰다'],
  }
}
