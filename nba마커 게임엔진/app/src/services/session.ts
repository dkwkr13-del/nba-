import type { Profile, PlayerAction } from '../types/game'
import type { PublicView } from '../engine/world'
import type { Slot } from './save'
export type Request =
  | { kind: 'start'; p: Profile }
  | { kind: 'successor'; p: Profile; id: string; rev: number }
  | { kind: 'open'; id: string }
  | { kind: 'act'; id: string; rev: number; action: PlayerAction }
  | { kind: 'restore'; id: string; source: 'previous' | 'manual' }
  | { kind: 'import'; raw: string }
  | { kind: 'list' | 'checkpoint' | 'delete' | 'export'; id: string }
export type Response = {
  data?: PublicView
  id?: string
  list?: Slot[]
  file?: string
  error?: string
  stop?: string
}
