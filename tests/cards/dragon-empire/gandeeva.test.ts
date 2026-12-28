import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, scenario } from '../../support/scenario.ts';

const GANDEEVA = 'D-BT10/001';
const MASQUES = 'DZ-BT06/002';
const BRAVALDIN = 'D-BT12/FFR01';
const RUGUENT = 'D-BT10/038';
const HYDRAGRUM = 'D-BT10/036';

const field = { FL: G2, FR: G3, BL: G1, BC: G0, BR: G2 };

describe('Scarlet Flame Marshal Dragon, Gandeeva', () => {
  test('retires chosen units whose grades it reveals, and binds a card for each', () => {
    const t = scenario({
      me: {
        V: GANDEEVA,
        FL: G2,
        deck: [G2, G2, G3, G3, G3],
        drop: [G1, G0],
        damage: 1,
      },
      opp: field,
    });
    t.act('V');
    const choice = t.expect('cards');
    // One of each grade is as many as five different grades can be.
    expect([choice.min, choice.max]).toEqual([4, 4]);
    t.pick('FL', 'FR', 'BL', 'BC');
    expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BR')]).toEqual([null, null, G2]);
    expect([t.opp.at('BL'), t.opp.at('BC')]).toEqual([G1, G0]);
    t.pick(G1).pick(G0);
    expect(t.me.count('bind')).toBe(2);
    expect([t.me.power('V'), t.me.power('FL')]).toEqual([17_000, 14_000]);
  });

  test('draws and binds when it retired one unit or fewer', () => {
    const t = scenario({
      me: { V: GANDEEVA, deck: Array(5).fill(G3), drop: [G0], damage: 1 },
      opp: { FL: G2 },
    });
    t.act('V');
    expect([t.me.count('hand'), t.me.count('bind'), t.opp.at('FL')]).toEqual([1, 1, G2]);
  });

  test('five cards bound face down give it a critical, and are worthless face up', () => {
    const bound = scenario({ me: { V: GANDEEVA, bind: 5 } });
    expect([bound.me.power('V'), bound.me.critical('V')]).toEqual([13_000, 1]);
    const t = scenario({ me: { V: GANDEEVA, boundFaceDown: 5 } });
    expect([t.me.power('V'), t.me.critical('V')]).toEqual([23_000, 2]);
  });

  test('Bravaldin counts as grade 1, 2 and 3 when it is revealed', () => {
    const t = scenario({
      me: { V: GANDEEVA, deck: Array(5).fill(BRAVALDIN), damage: 1 },
      opp: field,
    });
    t.act('V').pick('FL', 'FR', 'BL', 'BC');
    expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BL'), t.opp.at('BC')]).toEqual([null, null, null, G0]);
  });
});

describe('Gandeeva Masques', () => {
  test('Masque of Hydragrum brings it down and activates persona ride', () => {
    const t = scenario({ me: { V: GANDEEVA, hand: [MASQUES], drop: [HYDRAGRUM] } });
    t.act(HYDRAGRUM);
    expect(t.me.at('V')).toBe(MASQUES);
    expect(t.me.zone('soul')).toEqual([GANDEEVA, HYDRAGRUM]);
    expect([t.me.power('V'), t.me.count('hand')]).toEqual([23_000, 1]);
    // It cannot take the shortcut from anything else.
    const other = scenario({ me: { V: 'D-BT02/001', hand: [MASQUES], drop: [HYDRAGRUM] } });
    expect(other.expect('main').act).toHaveLength(0);
  });

  test('uses the ability of the Gandeeva it removes without paying for it', () => {
    const t = scenario({
      me: { V: MASQUES, soul: [GANDEEVA], drop: 2, deck: Array(5).fill(G2) },
      opp: { FL: G2, FR: G1 },
    });
    t.act('V', '4').until('main');
    expect(t.me.zone('removed')).toEqual([GANDEEVA]);
    expect([t.opp.at('FL'), t.opp.at('FR'), t.me.critical('V')]).toEqual([null, G1, 2]);
  });
});

