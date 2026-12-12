import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { drills, leagues, modes, pauseOptions, positions, type CareerState, type Stats } from '../types/game'
import { traitKeys } from '../engine/traits'
import { signatures } from '../data/rules'
import { validClaims } from '../engine/office'
import { skillKeys } from '../engine/players'
import { createTalent, validTalent } from '../engine/talent'
import { VERSION, gameDate, yearDays, validateProfile } from '../engine/world'
import { validateBox } from '../engine/match'
import { hash, stats } from '../engine/math'

export interface Slot {
  id: string
  name: string
  date: string
  team: string
  rev: number
  time: number
  manual?: number
  previous?: number
  pos: string
  number: number
  color: string
}
interface SaveDB extends DBSchema {
  slots: { key: string; value: Slot }
  data: { key: string; value: Uint8Array }
}
let db: Promise<IDBPDatabase<SaveDB>> | undefined
function database() {
  return (db ??= openDB<SaveDB>('courtside-mycareer-v5', 1, {
    upgrade(d) {
      d.createObjectStore('slots')
      d.createObjectStore('data')
    },
  }))
}
const error = '파일 형식이나 기록이 올바르지 않습니다.'
const maxSize = 32 * 1024 * 1024
const statKeys = Object.keys(stats()) as (keyof Stats)[]
function validStats(line: Stats) {
  return (
    statKeys.every((k) => Number.isSafeInteger(line[k]) && (k === 'pm' || line[k] >= 0)) &&
    line.gs <= line.gp &&
    line.fgm <= line.fga &&
    line.tm <= line.fgm &&
    line.tm <= line.ta &&
    line.ta <= line.fga &&
    line.fm <= line.fa &&
    line.orb <= line.reb &&
    line.pts === line.fgm * 2 + line.tm + line.fm
  )
}
export function validateSave(w: CareerState) {
  if (!w || w.version !== VERSION) throw Error('지원하지 않는 세이브 버전입니다.')
  if (
    !Number.isInteger(w.rev) ||
    w.rev < 0 ||
    !w.seed ||
    typeof w.seed !== 'string' ||
    !Number.isInteger(w.year) ||
    !Number.isInteger(w.day) ||
    w.day < 0 ||
    w.day >= yearDays(w.year) ||
    !Array.isArray(w.schedule) ||
    !w.teams[w.team] ||
    !w.athletes.me ||
    !Number.isFinite(w.athletes.me.potential) ||
    w.athletes.me.potential < 0 ||
    w.athletes.me.potential > 99 ||
    !Number.isFinite(w.athletes.me.peak) ||
    !Number.isFinite(w.growthAge) ||
    !Number.isFinite(w.targetHeight) ||
    !validTalent(w.talent) ||
    !Number.isFinite(w.wallet.cash) ||
    w.plan.length !== 7 ||
    (w.match && w.pending)
  )
    throw Error(error)
  if (
    !signatures.includes(w.signature) ||
    !w.techniques ||
    !traitKeys.every((k) => w.traits[k]) ||
    !validClaims(w) ||
    !w.offices ||
    !Array.isArray(w.legacy) ||
    !Array.isArray(w.nominees) ||
    validateProfile(w.profile, w.legacy.length > 0) !== w.birthYear ||
    w.year < w.profile.year ||
    !modes.includes(w.mode) ||
    !pauseOptions.includes(w.pause) ||
    !w.measurements.length ||
    ![1, 2, 3].includes(w.intensity) ||
    !w.plan.every((d) => drills.includes(d)) ||
    !skillKeys.every((k) => Number.isFinite(w.skills[k]) && w.skills[k] >= 0 && w.skills[k] <= 100) ||
    ![w.career, w.season, w.post].every(validStats) ||
    w.wallet.cash < 0 ||
    !w.teams[w.contract.team] ||
    (w.nextContract && !w.teams[w.nextContract.team]) ||
    !w.journal.length ||
    !Array.isArray(w.gameLog) ||
    !Array.isArray(w.nbaYears)
  )
    throw Error(error)
  if (w.pending) {
    const p = w.pending
    if (
      !p.options.length ||
      !p.options.every((s) => typeof s === 'string' && s.length > 0) ||
      p.offers?.some(
        (o) =>
          !w.teams[o.team] ||
          !Number.isFinite(o.pay) ||
          o.pay < 0 ||
          !Number.isInteger(o.years) ||
          o.years <= 0,
      )
    )
      throw Error(error)
  }
  let last = -1
  for (const f of w.schedule) {
    if (
      !Number.isInteger(f.day) ||
      f.day < last ||
      f.day >= yearDays(w.year) ||
      f.home === f.away ||
      w.teams[f.home]?.league !== f.league ||
      w.teams[f.away]?.league !== f.league ||
      !leagues.includes(f.league) ||
      (f.result &&
        (f.result.length !== 2 ||
          f.result[0] === f.result[1] ||
          !f.result.every((n) => Number.isInteger(n) && n >= 0)))
    )
      throw Error(error)
    last = f.day
  }
  const seen = new Set<string>()
  for (const t of Object.values(w.teams)) {
    if (t.roster.length < 5 || t.roster.length > 36 || typeof t.name !== 'string') throw Error(error)
    for (const id of t.roster) {
      const a = w.athletes[id]
      if (
        !a ||
        a.id !== id ||
        !positions.includes(a.pos) ||
        !validStats(a.stats) ||
        seen.has(id) ||
        !Object.values(a.r).every((n) => Number.isFinite(n) && n >= 0 && n <= 100)
      )
        throw Error(error)
      seen.add(id)
    }
  }
  if (w.retired ? seen.has('me') : !w.teams[w.team].roster.includes('me')) throw Error(error)
  if (w.match) {
    const m = w.match
    if (
      m.ended ||
      m.fixture.day !== w.day ||
      !m.situation ||
      !m.situation.choices.length ||
      (m.practice
        ? m.fixture.home !== w.team ||
          m.fixture.away !== 'practice' ||
          !m.lineups[0].includes('me') ||
          m.lineups.flat().some((k) => !w.teams[w.team].roster.includes(k))
        : !w.schedule.some(
            (f) => !f.result && f.day === w.day && f.home === m.fixture.home && f.away === m.fixture.away,
          )) ||
      m.lineups.length !== 2 ||
      new Set(m.lineups.flat()).size !== 10 ||
      m.lineups.some((l) => l.length !== 5 || l.some((id) => !m.box[id]))
    )
      throw Error(error)
  }
  for (const r of w.reports) validateBox(r)
}
async function checksum(raw: string, scheme?: string) {
  if (scheme === 'fnv' || (!scheme && !globalThis.crypto?.subtle)) return 'fnv:' + hash(raw)
  if (!globalThis.crypto?.subtle) throw Error('보안 연결에서 이 파일을 열어 주세요.')
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
  return 'sha256:' + Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, '0')).join('')
}
async function envelope(w: CareerState) {
  validateSave(w)
  const raw = JSON.stringify(w)
  return '{"checksum":"' + (await checksum(raw)) + '","state":' + raw + '}'
}
async function decode(raw: string): Promise<CareerState> {
  if (raw.length > maxSize) throw Error('파일이 너무 큽니다.')
  const file = JSON.parse(raw, (key, val) => {
    if (['__proto__', 'prototype', 'constructor'].includes(key)) throw Error(error)
    return val
  })
  if (
    typeof file?.checksum !== 'string' ||
    !file.state ||
    (await checksum(JSON.stringify(file.state), file.checksum.split(':')[0])) !== file.checksum
  )
    throw Error('세이브 무결성 확인에 실패했습니다.')
  // Verify the original envelope first. Importing an old slot creates no writes
  // until the usual commit, and does not reroll the athlete or alter history.
  const state: CareerState = file.state
  if (state.version === 580) {
    const initial = state.measurements?.[0]?.skills
    if (
      !initial ||
      !skillKeys.every((k) => Number.isFinite(initial[k])) ||
      !state.athletes?.me ||
      !Array.isArray(state.legacy)
    )
      throw Error(error)
    state.talent = createTalent(
      state.seed,
      state.profile.year,
      state.legacy.length,
      state.athletes.me.potential,
      initial,
    )
    state.version = VERSION
  }
  validateSave(state)
  return state
}
export async function pack(w: CareerState) {
  const raw = await envelope(w)
  const stream = new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}
