import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, scenario } from '../../support/scenario.ts';

const POSEIDON = 'D-TB02/011';
const FEARSOME = 'D-TB02/022';
const LEGEND = 'D-TB02/026';
const CHIONE = 'D-TB02/037';
const TRUE_NATURE = 'D-TB02/053';
const FILTH = 'D-TB02/054';
const GRADE_0 = 'D-TB02/055';
/** Geirröd Thor's Hammer, an order of another god. */
const HAMMER = 'D-TB02/035';

describe('Tyrant of the Oceans, Poseidon', () => {
  test('finds a Poseidon order for resting a rear-guard', () => {
    const t = scenario({ me: { V: POSEIDON, BL: G1, deck: [HAMMER, FILTH, CHIONE] } });
    t.act('V', '1');
    expect(t.ids(t.expect('cards').from)).toEqual([CHIONE]);
    t.pick(CHIONE);
    expect([t.me.zone('hand'), t.me.rested('BL')]).toEqual([[CHIONE], true]);
  });

  test('gets power for each rear-guard he retires, and drive from the second on', () => {
    const retired = (...rears: ('FL' | 'BL')[]) => {
      const t = scenario({ me: { V: POSEIDON, FL: G2, BL: G1, damage: 1 } });
      t.act('V', '2').pick(...rears);
      expect(t.me.count('drop')).toBe(rears.length);
      return [t.me.power('V'), t.me.drive('V')];
    };
    expect(retired('FL')).toEqual([18_000, 2]);
    expect(retired('FL', 'BL')).toEqual([23_000, 3]);
  });

  test('counts True Nature, Poseidon as two cards', () => {
    const t = scenario({ me: { V: POSEIDON, FL: TRUE_NATURE, BL: G1, damage: 1 } });
    t.act('V', '2').pick('FL');
    expect([t.me.power('V'), t.me.drive('V'), t.me.at('BL')]).toEqual([23_000, 3, G1]);
  });
});

describe('the ride line of Poseidon', () => {
  test('finds a Poseidon order or unit', () => {
    const deck = [G1, HAMMER, CHIONE, FEARSOME, G2, G3, G0, G0, POSEIDON];
    const t = scenario({ phase: 'ride', me: { V: GRADE_0, ride: [FILTH], hand: 1, deck } });
    t.ride(FILTH).until('cards');
    expect(t.ids(t.expect('cards').from)).toEqual([CHIONE, FEARSOME]);
    t.pick(FEARSOME);
    expect(t.me.zone('hand')).toEqual([G1, FEARSOME]);
    expect(t.me.zone('deck')[0]).toBe(POSEIDON);
  });

  test('calls the grade 2 Poseidon that is rode upon', () => {
    const t = scenario({ phase: 'ride', me: { V: TRUE_NATURE, ride: [POSEIDON], hand: 1 } });
    t.ride(POSEIDON).to('FR');
    expect([t.me.at('FR'), t.me.count('soul')]).toEqual([TRUE_NATURE, 0]);
  });
});

test('Most Fearsome Greek God, Poseidon comes back after he was retired for a cost', () => {
  const t = scenario({ me: { V: POSEIDON, FL: FEARSOME, damage: 1, soul: 1 } });
  t.act('V', '2').until('option').yes().to('FR');
  expect(t.me.rested('FR')).toBe(false);
  t.pick('FR');
  expect([t.me.at('FL'), t.me.at('FR'), t.me.power('FR')]).toEqual([null, FEARSOME, 15_000]);
  expect([t.me.count('soul'), t.me.power('V')]).toEqual([0, 18_000]);
});

describe('Legends Passed Down, Poseidon', () => {
  test('strengthens the front row rear-guards', () => {
    const t = scenario({
      me: { V: POSEIDON, FL: G2, BL: G1, hand: [LEGEND], damage: 1 },
      opp: { FL: G1 },
    });
    t.play(LEGEND);
    expect([t.me.power('FL'), t.me.power('BL'), t.me.power('V')]).toEqual([20_000, 8000, 13_000]);
    expect(t.opp.at('FL')).toBe(G1);
  });

  test('retires a rear-guard after one of yours was retired this turn', () => {
    const t = scenario({
      me: { V: POSEIDON, FL: G2, BL: G1, hand: [LEGEND], damage: 2 },
      opp: { FL: G1, FR: G2 },
    });
    t.act('V', '2').pick('BL').play(LEGEND).pick('FR');
    expect([t.opp.at('FL'), t.opp.at('FR')]).toEqual([G1, null]);
  });
});

test('Chione Tyro Demeter calls a Poseidon and strengthens the vanguard', () => {
  const t = scenario({
    me: { V: POSEIDON, hand: [CHIONE], deck: [HAMMER, FILTH, G2, POSEIDON, G0, G0, G0, FEARSOME] },
  });
  t.play(CHIONE);
  expect(t.ids(t.expect('cards').from)).toEqual([FILTH, POSEIDON]);
  t.pick(POSEIDON).to('FL');
  expect([t.me.at('FL'), t.me.power('V'), t.me.zone('deck')[0]]).toEqual([POSEIDON, 23_000, FEARSOME]);
});
