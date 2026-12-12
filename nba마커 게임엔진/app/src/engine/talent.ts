import { growthDomain, type GrowthDomain } from '../data/rules'
import type { Profile, Skill } from '../types/game'
import { avg, clamp, rng, round } from './math'
import { skillKeys } from './players'

// Quantile of a triangular prior, conditioned on what the player can already do.
// Conditioning instead of clamping avoids a spike of identical values at the floor.
export function samplePotential(current: number, experience: Profile['experience'], draw: number) {
  const low = 60,
    high = 99
  const mode = { 입문: 78, '학교 대표': 81, 엘리트: 84 }[experience]
  const minimum = clamp(current + 2, low, high)
  const left = (high - low) * (mode - low)
  const right = (high - low) * (high - mode)
  const tail = minimum < mode ? (minimum - low) ** 2 / left : 1 - (high - minimum) ** 2 / right
  const p = tail + clamp(draw, 0, 1) * (1 - tail)
  return round(
    p < (mode - low) / (high - low) ? low + Math.sqrt(left * p) : high - Math.sqrt(right * (1 - p)),
  )
}

const spread = {
  learningRate: 0.16,
  practiceResponse: 0.24,
  gameTransfer: 0.3,
  agingSensitivity: 0.25,
  recoveryRate: 0.12,
  durability: 0.2,
} as const
type Attribute = keyof typeof spread
const attributes = Object.keys(spread) as Attribute[]
export type Talent = Record<Attribute, number> & { softCaps: Record<Skill, number> }

// No mutable RNG state is shared with scheduling, injuries, or match simulation.
// On migration use the first measurement, never the skills at the time of loading.
export function createTalent(
  seed: string,
  year: number,
  generation: number,
  potential: number,
  initial: Record<Skill, number>,
): Talent {
  const stream = (name: string) => rng(seed, 'talent-v1', year, generation, name)
  const r = stream('attributes')
  const values = {} as Record<Attribute, number>
  for (const key of attributes) values[key] = round(1 + (r() + r() - 1) * spread[key])
  const affinity = {} as Partial<Record<GrowthDomain, number>>
  const center = avg(skillKeys.map((key) => initial[key]))
  const softCaps = {} as Record<Skill, number>
  for (const key of skillKeys) {
    const domain = growthDomain[key]
    const domainOffset = (affinity[domain] ??= (stream(domain)() - 0.5) * 9)
    const aptitude = (stream(key)() - 0.5) * 10
    // A head start is evidence for a relative strength, not a career lock.
    const offset = clamp((initial[key] - center) * 0.55, -8, 8)
    softCaps[key] = round(clamp(potential + offset + domainOffset + aptitude, 48, 97))
  }
  return { ...values, softCaps }
}

export function validTalent(value: Talent) {
  return (
    !!value &&
    !!value.softCaps &&
    attributes.every(
      (k) =>
        Number.isFinite(value[k]) && value[k] >= round(1 - spread[k]) && value[k] <= round(1 + spread[k]),
    ) &&
    skillKeys.every(
      (k) => Number.isFinite(value.softCaps[k]) && value.softCaps[k] >= 48 && value.softCaps[k] <= 97,
    )
  )
}
