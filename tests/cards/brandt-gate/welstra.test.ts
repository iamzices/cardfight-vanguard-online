import { describe, expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const CEO = 'D-BT07/007';
const FATED = 'DZ-BT01/007';
const FREISCHUTZ = 'D-BT07/073';
const MAXIMUM = 'D-BT07/042';
const EURYANTHE = 'DZ-BT01/062';
const ABHASAL = 'D-BT07/074';
const EINGARTEN = 'DZ-SS01/Re20';
const LUBETZAL = 'D-BT09/FR23';

test('Blitz CEO, Welstra operates a Product when attacking a vanguard, and gains power for it', () => {
  const t = scenario({ me: { V: CEO, order: [FREISCHUTZ] }, opp: { FL: G1, BL: G1, hand: 1 } });
  t.battle().attack('V', 'V').first(FREISCHUTZ).expect('guard');
  expect(t.opp.at('FL')).toBeNull();
  expect(t.opp.at('BL')).toBe(G1);
  expect(t.opp.power('V')).toBe(13_000);
  expect(t.me.power('V')).toBe(18_000);
});

test('Blitz CEO, Welstra persona rides', () => {
  const t = scenario({ phase: 'ride', me: { V: CEO, hand: [CEO] } });
  t.ride(CEO);
  expect(t.me.count('hand')).toBe(1);
  expect(t.me.power('V')).toBe(23_000);
});

test('Freischutz weakens the vanguard when there is no front row rear-guard to retire', () => {
  const t = scenario({ me: { V: CEO, order: [FREISCHUTZ] }, opp: { BL: G1, hand: 1 } });
  t.battle().attack('V', 'V').first(FREISCHUTZ).expect('guard');
  expect(t.opp.power('V')).toBe(8000);
  expect(t.opp.at('BL')).toBe(G1);
});

describe('Fated One of Guiding Star, Welstra', () => {
  test('puts two different Products into play and fires one, once per fight', () => {
    const t = scenario({
      me: { V: FATED, hand: [FREISCHUTZ, FREISCHUTZ, EURYANTHE], damage: 2 },
      opp: { FL: G1 },
    });
    t.act('V').pick(FREISCHUTZ, EURYANTHE).pick(FREISCHUTZ).first(FREISCHUTZ);
    expect(t.opp.at('FL')).toBeNull();
    // Euryanthe draws a card and charges 3 energy on arrival.
    expect(t.me.count('hand')).toBe(2);
    expect(t.me.energy).toBe(3);
    expect(t.canAct('V')).toBe(false);
  });

  test('fires nothing when only one Product was put into play', () => {
    const t = scenario({ me: { V: FATED, hand: [FREISCHUTZ], damage: 1 }, opp: { FL: G1 } });
    t.act('V').pick(FREISCHUTZ);
    expect(t.me.zone('order')).toEqual([FREISCHUTZ]);
    expect(t.opp.at('FL')).toBe(G1);
  });

  test('has Euryanthe deal damage, but not on the turn it is put into the order zone', () => {
    const ready = scenario({
      me: { V: FATED, order: [EURYANTHE], energy: 2 },
      opp: { BC: G2, damage: 4, hand: 1 },
    });
    ready.battle().attack('V', 'V').yes().expect('guard');
    expect(ready.me.power('V')).toBe(23_000);
    expect(ready.opp.at('BC')).toBeNull();
    expect(ready.opp.power('V')).toBe(3000);
    expect(ready.opp.count('damage')).toBe(5);

    const fresh = scenario({ me: { V: FATED, hand: [EURYANTHE], energy: 2 }, opp: { BC: G2, hand: 1 } });
    fresh.play(EURYANTHE).battle().attack('V', 'V').yes().expect('guard');
    expect(fresh.opp.at('BC')).toBe(G2);
    expect(fresh.opp.power('V')).toBe(13_000);
  });

  test('cannot finish a player with five damage through Euryanthe', () => {
    const t = scenario({ me: { V: FATED, order: [EURYANTHE], energy: 2 }, opp: { damage: 5, hand: 1 } });
    t.battle().attack('V', 'V').yes().expect('guard');
    expect(t.opp.count('damage')).toBe(5);
  });
});

test('riding a grade 3 over a grade 3 trades Freischutz for Freischutz Maximum', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: FATED, hand: [FATED], order: [FREISCHUTZ], deck: [G1, MAXIMUM] },
  });
  t.ride(FATED).yes().pick(MAXIMUM);
  expect(t.me.zone('order')).toEqual([MAXIMUM]);
  expect(t.me.zone('drop')).toEqual([FREISCHUTZ]);
});