describe('the bow generals', () => {
  test('Ruguent retires, or draws and binds', () => {
    const t = scenario({
      me: { V: GANDEEVA, hand: [RUGUENT, RUGUENT], drop: 2, damage: 2 },
      opp: { FL: G2 },
    });
    t.call(RUGUENT, 'FL').yes().pick(G1);
    expect([t.opp.at('FL'), t.me.count('bind'), t.me.count('hand')]).toEqual([null, 1, 1]);
    t.call(RUGUENT, 'FR').yes();
    expect([t.me.count('bind'), t.me.count('hand')]).toEqual([2, 1]);
  });

  test('Dipaanel pays for the first [ACT] after the ride', () => {
    const t = scenario({
      me: { V: 'D-BT10/060', ride: [GANDEEVA], hand: 1, damage: 0, drop: 1 },
      opp: { FL: G2 },
      phase: 'ride',
    });
    t.ride(GANDEEVA);
    expect(t.canAct('V')).toBe(true);
  });

  test('Alfaqaar and Boucen bind themselves face down when Gandeeva attacks', () => {
    const t = scenario({
      me: {
        V: GANDEEVA,
        FL: 'D-BT10/017',
        BL: 'D-BT10/063',
        bind: 2,
        damage: 1,
        spent: 1,
        deck: [G1, G3],
      },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V');
    // Alfaqaar first: it is the third card in the bind zone that Boucen needs.
    t.yes().pick(G3).to('FL').yes();
    expect(t.me.at('FL')).toBe(G3);
    expect([t.me.count('bind'), t.me.faceUpDamage]).toEqual([4, 1]);
    expect(t.me.power('V')).toBe(17_000);
  });

  test('Bravaldin binds a card from hand to retire, or grows', () => {
    const t = scenario({ me: { V: GANDEEVA, FL: BRAVALDIN, hand: 1 }, opp: { hand: 1 } });
    t.battle().attack('FL', 'V').yes();
    expect([t.me.count('hand'), t.me.count('bind')]).toEqual([1, 1]);
    // 13,000 + 2,000 for the bound card + 5,000.
    expect(t.me.power('FL')).toBe(20_000);
  });
});

test('Outily looks for Gandeeva cards early and recovers energy later', () => {
  const t = scenario({
    me: { V: G1, ride: [GANDEEVA], hand: ['D-PR/1119'], deck: [G1, HYDRAGRUM] },
  });
  t.call('D-PR/1119', 'BL').yes().pick(HYDRAGRUM);
  expect(t.me.zone('hand')).toEqual([HYDRAGRUM]);
  const boost = scenario({ me: { V: GANDEEVA, BC: 'D-PR/1119' } });
  boost.battle().attack('V', 'V', true).until('option').yes();
  expect([boost.me.energy, boost.me.at('BC')]).toEqual([3, null]);
});

test('Flareblow retires a unit, or calls one from the top three cards', () => {
  const t = scenario({
    me: { V: GANDEEVA, hand: ['DZ-BT02/046'], damage: 1, deck: [G2, G1, HYDRAGRUM] },
  });
  t.call('DZ-BT02/046', 'BL').yes().pick(G2).to('FL');
  expect(t.me.at('FL')).toBe(G2);
  expect(t.me.zone('drop')).toEqual([G1, HYDRAGRUM]);
});

test('Stirgna and Drambled retire a unit and prepare the next one', () => {
  const stirgna = scenario({
    me: { V: GANDEEVA, BL: G1, hand: ['D-BT10/059'], soul: 1 },
    opp: { FL: G2 },
  });
  stirgna.call('D-BT10/059', 'FL').yes().until('main');
  expect([stirgna.opp.at('FL'), stirgna.me.at('BL')]).toEqual([null, null]);
  // The other rear-guard, and the card Gandeeva binds for the retired unit.
  expect(stirgna.me.count('bind')).toBe(2);
  const drambled = scenario({
    me: { V: GANDEEVA, hand: ['DZ-BT06/049'], soul: 1, deck: [G1, HYDRAGRUM] },
    opp: { FL: G2 },
  });
  drambled.call('DZ-BT06/049', 'BL').yes().pick(HYDRAGRUM);
  expect(drambled.opp.at('FL')).toBeNull();
  expect(drambled.me.zone('drop')).toContain(HYDRAGRUM);
});

test('Masques also shoots for a Soul-Blast, and draws when there is nothing to hit', () => {
  const shot = scenario({ me: { V: MASQUES, soul: 1 }, opp: { FL: G2 } });
  shot.act('V').until('main');
  expect([shot.opp.at('FL'), shot.me.count('hand')]).toEqual([null, 0]);
  const miss = scenario({ me: { V: MASQUES, soul: 1 } });
  miss.act('V');
  expect([miss.me.count('soul'), miss.me.count('hand')]).toEqual([0, 1]);
});
