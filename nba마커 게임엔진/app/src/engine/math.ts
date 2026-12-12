import type { Stats, Ratings } from '../types/game'

export const clamp = (n: number, min = 0, max = 100) => Math.min(max, Math.max(min, n))
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
export const avg = (a: number[]) => sum(a) / Math.max(1, a.length)
export const round = (n: number) => Math.round(n * 100) / 100
export const score = (r: Ratings) => Math.round((r.off * 2 + r.def * 2 + r.sht + r.ply + r.ath + r.iq) / 8)
export function stats(): Stats {
  return {
    gp: 0,
    gs: 0,
    sec: 0,
    pts: 0,
    fgm: 0,
    fga: 0,
    tm: 0,
    ta: 0,
    fm: 0,
    fa: 0,
    reb: 0,
    orb: 0,
    ast: 0,
    stl: 0,
    blk: 0,
    tov: 0,
    pf: 0,
    pm: 0,
  }
}
const keys = Object.keys(stats()) as (keyof Stats)[]
export function addStats(to: Stats, from: Stats) {
  for (const k of keys) to[k] += from[k]
}
export function hash(s: string) {
  let v = 2166136261
  for (let i = 0; i < s.length; i++) v = Math.imul(v ^ s.charCodeAt(i), 16777619)
  v = Math.imul(v ^ (v >>> 16), 0x7feb352d)
  v = Math.imul(v ^ (v >>> 15), 0x846ca68b)
  return (v ^ (v >>> 16)) >>> 0
}
// Named streams keep unrelated draws (e.g. press coverage) out of match outcomes.
export function rng(seed: string, ...keys: (number | string)[]) {
  let x = hash([seed, ...keys].join('|'))
  return () => {
    x = (x + 0x6d2b79f5) >>> 0
    let t = Math.imul(x ^ (x >>> 15), x | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export type Random = () => number
export const pick = <T>(r: Random, a: readonly T[]) => a[Math.floor(r() * a.length)]
export function weighted<T>(r: Random, a: T[], weight: (v: T) => number) {
  const w = a.map((v) => Math.max(0.001, weight(v)))
  let cursor = r() * sum(w)
  for (let i = 0; i < a.length; i++) if ((cursor -= w[i]) <= 0) return a[i]
  return a[a.length - 1]
}
export const range = (n: number) => Array.from({ length: n }, (_, i) => i)
export function shuffle<T>(r: Random, input: T[]) {
  const a = input.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
