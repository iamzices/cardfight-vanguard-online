import { fallback } from '#ai/fallback.ts';
import type { Answer, SavedMatch, Side } from '#engine';
import { COMPUTER, type Director, HUMAN } from '../director.ts';
import { MatchHost } from '../host.ts';
import type { Saved, Update } from '../protocol.ts';

/** Takes in what happened. `passing` means that the computer goes on at once, so this need not be stored. */
type Deliver = (update: Update, passing: boolean) => void;

/** Runs a match between the player and a director. It lives in a worker, but knows nothing about that. */
export class LocalSession {
  private readonly director: Director;
  private readonly host: MatchHost;
  private readonly deliver: Deliver;
  /** Nothing has been shown yet, nor is it meant to be before the player is asked something. */
  private hushed: boolean;
  /** How things were before each decision of the player since the match was opened, the last one at the end. */
  private past: SavedMatch[] = [];
  /** One of them has been taken back, now or before the match was interrupted. */
  private isPractice: boolean;

  constructor(director: Director, deliver: Deliver, saved?: Saved) {
    this.director = director;
    this.host = new MatchHost(saved?.match ?? director.setup, [true, false]);
    this.deliver = deliver;
    this.hushed = !saved && director.startsThere === true;
    this.isPractice = saved?.practice ?? false;
  }

  get match(): MatchHost['match'] {
    return this.host.match;
  }

  start(): void {
    this.proceed();
  }
  /** What it takes to go on from here. */
  save(): Saved {
    const told = this.director.told?.();
    return {
      match: this.match.save(),
      ...(told && { told }),
      ...(this.isPractice && { practice: true }),
    };
  }

  /** `settled` as in `MatchClient`. */
  answer(given: Answer, settled = false): void {
    const { match } = this.host;
    const decision = match.decisionFor(HUMAN);
    const objection =
      decision && match.whyIllegal(HUMAN, given) === null
        ? this.director.objection?.(match, decision, given)
        : null;
    if (objection) {
      this.deliver({ ...this.host.takeUpdate(HUMAN), notes: [objection] }, false);
      return;
    }
    const before = match.save();
    if (this.give(HUMAN, given) && !settled) this.past.push(before);
    this.proceed();
  }

  /** Takes back the player's last decision. The same cards lie on the decks as they did then. */
  undo(): void {
    const before = this.past.pop();
    if (before) {
      this.host.resume(before);
      this.isPractice = true;
    }
    this.tell({ undone: true });
  }

  concede(): void {
    this.host.concede(HUMAN);
    this.proceed();
  }

  /** Returns whether it was accepted. */
  private give(side: Side, answer: Answer): boolean {
    const { match } = this;
    const { state } = match.save();
    const accepted = this.host.answer(side, answer);
    // A mistake in a card has led back to that state, so whatever was decided since then has not happened.
    if (this.match !== match) this.past = this.past.filter((before) => before.state !== state);
    return accepted;
  }

  private tell({ passing = false, undone = false } = {}): void {
    const update: Update = {
      ...this.host.takeUpdate(HUMAN),
      past: this.past.length,
      ...(undone && { undone }),
      ...(this.isPractice && { practice: true }),
    };
    if (this.hushed) {
      if (!update.decision) return;
      this.hushed = false;
      update.steps = [];
    }
    const { decision, refused } = update;
    const notes = decision && !refused ? this.director.notes?.(this.host.match, decision) : null;
    this.deliver(notes?.length ? { ...update, notes } : update, passing);
  }

  private skip(): void {
    for (;;) {
      const decision = this.host.match.decisionFor(HUMAN);
      const answer = decision && this.director.skip?.(this.host.match, decision);
      if (!answer || !this.give(HUMAN, answer)) return;
    }
  }

  /** Shows what the player's own action did right away, and every move of the computer as soon as it is decided. */
  private proceed(): void {
    const isAsked = (side: Side): boolean => this.host.match.decisionFor(side) !== null;
    this.skip();
    this.tell();
    let accepted = true;
    let goesOn = isAsked(COMPUTER);
    while (goesOn) {
      const { match, hasFailed } = this.host;
      // The same thoughts would only lead to the same mistake again.
      const plainly = hasFailed || !accepted;
      accepted = this.give(COMPUTER, plainly ? fallback(match, COMPUTER) : this.director.opponent(match));
      // Nothing leads anywhere any more. Rather than have the player wait for ever, the computer gives up.
      if (!accepted && plainly) this.host.concede(COMPUTER);
      this.skip();
      goesOn = isAsked(COMPUTER) && !isAsked(HUMAN);
      this.tell({ passing: goesOn });
    }
  }
}
