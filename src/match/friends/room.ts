/** What a screen knows of the room shared with a friend. */
import type { MatchClient, RoomRules } from '../protocol.ts';

/**
 * How things stand with the friend. As long as they are there, you may have asked them for another match, or they may
 * have offered you one. Whoever is `away` may come back by themselves, whoever has `left` only with the link.
 */
export type Friend = 'here' | 'asked' | 'offered' | 'away' | 'left';

/** Why somebody is not in a room. `message` adds what the reason alone does not say. */
export interface Failure {
  t: 'failed';
  reason: 'notFound' | 'offline' | 'full' | 'illegal' | 'outdated' | 'broken';
  message?: string;
}

export type RoomState =
  | { t: 'connecting' }
  /** The room is open; send the code or link to a friend. */
  | { t: 'waiting'; code: string; rules: RoomRules }
  /**
   * Both players are here and the match has begun. When both ask for a rematch this state arrives again
   * with a new `match`, which replaces the old one.
   */
  | { t: 'ready'; match: MatchClient; friend: Friend }
  | Failure;

/** What there is to know of a room before going in. */
export type Look = { t: 'open'; rules: RoomRules } | Failure;

export interface Room {
  readonly state: RoomState;
  subscribe(listener: (state: RoomState) => void): () => void;
  /** Once a match is over: asks for another, or accepts your friend's offer. */
  rematch(): void;
  /** Leaves for good. A match that is still running is given up. */
  leave(): void;
}
