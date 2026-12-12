import { practiceBlocker } from '../engine/scrimmage'
import { traits, traitKeys } from '../engine/traits'
import { Development } from './Development'
import { useState } from 'react'
import {
  Activity,
  ArrowRight,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  Dumbbell,
  FileText,
  HeartPulse,
  Newspaper,
  Save,
  TrendingUp,
  Trophy,
  UserRound,
  Target,
} from 'lucide-react'
import { useGame, useWorld } from '../store/game'
import {
  date,
  season,
  stamp,
  Panel,
  Poster,
  Badge,
  Bar,
  Metric,
  per,
  pct,
  StatsRow,
  Link,
  List,
  tone,
  Empty,
} from './ui'
import { nextFixture, opponent, fixturesFor } from '../engine/world'
import { score } from '../engine/math'
import { rules, skills, training, posNames, signatures } from '../data/rules'
import { weekday } from '../engine/growth'
import { drills, type Drill, type Skill } from '../types/game'

export function Advance({ all = false }: { all?: boolean }) {
  const { send, busy } = useGame(),
    w = useWorld()
  const steps = [
    ['day', '하루'],
    ['week', '일주일'],
    ['month', '한 달'],
    ['game', '다음 경기까지'],
    ['event', '주요 사건까지'],
    ['season', '시즌 종료까지'],
  ] as const
  return (
    <div className="advance">
      {steps.map(([until, label]) =>
        (until === 'game' && w.retired) || (until === 'day' && !all) ? null : (
          <button
            key={until}
            className="soft"
            disabled={busy || !!w.match}
            onClick={() => send({ type: 'advance', until })}
          >
            {label}
          </button>
        ),
      )}
    </div>
  )
}
export function Upcoming({ compact = false }: { compact?: boolean }) {
  const w = useWorld(),
    { nav, busy, send } = useGame()
  const f = nextFixture(w),
    t = w.teams[w.team]
  if (w.retired)
    return (
      <Panel title={w.job} icon={Trophy}>
        <p>선수 생활을 마쳤어. 리그의 다음 시즌과 후배들의 성장을 지켜보자.</p>
        <Link to="역사관">내 기록 보기</Link>
      </Panel>
    )
  if (!f)
    return (
      <Panel title="다음 일정을 기다리는 중" icon={CalendarDays}>
        <p>확정된 경기가 없어. 진학과 계약, 새 시즌 소식을 기다리며 훈련 계획을 살펴보자.</p>
        <Advance />
      </Panel>
    )
  const other = w.teams[opponent(f, w.team)],
    today = w.day === f.day
  return (
    <section className={'upcoming panel' + (compact ? ' tight' : '')}>
      <div className="panel-head">
        <h2>
          <CalendarDays />
          {today ? '오늘의 경기' : '다음 경기'}
        </h2>
        <span className="chip">
          {rules[f.league].label} · {f.stage}
        </span>
      </div>
      <div className="matchup">
        <div>
          <Badge t={t} big />
          <strong>{t.name}</strong>
          <small>
            {t.wins}승 {t.losses}패
          </small>
        </div>
        <div>
          <small>{stamp(date(w, f.day))}</small>
          <b>VS</b>
          <span className="tag">{w.team === f.home ? 'HOME' : 'AWAY'}</span>
        </div>
        <div>
          <Badge t={other} big />
          <strong>{other.name}</strong>
          <small>
            {other.wins}승 {other.losses}패
          </small>
        </div>
      </div>
      {compact ? (
        <div className="row">
          <div>
            <b>{today ? '경기 당일' : 'D−' + (f.day - w.day)}</b> <small>· {w.rotation}</small>
          </div>
          <button
            className="primary"
            disabled={busy}
            onClick={async () => {
              if (!today) await send({ type: 'advance', until: 'game' })
              nav('경기')
            }}
          >
            {today ? '경기 준비' : '다음 경기까지'}
            <ArrowRight />
          </button>
        </div>
      ) : (
        <p className="hint">
          상대의 주 전술은 {other.offense}, 수비는 {other.defense}. 우리 팀은 {t.offense} 중심으로 준비
          중이야.
        </p>
      )}
    </section>
  )
}

