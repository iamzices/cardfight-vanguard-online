/**
 * What each moment of a match is made of. Small ones only touch the place where something happens, middle ones strike
 * it, and the great ones take the whole table. All times are milliseconds at normal speed, all sizes follow from the
 * size of a card on the field, so that it looks the same on a phone.
 */
import type { TriggerKind } from '#engine';
import type { Stage } from './canvas.ts';
import type { Rgb, Spec } from './sprites.ts';
import { between, hue, WHITE } from './tones.ts';

interface Point {
  x: number;
  y: number;
}
export interface Box extends Point {
  w: number;
  h: number;
  /** Degrees. */
  r?: number;
}

const TURN = Math.PI * 2;
const ASH: Rgb = [0.42, 0.46, 0.54];
const some = (from: number, to: number): number => from + Math.random() * (to - from);
const many = <T>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));

/** Sparks that fly apart, all around or into a cone. */
function sparks(
  at: Point,
  n: number,
  h: number,
  color: Rgb,
  { delay = 0, speed = 1, cone = TURN, towards = 0, pull = 0, life = 1, from = 0 } = {},
): Spec[] {
  return many(n, () => {
    const angle = towards + (Math.random() - 0.5) * cone;
    const fast = Math.random() ** 1.6;
    const v = h * (1.2 + 7.5 * fast) * speed;
    return {
      shape: 'spark',
      x: at.x + Math.cos(angle) * h * from,
      y: at.y + Math.sin(angle) * h * from,
      w: h * some(0.05, 0.13),
      h: Math.max(2.5, h * some(0.018, 0.042)),
      color: between(color, WHITE, Math.random() * 0.45),
      life: some(320, 900) * life,
      delay: delay + Math.random() * 40,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      drag: 0.96,
      pull: pull * h,
      streaks: true,
      rise: 0.02,
      fall: 0.35,
      to: 0.3,
    };
  });
}
/** Glowing dust that hangs in the air and slowly rises. */
function motes(
  area: Box,
  n: number,
  h: number,
  color: Rgb,
  { delay = 0, life = 1, rise = 1, spread = 220 } = {},
): Spec[] {
  return many(n, () => {
    const size = h * some(0.03, 0.09);
    return {
      shape: 'glow',
      x: area.x + (Math.random() - 0.5) * area.w,
      y: area.y + (Math.random() - 0.5) * area.h,
      w: size,
      color: between(color, WHITE, Math.random() * 0.35),
      life: some(700, 1700) * life,
      delay: delay + Math.random() * spread,
      vx: some(-0.16, 0.16) * h,
      vy: -some(0.25, 1) * h * rise,
      drag: 0.3,
      tune: [1],
      rise: 0.18,
      fall: 0.35,
    };
  });
}

// ── Small ────────────────────────────────────────────────────────────────────────────────────────

