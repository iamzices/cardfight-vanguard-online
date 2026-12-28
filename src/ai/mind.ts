/** What a player keeps in mind from one decision to the next. */
import type { Answer, Decision, Match, Side } from '#engine';
import type { Beat } from '#engine/beats.ts';
import type { Game } from '#engine/game.ts';
import { sees } from '#engine/view.ts';
import { Habits } from './habits/index.ts';
import { shownBy } from './imagine.ts';

/** Main phase actions after which a turn has gone on for long enough. No sensible turn comes close. */
const PATIENCE = 30;

export class Mind {
  /** How it means to go on this turn. */
  habits = new Habits();
  /** Luck that stays the same all turn long. */
  mood = '';
  private turn = 0;
  /** Main phase actions of this turn, and how often each was taken. */
  private actions = new Map<string, number>();
  private total = 0;
  /**
   * Cards it has seen and can still tell apart, wherever they are by now: what the opponent has drive checked or
   * taken back to hand, and what it has looked at or put back into its own deck. A shuffle ends that.
   */
  private readonly known = new Set<number>();
  /** Cards that were shown to both players a moment ago. */
  private shown: number[] = [];

  /** Looks at the table, and watches the match from now on. */
  constructor({ game }: Match, side: Side) {
    for (const { uid } of game.s.cards) if (uid > 0 && sees(game, side, uid)) this.known.add(uid);
    game.watch((beat) => this.see(game, side, beat));
  }

  private see(game: Game, side: Side, beat: Beat): void {
    const { known } = this;
    if (beat.t === 'shuffle') for (const uid of game.s.players[beat.side].deck) known.delete(uid);
    if (beat.t === 'reveal') {
      this.shown = beat.cards.map((c) => c.uid);
      for (const uid of this.shown) known.add(uid);
    }
    if (beat.t === 'flip' || beat.t === 'lock')
      for (const uid of beat.uids) if (sees(game, side, uid)) known.add(uid);
    if (beat.t !== 'move') return;
    for (const { uid, from } of beat.cards)
      if (sees(game, side, uid)) known.add(uid);
      // Nobody can say which card of the other hand was put away unseen.
      else if (from.zone === 'hand' && from.side !== side && !this.shown.includes(uid))
        for (const u of [uid, ...game.s.players[from.side].hand]) known.delete(u);
  }

  /**
   * Looks at a new situation, with some luck that comes with it. Returns the cards it knows although they are
   * hidden, among others.
   */
  face(match: Match, d: Decision, luck: string): ReadonlySet<number> {
    const { turn } = match.game.s;
    if (this.turn !== turn) {
      this.turn = turn;
      this.mood = luck;
      this.actions.clear();
      this.total = 0;
    }
    for (const u of shownBy(d)) this.known.add(u);
    return this.known;
  }

  note(answer: Answer): void {
    if (answer.kind !== 'main') return;
    const key = JSON.stringify(answer);
    this.actions.set(key, (this.actions.get(key) ?? 0) + 1);
    this.total += 1;
  }
  /** Doing the same thing over and over leads nowhere. */
  isTiredOf(answer: Answer): boolean {
    return (
      answer.kind === 'main' && answer.do !== 'end' && (this.actions.get(JSON.stringify(answer)) ?? 0) >= 2
    );
  }
  get isOutOfPatience(): boolean {
    return this.total >= PATIENCE;
  }
}

/** Forgotten when a match is reloaded, which does no harm. */
const minds = new WeakMap<Match, Partial<Record<Side, Mind>>>();

export function mindOf(match: Match, side: Side): Mind {
  const both = minds.get(match) ?? {};
  minds.set(match, both);
  both[side] ??= new Mind(match, side);
  return both[side];
}