export async function unpack(bytes: Uint8Array) {
  const stream = new Blob([new Uint8Array(bytes)]).stream().pipeThrough(new DecompressionStream('gzip'))
  return decode(await new Response(stream).text())
}
export async function commit(w: CareerState, existing?: string, expected?: number) {
  const id = existing ?? Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
  const bytes = await pack(w)
  const db = await database()
  const tx = db.transaction(['slots', 'data'], 'readwrite')
  const meta = tx.objectStore('slots'),
    data = tx.objectStore('data')
  const old = await meta.get(id)
  if (existing && (!old || old.rev !== expected || w.rev !== old.rev + 1))
    throw Error('다른 창의 기록이 더 최신입니다. 저장 목록에서 다시 열어 주세요.')
  const prev = await data.get(id)
  if (prev) await data.put(prev, id + '/previous')
  const info: Slot = {
    id,
    name: w.profile.name,
    date: gameDate(w),
    team: w.teams[w.team].name,
    rev: w.rev,
    time: Date.now(),
    manual: old?.manual,
    previous: prev ? old?.time : undefined,
    pos: w.profile.pos,
    number: w.profile.number,
    color: w.profile.color,
  }
  await data.put(bytes, id)
  await meta.put(info, id)
  await tx.done
  return id
}
export async function listSlots() {
  return (await (await database()).getAll('slots')).sort((a, b) => b.time - a.time)
}
export async function loadSlot(id: string) {
  const bytes = await (await database()).get('data', id)
  if (!bytes) throw Error('저장된 커리어를 찾을 수 없습니다.')
  return unpack(bytes)
}
export async function checkpoint(id: string) {
  const tx = (await database()).transaction(['slots', 'data'], 'readwrite')
  const data = tx.objectStore('data'),
    slots = tx.objectStore('slots')
  const current = await data.get(id),
    slot = await slots.get(id)
  if (!slot || !current) throw Error(error)
  await data.put(current, id + '/manual')
  await slots.put({ ...slot, manual: Date.now() }, id)
  await tx.done
}
export async function restore(id: string, copy: 'manual' | 'previous') {
  return commit(await loadSlot(id + '/' + copy))
}
export async function removeSlot(id: string) {
  const tx = (await database()).transaction(['slots', 'data'], 'readwrite')
  for (const suffix of ['', '/manual', '/previous']) await tx.objectStore('data').delete(id + suffix)
  await tx.objectStore('slots').delete(id)
  await tx.done
}
export async function exportSave(id: string) {
  return envelope(await loadSlot(id))
}
export async function importSave(raw: string) {
  return commit(await decode(raw))
}
