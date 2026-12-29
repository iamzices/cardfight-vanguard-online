/**
 * What two friends' browsers say to each other, as JSON text.
 *
 * During a match a player sees a long series of nearly identical `PlayerView`s, so only the differences are sent.
 */
import type { Answer, Beat, Decision, PlayerView, Side } from '#engine';
import type { Contestant, PlayerInfo, RoomRules, Update } from '../protocol.ts';
import { diff, type Patch, patch } from './patch.ts';
import type { Friend } from './room.ts';

// ── Messages ─────────────────────────────────────────────────────────────────────────────────────

/** From a player to the room. */
export type ToRoom =
  /** Asks what counts in the room, without going in. */
  | { t: 'look'; version: string }
  /** Comes before all that follow. Whoever has the token of a seat returns to it. */
  | {
      t: 'hello';
      version: string;
      token: string;
      /** Left out by a page that was reloaded, and no longer knows. */
      me?: Contestant;
      /** The last update that arrived, and from which table, so that the room can go on from there. */
      seen?: { table: string; n: number };
    }
  | { t: 'answer'; id: number; answer: Answer }
  | { t: 'concede' }
  | { t: 'rematch' }
  | { t: 'leave' };

/** From the room to a player. */
export type FromRoom =
  /** The room is open, for whoever looks at it, and for its owner as long as they wait for a friend. */
  | { t: 'room'; rules: RoomRules }
  /** A match begins, or continues after update `n`, in which case `view` and `decision` are as of then. */
  | {
      t: 'match';
      match: number;
      table: string;
      rules: RoomRules;
      you: Side;
      players: [PlayerInfo, PlayerInfo];
      n: number;
      view: PlayerView | null;
      decision: Decision | null;
    }
  | UpdateMessage
  /** The other player came, went or wants to play again. Always sent once somebody has caught up. */
  | { t: 'friend'; friend: Friend }
  /** The last message. Coming back would not help. `message` adds what the reason alone does not say. */
  | { t: 'bye'; reason: Farewell; message?: string };

export type Farewell =
  | 'full'
  /** The deck this player has brought cannot be played. */
  | 'illegal'
  /** One of the two pages is older than the other. */
  | 'outdated'
  /** The same player came in again, for instance in a second tab. */
  | 'elsewhere'
  /** Its owner has left. */
  | 'closed';

// ── Updates ──────────────────────────────────────────────────────────────────────────────────────

export interface UpdateMessage {
  t: 'update';
  /** Counts what this player has been sent at this table, from 1. */
  n: number;
  /** Each happening, with what it changed in this player's view. */
  steps?: [Beat, Patch?][];
  /** What else is different by now. */
  view?: Patch;
  decision?: Decision;
  refused?: string;
}

/** Writes the updates for one player. */
export class UpdateWriter {
  /** The number of the last update, and what it left the player with. */
  n = 0;
  view: PlayerView | null = null;
  decision: Decision | null = null;

  /** `null` if there is nothing to tell. */
  write({ steps, view, decision, refused }: Update): UpdateMessage | null {
    const message: UpdateMessage = { t: 'update', n: this.n + 1 };
    if (steps.length)
      message.steps = steps.map((step) => {
        const change = this.advance(step.view);
        return change === undefined ? [step.beat] : [step.beat, change];
      });
    const rest = this.advance(view);
    if (rest !== undefined) message.view = rest;
    if (decision) message.decision = decision;
    if (refused) message.refused = refused;
    if (!steps.length && rest === undefined && !refused && decision?.id === this.decision?.id) return null;
    this.n = message.n;
    this.decision = decision;
    return message;
  }

  private advance(view: PlayerView): Patch | undefined {
    const change = diff(this.view ?? {}, view);
    this.view = view;
    return change;
  }
}

/** Reads what an `UpdateWriter` wrote, starting from nothing or from a view received whole. */
export class UpdateReader {
  n: number;
  private view: unknown;

  constructor(n: number, view: PlayerView | null) {
    this.n = n;
    this.view = view ?? {};
  }

  read({ n, steps = [], view, decision, refused }: UpdateMessage): Update {
    if (n !== this.n + 1) throw new Error(`Expected update ${this.n + 1}, got ${n}`);
    this.n = n;
    const seen = steps.map(([beat, change]) => {
      if (change !== undefined) this.view = patch(this.view, change);
      return { beat, view: this.view as PlayerView };
    });
    if (view !== undefined) this.view = patch(this.view, view);
    const now = present(this.view as PlayerView, decision ?? null);
    return { steps: seen, ...now, ...(refused && { refused }) };
  }
}

/** Where a match stands, without anything having happened. */
export const present = (view: PlayerView, decision: Decision | null): Omit<Update, 'steps'> => ({
  view,
  decision,
  waiting: !decision && view.winner === null,
});
