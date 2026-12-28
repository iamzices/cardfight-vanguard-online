/**
 * Plays what happened, one moment after another, and only then shows where the match stands. Knows nothing
 * about the screen or real time, so the order of things can be tested.
 */
import type { PlayerView } from '#engine';
import type { Step, Update } from '#match/protocol.ts';
import { type Moment, moments } from './pace.ts';

interface PlaybackHooks {
  /** Called once for every step, in order, whether it is shown or skipped. */
  record(step: Step, before: PlayerView | null): void;
  /** A moment begins, and everything in it runs this many times as fast as usual. */
  show(moment: Moment, haste: number): void;
  /** The rest of it does. */
  hasten(haste: number): void;
  /** Everything has been shown; this is the present. */
  settle(update: Update): void;
  /** Runs something later and returns a way to call it off. */
  after(ms: number, run: () => void): () => void;
  now(): number;
  /** How many times faster than normal. */
  speed(): number;
}

type Item = { step: Step } | { update: Update };

/** How fast the rest of a moment runs once the player has seen enough of it. */
const SKIP = 4;
/** And everything, for as long as they hold a key or a finger down. */
const RUSH = 5.5;

export class Playback {
  private readonly hooks: PlaybackHooks;
  private readonly queue: Item[] = [];
  /** What is left of the step being shown. */
  private current: Moment[] = [];
  private cancel: (() => void) | null = null;
  private rushing = false;
  private haste = 1;
  /** When the moment ends at the usual speed, and when it may end at the earliest. */
  private ends = 0;
  private earliest = 0;
  private last: PlayerView | null = null;
  /** Abilities that have been explained once, as "card.paragraph". */
  private readonly known = new Set<string>();

  constructor(hooks: PlaybackHooks) {
    this.hooks = hooks;
  }

  get busy(): boolean {
    return this.cancel !== null;
  }
  /** Where everything that is still to be shown leads, while there is something to be shown. */
  get ahead(): Update | null {
    const end = this.queue.at(-1);
    return end && 'update' in end ? end.update : null;
  }

  push(update: Update): void {
    for (const step of update.steps) this.queue.push({ step });
    this.queue.push({ update });
    if (!this.busy) this.advance();
  }

  /** The player has seen enough of this. The rest of it runs, and asking again skips it. */
  next(): void {
    if (!this.busy) return;
    if (this.haste > 1) this.ends = this.hooks.now();
    this.hasten(SKIP);
  }
  /** Everything runs until this is called with `false`. */
  rush(on: boolean): void {
    if (on === this.rushing) return;
    this.rushing = on;
    if (on && this.busy) this.hasten(RUSH);
  }
  private hasten(haste: number): void {
    const now = this.hooks.now();
    this.ends = now + (this.ends - now) / (haste / this.haste);
    this.haste = haste;
    this.hooks.hasten(haste);
    this.wait();
  }
  private wait(): void {
    this.cancel?.();
    const ms = Math.max(this.ends, this.earliest) - this.hooks.now();
    this.cancel = this.hooks.after(Math.max(0, ms), () => this.advance());
  }

  /** Jumps to the present at once, because the player has already acted on it. */
  flush(): void {
    this.cancel?.();
    this.cancel = null;
    this.current = [];
    let present: Update | null = null;
    for (const item of this.queue.splice(0)) {
      if ('update' in item) present = item.update;
      else this.begin(item.step);
    }
    if (present) this.finish(present);
  }

  dispose(): void {
    this.cancel?.();
    this.cancel = null;
    this.queue.length = 0;
    this.current = [];
  }

  private begin(step: Step): Moment[] {
    const { beat, view } = step;
    const before = this.last;
    this.hooks.record(step, before);
    this.last = view;
    const [next] = this.queue;
    const ability = beat.t === 'ability' ? `${beat.def}.${beat.text}` : '';
    const isKnown = this.known.has(ability);
    this.known.add(ability);
    return moments(step, { before, next: next && 'step' in next ? next.step.beat : undefined, isKnown });
  }
  private finish(update: Update): void {
    this.last = update.view;
    this.hooks.settle(update);
  }

  private advance(): void {
    this.cancel = null;
    for (;;) {
      const moment = this.current.shift();
      if (moment) {
        this.hold(moment);
        this.hooks.show(moment, this.haste);
        return;
      }
      const item = this.queue.shift();
      if (!item) return;
      if ('step' in item) this.current = this.begin(item.step);
      // Older updates only matter if nothing newer has arrived meanwhile.
      else if (!this.queue.length) this.finish(item.update);
    }
  }

  /** A moment stays for as long as it takes, and at least until somebody in a hurry has seen what matters about it. */
  private hold({ hold, least = 0, reading = 0 }: Moment): void {
    const speed = Math.max(0.1, this.hooks.speed());
    const now = this.hooks.now();
    this.haste = this.rushing ? RUSH : 1;
    this.ends = now + (hold / speed + reading) / this.haste;
    this.earliest = now + least / speed;
    this.wait();
  }
}
