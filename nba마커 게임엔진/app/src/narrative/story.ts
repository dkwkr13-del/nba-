import { drills, type Entry, type PlayerAction } from '../types/game.ts'
import type { PublicView } from '../engine/world'
import type { Tab } from '../store/game'

export function summary(w: PublicView) {
  const t = w.teams[w.team],
    a = w.athletes.me
  if (w.retired)
    return `나는 농구화를 내려놓았다. 지금은 ${w.job}의 시간을 보낸다. 농구는 여전히 내 삶의 일부다.`
  if (w.health.days)
    return `나는 오늘도 코트 옆에서 재활을 시작한다. ${w.health.name} 때문에 ${w.health.days}일은 더 기다려야 한다.`
  const last = w.reports[0]
  if (last) {
    const line = last.box.flat().find((l) => l.id === 'me')!
    return `나는 ${t.name}에서 뛰고 있다. 지난 경기 ${line.sec ? line.pts + '득점, ' + line.reb + '리바운드, ' + line.ast + '도움이라는 숫자를 노트에 적었다.' : '기록지에는 내 이름 옆에 출전 시간이 찍히지 않았다.'} 오늘 내가 집중할 일은 ‘${w.coachGoal}’이다.`
  }
  return `나는 ${a.name}, ${a.age}세. ${t.name}의 ${a.pos}로 첫 경기를 기다린다. 유니폼을 처음 입던 날을 잊지 않기로 했다. 오늘 훈련의 목표는 ‘${w.coachGoal}’이다.`
}
export function storyRequest({ id, date, cat, title, body }: Entry) {
  return { id, date, cat, title, body }
}
export function validateNarration(e: Entry, text: string) {
  if (
    typeof text !== 'string' ||
    !text.trim() ||
    text.length > 800 ||
    /[<>]|잠재력|시드|예정된 부상/.test(text)
  )
    return false
  const tokens = (s: string) => s.match(/\d+(?:\.\d+)?/g) ?? ([] as string[])
  const allowed = new Set(tokens(e.body + ' ' + e.title + ' ' + e.date))
  return tokens(text).every((s) => allowed.has(s))
}
export async function renderAI(e: Entry) {
  const response = await fetch('/api/narrative', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(storyRequest(e)),
    signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) throw Error('서사 서버를 사용할 수 없어. 기본 기록을 표시할게.')
  const data = await response.json()
  if (!validateNarration(e, data.text)) throw Error('기록과 맞지 않는 문장이라 기본 기록을 표시할게.')
  return data.text as string
}

type Suggestion = Extract<PlayerAction, { type: 'advance' | 'today' }> | { tab: Tab }
export function interpret(text: string): Suggestion | undefined {
  const drill = drills.find((d) => text.trim() === '오늘 ' + d + ' 훈련')
  if (drill) return { type: 'today', drill }
  const options: [RegExp, Suggestion][] = [
    [/^(?:오늘|하루|내일) (?:회복|쉬기|쉬자)$/, { type: 'today', drill: '회복' }],
    [/^다음\s*경기(까지)?( 가자| 진행|로 이동)?$/, { type: 'advance', until: 'game' }],
    [/^(하루|내일)( 진행|로)?$/, { type: 'advance', until: 'day' }],
    [/^일주일( 진행)?$/, { type: 'advance', until: 'week' }],
    [/^(훈련|훈련 계획)(을 보자| 보기| 변경)?$/, { tab: '훈련' }],
    [/^(내 선수|내 기록|능력치)( 보기)?$/, { tab: '내 선수' }],
    [/^(계약|에이전트)( 보기)?$/, { tab: '에이전트' }],
    [/^(가족|감독|동료|라이벌)(과|와)?( 대화| 상담)?$/, { tab: '인간관계' }],
    [/^(경기|경기 시작|경기 일정)$/, { tab: '경기' }],
    [/^(순위|리그 순위)$/, { tab: '리그' }],
    [/^(건강|부상|재활)$/, { tab: '건강' }],
  ]
  const found = options.filter(([pattern]) => pattern.test(text.trim()))
  return found.length === 1 ? found[0][1] : undefined
}
