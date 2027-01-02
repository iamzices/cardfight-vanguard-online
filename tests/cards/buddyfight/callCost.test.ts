import { describe, expect, test } from 'vitest';
import { act } from '#engine/abilities.ts';
import { card } from '../../support/card.ts';
import { G1, G2, G3, type Scenario, scenario } from '../../support/scenario.ts';

const GAUGE_ZONE = 'D-PR/1241';
const GAO = 'DZ-TB01/001';
const TASUKU = 'DZ-TB01/002';
/** [Call Cost][Pay a gauge]. */
const ASMODAI = 'DZ-TB01/031';
/** [Call Cost][Pay a gauge & put the top card of the deck or a card from drop into this card's Buddy Soul]. */
const BLUE_SKY = 'DZ-TB01/023';
/** [Call Cost][Pay a gauge & put the top card of the deck into this card's Buddy Soul]. */
const DRUM_BUNKER = 'DZ-TB01/007';
/** [Call Cost][Put this card on top of a unit with "Jackknife" in its card name]. */
const BURN_ENERGY = 'DZ-TB01/006';
const JACKKNIFE = 'DZ-TB01/005';

/** What lies beneath the unit on a circle as its Buddy Soul. */
const beneath = (t: Scenario, circle: 'FL' | 'FR' | 'BC'): string[] => {
  const { game } = t.match;
  const unit = t.me.uid(circle);
  const cards = game.s.players[0].gauge.filter((uid) => game.card(uid).gauge?.of === unit);
  return t.ids(cards);
};

describe('a call cost', () => {
  const caller = (options = {}) => card([act('RC', {}, (c) => c.callFrom(c.drop(), options))]);

  test('is paid when the unit is called from hand', () => {
    const t = scenario({
      me: { V: GAO, hand: [ASMODAI, G2], gauges: { gauge: [G1, G2] }, crest: [GAUGE_ZONE] },
    });
    t.call(ASMODAI, 'FL').pick(G2);
    expect([t.me.zone('gauge'), t.me.at('FL'), t.me.zone('drop')]).toEqual([[G1], ASMODAI, [G2]]);
    // Its own ability draws a card.
    expect(t.me.count('hand')).toBe(2);
  });

  test('keeps a unit from being called that it cannot be paid for', () => {
    const t = scenario({ me: { V: GAO, hand: [ASMODAI, G2], crest: [GAUGE_ZONE] } });
    expect(t.ids(t.expect('main').call)).toEqual([G2]);
  });

  test('can put cards beneath the unit before it is on its circle', () => {
    const t = scenario({
      me: { V: GAO, hand: [BLUE_SKY], drop: [G2], gauges: { gauge: 1 }, crest: [GAUGE_ZONE], noCrest: true },
    });
    t.call(BLUE_SKY, 'FL').choose('drop').until('main');
    expect([beneath(t, 'FL'), t.me.zone('drop')]).toEqual([[G2], [G1]]);
  });

  test('puts a unit only on top of the units that it names, which go beneath it with their Buddy Soul', () => {
    const t = scenario({
      me: { V: TASUKU, hand: [BURN_ENERGY], FL: JACKKNIFE, FR: G2, buddySoul: { FL: [G1] }, rested: ['FL'] },
    });
    expect(() => t.call(BURN_ENERGY, 'FR')).toThrow();
    t.call(BURN_ENERGY, 'FL').until('main');
    expect([t.me.at('FL'), beneath(t, 'FL').sort()]).toEqual([BURN_ENERGY, [G1, JACKKNIFE].sort()]);
    expect([t.me.rested('FL'), t.me.zone('drop')]).toEqual([false, []]);
  });

  test('is paid for a unit that an ability calls', () => {
    const t = scenario({ me: { V: GAO, FL: caller(), drop: [ASMODAI], gauges: { gauge: 1 } } });
    t.act('FL').to('FR');
    expect([t.me.at('FR'), t.me.count('gauge')]).toEqual([ASMODAI, 0]);
  });

  test('sends a unit to the drop zone that it cannot be paid for', () => {
    const fromHand = card([act('RC', {}, (c) => c.call(c.hand()))]);
    const t = scenario({ me: { V: GAO, FL: fromHand, hand: [ASMODAI] } });
    t.act('FL');
    expect([t.me.count('hand'), t.me.zone('drop'), t.me.at('FR')]).toEqual([0, [ASMODAI], null]);
  });

  test('is paid once an ability that has found the unit in the deck has shuffled it (17.16.8.4.1)', () => {
    const seekers = {
      search: card([act('RC', {}, (c) => c.search({ filter: { grade: 2 }, into: 'call' }))]),
      dig: card([act('RC', {}, (c) => c.dig({ look: 5, into: 'call', others: 'shuffle' }))]),
    };
    const deck = [DRUM_BUNKER, ...Array<string>(4).fill(G1), ...Array<string>(40).fill(G3)];
    for (const seeker of Object.values(seekers)) {
      const t = scenario({ me: { V: GAO, FL: seeker, deck, gauges: { gauge: 1 } } });
      t.act('FL').pick(DRUM_BUNKER).to('FR').until('main');
      // The card on top goes beneath the unit, and it is not one of those that its player has seen there.
      expect([t.me.at('FR'), beneath(t, 'FR')]).toEqual([DRUM_BUNKER, [G3]]);
    }
  });

  test('is not paid where the ability says so', () => {
    const t = scenario({ me: { V: GAO, FL: caller({ costless: true }), drop: [ASMODAI] } });
    t.act('FL').to('FR');
    expect(t.me.at('FR')).toBe(ASMODAI);
  });

  test('need not be paid for what an ability of the opponent calls', () => {
    const giver = card([act('RC', {}, (c) => c.call(c.oppDrop(), { by: 'opp' }))]);
    const play = () =>
      scenario({ me: { FL: giver }, opp: { drop: [ASMODAI], gauges: { gauge: 1 } } }).act('FL');
    const paid = play();
    paid.expect('option', 'opp');
    paid.yes().until('main');
    expect([paid.opp.count('gauge'), paid.opp.zone('drop')]).toEqual([0, [G1]]);
    const declined = play().no();
    expect([declined.opp.count('gauge'), declined.opp.zone('drop')]).toEqual([1, [ASMODAI]]);
  });
});

test('Jackknife Dragon goes beneath the unit that it finds, which costs nothing more', () => {
  const t = scenario({
    me: { V: TASUKU, FL: JACKKNIFE, deck: [G2, 'DZ-TB01/023', BURN_ENERGY], gauges: { gauge: 1 }, damage: 1 },
  });
  t.act('FL').pick(BURN_ENERGY).until('main');
  expect([t.me.at('FL'), beneath(t, 'FL')]).toEqual([BURN_ENERGY, [JACKKNIFE]]);
});
