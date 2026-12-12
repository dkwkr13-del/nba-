import type { CareerState, CourtChoice, Fixture, Match, Scheme } from '../types/game'
import { clamp } from './math'
import { opponent } from './world'

export const ballOptions: CourtChoice[] = [
  '돌파',
  '풀업 3점',
  '미드레인지',
  '스크린 요청',
  '패스',
  '포스트업',
  '시그니처',
  '작전 수행',
  '롤맨 패스',
  '킥아웃',
  '아이솔레이션',
]

export function defensiveFilm(w: CareerState, f: Fixture) {
  const them = opponent(f, w.team)
  const usage = new Map<CourtChoice, number>()
  const watched = w.reports
    .filter(
      (r) =>
        r.year >= w.year - 1 &&
        [r.fixture.home, r.fixture.away].includes(them) &&
        [r.fixture.home, r.fixture.away].includes(w.team),
    )
    .slice(0, 3)
  for (const report of watched) {
    for (const move of ballOptions) {
      if (move === '작전 수행' || move === '패스') continue
      const n = report.usage[move] ?? 0
      if (n) usage.set(move, (usage.get(move) ?? 0) + n)
    }
  }
  const top = [...usage.entries()].sort((a, b) => b[1] - a[1])[0]
  const sum = [...usage.values()].reduce((s, v) => s + v, 0)
  if (!top || top[1] < 4 || top[1] / sum < 0.46) return { defensiveRead: 0 }
  return {
    lastChoice: top[0],
    defensiveRead: clamp(Math.floor(top[1] / 3) + (f.stage === '정규' ? 0 : 1), 1, 5),
  }
}

export type CourtRead = { roller: string; wing: string; detail: string; side: '왼쪽' | '오른쪽' }

export function passingLanes(w: CareerState, m: Match, unit: string[], scheme: Scheme): CourtRead {
  const mates = unit.filter((id) => id !== 'me')
  const roller = mates.toSorted((a, b) => w.athletes[b].height - w.athletes[a].height)[0]
  const wing = mates
    .filter((id) => id !== roller)
    .toSorted((a, b) => w.athletes[b].r.sht - w.athletes[a].r.sht)[0]
  const side = (unit.indexOf(roller) + m.seq) % 2 ? '왼쪽' : '오른쪽'
  const detail =
    m.shotClock <= 5 || m.clock <= 5
      ? '시간이 없다. 공을 받자마자 던질 선수를 찾자.'
      : m.defensiveRead >= 4
        ? '상대가 내 ' + m.lastChoice + ' 패턴에 먼저 반응한다. 반대편 공간을 보자.'
        : scheme === '블리츠' || scheme === '더블팀'
          ? '두 명이 나를 압박한다. 스크린 뒤로 빠지는 동료가 보인다.'
          : scheme === '드롭'
            ? '빅맨이 골밑에 남는다. 스크린 뒤에 중거리 공간이 있다.'
            : scheme === '스위치'
              ? '수비가 마크를 바꿀 준비를 한다. 느린 빅맨을 끌어내자.'
              : scheme === '지역방어' || scheme === '헬프'
                ? '수비가 페인트존에 모인다. 반대편 외곽을 살핀다.'
                : '수비 간격을 보면서 스크린을 활용하자.'
  return { roller, wing, detail, side }
}