describe('Freischutz Maximum', () => {
  test('cannot be played from hand', () => {
    const t = scenario({ me: { V: FATED, hand: [MAXIMUM, FREISCHUTZ] } });
    expect(t.expect('main').order).toHaveLength(1);
  });

  test('joins the battle as a 23000 unit and returns to the order zone at the end of the turn', () => {
    const t = scenario({
      me: { V: CEO, FL: G1, FR: G2, order: [MAXIMUM], damage: 1 },
      opp: { BL: G1, hand: 0 },
    });
    t.battle().attack('FL', 'V').attack('V', 'V').first(MAXIMUM).yes().pick('FL').to('FL').until('battle');
    expect(t.opp.at('BL')).toBeNull();
    expect(t.me.zone('hand')).toContain(G1);
    expect(t.me.at('FL')).toBe(MAXIMUM);
    expect(t.me.power('FL')).toBe(23_000);
    const damage = t.opp.count('damage');
    t.attack('FL', 'V').until('battle');
    expect(t.opp.count('damage')).toBe(damage + 1);
    t.endTurn().until('ride', 'main');
    expect(t.me.at('FL')).toBeNull();
    expect(t.me.zone('order')).toEqual([MAXIMUM]);
  });

  test('costs one Counter-Blast less after Blitz Publicist, Fentlichta operates it', () => {
    const t = scenario({
      me: { V: FATED, FL: G1, BR: 'DZ-BT04/009', order: [MAXIMUM], energy: 4 },
      opp: { V: G3 },
    });
    t.act('BR').yes().pick('FL').to('FR');
    expect(t.me.at('FR')).toBe(MAXIMUM);
    expect(t.me.energy).toBe(0);
  });
});

test('Blitz Head Researcher, Uber finds two Products that are not in the order zone yet', () => {
  const t = scenario({
    phase: 'ride',
    me: {
      V: 'DZ-BT01/101',
      ride: [FATED],
      hand: [G1, G2],
      order: [FREISCHUTZ],
      deck: [EURYANTHE, FREISCHUTZ, MAXIMUM],
    },
  });
  t.ride(FATED, G1).yes();
  expect(t.expect('cards').from).toHaveLength(2);
  t.pick(EURYANTHE, MAXIMUM);
  expect(t.me.zone('hand')).toEqual([EURYANTHE, MAXIMUM]);
  expect(t.me.zone('drop')).toEqual([G1, 'DZ-BT01/101', G2]);
});

test('Blitz Neo Mobile, Heldentatt digs for a Product and a comrade, then sets a Product instead of playing orders', () => {
  const t = scenario({
    me: {
      V: FATED,
      hand: ['DZ-BT11/009', EINGARTEN],
      deck: ['DZ-BT01/009', G1, LUBETZAL, 'DZ-BT11/009'],
      drop: [FREISCHUTZ],
      damage: 1,
    },
  });
  t.call('DZ-BT11/009', 'FL').yes().pick(LUBETZAL, 'DZ-BT01/009');
  expect(t.me.zone('hand')).toEqual([EINGARTEN, LUBETZAL, 'DZ-BT01/009']);
  // Eingarten refuses to stay in the drop zone when it is discarded for the cost.
  t.act('FL').pick(EINGARTEN).pick(FREISCHUTZ).choose(0);
  expect(t.me.zone('order')).toEqual([FREISCHUTZ, EINGARTEN]);
  expect(t.expect('main').order).toHaveLength(0);
});

