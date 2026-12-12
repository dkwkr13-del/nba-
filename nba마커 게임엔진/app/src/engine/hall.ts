import type { CareerState } from '../types/game'
import { note } from './world'

export interface Nominee {
  id: string
  name: string
  year: number
  points: number
}
export function nominate(w: CareerState, id: string, name: string) {
  if (w.nominees.some((n) => n.id === id)) return
  let points = Math.floor((w.nbaCareers[id]?.stats.pts ?? 0) / 5000)
  for (const y of w.nbaYears) {
    const a = y.awards
    if (a.mvp.id === id) points += 5
    if (a.finals.id === id) points += 3
    if (a.defense.id === id) points += 2
    if (a.allLeague.some((a) => a.id === id)) points++
  }
  if (id === 'me') {
    const allStars = w.history.filter((h) => h.awards.includes('NBA 올스타')).length
    points += allStars
    if (!w.nbaYears.some((y) => y.year === w.year)) {
      if (w.awards.includes('NBA MVP')) points += 5
      if (w.awards.includes('NBA 파이널 MVP')) points += 3
    }
  }
  if (points >= 3) w.nominees.push({ id, name, year: w.year + 3, points })
}
export function vote(w: CareerState) {
  for (const entry of w.nominees.filter((n) => n.year <= w.year)) {
    if (entry.points >= 6) {
      w.retiredStars.unshift(w.year + ' · ' + entry.name)
      note(
        w,
        '세계',
        '명예의 전당 · ' + entry.name,
        '지난 시즌들의 수상 기록과 통산 성적을 바탕으로 헌액이 결정됐다.',
        entry.id === 'me',
      )
    } else if (entry.id === 'me')
      note(w, '커리어', '명예의 전당 심사', '후보에 올랐지만 최종 명단에 들지 못했다.', true)
  }
  w.nominees = w.nominees.filter((n) => n.year > w.year)
}