/** A card has been put down. */
export function land(l: Stage, at: Point, h: number, color: Rgb, delay: number): void {
  l.front(
    {
      shape: 'wave',
      ...at,
      w: h * 2,
      color,
      life: 420,
      delay,
      alpha: 0.75,
      tune: [0.42, 0.05, 0.8],
      rise: 0,
    },
    ...sparks(at, 14, h, color, { delay, speed: 0.55, from: 0.45, life: 0.6 }),
  );
}
/** A card has turned over and is nothing special: a breath of light behind it, and that is all. */
export function shrug(l: Stage, card: Box, color: Rgb, delay: number): void {
  const { x, y, h } = card;
  l.behind({ shape: 'glow', x, y, w: h * 1.9, color, life: 420, delay, from: 0.75, tune: [0], alpha: 0.55 });
  l.front(...motes({ x, y: y + h * 0.4, w: card.w, h: h * 0.1 }, 8, h * 0.5, color, { delay, life: 0.6 }));
}
/** Something here has just been used or changed. */
export function touch(l: Stage, at: Point, h: number, color: Rgb, delay: number): void {
  l.front(
    { shape: 'glow', ...at, w: h * 1.7, color, life: 380, delay, alpha: 0.6, from: 0.5, tune: [0.4] },
    ...motes({ ...at, w: h * 0.6, h: h * 0.5 }, 8, h, color, { delay, life: 0.6 }),
  );
}
/** Strength flows into a unit, from behind, so that its number can be read all the while. */
export function strengthen(l: Stage, at: Point, h: number, color: Rgb, delay: number): void {
  l.behind(
    {
      shape: 'pillar',
      x: at.x,
      y: at.y - h * 0.35,
      w: h * 1.3,
      h: h * 2.1,
      color,
      life: 720,
      delay,
      tune: [2.6, 4],
      rise: 0.2,
    },
    { shape: 'wave', ...at, w: h * 2.1, color, life: 460, delay, tune: [0.3, 0.06, 0.6], rise: 0 },
  );
  l.front(
    ...motes({ x: at.x, y: at.y + h * 0.3, w: h * 0.8, h: h * 0.4 }, 12, h, color, {
      delay,
      rise: 2,
      life: 0.6,
    }),
  );
}
/** An attack that was too weak from the start: a grey breath where it ends, and nothing more. */
export function falter(l: Stage, from: Point, at: Point, h: number, delay: number): void {
  const spot = { x: from.x + (at.x - from.x) * 0.72, y: from.y + (at.y - from.y) * 0.72 };
  l.front(
    { shape: 'glow', ...spot, w: h * 1.3, color: ASH, life: 420, delay, alpha: 0.6, from: 0.4, tune: [0.2] },
    ...sparks(spot, 8, h, ASH, { delay, speed: 0.35, life: 0.6 }),
  );
}
/** Sparks that fly over from the card that does something to the one it does it to, in an arc. */
export function stream(l: Stage, from: Point, to: Point, h: number, color: Rgb, ms: number): void {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const high = Math.hypot(dx, dy) / 4;
  l.during(ms, (part) => {
    const way = part ** 1.6;
    const at = { x: from.x + dx * way, y: from.y + dy * way - 4 * way * (1 - way) * high };
    l.front(
      { shape: 'glow', ...at, w: h * 0.42, color, life: 90, tune: [1], rise: 0 },
      ...many(
        2,
        (): Spec => ({
          shape: 'glow',
          ...at,
          w: h * some(0.05, 0.13),
          color: between(color, WHITE, Math.random() * 0.5),
          life: some(180, 420),
          vx: some(-0.5, 0.5) * h,
          vy: some(-0.5, 0.5) * h,
          tune: [1],
          rise: 0,
        }),
      ),
    );
  });
}

// ── Middle ───────────────────────────────────────────────────────────────────────────────────────

/** A blow lands. It comes from `from`, and is as heavy as what it does. */
export function strike(
  l: Stage,
  from: Point,
  at: Point,
  h: number,
  color: Rgb,
  { delay, weight }: { delay: number; weight: number },
): void {
  const towards = Math.atan2(at.y - from.y, at.x - from.x);
  const cut = (turn: number, later: number, size: number): Spec => ({
    shape: 'slash',
    ...at,
    w: h * size,
    h: h * size * 0.46,
    color,
    life: 380,
    delay: delay + later,
    turn: towards + turn,
    tune: [0.85, 0.5, 0.26],
    rise: 0,
    fall: 0.4,
  });
  l.front(
    {
      shape: 'glow',
      ...at,
      w: h * (2.4 + weight),
      color,
      life: 300,
      delay,
      from: 0.4,
      tune: [1],
      rise: 0.04,
    },
    cut(0.75, 0, 1.9 + 0.35 * weight),
    ...(weight > 1 ? [cut(-0.8, 70, 2.1 + 0.4 * weight)] : []),
    { shape: 'star', ...at, w: h * (2 + weight), color, life: 260, delay, turn: 0.4, spin: 0.3, rise: 0.05 },
    {
      shape: 'wave',
      ...at,
      w: h * (2.4 + 1.1 * weight),
      color,
      life: 520,
      delay: delay + 30,
      tune: [0.12, 0.09, 1],
      rise: 0,
    },
    ...sparks(at, 22 + 14 * weight, h, color, {
      delay: delay + 20,
      cone: 1.9,
      towards,
      speed: 0.9 + 0.15 * weight,
    }),
    ...sparks(at, 12, h, color, { delay: delay + 20, speed: 0.5 }),
  );
}
/** A blow is stopped by a shield. */
export function block(l: Stage, from: Point, at: Point, h: number, color: Rgb, delay: number): void {
  const back = Math.atan2(from.y - at.y, from.x - at.x);
  const edge = { x: at.x + Math.cos(back) * h * 0.75, y: at.y + Math.sin(back) * h * 0.75 };
  l.front(
    {
      shape: 'shield',
      ...at,
      w: h * 2.3,
      color,
      life: 700,
      delay,
      from: 0.92,
      tune: [h * 0.15, 2.3],
      rise: 0.05,
      fall: 0.35,
    },
    { shape: 'star', ...edge, w: h * 1.7, color, life: 260, delay, rise: 0.05 },
    {
      shape: 'wave',
      ...at,
      w: h * 3.2,
      color,
      life: 520,
      delay: delay + 60,
      alpha: 0.7,
      tune: [0.62, 0.05, 0.7],
      rise: 0,
    },
    ...sparks(edge, 30, h, color, { delay, cone: 2.4, towards: back, speed: 0.75, pull: 3 }),
  );
}
/** A guardian steps in. */
export function guard(l: Stage, at: Point, h: number, color: Rgb, delay: number): void {
  l.front(
    {
      shape: 'shield',
      ...at,
      w: h * 1.75,
      color,
      life: 480,
      delay,
      from: 0.7,
      tune: [h * 0.13, 1.8],
      rise: 0.12,
      fall: 0.3,
      alpha: 0.85,
    },
    ...sparks(at, 10, h, color, { delay, speed: 0.5, from: 0.5, life: 0.6 }),
  );
}
/**
 * A perfect guard: hexagons close around whoever it protects, the middle one first, and lock into a wall. `h` is the
 * height of a card on the field.
 */
