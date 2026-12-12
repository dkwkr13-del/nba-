import { useState } from 'react'
import { ChartNoAxesCombined } from 'lucide-react'
import { useWorld } from '../store/game'
import { progress, seriesData, type Measurement } from '../engine/progress'
import type { Skill } from '../types/game'
import { skills } from '../data/rules'
import { round } from '../engine/math'
import { Metric, Panel, Empty } from './ui'

const fields = { overall: '종합 평가', height: '키', weight: '몸무게', wingspan: '윙스팬', ...skills }
type Value = keyof typeof fields
const signed = (n: number) => (n > 0 ? '+' : '') + round(n)
function read(point: Measurement, key: Value) {
  return key in skills
    ? point.skills[key as Skill]
    : point[key as 'overall' | 'height' | 'weight' | 'wingspan']
}

export function Development() {
  const w = useWorld()
  const [field, pick] = useState<Value>('overall')
  const [interval, span] = useState(180)
  const { base, end, days, games, practice, changed } = progress(w, interval)
  const rows = seriesData(w).filter((m) => m.day >= base.day)
  const scores = rows.map((m) => read(m, field))
  const min = Math.min(...scores),
    max = Math.max(...scores)
  const start = read(base, field),
    finish = read(end, field)
  const x = (i: number) => 8 + ((rows[i].day - base.day) / Math.max(1, days)) * 464
  const y = (n: number) => (max === min ? 58 : 102 - ((n - min) / (max - min)) * 88)
  const line = scores.map((n, i) => x(i).toFixed(2) + ',' + y(n).toFixed(2)).join(' ')
  const selected = scores.length - 1
  return (
    <Panel
      title="나의 성장 기록"
      icon={ChartNoAxesCombined}
      aside={
        <select
          className="auto"
          aria-label="성장 기간"
          value={interval}
          onChange={(e) => span(+e.target.value)}
        >
          <option value={30}>한 달</option>
          <option value={180}>6개월</option>
          <option value={365}>1년</option>
          <option value={Infinity}>전체</option>
        </select>
      }
    >
      <div className="grid2 development">
        <div>
          <div className="row">
            <select
              className="auto"
              aria-label="성장 지표"
              value={field}
              onChange={(e) => pick(e.target.value as Value)}
            >
              {Object.entries(fields).map(([key, label]) => (
                <option value={key} key={key}>
                  {label}
                </option>
              ))}
            </select>
            <b>
              {start} → {finish} <em>{signed(finish - start)}</em>
            </b>
          </div>
          {days === 0 ? (
            <Empty>오늘 첫 측정을 마쳤어. 하루를 진행하면 변화가 보여.</Empty>
          ) : (
            <>
              <svg
                className="growth-plot"
                viewBox="0 0 480 116"
                role="img"
                aria-label={fields[field] + ' 변화 · ' + start + '에서 ' + finish}
              >
                <defs>
                  <linearGradient id="dev-plot" x2="0" y2="1">
                    <stop stopColor="#fa7438" stopOpacity=".36" />
                    <stop offset="1" stopColor="#fa7438" stopOpacity=".01" />
                  </linearGradient>
                </defs>
                {[14, 36, 58, 80, 102].map((v) => (
                  <path key={v} d={'M8 ' + v + 'h464'} stroke="#393b41" strokeDasharray="3 4" />
                ))}
                <polygon fill="url(#dev-plot)" points={'8,113 ' + line + ' 472,113'} />
                <polyline
                  points={line}
                  stroke="var(--accent)"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  fill="none"
                />
                {scores.map((v, i) =>
                  i === 0 || i === selected || scores.length <= 15 ? (
                    <circle
                      key={rows[i].day}
                      cx={x(i)}
                      cy={y(v)}
                      r={i === selected ? 5 : 3}
                      fill={i === selected ? '#fff' : 'var(--accent)'}
                    >
                      <title>{rows[i].date + ' · ' + v}</title>
                    </circle>
                  ) : null,
                )}
              </svg>
              <div className="row">
                <small>{base.date}</small>
                <small>{days}일</small>
                <small>{end.date}</small>
              </div>
            </>
          )}
        </div>
        <div className="stack">
          <div className="metrics">
            <Metric name="훈련" value={practice} unit="회" />
            <Metric name="출전" value={games} unit="경기" />
            <Metric name="키 변화" value={signed(end.height - base.height)} unit="cm" />
          </div>
          <div className="changes">
            {changed.slice(0, 5).map(({ k, delta }) => (
              <button key={k} className="soft" onClick={() => pick(k)}>
                {skills[k]} <b className={delta < 0 ? 'decline' : ''}>{signed(delta)}</b>
              </button>
            ))}
          </div>
          <small>
            매월 1일 측정값과 {w.retired ? '은퇴 시점' : '오늘'}을 비교해. 기술을 누르면 변화가 큰 항목을
            그래프로 볼 수 있어.
          </small>
        </div>
      </div>
    </Panel>
  )
}
