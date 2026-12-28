import { decide } from '#ai';
import type { Level } from '#ai/level.ts';
import type { Answer, Decision, DeckList, Match, MatchSetup, Side } from '#engine';
import type { Note } from './protocol.ts';

/** Everything that differs between kinds of matches played in the browser. */
export interface Director {
  readonly setup: MatchSetup;
  /** The match is shown from the player's first decision on, without what led there. */
  readonly startsThere?: true;
  /** What the other player does. */
  opponent(match: Match): Answer;
  /** Answers for the player what would only distract them. */
  skip?(match: Match, decision: Decision): Answer | null;
  /** What there is to say about the decision the player is about to make. */
  notes?(match: Match, decision: Decision): Note[];
  /** A reason to think again; the answer is then not carried out. */
  objection?(match: Match, decision: Decision, answer: Answer): Note | null;
  /** Notes that need not be given again, to be remembered if the match is continued later. */
  told?(): string[];
}

export const HUMAN: Side = 0;
export const COMPUTER: Side = 1;

export const computerMatch = (options: {
  decks: [DeckList, DeckList];
  seed: string;
  level: Level;
  first?: Side;
}): Director => {
  const { level, ...setup } = options;
  return { setup, opponent: (match) => decide(match, COMPUTER, level) };
};
