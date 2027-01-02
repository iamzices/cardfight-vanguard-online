import { describe, expect, test } from 'vitest';
import { heightOf, type Rect, type Size } from '#app/match/core/frame.ts';
import { fanIndexAt, lookAt } from '#app/match/core/hand.ts';
import { AT_REST, grid, type Layout, layout, type Place, type Staging } from '#app/match/core/layout.ts';
import type { PlayerView } from '#engine';
import { type Setup, scenario } from '../../support/scenario.ts';

const WINDOWS: Record<string, Size & { portrait: boolean }> = {
  'small phone': { width: 360, height: 640, portrait: true },
  phone: { width: 390, height: 844, portrait: true },
  'phone with a notch': {
    width: 390,
    height: 844,
    inset: { top: 47, right: 0, bottom: 34, left: 0 },
    portrait: true,
  },
  'tablet upright': { width: 768, height: 1024, portrait: true },
  'phone on its side': { width: 844, height: 390, portrait: false },
  'small phone on its side': { width: 640, height: 360, portrait: false },
  tablet: { width: 1024, height: 768, portrait: false },
  laptop: { width: 1440, height: 900, portrait: false },
  ultrawide: { width: 2560, height: 1080, portrait: false },
  'square window': { width: 900, height: 900, portrait: true },
};

const UNITS = { V: 'BLANK/3', FL: 'BLANK/2', FR: 'BLANK/2', BL: 'BLANK/1', BC: 'BLANK/1', BR: 'BLANK/1' };
const EVERYWHERE = ['V', 'FL', 'FR', 'BL', 'BC', 'BR'] as const;
const view = (setup: Setup = {}): PlayerView => scenario(setup).match.view(0);
const full = (rested: boolean): Setup => ({
  me: { ...UNITS, ...(rested && { rested: [...EVERYWHERE] }), hand: 6, damage: 4, soul: 5, drop: 7, bind: 2 },
  opp: { ...UNITS, ...(rested && { rested: [...EVERYWHERE] }), hand: 5, damage: 3, soul: 4, drop: 6 },
});

/** The area a card covers on screen, lying or standing. The slight tilt of a fan is not counted. */
function area({ x, y, w, r }: Place): Rect {
  const h = heightOf(w);
  const [bw, bh] = Math.round(r / 90) % 2 === 0 ? [w, h] : [h, w];
  return { x: x - bw / 2, y: y - bh / 2, w: bw, h: bh };
}
/** How far two areas reach into each other, in pixels. */
const overlap = (a: Rect, b: Rect): number =>
  Math.min(
    Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x),
    Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y),
  );
const units = (l: Layout): Place[] => l.cards.filter((c) => c.role === 'unit');
const hand = (l: Layout): Place[] => l.hand.map((uid) => l.cards.find((c) => c.uid === uid)!);
const staged = (change: Partial<Staging>): Staging => ({ ...AT_REST, ...change });

describe.each(Object.entries(WINDOWS))('on a %s', (_, window) => {
  test('chooses the right arrangement', () => {
    expect(layout(view(), window).frame.portrait).toBe(window.portrait);
  });

  test.each([false, true])('keeps units apart (rested: %s)', (rested) => {
    const places = units(layout(view(full(rested)), window));
    expect(places).toHaveLength(12);
    places.forEach((a, i) => {
      for (const b of places.slice(i + 1)) expect(overlap(area(a), area(b))).toBeLessThanOrEqual(0);
    });
  });

  test('keeps every unit, pile and hand card on screen', () => {
    const l = layout(view(full(true)), window);
    const { inset = { top: 0, right: 0, bottom: 0, left: 0 } } = window;
    for (const place of l.cards) {
      if (!['unit', 'pile', 'hand'].includes(place.role)) continue;
      const box = area(place);
      expect(box.x).toBeGreaterThanOrEqual(inset.left - 6);
      expect(box.x + box.w).toBeLessThanOrEqual(window.width - inset.right + 6);
      expect(box.y).toBeGreaterThanOrEqual(inset.top - 2);
      // A hand card may hide its lowest edge on very low screens, but never its number (at 78 % of its height).
      const hidden = place.role === 'hand' ? 0.12 : 0;
      expect(box.y + box.h).toBeLessThanOrEqual(window.height - inset.bottom + box.h * hidden);
    }
  });

  test('keeps the controls clear of units and hand', () => {
    const l = layout(view(full(true)), window);
    const { dock } = l.frame;
    // In a corner they grow upwards from the bottom, so only their column matters.
    for (const place of [...units(l), ...hand(l)]) expect(overlap(area(place), dock)).toBeLessThanOrEqual(1);
  });

  test('keeps piles clear of units', () => {
    const l = layout(view(full(true)), window);
    const piles = l.cards.filter((c) => c.role === 'pile' && !['soul'].includes(zoneOf(l, c)));
    for (const pile of piles)
      for (const unit of units(l)) expect(overlap(area(pile), area(unit))).toBeLessThanOrEqual(1);
  });

  test('keeps names, lasting effects and the reader clear of the table and of each other', () => {
    const l = layout(view(full(true)), window);
    const { plates, lasting, reader } = l.frame;
    const beside = [plates.foe, plates.mine, lasting?.foe, lasting?.mine, reader].filter((rect) => !!rect);
    beside.forEach((a, i) => {
      for (const b of beside.slice(i + 1)) expect(overlap(a, b)).toBeLessThanOrEqual(0);
      for (const card of units(l)) expect(overlap(a, area(card))).toBeLessThanOrEqual(1);
    });
    // On a phone your name stands in the bar over your hand.
    if (!l.frame.portrait)
      for (const card of hand(l)) expect(overlap(plates.mine, area(card))).toBeLessThanOrEqual(1);
    if (reader) expect(reader.h).toBeGreaterThan(150);
  });

  test('seats the opponent opposite: their front left faces your front right', () => {
    const l = layout(view(), window);
    const at = (side: 0 | 1, circle: string) =>
      l.circles.find((c) => c.side === side && c.circle === circle)!;
    const { cx, cy } = l.frame;
    for (const circle of EVERYWHERE) {
      expect(at(1, circle).x - cx).toBe(cx - at(0, circle).x);
      expect(at(1, circle).y - cy).toBe(cy - at(0, circle).y);
    }
    expect(at(1, 'FL').x).toBe(at(0, 'FR').x);
  });

  test('shows something of every card in a hand of fourteen', () => {
    const l = layout(view({ me: { hand: 14 } }), window);
    const xs = hand(l).map((c) => c.x);
    expect(xs).toHaveLength(14);
    for (let i = 1; i < xs.length; i++) expect(xs[i]! - xs[i - 1]!).toBeGreaterThanOrEqual(20);
  });

  test('gives large cards room without covering the buttons', () => {
    const uids = view({ me: { hand: 5 } }).sides[0].hand;
    const l = layout(view({ me: { hand: 5 } }), window, staged({ stage: uids }));
    const places = l.cards.filter((c) => c.role === 'stage');
    expect(places).toHaveLength(5);
    for (const place of places) {
      expect(place.w).toBeGreaterThanOrEqual(l.frame.w);
      expect(overlap(area(place), l.frame.dock)).toBeLessThanOrEqual(1);
    }
  });
});

