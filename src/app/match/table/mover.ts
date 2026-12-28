/**
 * Moves one card. Its size and place at rest are plain styles; on the way there an animation runs on `transform` alone,
 * so the browser can do all the work off the main thread. Interrupting a move starts the next one from wherever the
 * card happens to be.
 */
import { curve } from '../core/curve.ts';
import { heightOf, type Pose } from '../core/frame.ts';
import { time } from '../state/timing.ts';

export interface Glide {
  /** Milliseconds at normal speed. Left out, the card flies, and takes as long as its way is. */
  ms?: number;
  delay?: number;
  easing?: string;
  /** Start here instead of where the card is. */
  from?: Pose | null;
  /**
   * How high above the table it passes on the way; by default over every card at rest. `null` keeps its place in the
   * stack.
   */
  over?: number | null;
  /** It ends up underneath another card, and has to be beneath it before it arrives. */
  dives?: boolean;
}

const EASE_OUT = 'cubic-bezier(0.22, 0.9, 0.28, 1)';
/** Cards on the move pass over cards at rest. */
const IN_FLIGHT = 960;

/** A way through the air. */
interface Flight {
  from: Pose;
  to: Pose;
  /** How high the card rises, in pixels, and how far it leans into its way, in degrees. */
  lift: number;
  lean: number;
}
/** It gathers speed, is fastest in the first half, and comes down gently. */
const fly = curve(0.45, 0.05, 0.2, 1);
/** Into how many steps a flight is cut. More would look no different. */
const STEPS = 10;
/** The last part of the way, in which the card is pressed onto the table. */
const LANDING = 0.8;

function flightFor(from: Pose, to: Pose): Flight {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const far = Math.hypot(dx, dy);
  return {
    from,
    to,
    lift: Math.min(34, Math.max(10, far * 0.1)),
    lean: Math.max(-7, Math.min(7, dx * 0.03)),
  };
}
const lengthOf = ({ from, to }: Flight): number =>
  Math.min(400, Math.max(240, 200 + 0.16 * Math.hypot(to.x - from.x, to.y - from.y)));

function poseIn({ from, to, lift, lean }: Flight, part: number): Pose {
  const way = fly(part);
  const between = (key: keyof Pose): number => from[key] + (to[key] - from[key]) * way;
  const air = 4 * way * (1 - way);
  const press = part > LANDING ? 0.015 * Math.sin((Math.PI * (part - LANDING)) / (1 - LANDING)) : 0;
  return {
    x: between('x'),
    y: between('y') - lift * air,
    w: between('w') * (1 + 0.07 * air - press),
    r: between('r') + lean * air,
  };
}

/** The element has the size of `base`; other sizes are reached by scaling around its middle. */
const transformOf = ({ x, y, w, r }: Pose, base: number): string =>
  `translate3d(${x - base / 2}px, ${y - heightOf(base) / 2}px, 0) rotate(${r}deg) scale(${w / base})`;
const distance = (a: Pose, b: Pose): number =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.w - b.w) + Math.abs(a.r - b.r);

export class Mover {
  private readonly el: HTMLElement;
  private base = 0;
  /** Where the layout wants the card. */
  private home: Pose | null = null;
  /** Where it lies, or is heading. The same place unless the player has just put it somewhere else. */
  private rest: Pose | null = null;
  private z = 0;
  private animation: Animation | null = null;
  /** Where the card is after this part of the move, from 0 to 1. */
  private along: ((part: number) => Pose) | null = null;
  /** What goes with it: its shadow, and its height above the table. */
  private company: Animation[] = [];
  /** Where a finger holds it. As long as one does, the layout has no say. */
  private held: Pose | null = null;

  constructor(el: HTMLElement) {
    this.el = el;
  }

  /**
   * Where the card is on screen right now, even halfway through a move. Worked out from the progress of the move:
   * asking the page would make the browser update its styles for every single card of a hand.
   */
  get pose(): Pose {
    const { rest, along, animation, held } = this;
    if (held) return held;
    if (!rest) return { x: 0, y: 0, w: 1, r: 0 };
    const progress = animation?.effect?.getComputedTiming().progress;
    return along && progress != null ? along(progress) : rest;
  }

