import { nominate } from './hall'
import { measure } from './progress'
import { coachMeeting, mediaQuestion, mentor } from './chronicle'
import type { CareerState, Contact, PlayerAction } from '../types/game'
import { clamp, pick, rng, round } from './math'
import { player, note, contact, today, gameDate, refreshRole } from './world'
import { recall } from './pathways'
import { requestTrade } from './market'
import { nameFor } from './players'

export const agents = [
  { name: '리버스', rate: 0.03, focus: '계약 협상', detail: '구단과 연봉 재협상' },
  { name: '브리지', rate: 0.02, focus: '해외 진출', detail: '해외 계약 수입 보너스 5%' },
  { name: '에코', rate: 0.035, focus: '개인 브랜드', detail: '광고 계약 수익 20% 추가' },
]
export const assetPrices: Record<string, number> = {
  자동차: 34000,
  주택: 420000,
  '농구 아카데미': 160000,
  재단: 80000,
  트레이너: 450,
  캠프: 750,
}
export function hire(w: CareerState, name: string) {
  if (!agents.some((a) => a.name === name) || w.retired || w.agent === name)
    throw Error('선택할 수 없는 에이전트입니다.')
  w.agent = name
  w.contacts = w.contacts.filter((c) => c.role !== '에이전트')
  w.contacts.push(contact('agent', name, '에이전트'))
  note(
    w,
    '커리어',
    '에이전트 계약',
    name + ' 측이 내 진로 상담을 맡는다. 앞으로 계약 관련 수수료가 발생한다.',
    true,
  )
}
export const netWorth = (w: CareerState) =>
  w.wallet.cash +
  w.wallet.invested +
  w.wallet.assets.reduce((v, k) => v + (k === '재단' ? 0 : (assetPrices[k] ?? 0)), 0)