test('Mobile Kennel, Eingarten becomes a unit that can boost', () => {
  const t = scenario({ me: { V: CEO, FL: G2, order: [EINGARTEN] }, opp: { hand: 1 } });
  t.battle().attack('V', 'V').first(EINGARTEN).to('BL').until('battle').attack('FL', 'V', true);
  expect(t.attacking).toBe(20_000);
  t.endTurn().until('ride', 'main');
  expect(t.me.zone('order')).toEqual([EINGARTEN]);
});

test('Incandescent Flame Cannon, Abhasal cycles a card when there is nobody to retire', () => {
  const t = scenario({ me: { V: CEO, hand: [G1], deck: [G2], order: [ABHASAL] }, opp: { hand: 1 } });
  t.battle().attack('V', 'V').first(ABHASAL).pick(G1).expect('guard');
  expect(t.me.zone('hand')).toEqual([G2]);
});

test('Blitz Accounting Department Staff, Berjina draws for Products operated by others only', () => {
  const berjina = 'D-BT13/009';
  const t = scenario({
    me: { V: CEO, hand: [berjina], order: [FREISCHUTZ], soul: 2, damage: 1 },
    opp: { hand: 1 },
  });
  t.call(berjina, 'BC').yes().until('main');
  expect(t.me.count('soul')).toBe(2);
  t.battle().attack('V', 'V').first(berjina).yes().until('guard');
  expect(t.me.count('soul')).toBe(0);
  expect(t.me.count('hand')).toBe(1);
});

test('Blitz Sales, Stil turns a discard into energy and shields better for a Blitz vanguard', () => {
  const stil = 'DZ-SS08/Re19';
  const t = scenario({ me: { V: FATED, FL: 'DZ-BT11/009', hand: [stil], drop: [FREISCHUTZ] } });
  t.act('FL').yes().choose(1);
  expect(t.me.zone('soul')).toEqual([stil]);
  expect(t.me.energy).toBe(2);
  const guard = scenario({ active: 'opp', phase: 'battle', me: { V: FATED, hand: [stil, stil] } });
  guard.attack('V', 'V').guard(stil);
  expect(guard.defending).toBe(23_000);
});

test('searching the drop zone leaves the deck alone, and searching the deck shows all of it', () => {
  const deck = [G2, G3, LUBETZAL, MAXIMUM, G2];
  const setup = { me: { V: FATED, FL: 'D-BT07/068', deck, drop: [FREISCHUTZ] } };
  const fromDrop = scenario(setup).act('FL').choose(0).pick(FREISCHUTZ);
  expect(fromDrop.me.zone('deck').slice(0, 5)).toEqual(deck);

  const fromDeck = scenario(setup).act('FL').choose(1);
  const { from, among } = fromDeck.expect('cards');
  expect([from.length, among.length]).toEqual([1, 19]);
  fromDeck.pick(MAXIMUM);
  expect(fromDeck.me.zone('hand')).toEqual([MAXIMUM]);
  expect(fromDeck.me.zone('deck').slice(0, 4)).not.toEqual([G2, G3, LUBETZAL, G2]);
});

test('Blitz Sales, Stil can be discarded for its own sake, without a Product in sight', () => {
  const [stil, turahgen] = ['DZ-SS08/Re19', 'DZ-BT14/091'];
  const t = scenario({ me: { V: FATED, hand: [turahgen, stil], spent: 1 } });
  expect(t.call(turahgen, 'FL').expect('option').idle).toBeUndefined();
  t.yes().yes().choose(0);
  expect(t.me.zone('soul')).toEqual([stil]);
  expect(t.me.faceUpDamage).toBe(1);
  const pointless = scenario({ me: { V: FATED, hand: [turahgen, G1] } });
  expect(pointless.call(turahgen, 'FL').expect('option').idle).toBe(true);
});

