/**
 * Where every card is. One pure function turns what a player sees, the size of the window and a little interface state
 * into a place for each card in sight, and a rectangle for every zone.
 */
import { findCard } from '#cards/pool.ts';
import type { CardView, Circle, PlayerView, Side, Spot, Zone } from '#engine';
import { isMusic } from '#engine/types.ts';
import { RATIO } from '../../cards/art.ts';
import { beneath, isPlayed } from './board.ts';
import {
  even,
  type Frame,
  frameFor,
  hasAllZones,
  hasNames,
  heightOf,
  type Pose,
  type Rect,
  type Size,
} from './frame.ts';
import { fan, handOrder } from './hand.ts';
import { CIRCLES, type CirclePlace, COUNTERS, placesOn, SEATS } from './places.ts';

/** What a card is doing where it lies, which decides how much is drawn on it. */
export type Role =
  'unit' | 'above' | 'guard' | 'hand' | 'foeHand' | 'pile' | 'stage' | 'slot' | 'feature' | 'hidden';

export interface Place extends Pose {
  uid: number;
  /** Printed card, if you may know it. */
  def: string | null;
  /** Face up. */
  up: boolean;
  z: number;
  role: Role;
  /** It lies underneath a unit. */
  beneath?: true;
}

/** The interface's own wishes. Everything about the match itself comes from the view. */
export interface Staging {
  /** Cards laid out large in the middle for a decision. */
  stage: number[];
  /** The card a decision is about: a revealed trigger, or a unit looking for a circle. */
  slot: number | null;
  /** Cards about to guard; they already lie on the guardian circle. */
  guards: number[];
  /** Hand cards that can be used now stand a little higher, chosen ones higher still. */
  lifted: number[];
  raised: number[];
  /** Cards shown in the middle for a moment, known here even if the view hides them. */
  feature: { uid: number; def: string }[];
  /** They concern one player and are shown on that half, a little smaller: damage that is being taken. */
  featureSide: Side | null;
  /** Kept face down although the view knows it: a check about to be turned over. */
  concealed: number | null;
  /** Held above a circle, about to come down on it. */
  above: { uid: number; side: Side; circle: Circle } | null;
  /** Units that stand in front of the light that falls on them. */
  forward: readonly number[];
  /** The hand moves away to make room for a sheet, if the screen is small. */
  tucked: boolean;
  /** The controls need more room than usual. Only matters in portrait. */
  tall: boolean;
}

export const AT_REST: Staging = {
  stage: [],
  slot: null,
  guards: [],
  lifted: [],
  raised: [],
  feature: [],
  featureSide: null,
  concealed: null,
  above: null,
  forward: [],
  tucked: false,
  tall: false,
};

/** A list of cards takes the place of the hand there. Elsewhere one sees both, because one depends on the other. */
export const hidesHand = (frame: Frame, { tucked }: Staging): boolean =>
  tucked && (frame.portrait || !hasNames(frame));

export interface Layout {
  frame: Frame;
  cards: Place[];
  /** Your hand from left to right. */
  hand: number[];
  circles: CirclePlace[];
  zones: Record<Side, Partial<Record<Zone, Rect>>>;
  /** One place for every damage a player can take; the last one ends the match. */
  damageSlots: Record<Side, Pose[]>;
  /** Where a card in this spot lies, for cards that come from or go to somewhere hidden. */
  at(spot: Spot): Pose;
}
/** Where this card is, unless it is out of sight. */
export const placeOf = ({ cards }: Layout, uid: number | null | undefined): Place | undefined =>
  cards.find((place) => place.uid === uid);

const WORTH_A_ROW = 1.2;
/** The fewest rows for `n` cards inside an area, unless another one makes the cards a good deal larger. */
export function grid(n: number, area: Rect, gap: number, largest: number): Omit<Pose, 'r'>[] {
  if (n === 0) return [];
  let best = { w: 0, perRow: n };
  for (let perRow = n; perRow >= 1; perRow--) {
    const lines = Math.ceil(n / perRow);
    const w = Math.min(
      (area.w - gap * (perRow - 1)) / perRow,
      (area.h - gap * (lines - 1)) / lines / RATIO,
      largest,
    );
    if (w > best.w * WORTH_A_ROW) best = { w, perRow };
  }
  const w = Math.max(2, Math.floor(best.w / 2) * 2);
  const h = heightOf(w);
  const lines = Math.ceil(n / best.perRow);
  const top = area.y + (area.h - lines * h - (lines - 1) * gap) / 2;
  return Array.from({ length: n }, (_, i) => {
    const line = Math.floor(i / best.perRow);
    const inLine = Math.min(best.perRow, n - line * best.perRow);
    const start = area.x + (area.w - inLine * w - (inLine - 1) * gap) / 2;
    return {
      x: Math.round(start + (i % best.perRow) * (w + gap) + w / 2),
      y: Math.round(top + line * (h + gap) + h / 2),
      w,
    };
  });
}

