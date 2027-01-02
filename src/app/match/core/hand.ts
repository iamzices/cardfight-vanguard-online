/** Your hand: in which order it is held, how it is fanned out, and how it makes way for the card you look at. */
import { findCard } from '#cards/pool.ts';
import type { PlayerView } from '#engine';
import { clamp, even, type Frame, HAND_LIFT, heightOf, type Pose, type Rect } from './frame.ts';
import type { Layout, Place } from './layout.ts';

/** Left edges are what matters in a fan: each card shows at least this much of itself. */
export function fanSpacing(n: number, area: Rect, w: number): number {
  return n < 2 ? 0 : Math.min(w * 1.02, (area.w - w) / (n - 1));
}
const fanCentre = (n: number, area: Rect, w: number, wished: number): number => {
  const half = (fanSpacing(n, area, w) * (n - 1) + w) / 2;
  return clamp(wished, area.x + half, Math.max(area.x + half, area.x + area.w - half));
};
/** Which card of the fan is under a point, judged by the fan at rest so that growing cards never flicker. */
export function fanIndexAt(x: number, n: number, frame: Frame): number {
  const spacing = fanSpacing(n, frame.hand, frame.handW);
  const start = fanCentre(n, frame.hand, frame.handW, frame.cx) - (spacing * (n - 1)) / 2 - frame.handW / 2;
  if (n < 2 || spacing <= 0) return 0;
  return clamp(Math.floor((x - start) / spacing), 0, n - 1);
}

/**
 * Your hand is kept in order: units by grade, then orders, then triggers, with copies side by side. It makes
 * twelve cards as easy to read as five.
 */
export function handOrder(view: PlayerView): number[] {
  const { hand } = view.sides[view.you];
  const rank = (uid: number): [number, string] => {
    const def = findCard(view.cards[uid]?.def ?? '');
    if (!def) return [99, ''];
    return [def.trigger ? 20 : def.kind === 'order' ? 10 : def.grade, `${def.trigger ?? ''}${def.name}`];
  };
  return hand
    .map((uid) => ({ uid, rank: rank(uid) }))
    .sort((a, b) => a.rank[0] - b.rank[0] || a.rank[1].localeCompare(b.rank[1]) || a.uid - b.uid)
    .map(({ uid }) => uid);
}

interface HandCard {
  uid: number;
  lifted: boolean;
  raised: boolean;
}

export function fan(cards: HandCard[], frame: Frame, tucked: boolean): (Pose & { z: number })[] {
  const { hand, handW: w, cx, portrait: isPortrait } = frame;
  const n = cards.length;
  const h = heightOf(w);
  const spacing = fanSpacing(n, hand, w);
  const centre = fanCentre(n, hand, w, cx);
  const middle = (n - 1) / 2;
  const turn = Math.min(isPortrait ? 1.2 : 1.6, 12 / Math.max(1, n - 1));
  const base = Math.max(
    hand.y + h * HAND_LIFT + h / 2,
    Math.min(hand.y + hand.h - h * 0.42, hand.y + h * 0.62),
  );
  return cards.map((card, i) => {
    const off = i - middle;
    const sag = middle > 0 ? (off / middle) ** 2 * h * 0.035 * Math.min(1, n / 7) : 0;
    const x = centre + off * spacing;
    const y = tucked
      ? frame.height + h * 0.6
      : base + sag + (card.raised ? -0.24 * h : card.lifted ? -0.07 * h : 0);
    return { x: Math.round(x), y: Math.round(y), w, r: Math.round(off * turn * 10) / 10, z: 400 + i };
  });
}

/**
 * The same table while you look at a card in your hand: it grows, and its neighbours step aside. Every other card keeps
 * its very place, so that following a finger along the hand costs next to nothing.
 */
export function lookAt(table: Layout, uid: number): Layout {
  const { frame, hand } = table;
  const at = hand.indexOf(uid);
  if (at < 0) return table;
  const { handW: w, portrait: isPortrait } = frame;
  const [big, h] = [even(w * (isPortrait ? 1.7 : 1.5)), heightOf(w)];
  /** Just enough to show the card's whole width. */
  const push = Math.max(0, big / 2 + w / 2 - fanSpacing(hand.length, frame.hand, w)) * 0.55;
  const grown = (place: Place): Place => ({
    ...place,
    x: Math.round(clamp(place.x, big / 2 + 4, frame.width - big / 2 - 4)),
    // On a phone the card has to rise above the finger that is on it.
    y: Math.round(
      isPortrait
        ? frame.hand.y - heightOf(big) / 2 + h * 0.3
        : Math.min(place.y - h * 0.2, frame.height - heightOf(big) / 2 - 6),
    ),
    w: big,
    r: 0,
    z: 1100,
  });
  const cards = table.cards.map((place) => {
    const off = hand.indexOf(place.uid) - at;
    if (place.role !== 'hand' || Math.abs(off) > 3) return place;
    // The nearest make the most room.
    const share = 1 - (Math.abs(off) - 1) / 3;
    return off === 0 ? grown(place) : { ...place, x: Math.round(place.x + Math.sign(off) * push * share) };
  });
  return { ...table, cards };
}
