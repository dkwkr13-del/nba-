import { useState } from 'react'
import { ChartNoAxesCombined, ChevronRight } from 'lucide-react'
import { useWorld } from '../store/game'
import { domainMean, domains, progress, type Measurement } from '../engine/progress'
import type { Skill } from '../types/game'
import { growthDomain, growthLabels, skills, type GrowthDomain } from '../data/rules'
import { round } from '../engine/math'
import { Panel, Empty } from './ui'

const fields = {
  overall: '종합 평가',
  height: '키',
  weight: '몸무게',
  wingspan: '윙스팬',
  ...growthLabels,
  ...skills,
}
type Value = keyof typeof fields
const colors: Record<GrowthDomain, string> = {
  burst: '#ff854c',
  strength: '#4ad6ba',
  technique: '#73a8ff',
  reading: '#c1a0ff',
}
const signed = (n: number) => (round(n) > 0 ? '+' : '') + round(n)
function read(point: Measurement, key: Value) {
  if (key in growthLabels) return domainMean(point, key as GrowthDomain)
  return key in skills
    ? point.skills[key as Skill]
    : point[key as 'overall' | 'height' | 'weight' | 'wingspan']
}
function TrendPlot({
  rows,
  field,
  end,
  select,
}: {
  rows: Measurement[]
  field: Value | 'compare'
  end: Measurement
  select: (day?: number) => void
}) {
  const first = rows[0],
    last = rows.at(-1)!
  if (rows.length === 1) return <Empty>측정을 마쳤어. 기록이 더 쌓이면 변화를 살펴볼 수 있어.</Empty>
  const position = rows.indexOf(end)
  const selected: Value[] = field === 'compare' ? domains : [field]
  const lines = selected.map((key) => {
    const base = read(first, key)
    const values = rows.map((row) => round(read(row, key) - (field === 'compare' ? base : 0)))
    const color = key in growthLabels ? colors[key as GrowthDomain] : 'var(--accent)'
    return { key, values, color }
  })
  const all = lines.flatMap((l) => l.values)
  const min = Math.min(...all),
    max = Math.max(...all)
  const x = (i: number) => 4 + ((rows[i].day - first.day) / (last.day - first.day)) * 492
  const y = (value: number) => (max === min ? 80 : 152 - ((value - min) / (max - min)) * 144)
  const title =
    field === 'compare'
      ? '영역별 변화 · 시작일 대비 평균 능력치 차이'
      : fields[field] + ' 변화 · ' + read(first, field) + '에서 ' + read(last, field)
  return (
    <>
      <div className="growth-graph">
        <div className="growth-axis" aria-hidden="true">
          {(max === min ? [max] : max - min < 0.02 ? [max, min] : [max, (max + min) / 2, min]).map((n) => (
            <span key={n} style={{ top: y(n) / 1.6 + '%' }}>
              {field === 'compare' ? signed(n) : round(n)}
            </span>
          ))}
        </div>
        <svg
          className="growth-plot"
          viewBox="0 0 500 160"
          preserveAspectRatio="none"
          role="img"
          aria-label={title}
        >
          <defs>
            <linearGradient id="dev-plot" x2="0" y2="1">
              <stop stopColor={lines[0].color} stopOpacity=".3" />
              <stop offset="1" stopColor={lines[0].color} stopOpacity=".01" />
            </linearGradient>
          </defs>
          {[8, 44, 80, 116, 152].map((v) => (
            <path key={v} d={'M4 ' + v + 'h492'} stroke="#3d404a" strokeDasharray="4 4" />
          ))}
          {min < 0 && max > 0 && <path d={'M4 ' + y(0) + 'h492'} stroke="#737884" />}
          {end !== last && <path d={'M' + x(position) + ' 2v156'} stroke="#b3b9c4" strokeDasharray="3 3" />}
          {lines.map(({ key, color, values }) => {
            const line = values.map((v, i) => x(i).toFixed(2) + ',' + y(v).toFixed(2)).join(' ')
            return (
              <g key={key}>
                {field !== 'compare' && (
                  <polygon points={'4,156 ' + line + ' 496,156'} fill="url(#dev-plot)" />
                )}
                <polyline
                  points={line}
                  stroke={color}
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  fill="none"
                />
                {values.map((v, i) =>
                  i === position || values.length <= 12 ? (
                    <path
                      key={rows[i].day}
                      d={'M' + x(i) + ' ' + y(v) + 'h0.01'}
                      stroke={color}
                      strokeWidth={i === position ? 7 : 4.5}
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    >
                      <title>{fields[key] + ' · ' + rows[i].date + ' · ' + v}</title>
                    </path>
                  ) : null,
                )}
              </g>
            )
          })}
        </svg>
      </div>
      <div className="row growth-dates">
        <small>{first.date}</small>
        <input
          type="range"
          aria-label="측정일"
          aria-valuetext={end.date}
          min="0"
          max={rows.length - 1}
          value={position}
          onChange={(e) => {
            const row = rows[e.target.valueAsNumber]
            select(row === last ? undefined : row.day)
          }}
        />
        <small>{last.date}</small>
      </div>
    </>
  )
}

