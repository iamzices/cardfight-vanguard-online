import { describe, expect, test } from 'vitest';
import { act } from '#engine/abilities.ts';
import { payGauge } from '#engine/costs.ts';
import { viewFor } from '#engine/view.ts';
import { card } from '../../support/card.ts';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const GAUGE_ZONE = 'D-PR/1241';
/** Lets a call from the deck or the drop zone cost a gauge less for the [ACT] of the unit. */
const GAO = 'DZ-TB01/001';
const DRUM = 'DZ-TB01/007';
/** Puts the top two cards of the deck into gauge face down. */
const DRAGONIC_CHARGE = 'DZ-TB01/089';
/** "When you would play an order next, that cost is reduced by one gauge". */
const ZAGAN = 'DZ-TB01/099';
/** An order for two gauges, which looks at the top five cards of the deck. */
const DEVILS_ROCK = 'DZ-TB01/106';

describe('gauge', () => {
  const payer = card([act('RC', { cost: [payGauge(1)] }, (c) => void c.draw(1))]);

  test('is made of cards face down that only their owner can look at', () => {
    const t = scenario({ me: { V: GAO, hand: [DRAGONIC_CHARGE], crest: [GAUGE_ZONE], deck: [G1, G2, G3] } });
    t.play(DRAGONIC_CHARGE);
    expect(t.me.zone('gauge')).toEqual([G1, G2]);
    const { game } = t.match;
    const [first] = game.s.players[0].gauge;
    const seen = ([0, 1] as const).map((side) => viewFor(game, side).cards[first!]?.def);
    expect(seen).toEqual([G1, undefined]);
  });

  test('is nothing that a player without the Gauge Zone could have', () => {
    const t = scenario({ me: { V: GAO, hand: [DRAGONIC_CHARGE], deck: [G1, G2, G3] } });
    const cards = t.me.count('deck');
    t.play(DRAGONIC_CHARGE);
    expect([t.me.zone('gauge'), t.me.count('deck')]).toEqual([[], cards]);
  });

  test('pays with the cards that the player chooses, which go to the drop zone', () => {
    const t = scenario({ me: { V: GAO, FL: payer, gauges: { gauge: [G1, G2] }, crest: [GAUGE_ZONE] } });
    t.act('FL').pick(G2);
    expect([t.me.zone('gauge'), t.me.zone('drop'), t.me.count('hand')]).toEqual([[G1], [G2], 1]);
    t.act('FL');
    expect(t.canAct('FL')).toBe(false);
  });

  test('can be saved on the next order, and on no other', () => {
    const t = scenario({
      me: { V: GAO, hand: [ZAGAN, DEVILS_ROCK, DEVILS_ROCK], gauges: { gauge: 1 }, crest: [GAUGE_ZONE] },
    });
    expect(t.expect('main').order).toEqual([]);
    t.call(ZAGAN, 'FL');
    expect(t.ids(t.expect('main').order)).toEqual([DEVILS_ROCK, DEVILS_ROCK]);
    t.play(DEVILS_ROCK).until('main');
    expect([t.me.count('gauge'), t.expect('main').order]).toEqual([0, []]);
  });

  test('can be saved on the [ACT] of the unit that has been called', () => {
    const t = scenario({
      me: { V: GAO, soul: [G1], deck: [DRUM, G2], gauges: { gauge: [G3] }, crest: [GAUGE_ZONE] },
    });
    t.act('V').pick(DRUM).to('FL').until('main');
    expect([t.me.zone('drop'), t.canAct('FL')]).toEqual([[G1, G3], true]);
  });
});