/** Whether a card on a circle lies on its side: a unit at rest, or Music (17.4.2.1). */
export function liesDown(card: CardView | undefined): boolean {
  const def = findCard(card?.def ?? '');
  return card?.rest === true || (def !== undefined && isMusic(def));
}

export function layout(view: PlayerView, size: Size, staging: Staging = AT_REST): Layout {
  const frame = frameFor(size, staging.tall);
  const { cx, cy, col, front, w, h, pileW } = frame;
  const wide = hasAllZones(frame);
  const { you } = view;
  const places = placesOn(view, size, frame);
  const { circles, zones, damageSlots, at } = places;
  const { circlePose, damage, pile, foeHand, facing, outward, slot, guardW } = places;

  const hand = handOrder(view);
  const placed = new Map<number, Place>();
  const put = (uid: number, pose: Pose, z: number, role: Role, change: Partial<Place> = {}): void => {
    if (placed.has(uid)) return;
    const card = view.cards[uid];
    const known = card?.def !== undefined;
    placed.set(uid, {
      uid,
      def: card?.def ?? null,
      up: known && (card?.up ?? true) && uid !== staging.concealed,
      // Named one by one, because the pose may be another card's place.
      x: Math.round(pose.x),
      y: Math.round(pose.y),
      w: pose.w,
      r: pose.r,
      z,
      role,
      ...change,
    });
  };

  // The middle of the table comes first: a card shown there is not drawn in its zone as well.
  const { feature, featureSide } = staging;
  if (feature.length) {
    const near = featureSide !== null;
    const largest = near ? h * 1.6 : feature.length === 1 ? Math.min(h * 2.5, frame.height * 0.46) : h * 1.9;
    const middle = near ? cy + front * outward(featureSide) : cy;
    const area = { x: frame.stage.x, y: middle - largest / 2 - 20, w: frame.stage.w, h: largest + 40 };
    const poses = grid(feature.length, area, 10, largest / RATIO);
    feature.forEach(({ uid, def }, i) => {
      put(uid, { ...poses[i]!, r: 0 }, 1200 + i, 'feature', { def, up: uid !== staging.concealed });
    });
  }
  if (staging.above) {
    const { uid, side, circle } = staging.above;
    const pose = circlePose(side, circle);
    put(uid, { x: pose.x, y: pose.y - 0.18 * h, w: even(w * 1.08), r: pose.r - 3 }, 965, 'above');
  }
  if (staging.stage.length) {
    const single = staging.stage.length === 1;
    const largest = (single ? Math.min(h * 2.2, frame.height * 0.37) : h * 1.75) / RATIO;
    // A single card is held above your vanguard, where it is about to go. An opening hand gets all the room.
    const above = { ...frame.stage, h: Math.max(largest * RATIO, cy + frame.band / 2 - frame.stage.y) };
    const poses = grid(staging.stage.length, single ? above : frame.stage, frame.portrait ? 8 : 16, largest);
    staging.stage.forEach((uid, i) => {
      put(uid, { ...poses[i]!, r: 0 }, 430 + i, 'stage', { up: true });
    });
  }
  if (staging.slot !== null && view.cards[staging.slot]) put(staging.slot, slot, 428, 'slot', { up: true });

  const guardians = [
    ...view.sides[view.you === 0 ? 1 : 0].gc,
    ...view.sides[you].gc,
    ...staging.guards.filter((uid) => view.cards[uid]?.zone !== 'gc'),
  ];
  const guardStep =
    guardians.length < 2
      ? 0
      : Math.min(guardW * 1.06, (3 * col - guardW - (frame.portrait ? 0 : 0.2 * h)) / (guardians.length - 1));
  guardians.forEach((uid, i) => {
    const x = cx + (i - (guardians.length - 1) / 2) * guardStep;
    const side = view.cards[uid]?.side ?? you;
    put(uid, { x, y: cy, w: guardW, r: facing(side) }, 330 + i, 'guard');
  });

  for (const side of [0, 1] as const) {
    const s = view.sides[side];
    const mine = side === you;

    for (const circle of CIRCLES) {
      const uid = s.circles[circle];
      if (uid === null) continue;
      const card = view.cards[uid];
      const pose = circlePose(side, circle);
      if (liesDown(card)) {
        pose.r += 90;
        pose.w = frame.restW;
      }
      const front = staging.forward.includes(uid);
      put(uid, pose, front ? 1200 : 100 + (SEATS[circle].front === mine ? 0 : 10), 'unit');
      // A G unit lies on its heart just as an overDress lies on its originalDress, a vanguard on what is with it, and a
      // rear-guard on its gauges.
      const below = [...(circle === 'V' ? [...s.beside, ...s.heart] : []), ...beneath(view, uid)];
      below.forEach((lower, i) => {
        const offset = 0.085 * h * (i + 1) * outward(side);
        const lift = card?.rest ? 0 : -offset;
        const aside = card?.rest ? offset : 0;
        const lies = { ...pose, x: pose.x + aside, y: pose.y + lift };
        put(lower, lies, 95 - i, i < 3 ? 'pile' : 'hidden', { beneath: true });
      });
    }

    // The soul lies under the vanguard, its edges peeking out.
    const v = placed.get(s.circles.V ?? -1);
    const under = v && v.role === 'unit' ? v : circlePose(side, 'V');
    s.soul.toReversed().forEach((uid, i) => {
      const k = Math.min(i, 2) + 1;
      const step = 0.032 * h * k * outward(side);
      put(
        uid,
        { x: under.x + step, y: under.y + step, w: under.w, r: under.r },
        80 - k,
        i < 3 ? 'pile' : 'hidden',
        { beneath: true },
      );
    });
    for (const uid of s.gauge) put(uid, under, 70, 'hidden');
    // A card being played lies beside the table; a vanguard being ridden over waits under the new one.
    for (const uid of s.trigger) put(uid, slot, 426, 'slot');
    for (const uid of s.play)
      if (isPlayed(view, uid)) put(uid, slot, 426, 'slot');
      else put(uid, under, 70, 'pile');

    s.damage.forEach((uid, i) => {
      put(uid, damage(side, i, s.damage.length), 20 + i, 'pile');
    });
    const heap = (zone: 'drop' | 'bind' | 'removed' | 'crest', visible: number): void => {
      const base = pile(side, zone);
      const counter = !wide && COUNTERS.includes(zone);
      s[zone].toReversed().forEach((uid, i) => {
        put(
          uid,
          base,
          30 - Math.min(i, 9),
          i < visible && !counter && zone !== 'removed' ? 'pile' : 'hidden',
        );
      });
    };
    heap('drop', 2);
    heap('bind', 2);
    heap('crest', 1);
    heap('removed', 0);
    // Orders in play matter to both players, so a few of them stay in sight.
    const orders = pile(side, 'order');
    s.order.toReversed().forEach((uid, i) => {
      const step = i < 3 ? i * pileW * 0.2 * (mine ? -1 : 1) : 0;
      const r = orders.r + (view.cards[uid]?.rest ? 90 : 0);
      put(uid, { ...orders, x: orders.x + step, r }, 30 - i, wide && i < 3 ? 'pile' : 'hidden');
      for (const below of view.cards[uid]?.buddySoul ?? []) put(below, orders, 20, 'hidden');
    });
    // What lies face up is on top, for both to see.
    const isUp = (uid: number): number => Number(view.cards[uid]?.up ?? false);
    const gUnits = s.gzone.toSorted((a, b) => isUp(b) - isUp(a));
    gUnits.forEach((uid, i) => {
      const base = pile(side, 'gzone');
      const lies = { ...base, x: base.x + Math.min(i, 2), y: base.y - Math.min(i, 2) * 1.5 };
      put(uid, lies, 30 - Math.min(i, 9), i < 3 && !s.ride.length ? 'pile' : 'hidden');
    });
    const inRide = s.ride.toSorted((a, b) => isUp(a) - isUp(b));
    inRide.forEach((uid, i) => {
      const base = pile(side, 'ride');
      put(uid, { ...base, x: base.x + i, y: base.y - i * 1.5 }, 30 + i, 'pile');
    });

    const inHand = (mine ? hand : s.hand).filter((uid) => !placed.has(uid));
    if (mine) {
      const poses = fan(
        inHand.map((uid) => ({
          uid,
          lifted: staging.lifted.includes(uid),
          raised: staging.raised.includes(uid),
        })),
        frame,
        hidesHand(frame, staging),
      );
      inHand.forEach((uid, i) => {
        const { z, ...pose } = poses[i]!;
        put(uid, pose, z, 'hand', { up: true });
      });
    } else
      inHand.forEach((uid, i) => {
        const inBar = frame.portrait ? 860 : 40;
        put(uid, foeHand(i, inHand.length), inBar + i, 'foeHand', { up: view.cards[uid]?.def !== undefined });
      });
  }

  return {
    frame,
    cards: [...placed.values()].sort((a, b) => a.uid - b.uid),
    hand: hand.filter((uid) => placed.get(uid)?.role === 'hand'),
    circles,
    zones,
    damageSlots,
    at,
  };
}
