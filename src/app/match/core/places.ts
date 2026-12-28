/** Where the circles and zones of both players lie, whatever is in them. */
import type { Circle, PlayerView, Side, Spot, Zone } from '#engine';
import { RATIO } from '../../cards/art.ts';
import {
  clamp,
  even,
  type Frame,
  hasAllZones,
  heightOf,
  type Pose,
  type Rect,
  type Size,
  TOP_BAR,
} from './frame.ts';

export interface CirclePlace {
  side: Side;
  circle: Circle;
  x: number;
  y: number;
  /** Diameter. */
  d: number;
}

/** Offsets from the middle of the table on your own side: columns, and which row. */
export const SEATS: Record<Circle, { column: -1 | 0 | 1; front: boolean }> = {
  FL: { column: -1, front: true },
  V: { column: 0, front: true },
  FR: { column: 1, front: true },
  BL: { column: -1, front: false },
  BC: { column: 0, front: false },
  BR: { column: 1, front: false },
};
export const CIRCLES = Object.keys(SEATS) as Circle[];

/** Where the piles lie, as seen from their owner: which column of piles, and how far down the two rows. */
type Seat = { left: boolean; column: 0 | 1; at: number };
const WIDE: Partial<Record<Zone, Seat>> = {
  deck: { left: false, column: 0, at: 0 },
  drop: { left: false, column: 0, at: 1 },
  ride: { left: false, column: 1, at: 0 },
  bind: { left: false, column: 1, at: 1 },
  crest: { left: true, column: 1, at: 0 },
  order: { left: true, column: 1, at: 1 },
};
const NARROW: Partial<Record<Zone, Seat>> = {
  ride: { left: false, column: 0, at: 0 },
  deck: { left: false, column: 0, at: 0.5 },
  drop: { left: false, column: 0, at: 1 },
};
/** Zones shown as small counters in the bars when there is no room for them on the table. */
export const COUNTERS: Zone[] = ['crest', 'order', 'bind'];
const COUNTER_W = 40;