/** Which zone of the layout a card in a pile belongs to; soul cards lie under the vanguard. */
function zoneOf(l: Layout, place: Place): string {
  const soul = [l.zones[0].soul!, l.zones[1].soul!];
  return soul.some((z) => overlap(area(place), z) > z.w / 2) ? 'soul' : 'pile';
}

describe('cards', () => {
  const window = WINDOWS.laptop!;

  test('lie on their side when rested and face their owner', () => {
    const l = layout(view({ me: { FL: 'BLANK/2', rested: ['V'] }, opp: { rested: ['V'] } }), window);
    const turns = units(l).map((c) => c.r);
    expect(turns.toSorted((a, b) => a - b)).toEqual([0, 90, 270]);
  });

  test('lie on their side as well if they are Music', () => {
    const v = view({ me: { BL: 'BLANK/1', BC: 'DZ-BT01/EX36' } });
    const at = new Map(units(layout(v, window)).map((c) => [c.uid, c.r]));
    const { BL, BC } = v.sides[0].circles;
    expect([at.get(BL!), at.get(BC!)]).toEqual([0, 90]);
  });

  test('are hidden in the ride deck, and known once they are out of it', () => {
    const v = view({ me: { ride: ['BLANK/2'], hand: 1 } });
    const l = layout(v, window);
    const of = (uid: number): Place => l.cards.find((c) => c.uid === uid)!;
    expect(of(v.sides[0].ride[0]!).up).toBe(false);
    expect(of(v.sides[0].hand[0]!).up).toBe(true);
    expect(of(v.sides[1].hand[0] ?? v.sides[0].ride[0]!).up).toBe(false);
  });

  test('that are gauges of a rear-guard lie beneath it', () => {
    const v = view({ me: { FL: 'BLANK/2', gauges: { charm: ['BLANK/0'] }, gaugesOn: 'FL' } });
    const l = layout(v, window);
    const of = (uid: number): Place => l.cards.find((c) => c.uid === uid)!;
    const unit = of(v.sides[0].circles.FL!);
    const gauge = of(v.sides[0].gauge[0]!);
    expect(gauge).toMatchObject({ x: unit.x, role: 'pile', beneath: true });
    expect(gauge.z).toBeLessThan(unit.z);
  });

  test('about to guard lie between the front rows and leave the hand', () => {
    const v = view({ me: { hand: 4 } });
    const [guardian] = v.sides[0].hand;
    const l = layout(v, window, staged({ guards: [guardian!] }));
    const place = l.cards.find((c) => c.uid === guardian)!;
    expect(place.role).toBe('guard');
    expect(place.y).toBe(l.frame.cy);
    expect(l.hand).not.toContain(guardian);
  });

  test('being checked stay face down until they are turned over', () => {
    const v = view({ me: { hand: 1 } });
    const uid = v.sides[0].hand[0]!;
    const feature = [{ uid, def: 'BLANK/1' }];
    const before = layout(v, window, staged({ feature, concealed: uid }));
    const after = layout(v, window, staged({ feature }));
    expect(before.cards.find((c) => c.uid === uid)).toMatchObject({ role: 'feature', up: false });
    expect(after.cards.find((c) => c.uid === uid)).toMatchObject({ role: 'feature', up: true });
  });

  test('are given one place each, whatever else they are shown as', () => {
    const { me, opp } = full(false);
    const v = view({ me: { ...me, buddySoul: { FL: ['BLANK/0'] } }, opp });
    const l = layout(v, window, staged({ stage: v.sides[0].hand.slice(0, 2), slot: v.sides[0].hand[2]! }));
    expect(new Set(l.cards.map((c) => c.uid)).size).toBe(l.cards.length);
    expect(l.cards.map((c) => c.uid).toSorted((a, b) => a - b)).toEqual(
      Object.keys(v.cards)
        .map(Number)
        .toSorted((a, b) => a - b),
    );
  });

  test('keep their identity while a vanguard is being ridden over', () => {
    // For a moment the old vanguard is in the play zone, lying where the new one stands.
    const v = view({ me: { V: 'BLANK/2', soul: 1 } });
    const old = v.sides[0].soul[0]!;
    const during: PlayerView = {
      ...v,
      cards: { ...v.cards, [old]: { ...v.cards[old]!, zone: 'play' } },
      sides: [{ ...v.sides[0], soul: [], play: [old] }, v.sides[1]],
    };
    const places = layout(during, window).cards;
    expect(places.filter((c) => c.uid === v.sides[0].circles.V)).toHaveLength(1);
    expect(places.find((c) => c.uid === old)).toMatchObject({ role: 'pile' });
  });

  test('lie beside the table while they are played, even units that serve as Arms', () => {
    const v = view({ me: { V: 'BLANK/2', hand: ['D-TB02/019'] } });
    const played = v.sides[0].hand[0]!;
    const during: PlayerView = {
      ...v,
      cards: { ...v.cards, [played]: { ...v.cards[played]!, zone: 'play', beside: 'arms' } },
      sides: [{ ...v.sides[0], hand: [], play: [played] }, v.sides[1]],
    };
    const places = layout(during, window).cards;
    expect(places.find((c) => c.uid === played)).toMatchObject({ role: 'slot' });
  });

  test('come from and go to their pile, even when the pile itself is not drawn', () => {
    const l = layout(view(), window);
    const deck = l.zones[0].deck!;
    expect(l.at({ zone: 'deck', side: 0, circle: null })).toMatchObject({
      x: deck.x + deck.w / 2,
      y: deck.y + deck.h / 2,
    });
  });
});