export function Development() {
  const w = useWorld()
  const [field, pick] = useState<Value | 'compare'>('compare')
  const [interval, span] = useState(180)
  const [day, setDay] = useState<number>()
  const { base, end, rows, games, practice, changed } = progress(w, interval, day)
  const latest = rows.at(-1) === end
  const group =
    field in growthLabels
      ? (field as GrowthDomain)
      : field in skills
        ? growthDomain[field as Skill]
        : undefined
  const details = group
    ? (Object.keys(skills) as Skill[])
        .filter((k) => growthDomain[k] === group)
        .map((k) => ({ k, delta: round(end.skills[k] - base.skills[k]) }))
        .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    : changed.slice(0, 5)
  return (
    <Panel
      id="growth-report"
      title="나의 성장 기록"
      icon={ChartNoAxesCombined}
      aside={
        <select
          className="auto"
          aria-label="성장 기간"
          value={interval}
          onChange={(e) => {
            span(+e.target.value)
            setDay(undefined)
          }}
        >
          <option value={30}>한 달</option>
          <option value={180}>6개월</option>
          <option value={365}>1년</option>
          <option value={Infinity}>전체</option>
        </select>
      }
    >
      <div className="development">
        <div>
          <div className="row growth-heading">
            <select
              className="auto"
              aria-label="성장 지표"
              value={field}
              onChange={(e) => pick(e.target.value as typeof field)}
            >
              <option value="compare">영역별 변화</option>
              {Object.entries(fields).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            {field === 'compare' ? (
              <small>시작일 대비 평균 변화</small>
            ) : (
              <b>
                {read(base, field)} → {read(end, field)}{' '}
                <em>{signed(read(end, field) - read(base, field))}</em>
              </b>
            )}
          </div>
          <TrendPlot rows={rows} field={field} end={end} select={setDay} />
        </div>
        <div className="growth-breakdown">
          <div className="growth-values" aria-hidden="true">
            <span>성장 영역</span>
            <span>시작</span>
            <span>{latest ? (w.retired ? '은퇴' : '현재') : '선택일'}</span>
            <span>변화</span>
          </div>
          {domains.map((d) => {
            const from = domainMean(base, d),
              to = domainMean(end, d)
            return (
              <button
                className="growth-values"
                type="button"
                key={d}
                data-domain={d}
                aria-label={
                  growthLabels[d] +
                  ' · 시작 ' +
                  from +
                  ' · ' +
                  end.date +
                  ' 기준 ' +
                  to +
                  ' · 변화 ' +
                  signed(to - from)
                }
                aria-pressed={group === d}
                onClick={() => pick(group === d ? 'compare' : d)}
              >
                <span>
                  <i style={{ background: colors[d] }} />
                  {growthLabels[d]}
                </span>
                <span>{from.toFixed(2)}</span>
                <strong>{to.toFixed(2)}</strong>
                <b className={to < from ? 'decline' : ''}>{signed(to - from)}</b>
                <ChevronRight />
              </button>
            )
          })}
          <div className="growth-volume">
            <span>
              훈련 <b>{practice}회</b>
            </span>
            <span>
              출전 <b>{games}경기</b>
            </span>
            <span>
              키 <b>{signed(end.height - base.height)} cm</b>
            </span>
          </div>
        </div>
      </div>
      {rows.length > 1 && (
        <div className="growth-day">
          <span aria-live="polite">
            {end.date} 기준 · {end.day - base.day}일
          </span>
          {latest ? (
            <span>슬라이더로 이전 측정일을 볼 수 있어.</span>
          ) : (
            <button type="button" className="link" onClick={() => setDay(undefined)}>
              최근 기록으로
            </button>
          )}
        </div>
      )}
      {details.length > 0 && (
        <div className="changes">
          <small>{group ? growthLabels[group] + ' 세부 기록' : '변화가 큰 기술'}</small>
          {details.map(({ k, delta }) => (
            <button key={k} className="soft" aria-pressed={field === k} onClick={() => pick(k)}>
              {skills[k]} <b className={delta < 0 ? 'decline' : ''}>{signed(delta)}</b>
            </button>
          ))}
        </div>
      )}
      <small className="growth-caption">
        매월 1일과 {w.retired ? '은퇴일' : '오늘'}의 기록이야. 영역을 눌러 기술별 변화를 봐.
      </small>
    </Panel>
  )
}
