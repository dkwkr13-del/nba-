import type { CareerState, Profile, Stats } from '../types/game'
import { createCareer, note } from './world'
import { act } from './career'

export interface Legacy {
  id: string
  name: string
  team: string
  pos: string
  from: number
  until: number
  stats: Stats
  job: string
  honors: string[]
}

function freezePlayer(w: CareerState, id: string) {
  const totals = w.nbaCareers.me
  if (totals) {
    w.nbaCareers[id] = { ...totals, id }
    delete w.nbaCareers.me
  }
  const move = (person?: { id: string }) => {
    if (person?.id === 'me') person.id = id
  }
  for (const year of w.nbaYears) {
    year.draftIds = year.draftIds.map((k) => (k === 'me' ? id : k))
    const { allLeague, ...honors } = year.awards
    for (const player of [...allLeague, ...Object.values(honors), ...Object.values(year.leaders).flat()])
      move(player)
  }
  for (const candidate of w.nominees) move(candidate)
}

export function nextCareer(parent: CareerState, profile: Profile) {
  if (!parent.retired || parent.pending || parent.match)
    throw Error('은퇴한 선수의 세계만 이어갈 수 있습니다.')
  const world = structuredClone(parent)
  const id = 'alumnus-' + (world.legacy.length + 1)
  if (world.day > 0) act(world, { type: 'advance', until: 'season' })
  if (world.day !== 0 || world.pending) throw Error('리그가 새 시즌을 준비하지 못했습니다.')
  const legacy: Legacy = {
    id,
    name: parent.profile.name,
    pos: parent.profile.pos,
    from: parent.profile.year,
    until: parent.retiredAt ?? parent.year,
    team: parent.team,
    job: parent.job,
    stats: { ...parent.career },
    honors: parent.history.flatMap((h) => h.awards),
  }
  freezePlayer(world, id)
  const child = createCareer({ ...profile, year: world.year }, world.seed, world)
  child.legacy = [...world.legacy, legacy]
  note(
    child,
    '세계',
    '또 한 명의 도전자',
    legacy.name + ' 선수가 뛰던 세계에서 내 첫 시즌이 시작된다. 내 기록은 오늘부터다.',
    true,
  )
  return child
}