/** Works out every place there is on a table of this size. The view only says who sits where and how much there is. */
export function placesOn(view: PlayerView, size: Size, frame: Frame) {
  const { cx, cy, col, front, back, w, h, pileW } = frame;
  const { you } = view;
  const wide = hasAllZones(frame);
  const pileH = heightOf(pileW);
  /** Turns an offset on one's own side of the table into a point; the opponent sits opposite. */
  const seat = (side: Side, dx: number, dy: number): { x: number; y: number } =>
    side === you ? { x: cx + dx, y: cy + dy } : { x: cx - dx, y: cy - dy };

  /** The opponent's cards face the opponent, so from here they lie upside down. */
  const facing = (side: Side): number => (side === you ? 0 : 180);
  const outward = (side: Side): number => (side === you ? 1 : -1);
  const circlePose = (side: Side, circle: Circle): Pose => {
    const { column, front: isFront } = SEATS[circle];
    return { ...seat(side, column * col, isFront ? front : back), w, r: facing(side) };
  };

  const zones: Record<Side, Partial<Record<Zone, Rect>>> = { 0: {}, 1: {} };
  const rowTop = front - h / 2;
  const rowBottom = back + h / 2;
  for (const side of [0, 1] as const) {
    const box = (x: number, y: number, bw: number, bh: number): Rect => ({
      x: Math.round(x - bw / 2),
      y: Math.round(y - bh / 2),
      w: bw,
      h: bh,
    });
    for (const [zone, s] of Object.entries(wide ? WIDE : NARROW) as [Zone, Seat][]) {
      const dx = (s.left ? -1 : 1) * frame.piles[s.column]!;
      const dy = wide
        ? s.at === 0
          ? front
          : back
        : rowTop + pileH / 2 + s.at * (rowBottom - rowTop - pileH);
      const { x, y } = seat(side, dx, dy);
      zones[side][zone] = box(x, y, pileW, pileH);
    }
    const strip = seat(side, -frame.piles[0]!, (rowTop + rowBottom) / 2);
    zones[side].damage = box(strip.x, strip.y, pileW, rowBottom - rowTop);
    if (!wide) {
      const mine = side === you;
      const present = COUNTERS.filter(
        (zone) => zone === 'crest' || view.sides[side][zone as 'order'].length > 0,
      );
      // Beside the name: yours above your hand, the opponent's in the top bar.
      const left = mine ? frame.dock.x + 112 : frame.foeHand.x + frame.foeHand.w + 32;
      const y = mine ? frame.dock.y + frame.dock.h - 30 : frame.plates.foe.y + TOP_BAR / 2;
      for (const zone of COUNTERS) {
        const i = Math.max(0, present.indexOf(zone));
        zones[side][zone] = box(left + (i + 0.5) * COUNTER_W, y, COUNTER_W - 4, 26);
      }
    }
    // The ride deck has been used up by the time that anybody can stride.
    zones[side].gzone = zones[side].ride;
    zones[side].hand = side === you ? frame.hand : frame.foeHand;
    const v = circlePose(side, 'V');
    // Both are read off at an edge of the vanguard.
    zones[side].soul = zones[side].gauge = box(v.x, v.y, w, h);
  }

  const slot: Pose = {
    x: frame.portrait && !wide ? size.width - w / 2 - 6 - (size.inset?.right ?? 0) : cx + frame.piles[0]!,
    y: cy,
    w: even(w * (frame.portrait ? 0.94 : 0.98)),
    r: 0,
  };
  const guardW = even(clamp((frame.band * 1.06) / RATIO, w * 0.64, w * 0.92));

  const pile = (side: Side, zone: Zone): Pose => {
    const rect = zones[side][zone === 'removed' ? 'drop' : zone];
    if (!rect) return { x: cx, y: cy, w: pileW, r: 0 };
    const small = !wide && COUNTERS.includes(zone);
    return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2, w: small ? 14 : pileW, r: facing(side) };
  };
  /** The damage zone is one long strip, wide enough for the card that ends the match. */
  const damage = (side: Side, i: number, n: number): Pose => {
    const rect = zones[side].damage!;
    const steps = Math.max(view.sides[side].loseAt, n) - 1;
    const step = Math.min((rect.h - pileH) / steps, pileH * 0.5);
    // Each card leaves the head of the one before it visible, seen from its owner's side.
    const first = side === you ? rect.y + pileH / 2 : rect.y + rect.h - pileH / 2;
    return {
      x: rect.x + pileW / 2,
      y: Math.round(first + i * step * outward(side)),
      w: pileW,
      r: facing(side),
    };
  };
  const damageSlots = (side: Side): Pose[] =>
    Array.from({ length: view.sides[side].loseAt }, (_, i) =>
      damage(side, i, view.sides[side].damage.length),
    );
  const foeHand = (i: number, n: number): Pose => {
    const { foeHand: area, foeHandW } = frame;
    const spacing = n < 2 ? 0 : Math.min(foeHandW * 0.62, (area.w - foeHandW) / (n - 1));
    const inBar = frame.portrait;
    const x = inBar ? area.x + foeHandW / 2 + i * spacing : cx + (i - (n - 1) / 2) * spacing;
    const y = inBar ? area.y + area.h / 2 : area.y + area.h - heightOf(foeHandW) / 2;
    return { x: Math.round(x), y: Math.round(y), w: foeHandW, r: 180 };
  };

  const at = (spot: Spot): Pose => {
    const { zone, side, circle } = spot;
    if (zone === 'circle' && circle) return circlePose(side, circle);
    if (zone === 'soul' || zone === 'gauge' || zone === 'under' || zone === 'heart' || zone === 'beside')
      return circlePose(side, circle ?? 'V');
    if (zone === 'hand')
      return side === you
        ? { x: frame.cx, y: frame.hand.y + frame.hand.h / 2, w: frame.handW, r: 0 }
        : foeHand(view.sides[side].hand.length, view.sides[side].hand.length + 1);
    if (zone === 'gc') return { x: cx, y: cy, w: guardW, r: facing(side) };
    if (zone === 'trigger' || zone === 'play') return slot;
    if (zone === 'damage') {
      const n = view.sides[side].damage.length;
      return damage(side, Math.max(0, n - 1), n);
    }
    return pile(side, zone);
  };

  const circles = ([0, 1] as const).flatMap((side): CirclePlace[] =>
    CIRCLES.map((circle) => {
      const { x, y } = circlePose(side, circle);
      // Rings may touch but not cross, except that the vanguard's is a little larger than the others.
      const d = Math.round(Math.min(h * 1.06, col) * (circle === 'V' ? 1.06 : 1));
      return { side, circle, x, y, d };
    }),
  );

  return {
    circles,
    zones,
    damageSlots: { 0: damageSlots(0), 1: damageSlots(1) },
    at,
    circlePose,
    damage,
    pile,
    foeHand,
    facing,
    outward,
    slot,
    guardW,
  };
}