export function wall(l: Stage, at: Point, h: number, color: Rgb): void {
  const w = h * 0.66;
  const life = 900;
  const locks = 420;
  const plate = (dx: number, dy: number, i: number): Spec => {
    const waits = i * 35;
    return {
      shape: 'hexagon',
      x: at.x + dx,
      y: at.y + dy,
      w,
      h: w * 1.1547,
      color,
      life: life - waits,
      delay: waits,
      from: 0.55,
      tune: [(locks - waits) / (life - waits)],
      rise: 0.12,
      fall: 0.6,
    };
  };
  l.front(
    plate(0, 0, 0),
    ...many(6, (i) => {
      const angle = (i / 6) * TURN;
      return plate(Math.cos(angle) * w, Math.sin(angle) * w, i + 1);
    }),
    { shape: 'star', ...at, w: h * 2.4, color, life: 300, delay: locks, rise: 0.05 },
    ...sparks(at, 26, h, color, { delay: locks, speed: 0.9, from: 0.8, life: 0.8 }),
  );
  l.behind({
    shape: 'wave',
    ...at,
    w: h * 4,
    color,
    life: 620,
    delay: locks,
    tune: [0.4, 0.06, 0.8],
    rise: 0,
  });
}
/** A unit is put on over another one: two rings of light run up around it. */
export function dress(l: Stage, at: Point, h: number, color: Rgb, delay: number): void {
  l.behind(
    { shape: 'glow', ...at, w: h * 2.4, color, life: 620, delay, from: 0.5, tune: [0.2], alpha: 0.8 },
    {
      shape: 'wave',
      ...at,
      w: h * 2.8,
      color,
      life: 560,
      delay: delay + 60,
      tune: [0.3, 0.06, 0.9],
      rise: 0,
    },
  );
  l.front(
    ...[0, 130].map(
      (later): Spec => ({
        shape: 'wave',
        x: at.x,
        y: at.y + h * 0.5,
        w: h * 1.25,
        h: h * 0.42,
        color,
        life: 460,
        delay: delay + later,
        vy: -h * 2.3,
        tune: [0.86, 0.09, 0.5],
        rise: 0.1,
      }),
    ),
    ...motes({ ...at, y: at.y + h * 0.4, w: h * 0.8, h: h * 0.3 }, 18, h, color, {
      delay,
      rise: 2.4,
      life: 0.6,
    }),
  );
}
/** A card burns away where it lies. */
export function burn(l: Stage, card: Box, color: Rgb): void {
  l.front({
    shape: 'burn',
    x: card.x,
    y: card.y,
    w: card.w * 1.04,
    h: card.h * 1.03,
    turn: ((card.r ?? 0) * Math.PI) / 180,
    color,
    life: 520,
    rise: 0,
    fall: 0.8,
  });
  l.during(460, (part) => {
    const line = card.y + card.h * (0.5 - part);
    l.front(
      ...motes({ x: card.x, y: line, w: card.w * 0.9, h: card.h * 0.1 }, 2, card.h, color, {
        rise: 1.4,
        life: 0.8,
        spread: 0,
      }),
    );
  });
}
/** A card leaves the damage zone. Relief. */
export function mend(l: Stage, area: Box, h: number, color: Rgb): void {
  l.front(
    {
      shape: 'glow',
      x: area.x,
      y: area.y,
      w: area.w * 3,
      h: area.h * 1.5,
      color,
      life: 900,
      alpha: 0.5,
      from: 0.7,
      tune: [0],
    },
    {
      shape: 'wave',
      x: area.x,
      y: area.y,
      w: area.h * 1.3,
      color,
      life: 800,
      alpha: 0.5,
      tune: [0.2, 0.1, 0.3],
      rise: 0.1,
    },
    ...motes({ ...area, y: area.y + area.h * 0.2 }, 34, h, color, { life: 1.1, spread: 420 }),
  );
}

