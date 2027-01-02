import { describe, expect, test } from 'vitest';
import { act } from '#engine/abilities.ts';
import { card } from '../../support/card.ts';
import { G1, G2, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const TASUKU = 'DZ-TB03/012';
const CROSSBOW = 'DZ-TB03/036';
const SWORDSMAN = 'DZ-TB03/041';
const ERASER_HAND = 'DZ-TB03/067';
const CRUSH_THAT_BODY = 'DZ-TB03/131';
const GAUGE_ZONE = 'D-PR/1241';

describe('Purgatory Demonic Swordsman', () => {
  const ready = (more: SideSetup = {}) =>
    scenario({ me: { V: TASUKU, FL: SWORDSMAN, FR: ERASER_HAND, crest: [GAUGE_ZONE], ...more } });

  test('retires the rear-guard that was chosen as its cost, which strengthens Tasuku', () => {
    const t = ready().act('FL').pick('FR');
    expect([t.me.at('FR'), t.me.count('gauge'), t.me.count('drop')]).toEqual([null, 1, 0]);
    expect([t.me.power('FL'), t.me.power('V'), t.canAct('FL')]).toEqual([15_000, 18_000, false]);
  });

  test('is one of the "Purgatory Knights" itself while the vanguard is "Purgatory Knight"', () => {
    const t = ready().act('FL').pick('FL');
    expect([t.me.at('FL'), t.me.power('V')]).toEqual([null, 18_000]);
    expect(ready({ hand: 1 }).act('FR').me.at('FL')).toBeNull();
  });
});

test('Crossbow Dragon is called from drop for a card of the soul, and pays that back when it has boosted', () => {
  const t = scenario({
    me: { V: TASUKU, FL: G1, FR: ERASER_HAND, soul: 1, spent: 1, drop: [CROSSBOW] },
    opp: { V: G1 },
  });
  t.act(CROSSBOW).to('BL').battle().attack('FL', 'V', true).until('battle');
  expect([t.me.at('BL'), t.me.count('soul'), t.me.faceUpDamage]).toEqual([CROSSBOW, 1, 1]);
});

test('Eraser Hand Dragon takes a card from the hand of the opponent, and then no other one does', () => {
  const t = scenario({
    me: { V: TASUKU, FL: ERASER_HAND, FR: ERASER_HAND, BL: CROSSBOW, BR: CROSSBOW },
    opp: { hand: 2 },
  });
  t.act('FL').pick('BL').until('main');
  expect([t.opp.count('hand'), t.me.at('BL'), t.me.power('FL')]).toEqual([1, null, 13_000]);
  expect(t.canAct('FR')).toBe(false);
});

describe('Crush that Body, and Sustain Mine', () => {
  test("turns a card of the drop zone into gauge when any player's ability retires one of its units", () => {
    const me = { V: TASUKU, FL: ERASER_HAND, order: [CRUSH_THAT_BODY], drop: [G2], crest: [GAUGE_ZONE] };
    const own = scenario({ me: { ...me, FR: CROSSBOW } })
      .act('FL')
      .until('cards')
      .pick(G2);
    expect([own.me.zone('gauge'), own.me.zone('drop')]).toEqual([[G2], [CROSSBOW]]);
    const retirer = card([act('RC', {}, (c) => void c.retire(c.oppRears()))]);
    const theirs = scenario({ active: 'opp', me: { ...me, FR: G1 }, opp: { FL: retirer } })
      .act('FL')
      .pick(G2);
    expect([theirs.me.zone('gauge'), theirs.me.count('drop')]).toEqual([[G2], 2]);
  });

  test('heals once in a fight when Tasuku is revealed as the sixth damage', () => {
    const attacked = (damage: number): Scenario =>
      scenario({
        active: 'opp',
        me: { V: TASUKU, order: [CRUSH_THAT_BODY], damage, deck: [TASUKU, TASUKU] },
        opp: { FL: card([], { power: 50_000 }) },
      })
        .battle()
        .attack('FL', 'V');
    expect(attacked(4).me.count('drop')).toBe(0);
    const t = attacked(5);
    expect([t.me.count('damage'), t.me.count('drop')]).toEqual([5, 1]);
    t.attack('V', 'V');
    expect(t.match.game.s.winner).toBe(1);
  });
});