describe('the hand', () => {
  const window = WINDOWS.phone!;
  const setup: Setup = { me: { hand: ['BLANK/3', 'BLANK/0', 'BLANK/2', 'BLANK/1', 'BLANK/1'] } };

  test('finds the card under a finger by where the cards lie at rest', () => {
    const l = layout(view(setup), window);
    hand(l).forEach((place, i) => {
      expect(fanIndexAt(place.x, l.hand.length, l.frame)).toBe(i);
    });
    expect(fanIndexAt(-50, 5, l.frame)).toBe(0);
    expect(fanIndexAt(5000, 5, l.frame)).toBe(4);
  });

  test('grows the card being looked at, moves its neighbours aside and keeps it on screen', () => {
    const v = view({ me: { hand: 12 } });
    const rest = layout(v, window);
    const uid = rest.hand[0]!;
    const l = lookAt(rest, uid);
    const place = l.cards.find((c) => c.uid === uid)!;
    expect(place.w).toBeGreaterThan(rest.frame.handW * 1.4);
    expect(area(place).x).toBeGreaterThanOrEqual(0);
    expect(hand(l)[1]!.x).toBeGreaterThan(hand(rest)[1]!.x);
  });

  test('touches nothing but the hand while the pointer moves along it, which is what makes that smooth', () => {
    const rest = layout(view({ me: { hand: 12, FL: 'BLANK/2' }, opp: { hand: 5 } }), window);
    const looked = lookAt(rest, rest.hand[5]!);
    const moved = rest.cards.filter((place, i) => looked.cards[i] !== place);
    expect(moved.map((place) => place.uid).toSorted()).toEqual(rest.hand.slice(2, 9).toSorted());
    expect(lookAt(rest, -1)).toBe(rest);
  });

  test('moves out of the way for a sheet', () => {
    for (const place of hand(layout(view(setup), window, staged({ tucked: true }))))
      expect(area(place).y).toBeGreaterThan(window.height);
  });
});

describe('grid', () => {
  test('fills a wide area with one line and a tall one with several', () => {
    const wide = grid(5, { x: 0, y: 0, w: 1000, h: 260 }, 10, 400);
    expect(new Set(wide.map((p) => p.y)).size).toBe(1);
    const tall = grid(5, { x: 0, y: 0, w: 300, h: 600 }, 10, 400);
    expect(new Set(tall.map((p) => p.y)).size).toBeGreaterThan(1);
  });
});