// ── Great ────────────────────────────────────────────────────────────────────────────────────────

/**
 * Everything holds its breath: light is drawn in from all around. Used before a ride comes down and before a card turns
 * over.
 */
export function gather(l: Stage, card: Box, color: Rgb, ms: number, much: number): void {
  const { h } = card;
  l.behind({
    shape: 'glow',
    x: card.x,
    y: card.y,
    w: h * 2.3,
    color,
    life: ms * 1.25,
    from: 0.6,
    tune: [0.2],
    rise: 0.7,
    fall: 0.8,
    alpha: 0.55 * much,
  });
  l.front(
    ...many(Math.round(26 * much), (i): Spec => {
      const angle = Math.random() * TURN;
      const far = h * some(0.95, 1.6);
      return {
        shape: 'spark',
        x: card.x + Math.cos(angle) * far,
        y: card.y + Math.sin(angle) * far,
        w: h * 0.05,
        h: Math.max(2, h * some(0.008, 0.016)),
        into: { x: card.x + Math.cos(angle) * card.w * 0.3, y: card.y + Math.sin(angle) * h * 0.3 },
        color: between(color, WHITE, 0.3),
        life: some(380, 640),
        delay: (i / 26 / much) * Math.max(0, ms - 420),
        streaks: true,
        rise: 0.4,
        fall: 0.8,
      };
    }),
  );
}
/** A card is held up for everybody to see: beams stand behind it for as long as it is there. `much` is up to 1. */
export function glory(l: Stage, card: Box, color: Rgb, ms: number, much: number): void {
  const { x, y, h } = card;
  l.behind(
    {
      shape: 'rays',
      x,
      y,
      w: h * (2.2 + 1.4 * much),
      color,
      life: ms,
      from: 0.55,
      tune: [0.05, 17, 2.2],
      rise: 0.3,
      fall: 0.78,
      alpha: 0.4 + 0.4 * much,
    },
    {
      shape: 'glow',
      x,
      y,
      w: h * (1.6 + 0.5 * much),
      color,
      life: ms,
      from: 0.6,
      tune: [0],
      rise: 0.5,
      fall: 0.78,
      alpha: 0.6,
    },
    ...motes({ x, y: y + h * 0.2, w: h * 1.5, h: h * 0.9 }, Math.round(26 * much), h * 0.5, color, {
      spread: ms * 0.7,
      life: 0.6,
    }),
  );
}
/**
 * The new vanguard comes down on its circle, and the circle answers. `h` is the height of a card on the field, and
 * `much` how great a moment it is, up to 1: the first ride only wakes the circle, the one to grade 3 shakes the table.
 */
