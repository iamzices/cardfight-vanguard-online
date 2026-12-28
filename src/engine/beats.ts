/**
 * What just happened, for the interface to animate. Beats never affect the rules: a match played with
 * nobody watching produces none.
 */
import type { LossReason, Placement, Stats } from './state.ts';
import type { Circle, Phase, Side, TriggerKind, Zone } from './types.ts';

export interface Spot {
  zone: Zone;
  side: Side;
  circle: Circle | null;
}

export type MoveReason =
  | Placement
  | 'draw'
  | 'guard'
  | 'intercept'
  | 'damage'
  | 'heal'
  | 'retire'
  | 'discard'
  | 'rideOver'
  | 'strideEnd'
  | 'shift'
  | 'check';

export type Beat =
  | { t: 'turn'; side: Side; turn: number }
  | { t: 'phase'; side: Side; phase: Phase }
  | { t: 'move'; why: MoveReason | null; cards: { uid: number; from: Spot; to: Spot }[] }
  | { t: 'persona'; side: Side; uid: number }
  | { t: 'ability'; side: Side; uid: number; def: string; text: number | null }
  | { t: 'attack'; side: Side; attacker: number; targets: number[]; boosters: number[] }
  | {
      t: 'check';
      side: Side;
      uid: number;
      def: string;
      drive: boolean;
      trigger: TriggerKind | null;
      /** What it gives as a trigger. */
      power: number;
      index: number;
      of: number;
    }
  | { t: 'boon'; uids: number[]; stats: Stats }
  /** From now on nothing can hit these units. */
  | { t: 'safe'; uids: number[] }
  | { t: 'outcome'; attacker: number; hits: number[]; blocked: number[]; damage: number }
  | { t: 'energy'; side: Side; delta: number }
  | { t: 'flip'; side: Side; uids: number[]; up: boolean }
  | { t: 'pose'; uids: number[]; rest: boolean }
  | { t: 'lock'; uids: number[]; locked: boolean }
  | { t: 'shuffle'; side: Side }
  | { t: 'reveal'; side: Side; cards: { uid: number; def: string }[] }
  | { t: 'over'; winner: Side; reason: LossReason };
