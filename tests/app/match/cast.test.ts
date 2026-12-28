import { describe, expect, test } from 'vitest';
import { type Actor, cast } from '#app/match/core/cast.ts';
import type { Pose, Size } from '#app/match/core/frame.ts';
import { layout } from '#app/match/core/layout.ts';
import type { Beat, PlayerView, Spot } from '#engine';
import { type Setup, scenario } from '../../support/scenario.ts';

const WINDOW: Size = { width: 1440, height: 900 };
const view = (me: Setup['me']): PlayerView => scenario({ me }).match.view(0);
const lay = (v: PlayerView) => layout(v, WINDOW);
const spot = (zone: Spot['zone'], circle: Spot['circle'] = null): Spot => ({ zone, side: 0, circle });
const move = (uid: number, from: Spot, to: Spot): Beat => ({
  t: 'move',
  why: null,
  cards: [{ uid, from, to }],
});
const NO_ORIGINS = new Map<number, Pose>();
const find = (actors: Actor[], uid: number): Actor | undefined => actors.find((a) => a.uid === uid);

/** The same table without one card. */
function without(v: PlayerView, uid: number): PlayerView {
  const { [uid]: _, ...cards } = v.cards;
  const sides = v.sides.map((s) => ({
    ...s,
    hand: s.hand.filter((u) => u !== uid),
    soul: s.soul.filter((u) => u !== uid),
  })) as PlayerView['sides'];
  return { ...v, cards, sides };
}

describe('cards on stage', () => {
  test('are simply there at the beginning', () => {
    const l = lay(view({ hand: 3 }));
    for (const actor of cast(null, null, l, null, NO_ORIGINS)) expect(actor.from).toBeNull();
  });

  test('are dealt from the deck when a match opens, while everything else is there already', () => {
    const after = view({ hand: 3 });
    const [uid] = after.sides[0].hand as [number];
    const l = lay(after);
    const actors = cast(null, null, l, move(uid, spot('deck'), spot('hand')), NO_ORIGINS);
    expect(find(actors, uid)).toMatchObject({ faceDown: true, from: l.at(spot('deck')) });
    for (const actor of actors)
      if (actor.uid !== uid) expect(actor).toMatchObject({ faceDown: false, from: null });
  });

  test('come out of the deck face down', () => {
    const after = view({ hand: 3 });
    const uid = after.sides[0].hand[2]!;
    const before = lay(without(after, uid));
    const old = cast(null, null, before, null, NO_ORIGINS);
    const drawn = find(
      cast(old, before, lay(after), move(uid, spot('deck'), spot('hand')), NO_ORIGINS),
      uid,
    )!;
    expect(drawn).toMatchObject({ faceDown: true, leaving: false });
    expect(drawn.from).toMatchObject(before.at(spot('deck')));
  });

  test('stay until they have reached the deck, turned over on the way', () => {
    const v = view({ hand: 3 });
    const uid = v.sides[0].hand[0]!;
    const before = lay(v);
    const old = cast(null, null, before, null, NO_ORIGINS);
    const next = lay(without(v, uid));
    const gone = find(cast(old, before, next, move(uid, spot('hand'), spot('deck')), NO_ORIGINS), uid)!;
    expect(gone).toMatchObject({ leaving: true, fading: false, place: { up: false } });
    expect(gone.place).toMatchObject({ x: next.at(spot('deck')).x, y: next.at(spot('deck')).y });
  });

  test('fade away when they leave the match', () => {
    const v = view({ hand: 1 });
    const uid = v.sides[0].hand[0]!;
    const before = lay(v);
    const old = cast(null, null, before, null, NO_ORIGINS);
    const beat = move(uid, spot('hand'), spot('removed'));
    expect(find(cast(old, before, lay(without(v, uid)), beat, NO_ORIGINS), uid)).toMatchObject({
      fading: true,
    });
  });

  test('start from the tray they were chosen in', () => {
    const v = view({ hand: 2 });
    const uid = v.sides[0].hand[1]!;
    const before = lay(without(v, uid));
    const origin = { x: 1, y: 2, w: 3, r: 0 };
    const old = cast(null, null, before, null, NO_ORIGINS);
    const actor = find(cast(old, before, lay(v), null, new Map([[uid, origin]])), uid)!;
    expect(actor).toMatchObject({ from: origin, faceDown: false });
  });

  test('keep their order, so that the browser never has to move their elements about', () => {
    const v = view({ hand: 4, soul: 6, drop: 5 });
    const uids = cast(null, null, lay(v), null, NO_ORIGINS).map((a) => a.uid);
    expect(uids).toEqual(uids.toSorted((a, b) => a - b));
  });

  test('are few: deep piles do not put every card on screen', () => {
    const l = lay(view({ soul: 12, drop: 30 }));
    expect(cast(null, null, l, null, NO_ORIGINS).length).toBeLessThan(12);
    expect(l.cards.length).toBeGreaterThan(40);
  });
});