export function ride(l: Stage, at: Point, h: number, color: Rgb, delay: number, much: number): void {
  const wide = 0.55 + 0.45 * much;
  l.behind(
    {
      shape: 'smoke',
      ...at,
      w: h * 4.4 * wide,
      h: h * 2.7 * wide,
      color: between(color, [0.1, 0.1, 0.12], 0.8),
      life: 900,
      delay,
      from: 0.4,
      alpha: 0.4 * much,
      rise: 0.1,
      fall: 0.15,
    },
    {
      shape: 'seal',
      ...at,
      w: h * 3.3 * wide,
      color,
      life: 1100 + 700 * much,
      delay: delay + 40,
      from: 0.6,
      tune: [0.18, 1.6, 1.1],
      rise: 0,
      fall: 0.4,
    },
    {
      shape: 'rays',
      ...at,
      w: h * 6.2 * wide,
      color,
      life: 420 + 360 * much,
      delay,
      from: 0.4,
      tune: [0.05, 19, 2.6],
      rise: 0.05,
      fall: 0.1,
      alpha: 0.3 + 0.45 * much,
    },
    { shape: 'wave', ...at, w: h * 6.8 * wide, color, life: 760, delay, tune: [0.1, 0.055, 1], rise: 0 },
    ...(much < 0.5
      ? []
      : [
          {
            shape: 'wave',
            ...at,
            w: h * 4.2 * wide,
            color,
            life: 600,
            delay: delay + 120,
            tune: [0.14, 0.04, 0.9],
            rise: 0,
            alpha: 0.7,
          } satisfies Spec,
        ]),
    ...many(Math.round(20 * much), (i): Spec => {
      const angle = (i / (20 * much)) * TURN + some(-0.1, 0.1);
      const tall = h * some(0.7, 1.9);
      return {
        shape: 'pillar',
        x: at.x + Math.cos(angle) * h * 0.8,
        y: at.y + Math.sin(angle) * h * 0.4 - tall * 0.42,
        w: h * some(0.08, 0.2),
        h: tall,
        color,
        life: some(420, 860),
        delay: delay + 40 + Math.random() * 200,
        vy: -h * some(0.3, 1.2),
        tune: [4, 3],
        rise: 0.15,
        fall: 0.2,
        alpha: 0.85,
      };
    }),
  );
  l.front(
    flash(at, h * 4.2 * wide, color, delay),
    ...sparks(at, Math.round(26 + 54 * much), h, color, {
      delay,
      speed: 0.8 + 0.4 * much,
      from: 0.4,
      life: 1.2,
    }),
    ...motes({ ...at, w: h * 2.4, h: h * 1.2 }, Math.round(28 * much), h, color, {
      delay: delay + 160,
      life: 1.2,
      spread: 400,
    }),
  );
}
/** White for an instant, and gone before the eye wants to see the card. */
const flash = (at: Point, w: number, color: Rgb, delay: number): Spec => ({
  shape: 'glow',
  ...at,
  w,
  color,
  life: 130,
  delay,
  from: 0.6,
  tune: [1],
  rise: 0.02,
  fall: 0.1,
});

/** A first vanguard shows its face: its circle is drawn for the first time, and light rises behind it. */
export function standUp(l: Stage, at: Point, h: number, color: Rgb, delay: number): void {
  l.behind(
    {
      shape: 'seal',
      ...at,
      w: h * 2.3,
      color,
      life: 1300,
      delay: delay - 60,
      from: 0.75,
      tune: [0.26, 1.5, 0.9],
      rise: 0,
      fall: 0.5,
    },
    {
      shape: 'wave',
      ...at,
      w: h * 4.4,
      color,
      life: 700,
      delay: delay + 230,
      tune: [0.14, 0.05, 1],
      rise: 0,
    },
    {
      shape: 'pillar',
      x: at.x,
      y: at.y - h * 0.7,
      w: h * 1.6,
      h: h * 2.7,
      color,
      life: 900,
      delay,
      tune: [2.2, 5],
      rise: 0.15,
      fall: 0.4,
    },
  );
  l.front(
    flash(at, h * 3, color, delay),
    ...sparks(at, 34, h, color, { delay: delay + 220, from: 0.4 }),
    ...motes({ ...at, w: h * 1.5, h: h * 0.9 }, 20, h, color, { delay, rise: 1.4 }),
  );
}

/**
 * The light breaks out as the face of a trigger appears, for each kind in a way of its own. `h` is the height of the
 * card.
 */
