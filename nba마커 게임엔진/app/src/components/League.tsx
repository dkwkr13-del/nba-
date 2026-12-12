import { useState } from 'react'
import {
  Download,
  ArrowUpRight,
  Award,
  BookOpen,
  ChartColumnIncreasing,
  ClipboardList,
  Globe,
  Medal,
  ScanEye,
  Shield,
  Star,
  Trophy,
  Users,
} from 'lucide-react'
import { download, useWorld } from '../store/game'
import type { PublicView } from '../engine/world'
import { careerBoard, leagueRecords, publicRecord } from '../engine/records'
import { salaryReport, describeClaim } from '../engine/office'
import { awardKeys, awardNames } from '../engine/awards'
import { scoutOutlook } from '../engine/summer'
import { reportSeasons } from '../engine/pathways'
import { score } from '../engine/math'
import { leagues, type League as LeagueKey } from '../types/game'
import { rules } from '../data/rules'
import {
  Panel,
  StatsRow,
  Badge,
  Metric,
  Tabs,
  Link,
  Empty,
  List,
  per,
  pct,
  season,
  stamp,
  date,
  label,
  Bar,
} from './ui'

type TeamView = PublicView['teams'][string]
const value = (t: TeamView) => t.wins / Math.max(1, t.wins + t.losses)
const rank = (teams: TeamView[]) =>
  [...teams].sort((a, b) => value(b) - value(a) || b.pf - b.pa - (a.pf - a.pa) || a.id.localeCompare(b.id))
