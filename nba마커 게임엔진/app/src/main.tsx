import { createRoot } from 'react-dom/client'
import { useEffect } from 'react'
import {
  House,
  IdCard,
  Dumbbell,
  Goal,
  Users,
  ChartNoAxesColumn,
  Globe,
  ScanEye,
  BriefcaseBusiness,
  MessagesSquare,
  HeartPulse,
  Wallet,
  Newspaper,
  BookOpen,
  Trophy,
  Settings2,
  X,
  Menu,
  ArrowRight,
  Clock3,
  LoaderCircle,
  TriangleAlert,
  CheckCheck,
  ChevronRight,
  HandCoins,
} from 'lucide-react'
import { boot, useGame, useWorld, tabs } from './store/game'
import Create from './components/Create'
import { Home, MyPlayer, Training } from './components/Dashboard'
import { Game } from './components/Game'
import { League, World, Team, Scouting, History } from './components/League'
import { Agent, Health, Money, People, Media, Story, Settings } from './components/Life'
import { Brand, season, date, dayName, money } from './components/ui'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800.css'
import '@fontsource/barlow-condensed/latin-800-italic.css'
import './design.css'

const icons = [
  House,
  IdCard,
  Dumbbell,
  Goal,
  Users,
  ChartNoAxesColumn,
  Globe,
  ScanEye,
  BriefcaseBusiness,
  MessagesSquare,
  HeartPulse,
  Wallet,
  Newspaper,
  BookOpen,
  Trophy,
  Settings2,
]
const pages = [
  Home,
  MyPlayer,
  Training,
  Game,
  Team,
  League,
  World,
  Scouting,
  Agent,
  People,
  Health,
  Money,
  Media,
  Story,
  History,
  Settings,
]

function Decision() {
  const w = useWorld(),
    p = w.pending!,
    { send, busy } = useGame()
  return (
    <div className="overlay">
      <section className="dialog decision" aria-modal="true" role="dialog" aria-label="선수 결정">
        <div className="kicker">
          <Clock3 />
          CAREER MOMENT · {date(w)}
        </div>
        <h2>{p.title}</h2>
        <p>{p.body}</p>
        <div className="stack">
          {p.options.map((text, i) => {
            const o = p.offers?.[i]
            return (
              <div key={text + i} className="option">
                <button
                  className="entry-btn"
                  disabled={busy}
                  onClick={() => send({ type: 'decide', index: i })}
                >
                  <div>
                    <b>{text}</b>
                    {o && (
                      <>
                        <small>
                          {o.role} · {o.years}년 · 연 {money(o.pay)}{' '}
                          {o.option !== '없음' && ' · ' + o.option + ' 옵션'}
                        </small>
                        <small>{o.note}</small>
                        <small>
                          {w.teams[o.team].wins}승 {w.teams[o.team].losses}패 · {w.teams[o.team].offense} ·
                          같은 포지션{' '}
                          {
                            w.teams[o.team].roster.filter(
                              (k) => k !== 'me' && w.athletes[k]?.pos === w.profile.pos,
                            ).length
                          }
                          명
                        </small>
                      </>
                    )}
                  </div>
                  <ChevronRight />
                </button>
                {o && !o.asked && w.agent && ['연장', '일반', '해외'].includes(o.kind) && (
                  <button
                    className="link"
                    disabled={busy}
                    onClick={() => send({ type: 'negotiate', index: i })}
                  >
                    <HandCoins />
                    에이전트 재협상
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

function Shell() {
  const { nav, tab, drawer, menu, busy, info, send } = useGame(),
    w = useWorld()
  const i = tabs.indexOf(tab),
    Page = pages[i],
    iso = date(w)
  const me = w.athletes.me
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') menu(false)
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [])
  return (
    <div className="layout">
      {drawer && <button className="scrim" onClick={() => menu(false)} aria-label="메뉴 닫기" />}
      <aside inert={!!w.pending} className={'sidebar' + (drawer ? ' open' : '')}>
        <div className="word">
          <Brand />
          <button className="icon mobile" aria-label="메뉴 닫기" onClick={() => menu(false)}>
            <X />
          </button>
        </div>
        <button className="player-mini" onClick={() => nav('내 선수')}>
          <span style={{ background: w.profile.color }}>{w.profile.number}</span>
          <div>
            <strong>{me.name}</strong>
            <small>
              {me.pos} · {me.age}세
            </small>
          </div>
          <ChevronRight />
        </button>
        <nav aria-label="전체 메뉴">
          {tabs.map((name, k) => {
            const I = icons[k]
            return (
              <div key={name}>
                {[0, 4, 8, 12].includes(k) && (
                  <small className="navgroup">
                    {['MY CAREER', 'BASKETBALL', 'OFF COURT', 'ARCHIVE'][k / 4]}
                  </small>
                )}
                <button aria-current={name === tab ? 'page' : undefined} onClick={() => nav(name)}>
                  <I />
                  {name}
                  {name === '경기' && w.match && <i className="dot" />}
                </button>
              </div>
            )
          })}
        </nav>
        <div className="sidebar-foot">
          MYCAREER <span>5.8 BETA</span>
        </div>
      </aside>
      <main className="workspace" inert={!!w.pending || drawer}>
        <header className="top">
          <button aria-label="전체 메뉴" className="mobile icon" onClick={() => menu(true)}>
            <Menu />
          </button>
          <h1>{tab}</h1>
          <span className="saved" role="status" title={info}>
            {busy ? (
              <>
                <LoaderCircle className="spin" />
                저장 중
              </>
            ) : (
              <>
                <CheckCheck />
                {info.includes('저장') ? info : '자동 저장됨'}
              </>
            )}
          </span>
          <div className="calendar">
            <b>
              {iso.replaceAll('-', '.')} <em>{dayName(iso)}</em>
            </b>
            <small>{season(w.year)} 시즌</small>
          </div>
          {w.match ? (
            <button className="primary" onClick={() => nav('경기')}>
              경기 복귀
              <ArrowRight />
            </button>
          ) : (
            <button
              className="primary"
              disabled={busy}
              onClick={() => send({ type: 'advance', until: 'day' })}
            >
              하루 진행
              <ArrowRight />
            </button>
          )}
        </header>
        <div className="page">
          {w.match && tab !== '경기' && (
            <button className="notice" onClick={() => nav('경기')}>
              코트에서 내 선택을 기다린다. 경기로 돌아가기 <ArrowRight />
            </button>
          )}
          <Page />
        </div>
      </main>
      {w.pending && <Decision />}
    </div>
  )
}
function App() {
  const { boot: loading, w, busy, error, closeError, info, generation } = useGame()
  if (loading)
    return (
      <div className="loading">
        <Brand />
        <LoaderCircle className="spin" />
      </div>
    )
  return (
    <div aria-busy={busy}>
      {w && !generation ? <Shell /> : <Create />}
      {busy && <div className="progress" aria-label="처리 중" />}
      {error ? (
        <div className="toast error" role="alert">
          <TriangleAlert />
          {error}
          <button className="icon" aria-label="알림 닫기" onClick={closeError}>
            <X />
          </button>
        </div>
      ) : (
        info &&
        !w?.match &&
        !w?.pending && (
          <div key={(w?.rev ?? 0) + info} className="toast" role="note">
            {info}
          </div>
        )
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
void boot()
