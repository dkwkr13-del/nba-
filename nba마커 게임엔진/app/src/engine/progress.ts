import { round, score } from './math'
import { skillKeys } from './players'
import { gameDate, today, type PublicView } from './world'
import type { CareerState, Skill } from '../types/game'

type View = CareerState | PublicView
export interface Measurement {
  day: number
  date: string
  overall: number
  height: number
  weight: number
  wingspan: number
  practice: number
  games: number
  skills: Record<Skill, number>
}
export function measure(w: View): Measurement {
  const me = w.athletes.me
  return {
    day: today(w),
    date: gameDate(w),
    overall: score(me.r),
    height: me.height,
    weight: round(w.weight),
    wingspan: w.wingspan,
    practice: w.practiceCount,
    games: w.gameLog.filter((g) => g.line.sec > 0).length,
    skills: Object.fromEntries(skillKeys.map((k) => [k, round(w.skills[k])])) as Record<Skill, number>,
  }
}
export function track(w: CareerState) {
  if (w.retired || w.measurements.at(-1)?.day === today(w)) return
  if (!w.measurements.length || gameDate(w).endsWith('-01')) w.measurements.push(measure(w))
}
export function seriesData(w: View) {
  if (w.retired || w.measurements.at(-1)?.day === today(w)) return w.measurements
  return [...w.measurements, measure(w)]
}
export function progress(w: View, range = 30) {
  const rows = seriesData(w)
  const end = rows.at(-1)!,
    base = rows.findLast((row) => row.day <= end.day - range) ?? rows[0]
  const changed = skillKeys
    .map((k) => ({ k, delta: round(end.skills[k] - base.skills[k]) }))
    .filter((s) => s.delta !== 0)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
  return {
    base,
    end,
    days: end.day - base.day,
    games: end.games - base.games,
    practice: end.practice - base.practice,
    changed,
  }
}
