import { useState } from 'react'
import {
  ChartColumnIncreasing,
  Clock,
  FastForward,
  History,
  Play,
  Radio,
  Send,
  Target,
  Users,
} from 'lucide-react'
import {
  modes,
  type Line,
  type CourtChoice,
  type Match,
  type Mode,
  type GameEvent,
  type Report,
} from '../types/game'
import { rules } from '../data/rules'
import { nextFixture, opponent, fixturesFor, sideOf } from '../engine/world'
import { parseChoice } from '../engine/match'
import { useGame, useWorld } from '../store/game'
import { date, stamp, Panel, Badge, Empty, time, Metric, Tabs, Bar } from './ui'
import { Advance, Upcoming } from './Dashboard'

function periodLabel(n: number, lg: Report['fixture']['league']) {
  const cfg = rules[lg]
  return n > cfg.periods
    ? 'OT ' + (n - cfg.periods)
    : cfg.periods === 2
      ? n === 1
        ? '전반'
        : '후반'
      : n + 'Q'
}
function Court({ m }: { m: Match }) {
  const w = useWorld(),
    s = m.possession,
    attack = m.lineups[s],
    def = m.lineups[1 - s],
    ctx = m.situation!
  const base = [
    [240, 277],
    [414, 178],
    [58, 91],
    [322, 141],
    [188, 101],
  ]
  const read = ctx.read
  const mirrored = read?.side === '왼쪽' ? -1 : 1
  const arc = [
    [240 + mirrored * 178, 180],
    [240 - mirrored * 74, 116],
  ]
  const coords = read
    ? attack.map((id) =>
        id === ctx.handler
          ? [240, 277]
          : id === read.roller
            ? [240 + mirrored * 60, 180]
            : id === read.wing
              ? [240 - mirrored * 182, 76]
              : arc.shift()!,
      )
    : base
  const offense = w.teams[s === 0 ? m.fixture.home : m.fixture.away] ?? w.teams[w.team]
  const defense = w.teams[s === 0 ? m.fixture.away : m.fixture.home] ?? w.teams[w.team]
  const h = attack.indexOf(ctx.handler)
  function coordsFor(i: number, guard: boolean) {
    const [x, y] = coords[i]
    const sx =
      x +
      (read
        ? 0
        : offense.offense === '포스트업' && i === 4
          ? 18
          : offense.offense === '픽앤롤' && i === 3
            ? -22
            : 0)
    const sy = y + (!read && offense.offense === '픽앤롤' && i === 3 ? 49 : 0)
    if (!guard) return [sx, sy]
    const big = read ? attack[i] === read.roller : i === 4
    if (big && (defense.defense === '더블팀' || defense.defense === '블리츠') && read)
      return [240 + mirrored * 37, 251]
    const weight = defense.defense === '드롭' && big ? 0.52 : defense.defense === '지역방어' ? 0.57 : 0.8
    return [240 + (sx - 240) * weight + (i === 4 ? -15 : 0), Math.max(32, sy * weight - (i === 2 ? 11 : 0))]
  }
  const [bx, by] = coordsFor(h, false)
  return (
    <div className="court">
      <svg viewBox="0 0 480 329" role="img" aria-label="현재 공격과 수비 10명의 전술 배치도">
        <defs>
          <pattern id="floor" width="14" height="32" patternUnits="userSpaceOnUse">
            <rect width="14" height="32" fill="#212328" />
            <path d="M0 0V32" stroke="#ffffff" opacity=".055" />
          </pattern>
          <linearGradient id="paint" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#d66731" stopOpacity=".26" />
            <stop offset="1" stopColor="#f47a34" stopOpacity=".04" />
          </linearGradient>
        </defs>
        <rect x="1" y="1" width="478" height="327" fill="url(#floor)" />
        <g stroke="#64656a" fill="none" strokeWidth="1.5">
          <path d="M13 316V13H467V316Z" />
          <path d="M40 13V80A212 212 0 0 0 440 80V13" />
          <path d="M167 13V149H313V13" fill="url(#paint)" />
          <circle cx="240" cy="149" r="46" strokeDasharray="5 5" />
          <path d="M194 149A46 46 0 0 0 286 149 M197 316A43 43 0 0 1 283 316" />
          <path d="M208 49A32 32 0 0 0 272 49" />
          <path d="M215 36H265" strokeWidth="4" stroke="#e9eaef" />
          <circle cx="240" cy="44" r="7" stroke="#ff793f" strokeWidth="3" />
        </g>
        {read &&
          [read.roller, read.wing].map((id, i) => {
            const [x, y] = coordsFor(attack.indexOf(id), false)
            return (
              <g key={id}>
                <path
                  d={'M' + bx + ' ' + by + ' Q' + x + ' ' + by + ' ' + x + ' ' + y}
                  fill="none"
                  stroke={i ? '#8ed2fb' : '#f8a97f'}
                  strokeDasharray="5 6"
                  strokeWidth="2.3"
                />
                <text
                  x={i ? x : x + mirrored * 53}
                  y={i ? y - 24 : y + 5}
                  stroke="#20232a"
                  strokeWidth="4"
                  paintOrder="stroke"
                  fill={i ? '#8ed2fb' : '#ffd7b8'}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="800"
                >
                  {i ? '킥아웃' : '롤맨'}
                </text>
              </g>
            )
          })}
        <g fontSize="13" textAnchor="middle" fontWeight="800">
          {[attack, def].map((unit, k) =>
            unit.map((id, i) => {
              const [x, y] = coordsFor(i, k > 0),
                me = id === 'me',
                ours = unit.includes('me')
              return (
                <g key={id} style={{ transform: 'translate(' + x + 'px,' + y + 'px)' }}>
                  {me && <circle r="21" fill="none" stroke="#ff9d64" strokeWidth="2.5" />}
                  <circle
                    r="15.5"
                    fill={me ? '#ff7639' : ours ? '#e6e9ee' : '#3a506f'}
                    stroke={ours ? '#fff' : '#8cb1ed'}
                    strokeWidth="1.25"
                  />
                  <text y="4.5" fill={ours ? '#15171c' : 'white'}>
                    {me ? w.profile.number : m.box[id].pos}
                  </text>
                </g>
              )
            }),
          )}
          <circle cx={bx + 16} cy={by + 14} r="7" fill="#ee6a39" stroke="#0c0c0c" strokeWidth="1.2" />
          <path d={`M${bx + 9} ${by + 14}h14m-7 -7v14`} stroke="#181818" />
        </g>
      </svg>
      <div className="legend">
        <span>
          <i />내 선수
        </span>
        <span>
          <i />
          동료
        </span>
        <span>
          <i />
          상대
        </span>
        <small>전술 배치 예시</small>
      </div>
    </div>
  )
}
function Log({ items, league }: { items: GameEvent[]; league: Report['fixture']['league'] }) {
  return (
    <div className="plays">
      {[...items].reverse().map((e) => (
        <div key={e.seq} className={e.me ? 'mine' : ''}>
          <time>
            {periodLabel(e.period, league)} {time(e.clock)}
          </time>
          <span>
            {e.action && <em>{e.action} · </em>}
            {e.text}
          </span>
          <b>{e.score.join(' – ')}</b>
        </div>
      ))}
    </div>
  )
}
function Score({
  score,
  home,
  away,
  period,
  clock,
}: {
  score: [number, number]
  home: string
  away: string
  period: string
  clock?: number
}) {
  const w = useWorld()
  const practice = away === 'practice'
  const rival = practice ? { ...w.teams[home], name: '상대 조', color: '#5578bf', id: 'B' } : w.teams[away]
  return (
    <div className="scoreboard" data-testid="scoreboard">
      <div>
        <Badge t={w.teams[home]} big />
        <strong>{practice ? '우리 조' : w.teams[home].name}</strong>
      </div>
      <div>
        <small>
          {period} · {clock === undefined ? '종료' : time(clock)}
        </small>
        <b>
          {score[0]} <i>:</i> {score[1]}
        </b>
      </div>
      <div>
        <Badge t={rival} big />
        <strong>{rival.name}</strong>
      </div>
    </div>
  )
}
function Box({ lines }: { lines: Line[] }) {
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            {[
              '선수',
              'POS',
              'MIN',
              'PTS',
              'REB',
              'AST',
              'STL',
              'BLK',
              'FG',
              '3P',
              'FT',
              'TO',
              'PF',
              '+/−',
            ].map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...lines]
            .sort((a, b) => b.gs - a.gs || b.sec - a.sec)
            .map((l) => (
              <tr key={l.id} className={l.id === 'me' ? 'mine' : ''}>
                <td>
                  {l.name}
                  {l.gs ? ' *' : ''}
                </td>
                <td>{l.pos}</td>
                <td>{l.sec ? time(l.sec) : '—'}</td>
                <td>{l.pts}</td>
                <td>{l.reb}</td>
                <td>{l.ast}</td>
                <td>{l.stl}</td>
                <td>{l.blk}</td>
                <td>
                  {l.fgm}/{l.fga}
                </td>
                <td>
                  {l.tm}/{l.ta}
                </td>
                <td>
                  {l.fm}/{l.fa}
                </td>
                <td>{l.tov}</td>
                <td>{l.pf}</td>
                <td>
                  {l.pm > 0 ? '+' : ''}
                  {l.pm}
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  )
}
function ModePicker({ mode, set }: { mode: Mode; set: (mode: Mode) => void }) {
  return (
    <label>
      경기 진행 방식
      <select aria-label="경기 진행 방식" value={mode} onChange={(e) => set(e.target.value as Mode)}>
        {modes.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
    </label>
  )
}
function Live() {
  const w = useWorld(),
    { send, busy } = useGame(),
    m = w.match!,
    f = m.fixture,
    c = m.situation!,
    me = m.box.me
  const previous = [...m.actions].reverse().find((e) => e.action)
  const [input, set] = useState(''),
    [error, warn] = useState(''),
    [mode, setMode] = useState(m.mode)
  function play(choice: CourtChoice) {
    set('')
    warn('')
    send({ type: 'play', choice, mode })
  }
  return (
    <div className="stack big-gap">
      <section className="panel arena">
        <div className="panel-head">
          <h2>
            <Radio />
            {m.practice ? '팀 연습경기' : '경기 진행 중'}
          </h2>
          <span className="tag">
            {rules[f.league].label} · {m.practice ? '훈련' : f.stage}
          </span>
        </div>
        <Score
          score={m.score}
          home={f.home}
          away={f.away}
          period={m.practice ? '연습' : periodLabel(m.period, f.league)}
          clock={m.clock}
        />
        <div className="row game-info">
          <span>
            팀 파울 {m.fouls[0]} · 작전 시간 {m.timeouts[0]}
          </span>
          <b>제한 {Math.min(m.clock, m.shotClock)}초</b>
          <span>
            팀 파울 {m.fouls[1]} · 작전 시간 {m.timeouts[1]}
          </span>
        </div>
      </section>
      <div className="grid2 live-grid">
        <Panel title="코트" icon={Target} aside={<span className="tag">{c.kind}</span>}>
          <Court m={m} />
          <div className="metrics">
            <Metric name="출전" value={time(me.sec)} />
            <Metric name="득점" value={me.pts} />
            <Metric name="도움" value={me.ast} />
            <Metric name="리바운드" value={me.reb} />
            <Metric name="파울" value={me.pf} />
          </div>
          <Bar name="경기 체력" value={me.energy} />
          {previous && (
            <div data-testid="choice-feedback" className="inset choice-feedback" aria-live="polite">
              <div className="row">
                <span className="tag">{previous.action}</span>
                <time>
                  {periodLabel(previous.period, f.league)} {time(previous.clock)}
                </time>
              </div>
              <p>{previous.text}</p>
              <small>{previous.feedback}</small>
            </div>
          )}
        </Panel>
        <section className="panel choices" data-testid="possession">
          <div className="kicker">YOUR MOVE · {m.seq + 1}</div>
          <h2>어떻게 움직일까?</h2>
          <p>{c.clue}</p>
          {c.read && (
            <div className="inset read-play">
              <strong>{c.read.side} 스크린</strong>
              <p>{c.read.detail}</p>
              <small>
                롤맨 · {m.box[c.read.roller].name}
                <br />
                외곽 · {m.box[c.read.wing].name}
              </small>
            </div>
          )}
          <div className="call">
            감독 주문 <strong>{c.call}</strong>
          </div>
          <div className="action-grid">
            {[...c.choices]
              .sort((a, b) => Number(b === c.call) - Number(a === c.call))
              .map((a) => (
                <button
                  className={a === c.call ? 'accent' : 'soft'}
                  disabled={busy}
                  key={a}
                  onClick={() => play(a)}
                >
                  {a}
                </button>
              ))}
          </div>
          <form
            className="free-form"
            onSubmit={(e) => {
              e.preventDefault()
              const action = parseChoice(input, c.choices)
              if (action) play(action)
              else warn('선택지에 있는 행동 한 가지를 적어 줘.')
            }}
          >
            <input
              aria-label="자유 행동"
              placeholder={'직접 입력 · 예) ' + c.call}
              value={input}
              onChange={(e) => set(e.target.value)}
            />
            <button className="icon" aria-label="행동 실행" disabled={busy}>
              <Send />
            </button>
          </form>
          {error && <p className="warn">{error}</p>}
          <ModePicker mode={mode} set={setMode} />
          <small>다음 행동부터 적용돼.</small>
          <button className="soft wide" onClick={() => send({ type: 'play', mode: '자동' })} disabled={busy}>
            <FastForward />
            끝까지 자동 진행
          </button>
        </section>
      </div>
      <Panel title="실시간 중계" icon={History}>
        {m.actions.length ? (
          <Log items={m.actions.slice(-12)} league={f.league} />
        ) : (
          <p>점프볼. 첫 공격이 시작된다.</p>
        )}
      </Panel>
      <Panel title="우리 팀 박스스코어" icon={ChartColumnIncreasing}>
        <Box lines={(m.practice ? m.lineups[0] : w.teams[w.team].roster).map((id) => m.box[id])} />
      </Panel>
    </div>
  )
}
function ShotSelection({ r }: { r: Report }) {
  const mine = r.shots.filter((s) => s.id === 'me')
  return (
    <Panel
      title="내 슛 분포"
      icon={Target}
      aside={
        <span className="tag">
          {mine.filter((s) => s.made).length} / {mine.length} FG
        </span>
      }
    >
      {!mine.length ? (
        <Empty>기록된 야투 시도가 없어.</Empty>
      ) : (
        <div className="grid2">
          {['골밑', '포스트', '중거리', '3점'].map((zone) => {
            const shots = mine.filter((s) => s.zone === zone)
            const made = shots.filter((s) => s.made).length
            const rate = shots.length ? (100 * made) / shots.length : 0
            return (
              <Bar
                key={zone}
                name={zone}
                value={rate}
                detail={shots.length ? made + ' / ' + shots.length + '  ·  ' + Math.round(rate) + '%' : '—'}
              />
            )
          })}
        </div>
      )}
    </Panel>
  )
}
function Results({ r }: { r: Report }) {
  const [which, set] = useState('우리 팀'),
    f = r.fixture
  const ours = r.box[0].some((l) => l.id === 'me') ? 0 : 1
  const me = r.box[ours].find((l) => l.id === 'me')!
  return (
    <div className="stack big-gap">
      <Panel
        title="경기 결과"
        icon={ChartColumnIncreasing}
        aside={
          <span className="tag">
            {date({ year: r.year, day: f.day })} · {rules[f.league].label}
          </span>
        }
      >
        <Score home={f.home} away={f.away} score={r.score} period={periodLabel(r.period, f.league)} />
        <p>
          {me.sec
            ? `나는 ${time(me.sec)} 동안 ${me.pts}득점, ${me.reb}리바운드, ${me.ast}도움을 기록했다.`
            : '출전하지 못했다.'}{' '}
          {r.reason} ·{' '}
          {r.verdict >= 1
            ? '감독의 주문을 잘 수행했다.'
            : r.verdict < 0
              ? '다음 경기엔 작전 수행을 더 신경 쓰자.'
              : '코치와 다음 경기를 준비한다.'}
        </p>
      </Panel>
      <Panel
        title="박스스코어"
        icon={Users}
        aside={<Tabs choices={['우리 팀', '상대 팀']} value={which} onSelect={set} />}
      >
        <Box lines={r.box[which === '우리 팀' ? ours : 1 - ours]} />
        <small>* 선발 · DNP 미출전</small>
      </Panel>
      <ShotSelection r={r} />
      <Panel title="주요 장면" icon={Radio}>
        <Log items={r.highlights} league={f.league} />
      </Panel>
    </div>
  )
}
export function Game() {
  const w = useWorld(),
    { send, busy } = useGame()
  const [mode, setMode] = useState<Mode>(w.mode)
  const [selected, select] = useState(0)
  if (w.match) return <Live />
  const f = nextFixture(w)
  const today = !w.retired && f?.day === w.day
  const last = w.reports[selected] ?? w.reports[0]
  const showResult = last && w.lastAction === 'play'
  const prepare = (
    <div className="grid2">
      <Upcoming />
      <Panel title={today ? '경기 준비' : '일정 진행'} icon={Clock}>
        {today ? (
          <div className="stack">
            <ModePicker mode={mode} set={setMode} />
            <p className="hint">
              {
                {
                  직접: '코트 위에서 매 공격과 수비에 참여해.',
                  '주요 장면': '첫 출전, 주요 공격권과 클러치에 참여해.',
                  클러치: '마지막 2분, 6점 차 이내에 참여해.',
                  자동: '내 성향에 따라 경기 끝까지 계산해.',
                  '감독 위임': '감독의 주문을 따라 끝까지 진행해.',
                }[mode]
              }{' '}
              벤치에 있을 때는 자동으로 진행돼.
            </p>
            <button
              className="primary"
              disabled={busy}
              onClick={() => {
                select(0)
                send({ type: 'play', mode })
              }}
            >
              <Play />
              경기 시작
            </button>
          </div>
        ) : (
          <>
            <p>자동 진행 중에는 내 결정을 기다리는 중요한 순간에 멈춰.</p>
            <Advance all />
          </>
        )}
      </Panel>
    </div>
  )
  return (
    <div className="stack big-gap">
      {!showResult && prepare}
      {last && (
        <>
          <div className="select-report">
            <label>
              최근 경기
              <select value={selected} onChange={(e) => select(+e.target.value)}>
                {w.reports.map((r, i) => (
                  <option key={i} value={i}>
                    {date({ year: r.year, day: r.fixture.day })} · {r.fixture.home} {r.score.join('–')}{' '}
                    {r.fixture.away}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <Results r={last} />
        </>
      )}
      {showResult && prepare}
      <Panel title="시즌 경기 일정" icon={History}>
        <div className="tablewrap capped">
          <table>
            <thead>
              <tr>
                <th>날짜</th>
                <th>구분</th>
                <th>상대</th>
                <th>장소</th>
                <th>결과</th>
              </tr>
            </thead>
            <tbody>
              {fixturesFor(w, w.team).map((g) => (
                <tr key={g.day} className={g === f ? 'mine' : ''}>
                  <td>{stamp(date(w, g.day))}</td>
                  <td>{g.stage}</td>
                  <td>{w.teams[opponent(g, w.team)].name}</td>
                  <td>{g.home === w.team ? '홈' : '원정'}</td>
                  <td>
                    {g.result
                      ? g.result[sideOf(g, w.team)] + ' – ' + g.result[1 - sideOf(g, w.team)]
                      : '예정'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}