  private size(base: number): void {
    if (base === this.base) return;
    this.base = base;
    this.el.style.width = `${base}px`;
    this.el.style.height = `${heightOf(base)}px`;
  }

  /** Goes where the layout wants it. Settles on arrival, or when something else interrupts. */
  glide(to: Pose, z: number, options: Glide): Promise<void> {
    this.home = to;
    this.z = z;
    return this.held ? Promise.resolve() : this.travel(to, options);
  }

  private stop(): void {
    this.animation?.cancel();
    for (const animation of this.company.splice(0)) animation.cancel();
    this.animation = null;
  }

  private async travel(
    to: Pose,
    { ms, delay = 0, easing = EASE_OUT, from, over = IN_FLIGHT, dives = false }: Glide,
  ): Promise<void> {
    const start = from ?? (this.rest ? this.pose : to);
    this.stop();
    this.rest = to;
    this.size(to.w);
    const end = transformOf(to, this.base);
    this.el.style.transform = end;
    this.el.style.zIndex = String(this.z);
    if (ms === 0 || distance(start, to) < 0.5) return;

    const isFar = Math.hypot(start.x - to.x, start.y - to.y) > to.w / 2;
    // A card that only shifts a little, as the soul does with every ride, slides and keeps its place in the stack.
    const flight = ms === undefined && isFar ? flightFor(start, to) : null;
    const timing = { duration: time(ms ?? (flight ? lengthOf(flight) : 260)), delay: time(delay) };
    const between = (part: number): Pose => ({
      x: start.x + (to.x - start.x) * part,
      y: start.y + (to.y - start.y) * part,
      w: start.w + (to.w - start.w) * part,
      r: start.r + (to.r - start.r) * part,
    });
    const along = flight ? (part: number): Pose => poseIn(flight, part) : between;
    const animation = this.el.animate(
      flight
        ? Array.from({ length: STEPS + 1 }, (_, i) => ({
            transform: transformOf(along(i / STEPS), this.base),
          }))
        : [{ transform: transformOf(start, this.base) }, { transform: end }],
      { ...timing, easing: flight ? 'linear' : easing, fill: 'backwards' },
    );
    this.animation = animation;
    this.along = along;
    if (flight) this.accompany([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], timing, '::after');
    if (over !== null && isFar) {
      const above = Math.max(this.z, over);
      if (dives)
        this.accompany(
          [
            { zIndex: above },
            { zIndex: above, offset: 0.5 },
            { zIndex: this.z, offset: 0.5 },
            { zIndex: this.z },
          ],
          timing,
        );
      else this.el.style.zIndex = String(above);
    }
    try {
      await animation.finished;
    } catch {
      return; // The next move has taken over.
    }
    if (this.animation !== animation) return;
    this.animation = null;
    this.el.style.zIndex = String(this.z);
  }

  private accompany(frames: Keyframe[], timing: KeyframeAnimationOptions, pseudoElement?: string): void {
    this.company.push(
      this.el.animate(frames, { ...timing, fill: 'backwards', ...(pseudoElement && { pseudoElement }) }),
    );
  }

  /** Takes the card off the table. From now on it goes wherever `follow` says. */
  pickUp(w: number, z: number): Pose {
    const pose = this.pose;
    this.stop();
    this.size(w);
    this.el.style.zIndex = String(z);
    this.follow(pose);
    return pose;
  }
  follow(pose: Pose): void {
    this.held = pose;
    this.el.style.transform = transformOf(pose, this.base);
  }
  /** Lets go of it, either where it is now supposed to stay for a moment or to return home. */
  letGo(ms: number, stay?: Pose): void {
    const from = this.held;
    if (!from) return;
    this.held = null;
    const to = stay ?? this.home;
    if (to) void this.travel(to, { ms, from });
  }
  /** Returns from wherever the player left it. */
  goHome(ms: number): void {
    if (!this.held && this.home && this.rest && distance(this.home, this.rest) > 1)
      void this.travel(this.home, { ms });
  }
}
