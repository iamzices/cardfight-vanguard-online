/**
 * What a mouse or a finger on the table means. A press becomes a tap, a drag, a slide along the hand, a long look or a
 * wish for speed, depending on what happens next. Knows nothing about the page, so that all of this can be tested.
 */
import type { Point } from '../core/frame.ts';
import { DOUBLE_CLICK, LONG_PRESS } from '../core/presses.ts';
import type { Thing } from './activate.ts';

/** What a press has landed on. */
export interface Landing {
  at: Point;
  /** A finger or a pen. A mouse is steadier, and reads a card by resting on it. */
  touch: boolean;
  thing: Thing;
  inHand: boolean;
}

/** The table, as far as a gesture has to know it and can do something to it. */
export interface GestureTable {
  /** The hand card that lies at this place along the hand while all of them are at rest. */
  handCardAt(at: Point): number | null;
  isAboveHand(at: Point): boolean;
  /** Something is still being shown. */
  isPlaying(): boolean;
  /** Takes a card up. `false` if there is nowhere it could go. */
  lift(uid: number, at: Point): boolean;
  carry(at: Point): void;
  /** The card is let go of where it is, or goes back to where it came from. */
  put(where: 'here' | 'back'): void;
  /** A hand card grows under the finger. */
  point(uid: number | null): void;
  /** Returns whether this has answered the open question. */
  tap(thing: Thing): boolean;
  /** Slid along the hand and let go over this card. */
  pick(uid: number): void;
  read(uid: number): void;
  /** Everything passes quickly for as long as this lasts. */
  rush(on: boolean): void;
  after(ms: number, run: () => void): () => void;
}

/** How far a press may wander and still be a tap. */
const SLOP = { mouse: 5, touch: 10 };

interface Press extends Landing {
  /** `done` ignores everything until the finger is lifted. */
  as: 'press' | 'slide' | 'drag' | 'rush' | 'done';
  /** The hand card a slide has got to. */
  over: number | null;
}

export class Gesture {
  private readonly table: GestureTable;
  private press: Press | null = null;
  private stopWaiting: () => void = () => {};
  private last: { at: number; point: Point; uid: number | null; answered: boolean } | null = null;

  constructor(table: GestureTable) {
    this.table = table;
  }

  get active(): boolean {
    return this.press !== null;
  }

  down(landing: Landing): void {
    if (this.press) return;
    this.press = { ...landing, as: 'press', over: null };
    this.stopWaiting = this.table.after(LONG_PRESS, () => this.held());
    // Growing under the finger shows at once which of many narrow cards it is on.
    if (landing.touch && landing.inHand) this.table.point(landing.thing.uid);
  }

  /** It has been lying still for a while. */
  private held(): void {
    const { press, table } = this;
    if (press?.as !== 'press') return;
    const { uid } = press.thing;
    if (press.touch && uid !== null) {
      press.as = 'done';
      table.read(uid);
    } else if (table.isPlaying()) {
      press.as = 'rush';
      table.rush(true);
    } else if (press.touch) press.as = 'done';
  }

  move(at: Point): void {
    const { press, table } = this;
    if (!press) return;
    if (press.as === 'press') {
      const [dx, dy] = [at.x - press.at.x, at.y - press.at.y];
      if (Math.hypot(dx, dy) < (press.touch ? SLOP.touch : SLOP.mouse)) return;
      this.stopWaiting();
      const { uid } = press.thing;
      const sideways = press.touch && press.inHand && Math.abs(dx) > Math.abs(dy);
      if (sideways) press.as = 'slide';
      else if (uid !== null && table.lift(uid, at)) press.as = 'drag';
      else press.as = press.inHand && press.touch ? 'slide' : 'done';
    }
    if (press.as === 'slide') {
      press.over = table.handCardAt(at);
      table.point(press.over);
      if (press.over !== null && table.isAboveHand(at) && table.lift(press.over, at)) press.as = 'drag';
    }
    if (press.as === 'drag') table.carry(at);
  }

  up(now: number): void {
    const { press, table } = this;
    if (!press) return;
    this.end();
    if (press.touch) table.point(null);
    if (press.as === 'drag') table.put('here');
    else if (press.as === 'rush') table.rush(false);
    // Sliding along the hand never confirms anything, it only picks.
    else if (press.as === 'slide' && press.over !== null) table.pick(press.over);
    else if (press.as === 'press' && !this.isEcho(press, now)) {
      const answered = table.tap(press.thing);
      this.last = { at: now, point: press.at, uid: press.thing.uid, answered };
    }
  }

  /** The press was broken off: by the system, by the other mouse button, or by Escape. */
  cancel(): void {
    const { press, table } = this;
    if (!press) return;
    // The finger may still be down, and whatever it does from now on means nothing.
    this.end();
    table.point(null);
    if (press.as === 'drag') table.put('back');
    if (press.as === 'rush') table.rush(false);
  }

  private end(): void {
    this.stopWaiting();
    this.press = null;
  }

  /** The second half of a double click must not touch what has come to lie there since. */
  private isEcho({ at, thing }: Press, now: number): boolean {
    const { last } = this;
    return (
      last !== null &&
      now - last.at < DOUBLE_CLICK &&
      Math.hypot(at.x - last.point.x, at.y - last.point.y) < 30 &&
      (last.answered || last.uid !== thing.uid)
    );
  }
}
