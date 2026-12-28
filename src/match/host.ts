import { cardDb } from '#cards';
import {
  type Answer,
  IllegalAnswer,
  Match,
  type MatchSetup,
  type SavedMatch,
  type Side,
  type Watching,
} from '#engine';
import type { Step, Update } from './protocol.ts';

const SIDES = [0, 1] as const;

/**
 * Owns the one true copy of a match and hands each player only what they may see. Knows nothing about how messages
 * travel, so matches against the computer and against a friend share it.
 */
export class MatchHost {
  /** Another one after a mistake, so ask for it every time. */
  match: Match;
  private readonly watching: Watching;
  private readonly unseen: [Step[], Step[]] = [[], []];
  /** Why the last answer led nowhere, until the player has been told. */
  private readonly refused: [string | null, string | null] = [null, null];
  /** The moment that a mistake has led back to. */
  private returned: SavedMatch['state'] | null = null;

  /** Deals a new match, or continues a saved one, whose players have seen everything so far. */
  constructor(from: MatchSetup | SavedMatch, watching: Watching) {
    this.watching = watching;
    if ('state' in from) {
      this.match = Match.resume(from, cardDb, watching);
      this.match.takeFrames();
    } else {
      this.match = Match.create(from, cardDb, watching);
      this.collect();
    }
  }

  private collect(): void {
    for (const { beat, views } of this.match.takeFrames())
      for (const side of SIDES) {
        const view = views[side];
        if (view) this.unseen[side].push({ beat, view });
      }
  }

  /** Everything new for one player since the last call, plus where the match stands. */
  takeUpdate(side: Side): Update {
    const steps = this.unseen[side].splice(0);
    const decision = this.match.decisionFor(side);
    const refused = this.refused[side];
    this.refused[side] = null;
    const waiting = !decision && this.match.winner === null;
    return { steps, view: this.match.view(side), decision, waiting, ...(refused && { refused }) };
  }

  /** Something tried since the last quiet moment came to nothing because of a mistake in a card's script. */
  get hasFailed(): boolean {
    return this.match.save().state === this.returned;
  }

  /** Returns whether it was accepted. If not, the next update says why. */
  answer(side: Side, answer: Answer): boolean {
    const { state } = this.match.save();
    try {
      this.match.answer(side, answer);
    } catch (error) {
      if (error instanceof IllegalAnswer) this.refused[side] = error.message;
      else {
        console.error(error);
        this.goBackTo(state, side);
      }
      return false;
    }
    this.collect();
    return true;
  }

  /**
   * After a mistake in a card's script the match goes on from its last quiet moment, as if nothing since had been
   * tried. Going back by a single answer would not do: somebody in the middle of paying for an ability could only
   * ask for the same mistake again. Whoever made it and whoever has to choose now are told.
   */
  private goBackTo(state: SavedMatch['state'], made: Side): void {
    this.resume({ state, since: [] });
    this.returned = this.match.save().state;
    for (const side of SIDES)
      if (side === made || this.match.decisionFor(side))
        this.refused[side] = 'That did not work. Please choose something else.';
  }

  /** Goes on from an earlier position of this match, which the players have seen. */
  resume(from: SavedMatch): void {
    this.match = Match.resume(from, cardDb, this.watching);
    this.match.takeFrames();
  }

  concede(side: Side): void {
    this.match.concede(side);
    this.collect();
  }
}