export function Home() {
  const w = useWorld(),
    { nav } = useGame()
  const a = w.athletes.me,
    t = w.teams[w.team],
    latest = w.journal[0],
    current = w.guest ? a.stats : w.season
  return (
    <div className="stack big-gap">
      <div className="dashboard-top">
        <section className="profile-hero">
          <Poster number={w.profile.number} name={w.profile.name} />
          <div className="profile-copy">
            <div className="kicker">
              {season(w.year)} · {t.league}
            </div>
            <h2 className={/^[A-Za-z ]+$/.test(a.name) ? 'latin-player' : ''} title={a.name}>
              {a.name}
            </h2>
            <div className="player-path">
              <span>{a.pos}</span> · {a.age}세 · {w.rotation}
            </div>
            <strong>{t.name}</strong>
            <div className="hero-nums">
              <Metric name="OVR" value={score(a.r)} />
              <Metric name="득점" value={per(current, 'pts')} />
              <Metric name="도움" value={per(current, 'ast')} />
            </div>
            <button className="link" onClick={() => nav('내 선수')}>
              내 선수 보기 <ChevronRight />
            </button>
          </div>
        </section>
        <Upcoming compact />
      </div>
      <section className="panel quick">
        <div className="panel-head">
          <h2>
            <CalendarDays />
            시간 진행
          </h2>
          <span className="tag">{w.pause === '결정만' ? '경기 자동 진행' : w.pause + ' 전 정지'}</span>
        </div>
        <Advance />
      </section>
      {w.goal && !w.retired && (
        <Panel
          title="감독과 정한 목표"
          icon={Target}
          aside={<span className="tag">{w.goal.result ?? w.goal.games + ' / 3경기'}</span>}
        >
          <Bar
            name={w.goal.title}
            value={(w.goal.progress / w.goal.threshold) * 100}
            detail={
              w.goal.progress + ' / ' + w.goal.threshold + ' ' + ['도움', '수비 기여', '득점'][w.goal.kind]
            }
          />
          <p className="hint">{w.teams[w.goal.team].name}에서 3분 이상 출전한 3경기를 기준으로 해.</p>
        </Panel>
      )}
      <div className="grid3">
        <Panel icon={HeartPulse} title="내 컨디션" link="건강">
          <div className="stack">
            <Bar name="체력" value={w.energy} color={tone(w.energy)} />
            <Bar name="자신감" value={w.confidence} />
            <Bar name="감독 신뢰" value={w.trust} />
          </div>
          <p className="hint">
            {w.retired
              ? w.job
              : w.health.days
                ? w.health.name + ' · 복귀까지 ' + w.health.days + '일'
                : w.coachGoal}
          </p>
        </Panel>
        <Panel
          icon={Dumbbell}
          title={w.retired ? '커리어' : '이번 주 훈련'}
          link={w.retired ? '역사관' : '훈련'}
        >
          {w.retired ? (
            <StatsRow s={w.career} />
          ) : (
            <div className="rows">
              {[0, 1, 2, 3, 4].map((n) => (
                <div key={n} className="row">
                  <span>{n === 0 ? '오늘' : stamp(date(w, w.day + n))}</span>
                  <b>{w.health.days > n ? '재활' : w.plan[weekday(w, w.day + n)]}</b>
                </div>
              ))}
            </div>
          )}
        </Panel>
        <Panel title="오늘의 노트" icon={FileText} link="스토리">
          <div className="journal">
            <time>{latest.date}</time>
            <h3>{latest.title}</h3>
            <p>{latest.body}</p>
          </div>
        </Panel>
      </div>
      <div className="grid2">
        <Panel title="최근 소식" icon={Newspaper} link="미디어">
          <List items={w.news.slice(0, 3)} compact />
        </Panel>
        <Panel title="시즌 일정" icon={ClipboardList} link="경기">
          <div className="rows">
            {fixturesFor(w, w.team)
              .filter((f) => f.day >= w.day)
              .slice(0, 4)
              .map((f) => (
                <div className="row match-row" key={f.day}>
                  <span>{stamp(date(w, f.day))}</span>
                  <Badge t={w.teams[opponent(f, w.team)]} />
                  <b>{w.teams[opponent(f, w.team)].name}</b>
                  <small>{w.team === f.home ? '홈' : '원정'}</small>
                </div>
              ))}
          </div>
          {!nextFixture(w) && <Empty>확정된 일정이 없어.</Empty>}
        </Panel>
      </div>
    </div>
  )
}