export function trigger(l: Stage, card: Box, kind: TriggerKind, color: Rgb, delay: number): void {
  const at = { x: card.x, y: card.y };
  const { h } = card;
  const t = (later: number): number => delay + later;
  l.behind(
    {
      shape: 'rays',
      ...at,
      w: h * 3.7,
      color,
      life: 1250,
      delay,
      from: 0.35,
      tune: [0.06, 12, 2.1],
      rise: 0.12,
      fall: 0.5,
    },
    // Bright at the edge of the card and gone two cards further on, so that it is light and not a coloured sheet.
    {
      shape: 'glow',
      ...at,
      w: h * 2.1,
      color,
      life: 1250,
      delay,
      from: 0.5,
      tune: [0.3],
      rise: 0.1,
      fall: 0.5,
      alpha: 0.75,
    },
    { shape: 'wave', ...at, w: h * 3.3, color, life: 640, delay, tune: [0.2, 0.06, 1], rise: 0 },
  );
  l.front(
    flash(at, h * 2.2, color, delay),
    ...sparks(at, 46, h * 0.5, color, { delay, speed: 1.2, from: 0.55 }),
  );
  switch (kind) {
    case 'critical':
      for (const [turn, later] of [
        [-0.72, 60],
        [-2.42, 170],
      ] as const)
        l.front({
          shape: 'slash',
          ...at,
          w: h * 1.75,
          h: h * 0.62,
          color,
          life: 460,
          delay: t(later),
          turn,
          tune: [0.5, 0.34, 0.24],
          rise: 0,
          fall: 0.45,
        });
      l.front({ shape: 'star', ...at, w: h * 1.9, color, life: 520, delay: t(190), spin: 0.25, rise: 0.08 });
      break;
    case 'draw':
      l.front(
        ...many(22, (i): Spec => {
          const angle = (i / 22) * TURN * 1.5;
          return {
            shape: 'spark',
            x: at.x + Math.cos(angle) * h * 1.05,
            y: at.y + Math.sin(angle) * h * 1.05,
            w: h * 0.07,
            h: h * 0.016,
            into: at,
            color: between(color, WHITE, 0.35),
            life: 520,
            delay: t(120 + i * 22),
            streaks: true,
            rise: 0.3,
            fall: 0.8,
          };
        }),
      );
      break;
    case 'front':
      for (const side of [-1, 1])
        l.front(
          ...many(
            3,
            (i): Spec => ({
              shape: 'slash',
              x: at.x + side * h * (0.55 + i * 0.42),
              y: at.y,
              w: h * 1.05,
              h: h * 0.4,
              color,
              life: 480,
              delay: t(90 + i * 80),
              turn: side > 0 ? Math.PI / 2 : -Math.PI / 2,
              vx: side * h * 0.9,
              tune: [0.7, 0.3, 0.2],
              rise: 0,
              fall: 0.3,
            }),
          ),
          ...sparks(at, 16, h * 0.55, color, {
            delay: t(90),
            cone: 0.35,
            towards: side > 0 ? 0 : Math.PI,
            speed: 1.5,
          }),
        );
      break;
    case 'heal':
      l.front(
        ...[0, 170, 340].map(
          (later): Spec => ({
            shape: 'wave',
            ...at,
            w: h * 2.5,
            color,
            life: 900,
            delay: t(120 + later),
            tune: [0.3, 0.05, 0.25],
            rise: 0.05,
            alpha: 0.55,
          }),
        ),
        ...motes({ ...at, y: at.y + h * 0.35, w: h * 1.5, h: h * 0.5 }, 44, h * 0.62, color, {
          delay: t(80),
          life: 1.1,
          rise: 1.3,
          spread: 520,
        }),
      );
      break;
    case 'over':
      over(l, card, delay);
  }
}
/** Once in a match, if at all: every colour there is, one after the other, and then gold. */
function over(l: Stage, { x, y, h }: Box, delay: number): void {
  const at = { x, y };
  l.behind(
    ...many(
      6,
      (i): Spec => ({
        shape: 'rays',
        ...at,
        w: h * (3.6 + i * 0.35),
        color: hue(i / 6),
        life: 1900,
        delay: delay + 160 + i * 130,
        from: 0.4,
        turn: i,
        tune: [0.12, 9 + i, 2.6],
        rise: 0.2,
        fall: 0.5,
        alpha: 0.7,
      }),
    ),
    {
      shape: 'seal',
      ...at,
      w: h * 2.7,
      color: hue(0.13),
      life: 2500,
      delay: delay + 260,
      from: 0.8,
      tune: [0.35, 1.8, 1.4],
      rise: 0,
      fall: 0.6,
    },
  );
  l.front(
    ...many(
      7,
      (i): Spec => ({
        shape: 'wave',
        ...at,
        w: h * (3 + i * 0.4),
        color: i === 6 ? hue(0.13) : hue(i / 6),
        life: 820,
        delay: delay + i * 140,
        tune: [0.12, 0.06, 0.9],
        rise: 0,
      }),
    ),
    ...many(90, (i): Spec => {
      const angle = Math.random() * TURN;
      const v = h * some(0.6, 3.4);
      return {
        shape: 'shard',
        x,
        y,
        w: h * some(0.03, 0.075),
        color: between(hue(Math.random()), WHITE, 0.25),
        life: some(1100, 2300),
        delay: delay + 300 + (i % 3) * 160,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - h * 0.5,
        drag: 0.82,
        pull: h * 1.5,
        turn: angle,
        spin: some(-5, 5),
        tune: [some(6, 22)],
        rise: 0.03,
        fall: 0.6,
      };
    }),
    ...many(
      9,
      (): Spec => ({
        shape: 'star',
        x: x + some(-0.7, 0.7) * h,
        y: y + some(-0.7, 0.7) * h,
        w: h * some(0.3, 0.8),
        color: WHITE,
        life: 520,
        delay: delay + 300 + Math.random() * 1300,
        spin: 0.5,
        rise: 0.4,
        fall: 0.5,
      }),
    ),
  );
}

