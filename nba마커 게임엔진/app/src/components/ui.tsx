import type { CSSProperties, ReactNode } from 'react'
import { ArrowUpRight, ChevronRight, type LucideIcon, Inbox, ArrowRight } from 'lucide-react'
import type { Stats, Entry } from '../types/game'
import type { PublicView } from '../engine/world'
import { useGame, type Tab } from '../store/game'
import art from '../data/keyart.webp'

export const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US')
export const num = (n: number) => Math.round(n).toLocaleString('en-US')
export const per = (s: Stats, k: keyof Stats) => (s.gp ? (s[k] / s.gp).toFixed(1) : '—')
export const pct = (n: number, d: number) => (d ? ((n / d) * 100).toFixed(1) + '%' : '—')
export const time = (seconds: number) =>
  Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
export const date = (w: Pick<PublicView, 'year' | 'day'>, day = w.day) =>
  new Date(Date.UTC(w.year, 7, 1 + day)).toISOString().slice(0, 10)
export const dayName = (iso: string) => '일월화수목금토'[new Date(iso).getUTCDay()]
export const stamp = (iso: string) => iso.slice(5).replace('-', '.') + ' (' + dayName(iso) + ')'
export const season = (y: number) => y + '–' + String(y + 1).slice(-2)
export const label = (n: number) =>
  n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : num(n)
export const tone = (value: number) => (value < 30 ? '#fb816c' : value >= 70 ? '#63dbb0' : '#ffc15e')

export function Brand() {
  return (
    <span className="brand">
      <svg viewBox="0 0 44 40" width="39" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="3.4" transform="translate(6 1) skewX(-10)">
          <circle cx="19" cy="19" r="16.8" />
          <path d="M3 19h32M19 2v34M7 7Q20 19 7 31M31 7Q18 19 31 31" />
        </g>
      </svg>
      COURT<span>SIDE</span>
    </span>
  )
}
export function Poster({ number, name }: { number: number; name?: string }) {
  const jerseyName = name?.trim().split(/\s+/).at(-1)?.toUpperCase()
  return (
    <div className="poster">
      <img src={art} alt="경기장으로 들어가는 농구 선수" />
      <div className="jersey">
        <span className={jerseyName && jerseyName.length > 8 ? 'long-jersey' : ''}>
          {jerseyName?.slice(0, 12)}
        </span>
        <strong>{number}</strong>
      </div>
    </div>
  )
}
export function Panel({
  title,
  icon: Icon,
  link,
  aside,
  children,
  className = '',
  id,
}: {
  title?: string
  icon?: LucideIcon
  link?: Tab
  aside?: ReactNode
  children: ReactNode
  className?: string
  id?: string
}) {
  const nav = useGame((s) => s.nav)
  return (
    <section id={id} className={'panel ' + className}>
      {title && (
        <div className="panel-head">
          <h2>
            {Icon && <Icon />}
            {title}
          </h2>
          {link ? (
            <button className="link" onClick={() => nav(link)}>
              더보기 <ChevronRight />
            </button>
          ) : (
            aside
          )}
        </div>
      )}
      {children}
    </section>
  )
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Inbox />
      {children}
    </div>
  )
}
export function Metric({
  name,
  value,
  unit,
  small = false,
}: {
  name: string
  value: ReactNode
  unit?: string
  small?: boolean
}) {
  return (
    <div className={'metric' + (small ? ' sm' : '')}>
      <span>{name}</span>
      <strong>
        {value}
        <small>{unit}</small>
      </strong>
    </div>
  )
}
export function Bar({
  name,
  value,
  color,
  detail,
}: {
  name: string
  value: number
  color?: string
  detail?: string
}) {
  return (
    <div className="bar">
      <div>
        <span>{name}</span>
        <b>{detail ?? Math.round(value)}</b>
      </div>
      <div className="track">
        <div
          style={{
            width: Math.min(100, Math.max(0, value)) + '%',
            backgroundColor: color ?? 'var(--accent)',
          }}
        />
      </div>
    </div>
  )
}
export function List({ items, compact = false }: { items: Entry[]; compact?: boolean }) {
  if (!items.length) return <Empty>아직 기록된 소식이 없어.</Empty>
  return (
    <div className={'feed' + (compact ? ' compact' : '')}>
      {items.map((item) => (
        <article key={item.id}>
          <div>
            <span className="tag">{item.cat}</span>
            <time>{item.date}</time>
          </div>
          <strong>{item.title}</strong>
          {!compact && <p>{item.body}</p>}
        </article>
      ))}
    </div>
  )
}
export function Link({ to, children, primary = false }: { to: Tab; children: ReactNode; primary?: boolean }) {
  const nav = useGame((s) => s.nav)
  return (
    <button className={primary ? 'primary' : 'soft'} onClick={() => nav(to)}>
      {children}
      {primary ? <ArrowRight /> : <ArrowUpRight />}
    </button>
  )
}
export function Badge({ t, big = false }: { t: PublicView['teams'][string]; big?: boolean }) {
  const short = t.league === 'NBA' ? t.id : t.name.replace(/ 고교$/, '').slice(0, 2)
  return (
    <div
      aria-hidden="true"
      className={'badge' + (big ? ' big' : '')}
      style={{ '--club': t.color } as CSSProperties}
    >
      <span>{short}</span>
    </div>
  )
}
export function Tabs<T extends string>({
  choices,
  value,
  onSelect,
}: {
  choices: readonly T[]
  value: T
  onSelect: (v: T) => void
}) {
  return (
    <div className="switches">
      {choices.map((c) => (
        <button
          key={c}
          className={c === value ? 'chosen' : ''}
          aria-pressed={c === value}
          onClick={() => onSelect(c)}
        >
          {c}
        </button>
      ))}
    </div>
  )
}
export function StatsRow({ s }: { s: Stats }) {
  return (
    <div className="metrics">
      <Metric name="경기" value={s.gp} />
      <Metric name="평균 득점" value={per(s, 'pts')} />
      <Metric name="리바운드" value={per(s, 'reb')} />
      <Metric name="어시스트" value={per(s, 'ast')} />
      <Metric name="야투율" value={pct(s.fgm, s.fga)} />
    </div>
  )
}