const groups: Record<string, Skill[]> = {
  슛: ['ft', 'mid', 'three', 'pull', 'deep'],
  마무리: ['lay', 'dunk', 'contact', 'float', 'post'],
  '핸들링과 패스': ['handle', 'weak', 'vision', 'accuracy'],
  '수비와 리바운드': ['on', 'help', 'steal', 'block', 'box', 'rebound'],
  '신체와 운동능력': ['speed', 'power', 'jump', 'stamina'],
  '판단과 멘탈': ['read', 'offball', 'focus', 'clutch', 'lead', 'discipline'],
}
export function MyPlayer() {
  const w = useWorld(),
    a = w.athletes.me,
    p = w.profile,
    s = w.season,
    { send, busy } = useGame()
  return (
    <div className="stack big-gap">
      <Panel
        title={p.name + ' · #' + p.number}
        icon={UserRound}
        aside={<span className="tag">{w.rotation}</span>}
      >
        <p>
          {p.country} · {p.hometown} · {w.birthYear}-{p.birthday} · {p.hand} · {p.build} · {p.personality}
        </p>
        <div className="metrics">
          <Metric name="종합 평가" value={score(a.r)} />
          <Metric name={posNames[p.pos]} value={p.pos} />
          <Metric name="키" value={a.height + ' cm'} />
          <Metric name="몸무게" value={Math.round(w.weight) + ' kg'} />
          <Metric name="윙스팬" value={w.wingspan + ' cm'} />
        </div>
      </Panel>
      <Panel title="시즌 기록" icon={TrendingUp}>
        <StatsRow s={s} />
        <div className="metrics">
          <Metric name="선발" value={s.gs} />
          <Metric name="3점슛" value={pct(s.tm, s.ta)} />
          <Metric name="자유투" value={pct(s.fm, s.fa)} />
          <Metric name="TS%" value={pct(s.pts, 2 * (s.fga + 0.44 * s.fa))} />
          <Metric name="eFG%" value={pct(s.fgm + 0.5 * s.tm, s.fga)} />
        </div>
      </Panel>
      <Development />
      <div className="grid3">
        {Object.entries(groups).map(([title, keys]) => (
          <Panel key={title} title={title} icon={Activity}>
            <div className="stack">
              {keys.map((k) => (
                <Bar key={k} name={skills[k]} value={w.skills[k]} />
              ))}
            </div>
          </Panel>
        ))}
      </div>
      <Panel
        title="나의 시그니처"
        icon={Target}
        aside={
          <select
            className="auto"
            aria-label="시그니처 기술"
            disabled={busy || w.retired || !!w.match}
            value={w.signature}
            onChange={(e) => send({ type: 'signature', move: e.target.value })}
          >
            {signatures.map((s) => (
              <option value={s} key={s}>
                {s} · {Math.round(s === w.signature ? w.mastery : (w.techniques[s] ?? 0))}
              </option>
            ))}
          </select>
        }
      >
        <Bar name={w.signature} value={w.mastery} />
        <p>
          기술마다 숙련도가 따로 남아. 훈련과 실전 사용으로 높아지고 같은 기술을 반복하면 수비가 예측하기
          쉬워져.
        </p>
      </Panel>
      <Panel title="경기에서 발견한 강점" icon={Trophy}>
        <div className="grid2">
          {traitKeys.map((k) => {
            const info = traits[k],
              status = w.traits[k]
            return (
              <div className="inset" key={k}>
                <div className="row">
                  <h3>{info.title}</h3>
                  <span className="tag">
                    {status.stage} · {status.success}/3
                  </span>
                </div>
                <p>{info.goal}</p>
                <small>
                  {info.effect}
                  {status.stage === '정착' ? ' · 적용 중' : ''}
                </small>
              </div>
            )
          })}
        </div>
        <p className="hint">
          5분 이상 뛴 공식 경기 3회에서 조건을 채우고, 이후 5점 이내 접전이나 포스트시즌에 다시 성공하면
          정착해. 12경기 연속 미달이면 효과가 중단돼.
        </p>
      </Panel>
    </div>
  )
}
export function Training() {
  const w = useWorld(),
    { send, busy } = useGame()
  const [plan, set] = useState(w.plan),
    [intensity, level] = useState(w.intensity)
  const d = weekday(w),
    blocked = practiceBlocker(w),
    review = w.scrimmage
  return (
    <div className="grid2">
      <Panel title="주간 훈련 계획" icon={CalendarDays}>
        <div className="stack">
          {plan.map((item, i) => (
            <label key={i} className="row plan">
              <b>
                {'월화수목금토일'[i]}요일 {i === d && <span className="tag">오늘</span>}
              </b>
              <select
                aria-label={'월화수목금토일'[i] + '요일 훈련'}
                value={item}
                onChange={(e) => set(plan.map((s, j) => (i === j ? (e.target.value as Drill) : s)))}
              >
                {drills.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          ))}
          <label>
            훈련 강도
            <select value={intensity} onChange={(e) => level(+e.target.value)}>
              {['가볍게', '보통', '고강도'].map((s, i) => (
                <option key={s} value={i + 1}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <button
            disabled={busy || w.retired || !!w.match}
            className="primary"
            onClick={() => send({ type: 'plan', plan, intensity })}
          >
            <Save />
            훈련 계획 저장
          </button>
        </div>
      </Panel>
      <div className="stack big-gap">
        <Panel title="오늘의 훈련" icon={Dumbbell}>
          <h3>{w.retired ? '은퇴' : w.health.days ? '부상 재활' : w.plan[d]}</h3>
          <p>{training[w.plan[d]].map((k) => skills[k]).join(' · ') || '몸과 마음을 재충전하는 시간.'}</p>
          <div className="stack">
            <Bar name="체력" value={w.energy} color={tone(w.energy)} />
            <Bar name="학업" value={w.academics} />
            <Bar name={w.signature} value={w.mastery} />
          </div>
          <p className="hint">
            경기일은 훈련량이 줄어. 부상 중에는 재활을 우선하고 학업이 48 미만이면 장학금에 제한이 생겨.
          </p>
          {!w.retired && !w.health.days && nextFixture(w)?.day !== w.day && (
            <button
              disabled={busy || !!w.match}
              className="soft"
              onClick={() => send({ type: 'today', drill: '회복' })}
            >
              오늘만 회복하고 하루 진행
            </button>
          )}
          <Advance />
        </Panel>
        <Panel title="팀 연습경기" icon={Activity}>
          <div className="stack">
            <p>
              오늘의 일정을 합동 훈련으로 바꾸고 동료들과 4분간 5대5로 뛰어. 공식 기록과 따로 집계하고 하루가
              지나.
            </p>
            <button
              className="primary"
              disabled={busy || !!blocked}
              onClick={() => send({ type: 'scrimmage' })}
            >
              5대5 연습 시작
            </button>
            <small>{blocked || '일주일에 한 번 참가할 수 있어.'}</small>
            {review && (
              <div className="inset" data-testid="practice-review">
                <small>{review.date} · 팀 연습 결과</small>
                <h3>{review.score.join(' – ')}</h3>
                <p>
                  {review.line.pts}득점 · {review.line.ast}도움 · {review.line.reb}리바운드
                </p>
                <small>{review.feedback}</small>
              </div>
            )}
          </div>
        </Panel>
        <Panel title="추가 프로그램" icon={Target}>
          <div className="stack">
            <button
              disabled={w.retired}
              className="soft"
              onClick={() => send({ type: 'life', action: '트레이너' })}
            >
              {w.trainer ? '개인 트레이너 해지' : '개인 트레이너 · 가입 및 월 $450'}
            </button>
            <button
              disabled={w.camp || w.retired || w.day < 250}
              className="soft"
              onClick={() => send({ type: 'life', action: '캠프' })}
            >
              {w.camp ? '캠프 훈련 중' : '비시즌 캠프 · $750'}
            </button>
            <small>캠프는 {stamp(date(w, 250))}부터 신청할 수 있어.</small>
          </div>
        </Panel>
      </div>
    </div>
  )
}