/** The same vanguard again: columns of light rise behind the front row, first in the middle, then beside it. */
export function persona(
  l: Stage,
  row: readonly Point[],
  h: number,
  color: Rgb,
  [first, then]: [number, number],
): void {
  const [left, middle, right] = row as [Point, Point, Point];
  l.behind(
    {
      shape: 'seal',
      ...middle,
      w: h * 4.4,
      color,
      life: 1900,
      from: 0.7,
      tune: [0.24, 1.8, 1.4],
      rise: 0,
      fall: 0.5,
    },
    {
      shape: 'rays',
      ...middle,
      w: h * 6,
      color,
      life: 1400,
      delay: first,
      from: 0.4,
      tune: [0.05, 17, 2.4],
      rise: 0.15,
      fall: 0.4,
      alpha: 0.7,
    },
  );
  for (const [at, delay] of [
    [middle, first],
    [left, then],
    [right, then],
  ] as const) {
    l.behind(
      {
        shape: 'pillar',
        x: at.x,
        y: at.y - h * 1.1,
        w: h * (at === middle ? 2 : 1.5),
        h: h * 3.4,
        color,
        life: 1250,
        delay,
        tune: [2.4, 5],
        rise: 0.14,
        fall: 0.45,
      },
      { shape: 'wave', ...at, w: h * 2.7, color, life: 620, delay, tune: [0.2, 0.06, 0.8], rise: 0 },
    );
    l.front(
      ...sparks(at, 20, h, color, { delay, cone: 1.5, towards: -Math.PI / 2, speed: 0.9, from: 0.5 }),
      ...motes({ ...at, w: h * 1.1, h: h * 0.6 }, 12, h, color, { delay, rise: 1.8 }),
    );
  }
}