function Selector({ lg, set }: { lg: LeagueKey; set: (lg: LeagueKey) => void }) {
  return (
    <select
      className="auto"
      value={lg}
      aria-label="리그 선택"
      onChange={(e) => set(e.target.value as LeagueKey)}
    >
      {leagues.map((k) => (
        <option key={k} value={k}>
          {rules[k].label}
        </option>
      ))}
    </select>
  )
}
function Roster({ team }: { team: TeamView }) {
  const w = useWorld()
  const [selected, set] = useState<string>()
  const rows = team.roster.map((k) => w.athletes[k]).sort((a, b) => score(b.r) - score(a.r))
  const a = rows.find((a) => a.id === selected)
  return (
    <div className="stack">
      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              {[
                '선수',
                '포지션',
                '나이',
                '평가',
                '경기',
                '선발',
                'MIN',
                'PTS',
                'REB',
                'AST',
                'FG%',
                '연봉',
              ].map((s) => (
                <th key={s}>{s}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className={p.id === 'me' ? 'mine' : ''}>
                <td>
                  <button className="text-link" onClick={() => set(p.id === selected ? '' : p.id)}>
                    {p.name}
                    {p.two ? ' · TW' : ''}
                    <ArrowUpRight />
                  </button>
                </td>
                <td>{p.pos}</td>
                <td>{p.age}</td>
                <td>{score(p.r)}</td>
                <td>{p.stats.gp}</td>
                <td>{p.stats.gs}</td>
                <td>{p.stats.gp ? (p.stats.sec / p.stats.gp / 60).toFixed(1) : '—'}</td>
                <td>{per(p.stats, 'pts')}</td>
                <td>{per(p.stats, 'reb')}</td>
                <td>{per(p.stats, 'ast')}</td>
                <td>{pct(p.stats.fgm, p.stats.fga)}</td>
                <td>{p.pay ? '$' + label(p.pay) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {a && (
        <div className="inset stack">
          <h3>{a.name}</h3>
          <small>
            {a.style} · {a.height} cm · {a.out ? '부상으로 결장' : '출전 가능'}
          </small>
          <div className="grid3">
            {Object.values(a.r).map((n, i) => (
              <Bar key={i} name={['공격', '수비', '슈팅', '패스', '운동능력', '판단력'][i]} value={n} />
            ))}
          </div>
        </div>
      )}
      <small>선수 이름을 눌러 스카우팅 평가를 확인해. TW는 투웨이 계약이야.</small>
    </div>
  )
}
function TeamIntro({ t }: { t: TeamView }) {
  return (
    <div className="team-intro">
      <Badge t={t} big />
      <div>
        <small>
          {rules[t.league].label} · {t.wins}승 {t.losses}패
        </small>
        <h2>{t.name}</h2>
        <p>
          감독 {t.coach} · {t.offense} / {t.defense}
        </p>
      </div>
      <div>
        <Metric name="평균 득점" value={(t.pf / Math.max(1, t.wins + t.losses)).toFixed(1)} />
        <Metric name="평균 실점" value={(t.pa / Math.max(1, t.wins + t.losses)).toFixed(1)} />
      </div>
    </div>
  )
}
export function Team() {
  const w = useWorld(),
    t = w.teams[w.team],
    a = w.athletes.me
  const peers = t.roster.map((id) => w.athletes[id]).filter((p) => p.pos === a.pos && p.id !== 'me')
  return (
    <div className="stack big-gap">
      <Panel>
        <TeamIntro t={t} />
      </Panel>
      <div className="grid2">
        <Panel title="감독의 주문" icon={ClipboardList} link="인간관계">
          <h3>{w.rotation}</h3>
          <p>{w.retired ? '선수로 뛰던 마지막 팀의 현재 모습이야.' : w.coachGoal}</p>
          <div className="stack">
            <Bar name="감독 신뢰" value={w.trust} />
            <Bar name="팀 호흡" value={w.teamwork} />
          </div>
        </Panel>
        <Panel title={a.pos + ' 출전 경쟁'} icon={Shield}>
          <div className="rows">
            {peers.map((p) => (
              <div key={p.id} className="row">
                <b>{p.name}</b>
                <span>{p.stats.gp ? p.stats.gs + '회 선발' : '평가 ' + score(p.r)}</span>
              </div>
            ))}
          </div>
          {!peers.length && <p>같은 포지션의 선수가 없어. 다른 포지션도 함께 경쟁해.</p>}
          <p className="hint">
            감독은 전술 적합도, 체력과 신뢰를 함께 판단해. 현재 역할이 출전 시간을 보장하지는 않아.
          </p>
        </Panel>
      </div>
      <Panel title="선수단" icon={Users}>
        <Roster team={t} />
      </Panel>
    </div>
  )
}
function Leaders({ teams }: { teams: TeamView[] }) {
  const w = useWorld()
  const [cat, set] = useState('득점')
  const keys = ['pts', 'reb', 'ast', 'stl', 'blk'] as const,
    names = ['득점', '리바운드', '도움', '스틸', '블록']
  const k = keys[names.indexOf(cat)]
  const rows = teams
    .flatMap((t) => t.roster.map((id) => ({ t, a: w.athletes[id] })))
    .filter((x) => x.a.stats.gp > 0)
    .sort((x, y) => y.a.stats[k] / y.a.stats.gp - x.a.stats[k] / x.a.stats.gp)
    .slice(0, 12)
  return (
    <Panel title="개인 순위" icon={Star}>
      <Tabs choices={names} value={cat} onSelect={set} />
      <div className="rows">
        {rows.map(({ t, a }, i) => (
          <div key={a.id} className={'row leader ' + (a.id === 'me' ? 'mine' : '')}>
            <small>{i + 1}</small>
            <strong>{a.name}</strong>
            <small>{t.id}</small>
            <b>{per(a.stats, k)}</b>
          </div>
        ))}
      </div>
      {!rows.length && <Empty>경기 후 개인 기록이 집계돼.</Empty>}
    </Panel>
  )
}

function ClubFinance({ team }: { team: TeamView }) {
  const w = useWorld(),
    r = salaryReport(w, team.id)
  const claims = w.claims.filter((c) => c.to === team.id || c.owner === team.id)
  const amount = (value: number) => '$' + label(value)
  return (
    <Panel title="구단 재정과 지명권" icon={ClipboardList} aside={<span className="tag">{r.policy}</span>}>
      <div className="metrics">
        <Metric name="급여 합계" value={amount(r.payroll)} />
        <Metric name="샐러리캡" value={amount(w.cap)} />
        <Metric name="남은 캡" value={amount(r.room)} />
        <Metric name="내부 예산" value={amount(r.budget)} />
        <Metric name={r.repeat ? '반복 사치세' : '예상 사치세'} value={amount(r.tax)} />
      </div>
      <p>
        사치세 기준 {amount(r.line)} · 1차 에이프런 {amount(r.apron1)} · 2차 에이프런 {amount(r.apron2)}
      </p>
      <p>
        {r.dead > 0 ? '잔여 급여 ' + amount(r.dead) + ' 포함 · ' : ''}
        {r.hard ? '하드캡 ' + amount(r.hard) : '별도 하드캡 없음'} · 투웨이 급여 제외
      </p>
      {claims.map((c) => (
        <div className="inset" key={describeClaim(c)}>
          {describeClaim(c)}
        </div>
      ))}
      <small>
        시작 시 각 구단이 자체 지명권을 가져. 여기에는 이 세계에서 거래한 권리만 표시해. 보호가 발동하면 다음
        해 무보호로 넘어가.
      </small>
    </Panel>
  )
}
export function League() {
  const w = useWorld()
  const [lg, set] = useState<LeagueKey>(w.teams[w.team].league)
  const [conf, filter] = useState('전체')
  const [club, open] = useState(w.team)
  const teams = rank(Object.values(w.teams).filter((t) => t.league === lg))
  const rows = teams.filter((t) => lg !== 'NBA' || conf === '전체' || t.east === (conf === '동부'))
  const t = rows.find((t) => t.id === club) ?? rows[0]
  const matches = w.series.filter((s) => s.league === lg)
  return (
    <div className="stack big-gap">
      <div className="row">
        <Selector
          lg={lg}
          set={(v) => {
            set(v)
            filter('전체')
            open('')
          }}
        />
        {lg === 'NBA' && <Tabs choices={['전체', '동부', '서부']} value={conf} onSelect={filter} />}
      </div>
      <div className="grid2 asymmetric">
        <Panel title="리그 순위" icon={Trophy} aside={<span className="tag">{season(w.year)}</span>}>
          <div className="tablewrap capped">
            <table>
              <thead>
                <tr>
                  <th>순위</th>
                  <th>팀</th>
                  <th>승</th>
                  <th>패</th>
                  <th>승률</th>
                  <th>득실차</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c, i) => (
                  <tr key={c.id} className={c.id === w.team ? 'mine' : ''}>
                    <td>{i + 1}</td>
                    <td>
                      <button className="text-link" onClick={() => open(c.id)}>
                        <Badge t={c} />
                        {c.name}
                      </button>
                    </td>
                    <td>{c.wins}</td>
                    <td>{c.losses}</td>
                    <td>{value(c).toFixed(3)}</td>
                    <td>{c.pf - c.pa}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hint">팀 이름을 선택하면 아래에서 해당 선수단을 볼 수 있어.</p>
        </Panel>
        <Leaders teams={rows} />
      </div>
      {matches.length > 0 && (
        <Panel
          title="포스트시즌"
          icon={Medal}
          aside={w.champions[lg] && <span className="tag">우승 {w.teams[w.champions[lg]!].name}</span>}
        >
          <div className="grid2">
            {[...matches].reverse().map((s) => (
              <div className="row inset" key={s.a + s.b + s.round}>
                <small>
                  {s.stage} {s.round >= 0 ? s.round + 1 + 'R' : ''}
                </small>
                <span>{w.teams[s.a].name}</span>
                <b>{s.wins.join('–')}</b>
                <span>{w.teams[s.b].name}</span>
              </div>
            ))}
          </div>
        </Panel>
      )}
      <Panel>
        <TeamIntro t={t} />
        <Roster team={t} />
      </Panel>
      {lg === 'NBA' && <ClubFinance team={t} />}
    </div>
  )
}
export function World() {
  const w = useWorld()
  const [lg, set] = useState<LeagueKey>('NBA')
  const news = w.news.filter((n) => n.cat === '세계')
  const teams = rank(Object.values(w.teams).filter((t) => t.league === lg))
  const next = w.schedule.filter((f) => f.league === lg && !f.result).slice(0, 10)
  const last = w.schedule
    .filter((f) => f.league === lg && f.result)
    .slice(-10)
    .reverse()
  return (
    <div className="stack big-gap">
      <Panel title="세계 농구" icon={Globe} aside={<Selector lg={lg} set={set} />}>
        <div className="metrics">
          <Metric name="참가 팀" value={teams.length} />
          <Metric name="팀당 경기" value={rules[lg].games} />
          <Metric name="일정 시작" value={stamp(date(w, rules[lg].start))} />
          <Metric name="정규 일정 종료" value={stamp(date(w, rules[lg].end))} />
        </div>
        <p>
          {w.originYear === 2026
            ? '2026–27 NBA GM 게임 데이터 기반. 실제 시즌과 다른 구단 이동과 가상 역사가 포함돼.'
            : '선택한 연도에 맞춰 생성한 가상 선수단이야.'}{' '}
          학교와 해외 리그는 대표 팀을 추려 구성한 시뮬레이션이야.
        </p>
        <Link to="리그">리그 순위</Link>
      </Panel>
      <div className="grid2">
        {[last, next].map((games, i) => (
          <Panel key={i} title={i ? '예정된 경기' : '최근 결과'} icon={ChartColumnIncreasing}>
            {games.length ? (
              <div className="rows">
                {games.map((g) => (
                  <div className="row" key={g.day + g.home}>
                    <small>{stamp(date(w, g.day))}</small>
                    <span>{g.home}</span>
                    <b>{g.result?.join(' – ') ?? 'VS'}</b>
                    <span>{g.away}</span>
                  </div>
                ))}
              </div>
            ) : (
              <Empty>해당 일정이 없어.</Empty>
            )}
          </Panel>
        ))}
      </div>
      <Panel title="리그 소식" icon={Globe}>
        <List items={news.slice(0, 10)} />
      </Panel>
    </div>
  )
}
export function Scouting() {
  const w = useWorld()
  const top = Object.values(w.teams)
    .filter((t) => ['NCAA', 'G', 'EU', 'HS'].includes(t.league))
    .flatMap((t) => t.roster.map((k) => ({ t, p: w.athletes[k] })))
    .filter((x) => x.p.age <= 22)
    .sort((a, b) => score(b.p.r) - score(a.p.r))
    .slice(0, 15)
  return (
    <div className="stack big-gap">
      <div className="grid2">
        <Panel title="스카우팅 리포트" icon={ScanEye}>
          <h3>{w.drafted || w.profile.build}</h3>
          <p>
            {w.drafted
              ? '프로 무대에서 내 가치를 다시 증명하자.'
              : w.year + 1 - w.birthYear < 19
                ? '드래프트 연령까지 경기 기록과 학업을 함께 관리하자.'
                : '정규시즌 이후 참가 자격과 계약 상황에 따라 드래프트 기회가 생겨.'}
          </p>
          {!w.retired && !w.drafted && w.athletes.me.age >= 17 && <p className="inset">{scoutOutlook(w)}</p>}
          {w.draftRights && <p>NBA 계약 권리 · {w.teams[w.draftRights].name}</p>}
          <div className="stack">
            <Bar name="노출도" value={w.exposure} />
            <Bar name="학업" value={w.academics} />
            <Bar name="자신감" value={w.confidence} />
          </div>
        </Panel>
        <Panel title="관심 학교" icon={BookOpen}>
          {w.interest.length ? (
            w.interest.map((id) => <p key={id}>{w.teams[id].name}</p>)
          ) : (
            <Empty>새로 연락해 온 학교가 없어.</Empty>
          )}
          <small>입학 제안은 시즌이 끝나고 확정돼.</small>
        </Panel>
      </div>
      <Panel title="주목할 유망주" icon={Star}>
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>이름</th>
                <th>소속</th>
                <th>나이</th>
                <th>포지션</th>
                <th>평가</th>
                <th>PTS</th>
                <th>AST</th>
              </tr>
            </thead>
            <tbody>
              {top.map(({ t, p }) => (
                <tr key={p.id} className={p.id === 'me' ? 'mine' : ''}>
                  <td>{p.name}</td>
                  <td>{t.name}</td>
                  <td>{p.age}</td>
                  <td>{p.pos}</td>
                  <td>{score(p.r)}</td>
                  <td>{per(p.stats, 'pts')}</td>
                  <td>{per(p.stats, 'ast')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}
function LeagueArchive() {
  const w = useWorld()
  const [y, year] = useState(w.nbaYears[0]?.year),
    [stat, set] = useState('득점')
  const r = leagueRecords(w, y) ?? w.nbaYears[0]
  if (!r) return null
  const k = stat === '득점' ? 'pts' : stat === '도움' ? 'ast' : 'reb'
  const leaders = careerBoard(w, k)
  return (
    <Panel
      title="NBA 기록실"
      icon={Medal}
      aside={
        <select
          aria-label="NBA 기록 연도"
          className="auto"
          value={r.year}
          onChange={(e) => year(+e.target.value)}
        >
          {w.nbaYears.map((t) => (
            <option key={t.year} value={t.year}>
              {season(t.year)}
            </option>
          ))}
        </select>
      }
    >
      <div className="metrics">
        <Metric name="챔피언" value={r.champion} />
        <Metric name="정규 경기" value={r.games} />
        <Metric name="팀 평균 득점" value={r.teamPpg} />
        <Metric name="야투율" value={r.fieldPct + '%'} />
        <Metric name="3점 성공률" value={r.threePct + '%'} />
      </div>
      <div className="grid3 records">
        {awardKeys.map((key) => (
          <div className="inset" key={key}>
            <small>
              {awardNames[key]} · {r.awards[key]?.team ?? '—'}
            </small>
            <h3>{r.awards[key]?.name ?? '수상자 없음'}</h3>
          </div>
        ))}
      </div>
      <p>베스트 5 · {r.awards.allLeague.map((p) => p.name).join(' / ')}</p>
      <div className="grid2 records">
        <div>
          <h3>{r.year} 시즌 순위</h3>
          <div className="tablewrap capped">
            <table>
              <thead>
                <tr>
                  <th>팀</th>
                  <th>승</th>
                  <th>패</th>
                  <th>득실차</th>
                  <th>급여</th>
                  <th>사치세</th>
                </tr>
              </thead>
              <tbody>
                {r.teams.map((t, i) => (
                  <tr key={t.id}>
                    <td>
                      {i + 1}. {t.id}
                    </td>
                    <td>{t.wins}</td>
                    <td>{t.losses}</td>
                    <td>{t.pf - t.pa}</td>
                    <td>${label(t.payroll)}</td>
                    <td>${label(t.tax)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div>
          <Tabs value={stat} choices={['득점', '리바운드', '도움']} onSelect={set} />
          <h3>시즌 평균 · 50경기 이상</h3>
          <div className="rows">
            {r.leaders[k].map((l, i) => (
              <div className="row" key={l.id}>
                <small>{i + 1}</small>
                <strong>
                  {l.name} · {l.team}
                </strong>
                <b>{l.average.toFixed(1)}</b>
              </div>
            ))}
          </div>
          <h3>커리어 세계 통산 · 정규시즌</h3>
          <div className="rows">
            {leaders.map((l, i) => (
              <div key={l.id} className="row">
                <small>{i + 1}</small>
                <strong>{l.name}</strong>
                <b>{l.stats[k].toLocaleString()}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Panel>
  )
}
export function History() {
  const w = useWorld()
  const [year, set] = useState(w.draftHistory[0] ? parseInt(w.draftHistory[0]) : w.year + 1)
  const [currentYear, choose] = useState(w.gameLog.at(-1)?.year ?? w.year)
  const games = w.gameLog.filter((g) => g.year === currentYear).reverse()
  const cohort = w.nbaYears.find((s) => s.year === year - 1)?.draftIds ?? []
  const draft = w.draftHistory.filter((s) => s.startsWith(String(year) + ' ')).reverse()
  return (
    <div className="stack big-gap">
      <Panel title="개인 통산 · 정규전과 포스트시즌" icon={Trophy}>
        <StatsRow s={w.career} />
        <div className="advance">
          <button
            className="soft"
            onClick={() => download(JSON.stringify(publicRecord(w), null, 2), 'COURTSIDE-STATS-' + date(w))}
          >
            <Download />
            공개 기록 내보내기
          </button>
          <small>선수 이름과 경기 기록을 담은 공유용 JSON이야.</small>
        </div>
        <p>
          {w.career.pts.toLocaleString()}득점 · {w.career.ast.toLocaleString()}어시스트 ·{' '}
          {w.career.reb.toLocaleString()}리바운드
        </p>
        {w.history.length > 0 ? (
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  {['시즌', '소속', '나이', '평가', '경기', '득점', '리바운드', '도움', 'PO', '수상'].map(
                    (key) => (
                      <th key={key}>{key}</th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {[...w.history].reverse().map((h) => (
                  <tr key={h.year}>
                    <td>{season(h.year)}</td>
                    <td>{w.teams[h.team].name}</td>
                    <td>{h.age}</td>
                    <td>{h.overall}</td>
                    <td>{h.stats.gp}</td>
                    <td>{per(h.stats, 'pts')}</td>
                    <td>{per(h.stats, 'reb')}</td>
                    <td>{per(h.stats, 'ast')}</td>
                    <td>{h.post.gp}</td>
                    <td>{h.awards.join(' · ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>첫 시즌이 끝나면 연도별 기록이 생겨.</Empty>
        )}
      </Panel>
      {w.gameLog.length > 0 && (
        <Panel title="소속별 시즌 성적" icon={ChartColumnIncreasing}>
          <div className="tablewrap capped">
            <table>
              <thead>
                <tr>
                  {['시즌', '리그', '팀', '경기', 'PTS', 'REB', 'AST', 'PO 경기', 'PO 득점'].map((k) => (
                    <th key={k}>{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {reportSeasons(w.gameLog).map((g) => (
                  <tr key={g.team + g.year}>
                    <td>{season(g.year)}</td>
                    <td>{g.league}</td>
                    <td>{w.teams[g.team].name}</td>
                    <td>{g.regular.gp}</td>
                    <td>{per(g.regular, 'pts')}</td>
                    <td>{per(g.regular, 'reb')}</td>
                    <td>{per(g.regular, 'ast')}</td>
                    <td>{g.post.gp}</td>
                    <td>{per(g.post, 'pts')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
      <Panel
        title="경기별 기록"
        icon={ClipboardList}
        aside={
          <select
            aria-label="기록 시즌"
            className="auto"
            value={currentYear}
            onChange={(e) => choose(+e.target.value)}
          >
            {Array.from(new Set([w.year, ...w.gameLog.map((g) => g.year)]))
              .sort((a, b) => b - a)
              .map((y) => (
                <option key={y} value={y}>
                  {season(y)}
                </option>
              ))}
          </select>
        }
      >
        {games.length ? (
          <div className="tablewrap capped">
            <table>
              <thead>
                <tr>
                  {[
                    '날짜',
                    '소속',
                    '상대',
                    '단계',
                    '결과',
                    'MIN',
                    'PTS',
                    'REB',
                    'AST',
                    'STL',
                    'BLK',
                    '3P',
                    '출전 상황',
                  ].map((k) => (
                    <th key={k}>{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {games.map((g) => (
                  <tr key={g.date + g.team}>
                    <td>{g.date}</td>
                    <td>{g.team}</td>
                    <td>{g.opponent}</td>
                    <td>{g.stage}</td>
                    <td>
                      {g.pts > g.against ? '승' : '패'} {g.pts}–{g.against}
                    </td>
                    <td>{g.line.sec ? (g.line.sec / 60).toFixed(1) : 'DNP'}</td>
                    <td>{g.line.pts}</td>
                    <td>{g.line.reb}</td>
                    <td>{g.line.ast}</td>
                    <td>{g.line.stl}</td>
                    <td>{g.line.blk}</td>
                    <td>
                      {g.line.tm}/{g.line.ta}
                    </td>
                    <td>{g.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>시즌 중 치른 경기가 없어.</Empty>
        )}
      </Panel>
      <LeagueArchive />
      <Panel title="NBA 역사" icon={Award}>
        {w.honors.length ? (
          w.honors.map((a) => <p key={a}>{a}</p>)
        ) : (
          <Empty>이번 시즌의 수상자는 아직 정해지지 않았어.</Empty>
        )}
      </Panel>
      <div className="grid2">
        <Panel
          title="드래프트"
          icon={ClipboardList}
          aside={
            <select className="auto" value={year} onChange={(e) => set(+e.target.value)}>
              {Array.from({ length: w.year - w.originYear + 1 }, (_, i) => (
                <option key={i}>{w.year + 1 - i}</option>
              ))}
            </select>
          }
        >
          {cohort.length > 0 && (
            <p>
              지명 {cohort.length}명 · NBA 출전{' '}
              {cohort.filter((id) => w.nbaLines[id]?.stats.gp || w.nbaCareers[id]?.stats.gp).length}명
            </p>
          )}
          {w.pickLog
            .filter((s) => s.startsWith(String(year) + '년'))
            .map((s) => (
              <p className="inset" key={s}>
                {s}
              </p>
            ))}
          <div className="scroll">
            {draft.length ? draft.map((s) => <p key={s}>{s}</p>) : <Empty>아직 지명 기록이 없어.</Empty>}
          </div>
        </Panel>
        <Panel title="명예의 전당" icon={Medal}>
          {w.nominees.length > 0 && (
            <details>
              <summary>심사 예정 · {w.nominees.length}명</summary>
              {w.nominees.map((entry) => (
                <p key={entry.id}>
                  {entry.year}년 · {entry.name}
                </p>
              ))}
            </details>
          )}
          <div className="scroll">
            {w.retiredStars.length ? (
              w.retiredStars.map((s, i) => <p key={i}>{s}</p>)
            ) : (
              <Empty>아직 헌액된 선수가 없어.</Empty>
            )}
          </div>
        </Panel>
      </div>
      {w.legacy.length > 0 && (
        <Panel title="이 세계에서 뛰었던 나의 선수들" icon={Users}>
          {w.legacy.map((old) => (
            <div className="inset" key={old.id}>
              <h3>
                {old.name} · {old.pos}
              </h3>
              <p>
                {old.from}–{old.until} · 마지막 팀 {w.teams[old.team].name} · 은퇴 후 {old.job}
              </p>
              <StatsRow s={old.stats} />
              <small>{old.honors.join(' · ')}</small>
            </div>
          ))}
        </Panel>
      )}
      <Panel title="커리어 회고록" icon={BookOpen}>
        <List items={w.journal.filter((e) => e.cat !== '세계').slice(0, 30)} />
      </Panel>
    </div>
  )
}