test('Blitz Customer Support, Kurde boosts Welstra harder and charges energy', () => {
  const t = scenario({ me: { V: FATED, BC: 'DZ-BT01/038' }, opp: { hand: 1 } });
  t.battle().attack('V', 'V', true);
  expect(t.attacking).toBe(26_000);
  expect(t.me.energy).toBe(1);
});

test('Blitz Security, Varnest recycles a set order and gives way to fire a Product', () => {
  const varnest = 'DZ-BT08/009';
  const t = scenario({
    me: { V: FATED, hand: [varnest], drop: [FREISCHUTZ, G1], order: [ABHASAL], soul: 1 },
    opp: { FL: G1, hand: 1 },
  });
  t.call(varnest, 'BR').pick(FREISCHUTZ).choose(0);
  expect(t.me.zone('deck').at(-1)).toBe(FREISCHUTZ);
  t.battle().attack('V', 'V').yes().expect('guard');
  expect(t.me.at('BR')).toBeNull();
  expect(t.opp.at('FL')).toBeNull();
});

test('Blitz Best Programmer, Strazer finds a Product up to the grade of the opposing vanguard', () => {
  const uber = 'DZ-BT01/101';
  const t = scenario({
    phase: 'ride',
    me: { V: 'DZ-BT01/104', ride: [uber], hand: 1, soul: 1, deck: [FREISCHUTZ, EINGARTEN, EURYANTHE] },
    opp: { V: G1 },
  });
  t.ride(uber).yes().pick(G1);
  expect(t.expect('cards').from).toHaveLength(1);
  t.pick(EINGARTEN);
  expect(t.me.zone('hand')).toEqual([EINGARTEN]);
});

test('Operate Master, Freiheit searches and builds in one go', () => {
  const freiheit = 'D-BT09/008';
  const t = scenario({
    me: {
      V: FATED,
      hand: [freiheit, G1],
      order: [ABHASAL],
      deck: [G2, FATED, FREISCHUTZ],
      damage: 1,
      soul: 2,
    },
    opp: { FL: G1, hand: 1 },
  });
  t.call(freiheit, 'FL').yes();
  expect(t.expect('cards').from).toHaveLength(2);
  t.pick(FREISCHUTZ).pick(FREISCHUTZ);
  expect(t.me.zone('order')).toEqual([ABHASAL, FREISCHUTZ]);
  t.battle().attack('FL', 'V').yes().pick(FREISCHUTZ).expect('guard');
  expect(t.opp.at('FL')).toBeNull();
});

test('Operate Master, Freiheit builds without a set order too, but not when the price is refused', () => {
  const freiheit = 'D-BT09/008';
  const first = scenario({ me: { V: FATED, hand: [freiheit, FREISCHUTZ, G1], damage: 1 } });
  // Nothing to search with means nothing to pay, so he is not asked.
  first.call(freiheit, 'FL').pick(FREISCHUTZ);
  expect(first.me.zone('order')).toEqual([FREISCHUTZ]);
  // The Product he just built does not make him search as well.
  first.expect('main');
  expect(first.me.faceUpDamage).toBe(1);
  const refused = scenario({
    me: { V: FATED, hand: [freiheit, FREISCHUTZ], order: [ABHASAL], damage: 1 },
  });
  refused.call(freiheit, 'FL').no().expect('main');
  expect(refused.me.zone('order')).toEqual([ABHASAL]);
});

test('Blitz Carrier, Turahgen and Blitz Top Sales, Anrig bring Products to hand', () => {
  const [turahgen, anrig] = ['DZ-BT14/091', 'D-BT07/068'];
  const t = scenario({ me: { V: FATED, FL: anrig, hand: [turahgen, EURYANTHE], drop: [MAXIMUM, LUBETZAL] } });
  // The Product discarded for it can be the one that comes back.
  t.call(turahgen, 'FR').yes();
  expect(t.expect('cards').from).toHaveLength(3);
  t.pick(EURYANTHE).act('FL').choose(0).pick(MAXIMUM);
  expect(t.me.zone('hand')).toEqual([EURYANTHE, MAXIMUM]);
  expect(t.me.at('FL')).toBeNull();
});