/** The blow that ends the match. It turns to gold for whoever has won, and to ashes for whoever has not. */
export function lastBlow(l: Stage, at: Point, h: number, color: Rgb, gold: Rgb | null): void {
  l.front(
    { shape: 'glow', ...at, w: h * 9, color: WHITE, life: 520, from: 0.4, tune: [1], rise: 0.03 },
    ...many(
      5,
      (i): Spec => ({
        shape: 'slash',
        ...at,
        w: h * some(3, 4.4),
        h: h * 1.5,
        color,
        life: 520,
        delay: i * 80,
        turn: some(0, TURN),
        tune: [0.5, 0.36, 0.2],
        rise: 0,
        fall: 0.45,
      }),
    ),
    ...[0, 180, 420].map(
      (delay, i): Spec => ({
        shape: 'wave',
        ...at,
        w: h * (6 + i * 2),
        color: i === 2 ? (gold ?? ASH) : color,
        life: 900,
        delay,
        tune: [0.06, 0.07, 1],
        rise: 0,
      }),
    ),
    ...(gold
      ? [
          {
            shape: 'rays',
            ...at,
            w: h * 9,
            color: gold,
            life: 1300,
            delay: 380,
            from: 0.3,
            tune: [0.06, 14, 2.3],
            rise: 0.15,
            fall: 0.4,
          } satisfies Spec,
        ]
      : []),
    ...sparks(at, 120, h, color, { speed: 1.5, life: 1.6 }),
    ...many(60, (): Spec => {
      const angle = Math.random() * TURN;
      const v = h * some(1.5, 7);
      return {
        shape: 'shard',
        ...at,
        w: h * some(0.06, 0.17),
        color: between(color, gold ? WHITE : ASH, Math.random() * (gold ? 0.5 : 0.9)),
        life: some(900, 1900),
        delay: some(0, 120),
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        drag: 0.86,
        pull: h * 2.4,
        turn: angle,
        spin: some(-6, 6),
        tune: [some(6, 20)],
        rise: 0.02,
        fall: 0.55,
      };
    }),
    ...motes({ ...at, w: h * 4, h: h * 3 }, gold ? 50 : 24, h, gold ?? ASH, {
      delay: 500,
      life: 1.6,
      spread: 900,
      rise: gold ? 1 : 0.4,
    }),
  );
}
/** Two sides meet in the middle of the screen, each in its own light. */
export function clash(
  l: Stage,
  at: Point,
  height: number,
  [far, near]: readonly [Rgb, Rgb],
  delay: number,
): void {
  const h = height * 0.16;
  l.front(
    { shape: 'glow', ...at, w: h * 6, color: WHITE, life: 260, delay, from: 0.3, tune: [1], rise: 0.04 },
    { shape: 'star', ...at, w: h * 7, h: h * 4, color: WHITE, life: 420, delay, turn: -0.064, rise: 0.05 },
    { shape: 'wave', ...at, w: h * 8, color: far, life: 760, delay, tune: [0.1, 0.05, 1], rise: 0 },
    {
      shape: 'wave',
      ...at,
      w: h * 6,
      color: near,
      life: 680,
      delay: delay + 70,
      tune: [0.1, 0.05, 1],
      rise: 0,
    },
    ...sparks(at, 70, h, far, { delay, cone: 2.4, towards: -Math.PI / 2, speed: 1.3, life: 1.2 }),
    ...sparks(at, 70, h, near, { delay, cone: 2.4, towards: Math.PI / 2, speed: 1.3, life: 1.2 }),
    // Along the edge where the two halves grind against each other.
    ...many(46, (i): Spec => {
      const x = (i / 45 - 0.5) * 2;
      const color = i % 2 ? far : near;
      return {
        shape: 'spark',
        x: at.x + x * height * 0.95,
        y: at.y - x * height * 0.95 * 0.064,
        w: h * 0.1,
        h: 3,
        color: between(color, WHITE, 0.4),
        life: some(260, 620),
        delay: delay + Math.abs(x) * 190,
        vx: some(-1, 1) * h * 2,
        vy: some(-1, 1) * h * 3,
        drag: 0.9,
        streaks: true,
        rise: 0.05,
      };
    }),
  );
}

/** The end of a match. Gold for whoever has won, ashes for whoever has not. */
export function applause(
  l: Stage,
  {
    width,
    height,
    card,
    won,
    gold,
  }: { width: number; height: number; card: Point & { h: number }; won: boolean; gold: Rgb },
): void {
  const { x, y, h } = card;
  if (won)
    l.behind(
      ...[0, 2600, 5200].map(
        (delay, i): Spec => ({
          shape: 'rays',
          x,
          y,
          w: h * 3.4,
          color: gold,
          life: 3900,
          delay: delay + 260,
          turn: i,
          from: 0.7,
          tune: [0.09, 15 + i * 2, 2.2],
          rise: 0.35,
          fall: 0.6,
          alpha: 0.5,
        }),
      ),
      { shape: 'wave', x, y, w: h * 4, color: gold, life: 900, delay: 300, tune: [0.16, 0.05, 1], rise: 0 },
      ...sparks({ x, y }, 70, h * 0.32, gold, { delay: 300, speed: 1.5, from: 1.2, life: 1.5 }),
    );
  let owed = 0;
  l.during(won ? 6500 : 5000, (part, passed) => {
    owed += (passed / 1000) * (won ? 62 : 9) * (1 - part * 0.6) * Math.min(1.6, width / 900);
    for (; owed > 1; owed--)
      l.front({
        shape: 'shard',
        x: some(0, width),
        y: -14,
        w: won ? some(8, 17) : some(4, 9),
        color: won ? between(gold, WHITE, Math.random() * 0.55) : [0.34, 0.36, 0.42],
        life: some(3000, 5200),
        vx: some(-26, 26),
        vy: height * (won ? some(0.12, 0.26) : some(0.05, 0.12)),
        pull: height * 0.015,
        turn: some(0, TURN),
        spin: some(-9, 9),
        tune: [some(18, 46)],
        rise: 0.02,
        fall: 0.6,
        alpha: won ? 0.9 : 0.7,
      });
  });
}