function book(
  w: CareerState,
  label: string,
  amount: number,
  type: 'income' | 'tax' | 'fees' | 'expenses' | 'transfer',
) {
  if (!amount) return
  const v = Math.round(amount)
  w.wallet.cash += v
  if (type !== 'transfer') w.wallet[type] += Math.abs(v)
  w.wallet.ledger.unshift({ date: gameDate(w), label, amount: v })
  w.wallet.ledger = w.wallet.ledger.slice(0, 160)
}
function spend(w: CareerState, label: string, cost: number) {
  if (!Number.isFinite(cost) || cost < 0 || w.wallet.cash < cost) throw Error('보유한 현금이 부족합니다.')
  book(w, label, -cost, 'expenses')
}
export function monthly(w: CareerState) {
  const wallet = w.wallet
  const adult = player(w).age >= 18
  const abroad = w.contract.kind === '해외' && w.agent === '브리지'
  const salary = w.retired
    ? (({ '유소년 코치': 4200, 해설위원: 6800, '개인 사업': 5000, 휴식: 0 } as Record<string, number>)[
        w.job
      ] ?? 0)
    : Math.round(w.contract.pay / 12)
  const ads = Math.round(wallet.royalty / 12)
  const side = (wallet.assets.includes('농구 아카데미') ? 3300 : 0) + (abroad ? Math.round(salary * 0.05) : 0)
  const total = salary + ads + side
  const rate = agents.find((a) => a.name === w.agent)?.rate ?? 0
  book(w, w.retired ? w.job : w.contract.kind === '장학금' ? 'NIL 수입' : '월 급여', salary, 'income')
  book(w, '광고료', ads, 'income')
  book(w, '기타 수입', side, 'income')
  book(w, '세금', -total * (total > 40000 ? 0.37 : total > 8000 ? 0.25 : 0.12), 'tax')
  book(w, '에이전트 수수료', -(w.retired ? ads : total) * rate, 'fees')
  if (wallet.invested) {
    const change = Math.round(wallet.invested * (rng(w.seed, 'investment', today(w))() - 0.44) * 0.085)
    wallet.invested += change
  }
  if (w.trainer && wallet.cash < 450) {
    w.trainer = false
    note(w, '경제', '개인 훈련 중단', '이번 달 비용을 마련할 때까지 팀 훈련에 집중한다.')
  }
  if (w.trainer) spend(w, '트레이너 월 비용', 450)
  const cost =
    adult && total
      ? Math.min(total * 0.34, 1600 + w.children * 350 + (wallet.assets.includes('주택') ? 500 : 0))
      : 0
  if (cost) spend(w, '생활비', Math.min(wallet.cash, cost))
}
type Tone = Extract<PlayerAction, { type: 'talk' }>['tone']
function remember(c: Contact, txt: string) {
  c.memory.unshift(txt)
  c.memory = c.memory.slice(0, 6)
}
export function talk(w: CareerState, id: string, tone: Tone) {
  const c = w.contacts.find((a) => a.id === id)
  if (!c || w.lastTalk === today(w) || !['경청', '조언 요청', '도전', '약속'].includes(tone))
    throw Error('대화는 하루 한 번 가능합니다.')
  if (tone === '약속' && (w.lastPromise || w.retired)) throw Error('기존 약속을 먼저 마무리해 주세요.')
  const r = rng(w.seed, 'chat', id, today(w))
  const receptive = c.trait === '야심가' || c.role === '라이벌'
  const delta = tone === '도전' ? (receptive ? 4 : -3) : tone === '경청' ? 3 : tone === '조언 요청' ? 2 : 1
  c.bond = clamp(c.bond + delta)
  c.trust = clamp(c.trust + delta * 0.6)
  c.last = w.lastTalk = today(w)
  if (c.role === '감독') w.trust = clamp(w.trust + delta * 0.5)
  if (c.role === '동료') w.teamwork = clamp(w.teamwork + delta * 0.7)
  if (c.role === '가족' || c.role === '연인') w.stress = clamp(w.stress - 4)
  let line = ''
  if (tone === '조언 요청')
    line =
      c.role === '감독'
        ? w.coachGoal
        : c.role === '에이전트'
          ? '다음 제안에서는 금액과 역할을 같이 보자.'
          : pick(r, ['오늘은 쉬어도 괜찮아.', '기본기를 잊지 마.', '네가 즐기는 플레이를 다시 생각해 봐.'])
  if (tone === '도전')
    line = receptive ? '다음에 코트에서 보자. 물러서지 않을 거야.' : '오늘은 경쟁 얘기를 할 기분이 아니야.'
  if (tone === '경청')
    line = pick(r, [
      '이야기를 들어 줘서 고마워.',
      '요즘 경기 밖에서 생각할 게 많아.',
      '지난번보다 네가 편해졌어.',
    ])
  if (tone === '약속') {
    line = '다음 7일 동안 네 번 이상 훈련하기로 약속했다.'
    w.lastPromise = { id, due: today(w) + 7, count: w.practiceCount }
  }
  remember(c, gameDate(w) + ' · ' + tone + ' · ' + line)
  note(w, '관계', c.name + ' · ' + tone, line)
}
export function npcDay(w: CareerState) {
  if (w.lastPromise && today(w) >= w.lastPromise.due) {
    const p = w.lastPromise,
      c = w.contacts.find((a) => a.id === p.id)
    const met = w.practiceCount - p.count >= 4
    if (c) {
      c.trust = clamp(c.trust + (met ? 6 : -7))
      const txt = c.name + ' · 훈련 약속을 ' + (met ? '지켰다.' : '지키지 못했다.')
      remember(c, txt)
      note(w, '관계', '약속을 돌아보며', txt, true)
    }
    w.lastPromise = undefined
  }
  if (w.day % 26 !== 0) return
  const r = rng(w.seed, 'npc', today(w))
  for (const c of w.contacts) {
    if (today(w) - c.last > 55 && c.bond > 35) c.bond = round(c.bond - 0.6)
    const a = w.athletes[c.id]
    if (!a) continue
    const t = Object.values(w.teams).find((t) => t.roster.includes(c.id))
    if (t && c.role !== '라이벌') c.role = t.id === w.team ? '동료' : '옛 동료'
    if (t && r() < 0.36 && a.stats.gp) {
      const txt = t.name + ' · ' + a.stats.gp + '경기 평균 ' + (a.stats.pts / a.stats.gp).toFixed(1) + '득점'
      remember(c, txt)
      if (c.role === '라이벌') note(w, '관계', c.name + '의 소식', txt)
    }
  }
  if (!w.retired) {
    const t = w.teams[w.team]
    if (!w.contacts.some((c) => c.role === '동료')) {
      const id = t.roster.find((k) => k !== 'me' && k !== w.rival)
      if (id) w.contacts.push(contact(id, w.athletes[id].name, '동료'))
    }
    if (!w.athletes[w.rival] || w.teams[w.team].roster.includes(w.rival)) {
      const peers = Object.values(w.teams).filter(
        (t) => t.league === w.teams[w.team].league && t.id !== w.team,
      )
      const other = pick(r, peers)
      const id = other.roster.find((k) => w.athletes[k].pos === player(w).pos) ?? other.roster[0]
      const old = w.contacts.find((c) => c.id === w.rival)
      if (old) old.role = '옛 라이벌'
      w.rival = id
      w.rivalry = { wins: 0, losses: 0 }
      if (!w.contacts.some((c) => c.id === id))
        w.contacts.push(contact(id, w.athletes[id].name, '라이벌', 38))
    }
  }
}
export function retire(w: CareerState) {
  if (w.pending || w.retired || w.match) throw Error('지금 은퇴할 수 없습니다.')
  w.pending = {
    kind: 'retire',
    title: '코트 밖의 다음 장',
    body: '선수를 그만두면 이 세계에서 다시 선수로 등록할 수 없다. 내 기록은 역사관에 남고 세계는 계속 흘러간다.',
    options: [
      '현역으로 남는다',
      '은퇴 후 유소년 코치',
      '은퇴 후 해설위원',
      '은퇴 후 개인 사업',
      '은퇴 후 휴식',
    ],
  }
}
export function life(w: CareerState, action: string, target?: string) {
  const adult = player(w).age >= 18,
    cash = w.wallet.cash
  if (w.pending || w.match) throw Error('현재 결정을 먼저 마쳐 주세요.')
  if (action === '트레이드') {
    requestTrade(w, target ?? '')
    return
  }
  if (action === '광고') {
    if (w.fans < 1000 || w.wallet.sponsor || today(w) - w.lastAd < 90)
      throw Error('새로운 광고 제안이 없습니다.')
    const name = w.fans >= 50000 ? '시그니처 농구화' : '지역 스포츠웨어'
    const amount = Math.round(w.fans * (w.agent === '에코' ? 1.44 : 1.2))
    w.pending = {
      kind: 'project',
      title: name,
      body: '다음 달부터 매월 광고 수익을 지급한다. 연간 계약액은 $' + amount.toLocaleString('en-US') + '.',
      options: ['계약한다', '이번에는 거절한다'],
    }
    return
  }
  if (action === '파트너') {
    if (!adult || w.partner || today(w) - w.lastSocial < 90) throw Error('지금은 만남을 주선할 수 없습니다.')
    w.lastSocial = today(w)
    const r = rng(w.seed, 'meet', w.year, w.day)
    if (r() > 0.38) {
      const name = nameFor(r, 'HS')
      w.partner = name
      w.contacts.push(contact('partner', name, '연인', 60))
      note(w, '관계', '새로운 만남', name + '와 시간을 함께 보내기로 했다.', true)
    } else note(w, '관계', '만남을 마치고', '서로의 일정을 존중하며 친구로 남기로 했다.')
    return
  }
  if (action === '가족 계획') {
    const c = w.contacts.find((c) => c.id === 'partner')
    if (!c || !adult || c.bond < 70 || today(w) - w.lastSocial < 365)
      throw Error('서로의 신뢰와 함께할 시간이 더 필요합니다.')
    w.pending = {
      kind: 'family',
      title: '가족의 결정',
      body: '서로의 계획을 먼저 이야기한다. 상대의 선택에 따라 결과가 달라진다.',
      options: [c.role === '연인' ? '결혼을 이야기한다' : '자녀 계획을 이야기한다', '지금은 기다린다'],
    }
    return
  }
  if (action === '투자') {
    if (!adult || cash < 100) throw Error('성인부터 최소 $100의 현금이 필요합니다.')
    const amount = Math.round(cash * 0.2)
    book(w, '투자 매수', -amount, 'transfer')
    w.wallet.invested += amount
    return
  }
  if (action === '회수') {
    if (!w.wallet.invested) throw Error('투자 자산이 없습니다.')
    book(w, '투자 회수', w.wallet.invested, 'transfer')
    w.wallet.invested = 0
    return
  }
  if (action === '트레이너' && w.trainer) {
    w.trainer = false
    return
  }
  if (action === '트레이너' || action === '캠프') {
    if (w.retired || (action === '캠프' && (w.camp || w.day < 250)))
      throw Error('지금은 비시즌 캠프에 등록할 수 없습니다.')
    spend(w, action, assetPrices[action])
    if (action === '트레이너') w.trainer = true
    else w.camp = true
    note(w, '성장', action + ' 등록', '새로운 훈련 프로그램을 시작한다.')
    return
  }
  if (!adult || !Object.hasOwn(assetPrices, action) || w.wallet.assets.includes(action))
    throw Error('선택할 수 없는 자산입니다.')
  spend(w, action, assetPrices[action])
  w.wallet.assets.push(action)
  if (action === '재단') w.fans += 1500
  note(w, '경제', action + ' · 지출', '개인 자산과 현금 잔액을 정리했다.', true)
}
export function triggerLife(w: CareerState) {
  if (w.pending || w.retired) return
  const lg = w.teams[w.team].league
  const start = lg === 'NBA' || lg === 'NCAA' || lg === 'G' ? 99 : lg === 'U14' || lg === 'HS' ? 32 : 92
  if (w.day === start) coachMeeting(w)
  else if ([start + 34, start + 106].includes(w.day) && today(w) - w.lastMedia > 80)
    w.pending = mediaQuestion(w)
  else if (w.day === 58 && w.grade === 1) mentor(w)
}
export function chooseLife(w: CareerState, i: number) {
  const p = w.pending
  if (!p?.options[i]) throw Error('없는 선택입니다.')
  if (p.kind === 'retire') {
    if (i) {
      if (w.loan) recall(w)
      if (w.homeTeam) {
        w.teams[w.team].roster = w.teams[w.team].roster.filter((k) => k !== 'me')
        w.team = w.homeTeam
        w.homeTeam = ''
        w.guest = undefined
      }
      w.teams[w.team].roster = w.teams[w.team].roster.filter((k) => k !== 'me')
      if (w.measurements.at(-1)?.day !== today(w)) w.measurements.push(measure(w))
      w.lastPromise = undefined
      w.retiredAt = w.year
      w.retired = true
      w.job = p.options[i].replace('은퇴 후 ', '')
      w.nextContract = undefined
      w.declared = false
      w.preferredTeam = ''
      w.contract = { ...w.contract, pay: 0, until: w.year }
      player(w).pay = 0
      w.trainer = false
      note(
        w,
        '커리어',
        '은퇴 · ' + w.job,
        '유니폼을 개어 넣었다. 내 선수 기록은 ' + w.career.gp + '경기, ' + w.career.pts + '득점이다.',
        true,
      )
      nominate(w, 'me', player(w).name)
      refreshRole(w)
    }
  } else if (p.kind === 'interview') {
    w.lastMedia = today(w)
    w.topics = [p.title, ...w.topics].slice(0, 4)
    w.teamwork = clamp(w.teamwork + [4, -2, 1][i])
    w.trust = clamp(w.trust + [2, -1, 4][i])
    w.fans += i === 1 ? 190 : 75
    note(w, '미디어', '경기장 인터뷰', '“' + p.options[i] + '.” 내 말이 지역 스포츠면에 실렸다.', true)
  } else if (p.kind === 'mentor') {
    if (i === 0) {
      w.teamwork = clamp(w.teamwork + 5)
      const c = w.contacts.find((c) => c.role === '동료')
      if (c) {
        c.bond = clamp(c.bond + 4)
        remember(c, gameDate(w) + ' · 훈련 후 패스와 컷인 연습')
      }
    }
    if (i === 1) w.confidence = clamp(w.confidence + 4)
    w.energy = clamp(w.energy + (i === 2 ? 10 : -5))
    note(w, '관계', p.title, p.options[i])
  } else if (p.kind === 'project') {
    w.lastAd = today(w)
    if (i === 0) {
      w.wallet.sponsor = p.title
      w.wallet.royalty = Math.round(w.fans * (w.agent === '에코' ? 1.44 : 1.2))
    }
    note(w, '경제', p.title, p.options[i], true)
  } else if (p.kind === 'family') {
    const partner = w.contacts.find((c) => c.id === 'partner')!
    w.lastSocial = today(w)
    let txt = '각자에게 필요한 시간을 갖기로 했다.'
    if (i === 0 && rng(w.seed, 'family', today(w))() < partner.bond / 100) {
      if (partner.role === '연인') {
        partner.role = '배우자'
        txt = '우리는 결혼하기로 했다.'
      } else {
        w.children++
        txt = '새로운 가족을 맞이했다. 자녀가 ' + w.children + '명이다.'
      }
    }
    note(w, '관계', p.title, txt, true)
  } else throw Error('처리되지 않은 선택입니다.')
  w.pending = undefined
}
