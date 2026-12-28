/** Everything that flies, glows or bursts: how it is born, how it moves and fades. Knows nothing about drawing. */
import { SHAPES, type Shape } from './shapes.ts';

/** Red, green and blue from 0 to 1. */
export type Rgb = readonly [number, number, number];

export interface Spec {
  shape: Shape;
  x: number;
  y: number;
  /** Full width and height in pixels at its largest. Without a height it is as tall as it is wide. */
  w: number;
  h?: number;
  /** Size at birth and at the end, as parts of that. */
  from?: number;
  to?: number;
  color: Rgb;
  alpha?: number;
  /** Milliseconds at normal speed. */
  life: number;
  delay?: number;
  /** Parts of its life after which it is fully there, and begins to fade. */
  rise?: number;
  fall?: number;
  /** Turned by, and how much further until the end, in radians. */
  turn?: number;
  spin?: number;
  /** Pixels a second. `drag` is the share of its speed it loses in a second, `pull` what draws it down. */
  vx?: number;
  vy?: number;
  drag?: number;
  pull?: number;
  tune?: readonly [number, number?, number?];
  /** Turns with its flight and grows longer the faster it is. */
  streaks?: boolean;
  /** Drawn towards this point over its life instead of flying freely. */
  into?: { x: number; y: number };
}

interface Sprite extends Required<Omit<Spec, 'h' | 'into' | 'tune' | 'streaks' | 'delay'>> {
  h: number;
  tune: readonly [number, number, number];
  streaks: boolean;
  into: { x: number; y: number } | null;
  startX: number;
  startY: number;
  /** Milliseconds since its birth; below zero it is still waiting. */
  age: number;
  seed: number;
}

/** How many numbers describe one sprite to the graphics chip. */
export const STRIDE = 16;

export class Sprites {
  private list: Sprite[] = [];
  private readonly most: number;
  readonly data: Float32Array<ArrayBuffer>;

  /** Beyond `most` at a time the oldest go. */
  constructor(most: number) {
    this.most = most;
    this.data = new Float32Array(most * STRIDE);
  }
  get size(): number {
    return this.list.length;
  }
  clear(): void {
    this.list = [];
  }

  add(spec: Spec): void {
    const { delay = 0, tune = [0], into, streaks = false, h = spec.w } = spec;
    this.list.push({
      from: 1,
      to: 1,
      alpha: 1,
      rise: 0.1,
      fall: 0.3,
      turn: 0,
      spin: 0,
      vx: 0,
      vy: 0,
      drag: 0,
      pull: 0,
      ...spec,
      h,
      tune: [tune[0], tune[1] ?? 0, tune[2] ?? 0],
      streaks,
      into: into ?? null,
      startX: spec.x,
      startY: spec.y,
      age: -delay,
      seed: Math.random(),
    });
    if (this.list.length > this.most) this.list.shift();
  }

  /** Lets time pass. Returns how many are to be drawn; what they look like is in `data`. */
  advance(ms: number): number {
    const seconds = ms / 1000;
    let n = 0;
    this.list = this.list.filter((s) => {
      s.age += ms;
      if (s.age < 0) return true;
      const t = s.age / s.life;
      if (t >= 1) return false;
      if (s.into) {
        // Slowly at first, then faster and faster, as if something were breathing in.
        const part = t * t;
        [s.vx, s.vy] = [s.into.x - s.x, s.into.y - s.y];
        s.x = s.startX + (s.into.x - s.startX) * part;
        s.y = s.startY + (s.into.y - s.startY) * part;
      } else {
        const kept = (1 - s.drag) ** seconds;
        s.vx *= kept;
        s.vy = s.vy * kept + s.pull * seconds;
        s.x += s.vx * seconds;
        s.y += s.vy * seconds;
      }
      this.write(n++, s, t);
      return true;
    });
    return n;
  }

  private write(n: number, s: Sprite, t: number): void {
    const grown = s.from + (s.to - s.from) * (1 - (1 - t) ** 2.4);
    const speed = s.streaks ? Math.hypot(s.vx, s.vy) : 0;
    const appeared = s.rise > 0 ? Math.min(1, t / s.rise) : 1;
    const left = t < s.fall ? 1 : (1 - t) / (1 - s.fall);
    this.data.set(
      [
        s.x,
        s.y,
        (s.w * grown) / 2 + speed * 0.022,
        (s.h * grown) / 2,
        s.streaks ? Math.atan2(s.vy, s.vx) : s.turn + s.spin * t,
        SHAPES[s.shape],
        t,
        s.seed,
        ...s.color,
        s.alpha * appeared * left * left,
        ...s.tune,
        0,
      ],
      n * STRIDE,
    );
  }
}
