import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const MASTER = 'D-BT01/003'; // Master of Gravity, Baromagnes
const PROVIDENCE = 'DZ-BT04/004'; // Providence Disorder, Baromagnes
const TAMER = 'DZ-BT04/078'; // Sanguinary Tamer, the grade 2 of the ride line
const CRITICAL_TRIGGER = 'D-BT01/077';

describe('Master of Gravity, Baromagnes', () => {
  const attackWith = (soul: number) =>
    scenario({ me: { V: MASTER, soul, damage: 1 }, opp: { FL: G2, hand: 1 } })
      .battle()
      .attack('V', 'V')
      .yes();

  test('draws with five cards in soul', () => {
    const t = attackWith(5);
    expect(t.me.count('hand')).toBe(1);
    expect(t.me.power('V')).toBe(13_000);
    expect(t.me.faceUpDamage).toBe(0);
  });
  test('also grows with ten', () => {
    const t = attackWith(10);
    expect(t.me.count('hand')).toBe(1);
    expect(t.me.power('V')).toBe(23_000);
    expect(t.me.critical('V')).toBe(2);
    expect(t.opp.at('FL')).toBe(G2);
  });
  test('also swallows both boards with fifteen and calls two units back', () => {
    const t = scenario({
      me: { V: MASTER, FL: G2, BL: G0, rested: ['FL', 'BL'], soul: 15, damage: 1 },
      opp: { FL: G2, BR: G2, hand: 0 },
    });
    t.battle().attack('V', 'V').yes().pick(G2, G0).to('FL').to('FR');
    expect([t.opp.at('FL'), t.opp.at('BR')]).toEqual([null, null]);
    expect(t.opp.count('soul')).toBe(2);
    expect(t.me.count('soul')).toBe(15);
    expect(t.me.power('FL')).toBe(20_000);
    expect(t.me.power('FR')).toBe(16_000);
    expect(t.me.rested('FL')).toBe(false);
  });
});

describe('Providence Disorder, Baromagnes', () => {
  test('gains power for every Baromagnes in soul, on your turn only', () => {
    const me = { V: PROVIDENCE, soul: [PROVIDENCE, MASTER, G3] };
    expect(scenario({ me }).me.power('V')).toBe(23_000);
    expect(scenario({ me, active: 'opp' }).me.power('V')).toBe(13_000);
  });
  test('counts the soul once: units it swallows do not unlock the last effect', () => {
    const me = { V: PROVIDENCE, FL: G2, FR: G2, BL: G2, damage: 1 };
    const t = scenario({ me: { ...me, soul: 18 }, opp: { hand: 3 } });
    t.battle().attack('V', 'V').yes().pick('FL', 'FR', 'BL').pick();
    expect(t.me.count('soul')).toBe(21);
    expect(t.expect('guard').atLeast).toBe(1);
  });
  test('leaves the choice of units to you, and forces three guards at once with twenty in soul', () => {
    const t = scenario({
      me: { V: PROVIDENCE, FL: G2, FR: G3, soul: 20, damage: 1 },
      opp: { FL: G2, FR: G3, hand: 3 },
    });
    t.battle().attack('V', 'V').yes().pick('FL').pick('FR').pick();
    expect([t.me.at('FL'), t.me.at('FR')]).toEqual([null, G3]);
    expect([t.opp.at('FL'), t.opp.at('FR')]).toEqual([G2, null]);
    expect(t.expect('guard').atLeast).toBe(3);
  });
});

test('Fell Count, Ayperos sends normal units to the bottom of the deck instead of the soul', () => {
  const t = scenario({
    me: { V: MASTER, FL: 'D-BT12/022', soul: 15, damage: 1 },
    opp: { FL: G2, FR: CRITICAL_TRIGGER, hand: 0 },
  });
  t.battle().attack('V', 'V').yes();
  expect(t.opp.zone('soul')).toEqual([CRITICAL_TRIGGER]);
  expect(t.opp.zone('deck').at(-1)).toBe(G2);
  // It went to your own soul together with everything else.
  expect(t.me.zone('soul')).toContain('D-BT12/022');
});

test('Hardening Insight counts every card soul-charged this turn, whoever did it', () => {
  const t = scenario({ me: { V: PROVIDENCE, FL: 'DZ-BT02/024', hand: ['DZ-BT14/053'] } });
  expect(t.me.power('FL')).toBe(10_000);
  t.call('DZ-BT14/053', 'BL');
  expect(t.me.count('soul')).toBe(3);
  expect(t.me.power('FL')).toBe(25_000);
});

describe('on the way to grade 3', () => {
  test('Piquant Miasma and Sanguinary Tamer fill the soul as they are rode upon', () => {
    const t = scenario({
      phase: 'ride',
      turn: 4,
      me: { V: 'DZ-BT04/083', hand: 1, ride: [TAMER, PROVIDENCE] },
    });
    t.ride(TAMER);
    expect(t.me.count('soul')).toBe(3);
    expect(t.me.power('V')).toBe(15_000);
  });
  test('Shueren may show Baromagnes from the ride deck, but only grows once he is the vanguard', () => {
    const early = scenario({
      me: { V: TAMER, ride: [PROVIDENCE], hand: ['DZ-BT04/024'], drop: [G3] },
    });
    early.call('DZ-BT04/024', 'FL').yes();
    expect(early.me.zone('soul')).toEqual([G3]);
    expect(early.me.power('FL')).toBe(10_000);
    const without = scenario({ me: { V: TAMER, hand: ['DZ-BT04/024'], drop: [G3] } });
    without.call('DZ-BT04/024', 'FL').expect('main');
    expect(without.me.zone('drop')).toEqual([G3]);
    const late = scenario({ me: { V: PROVIDENCE, hand: ['DZ-BT04/024'], drop: [G3] } });
    late.call('DZ-BT04/024', 'FL');
    expect(late.me.zone('soul')).toEqual([G3]);
    expect(late.me.power('FL')).toBe(15_000);
  });
});

test('Shueren draws when Baromagnes himself puts it into the soul', () => {
  const t = scenario({ me: { V: PROVIDENCE, FL: 'DZ-BT04/024', soul: 15, damage: 1 }, opp: { hand: 0 } });
  t.battle().attack('V', 'V').yes().pick('FL').pick();
  // One card from the vanguard's attack, two from drive checks, one from Shueren.
  t.until('main');
  expect(t.me.count('hand')).toBe(4);
});

test('Mafahl pays for the next attack ability of Baromagnes', () => {
  const t = scenario({
    me: { V: PROVIDENCE, FL: G2, BL: 'DZ-BT04/080', soul: 10 },
    opp: { hand: 1 },
  });
  t.battle().attack('FL', 'V', true).until('option').yes();
  expect(t.me.at('BL')).toBeNull();
  t.attack('V', 'V').yes();
  expect(t.me.critical('V')).toBe(2);
});

test('Saosi puts its whole column into the soul to recover a damage, once per turn at most', () => {
  const board = { V: PROVIDENCE, FL: G2, BL: 'DZ-BT10/025', FR: G2, BR: 'DZ-BT10/025', spent: 2 };
  const t = scenario({ me: board, opp: { hand: 0 } });
  t.battle().attack('FL', 'V', true).until('option').yes();
  expect([t.me.at('FL'), t.me.at('BL')]).toEqual([null, null]);
  expect(t.me.count('soul')).toBe(2);
  expect(t.me.faceUpDamage).toBe(1);
  t.attack('FR', 'V', true).until('battle');
  expect(t.me.at('BR')).toBe('DZ-BT10/025');
  expect(t.me.faceUpDamage).toBe(1);
});

test('Sneak Stalker leaps out of the soul as the battle begins', () => {
  const t = scenario({ me: { V: PROVIDENCE, soul: ['DZ-BT10/079'], hand: 1 }, opp: { hand: 0 } });
  t.battle().yes().to('FL');
  expect(t.me.power('FL')).toBe(15_000);
  expect(t.me.zone('soul')).toEqual([G1]);
});

test('Fluid Suffocater reveals three cards outside the battle phase, or simply draws', () => {
  const setup = { me: { V: PROVIDENCE, hand: ['DZ-BT14/026'], deck: [G3, G2, G0], damage: 1 } };
  const dug = scenario(setup).call('DZ-BT14/026', 'FL').yes().choose(1).pick(G3, G0).yes();
  expect(dug.me.zone('soul').toSorted()).toEqual([G0, G3]);
  expect(dug.me.count('hand')).toBe(1);
  const drew = scenario(setup).call('DZ-BT14/026', 'FL').yes().choose(0);
  expect(drew.me.zone('hand')).toEqual([G3]);
});

test('Magnereversal Breaker keeps strengthening units called afterwards', () => {
  const t = scenario({ me: { V: MASTER, FL: G2, soul: 7, damage: 1, hand: ['D-BT07/066', G2] } });
  t.play('D-BT07/066');
  expect(t.me.count('soul')).toBe(10);
  expect(t.me.power('FL')).toBe(15_000);
  expect(t.me.power('V')).toBe(18_000);
  t.call(G2, 'FR');
  expect(t.me.power('FR')).toBe(15_000);
});

test('Keenly Loodely trades units in the soul for power', () => {
  const t = scenario({
    me: { V: MASTER, hand: ['D-BT03/033'], soul: [G2, G3, CRITICAL_TRIGGER], damage: 1 },
  });
  t.call('D-BT03/033', 'FL').yes();
  expect(t.expect('cards').from).toHaveLength(2);
  t.pick(G2, G3);
  expect(t.me.power('FL')).toBe(20_000);
  expect(t.me.zone('soul')).toEqual([CRITICAL_TRIGGER]);
});

test('Depletion Sabbia keeps ten cards and returns the rest', () => {
  const t = scenario({
    me: { V: MASTER, BL: 'D-BT07/065', soul: 14, damage: 3 },
    opp: { hand: 0 },
  });
  const before = t.me.count('deck');
  t.battle().attack('V', 'V').no().until('option').yes();
  expect(t.expect('cards').max).toBe(10);
  t.until('main');
  expect(t.me.count('soul')).toBe(10);
  // Two drive checks left the deck, four cards came back.
  expect(t.me.count('deck')).toBe(before - 2 + 4);
});

describe('the supporting cast', () => {
  /** A card called to the front left circle with two spare damage and an idle opponent. */
  const call = (id: string, me: SideSetup = {}, opp: SideSetup = {}) =>
    scenario({ me: { V: MASTER, hand: [id], damage: 2, ...me }, opp }).call(id, 'FL');

  test('units that fill the soul', () => {
    expect(call('D-BT01/032').me.count('soul')).toBe(2);
    expect(call('D-BT01/033').yes().me.count('soul')).toBe(2);
    // Curtis only does so for the Master of Gravity himself.
    expect(call('D-BT01/032', { V: PROVIDENCE }).me.count('soul')).toBe(0);
  });
  test('units that strengthen the front row', () => {
    const curtis = scenario({ me: { V: MASTER, FL: 'D-BT01/032', BR: G2, soul: 10, damage: 2 } });
    curtis.act('FL');
    expect([curtis.me.power('V'), curtis.me.power('FL'), curtis.me.power('BR')]).toEqual([
      18_000, 18_000, 10_000,
    ]);
    const haze = (soul: number) => {
      const t = scenario({ me: { V: MASTER, FL: 'D-BT04/037', soul, hand: 1 } }).act('FL');
      return [t.me.power('FL'), t.me.count('soul')];
    };
    expect(haze(8)).toEqual([18_000, 9]);
    // The card paid counts already.
    expect(haze(9)).toEqual([23_000, 10]);
  });
  test('Glaciate Gracie leaves for the vanguard', () => {
    expect(call('D-BT12/068', { soul: 20 }).yes().me.power('V')).toBe(33_000);
    expect(call('D-BT12/068', { V: G3, soul: 20 }).yes().me.power('V')).toBe(23_000);
  });
  test('attackers that count the soul', () => {
    const attack = (id: string, me: SideSetup = {}) =>
      scenario({ me: { V: MASTER, FL: id, soul: 12, damage: 1, ...me }, opp: { hand: 1 } })
        .battle()
        .attack('FL', 'V');
    expect(attack('D-BT07/019').me.power('FL')).toBe(26_000);
    expect(attack('D-BT12/022').me.power('FL')).toBe(20_000);
    expect(attack('D-BT02/070').me.power('FL')).toBe(18_000);
    const muddler = attack('D-BT02/014', { hand: 1, spent: 1 }).yes();
    expect(muddler.me.power('FL')).toBe(15_000);
    expect(muddler.me.faceUpDamage).toBe(2);
  });
  test('Freeze Breeze charges for a hit and draws two with ten in soul', () => {
    const t = scenario({ me: { V: MASTER, FL: G2, BL: 'D-BT02/034', soul: 9, damage: 1 }, opp: { hand: 0 } });
    t.battle().attack('FL', 'V', true).until('option').yes();
    expect([t.me.count('soul'), t.me.count('hand')]).toEqual([10, 2]);
  });
  test('Frenadio drags a unit away, or grows when there is none', () => {
    const attack = (opp: SideSetup) => {
      const t = scenario({ me: { V: MASTER, FL: 'D-BT09/023', BL: G1 }, opp: { hand: 1, ...opp } });
      return t.battle().attack('FL', 'V').yes();
    };
    const pulled = attack({ FR: G2 });
    expect(pulled.opp.zone('soul')).toEqual([G2]);
    expect(pulled.me.power('FL')).toBe(10_000);
    expect(attack({}).me.power('FL')).toBe(20_000);
  });
  test('Attract Inverse pulls a partner into its own column', () => {
    const t = scenario({
      me: { V: PROVIDENCE, soul: ['D-BT07/035', ...Array<string>(14).fill(G1)], hand: 1, damage: 1 },
      opp: { hand: 0 },
    });
    t.battle().attack('V', 'V').yes().pick('D-BT07/035').to('FL').yes();
    // First the discard, then the partner.
    t.pick(G1).pick(G1);
    expect(t.expect('circle').circles).toEqual(['FL', 'BL']);
    expect(t.to('BL').me.at('BL')).toBe(G1);
  });
  test('Morax charges, grows and may unload the soul for more', () => {
    const t = call('DZ-BT04/047', { V: PROVIDENCE, soul: [G2, G2, CRITICAL_TRIGGER], deck: [G3] });
    expect(t.me.power('FL')).toBe(18_000);
    t.yes().pick(G2, G2, G3);
    expect(t.me.power('FL')).toBe(33_000);
    expect(t.me.zone('soul')).toEqual([CRITICAL_TRIGGER]);
  });
});

describe('getting ready for Baromagnes', () => {
  test('Electro Spartan and Sanguinary Tamer fill the soul when he is ridden', () => {
    const spartan = scenario({
      phase: 'ride',
      me: { V: 'D-BT01/033', hand: [G1, G3], ride: [MASTER], deck: [G2, G0] },
    });
    spartan.ride(MASTER, G1).yes();
    expect(spartan.me.zone('hand')).toEqual([G2]);
    expect(spartan.me.zone('soul').toSorted()).toEqual([G0, G3, 'D-BT01/033']);
    const tamer = scenario({
      phase: 'ride',
      me: { V: TAMER, hand: 1, ride: [PROVIDENCE], deck: [G2, G1] },
    });
    tamer.ride(PROVIDENCE).pick(G2).to('FL');
    expect(tamer.me.at('FL')).toBe(G2);
    expect(tamer.me.zone('soul').toSorted()).toEqual([G1, TAMER]);
  });
  test('Hardening Insight trades old units for fresh soul', () => {
    const t = scenario({
      me: { V: PROVIDENCE, hand: ['DZ-BT02/024'], drop: [G1, CRITICAL_TRIGGER, G2], energy: 2 },
    });
    t.call('DZ-BT02/024', 'FL').yes();
    // Trigger units are not normal units.
    expect(t.expect('cards').from).toHaveLength(2);
    t.pick(G1, G2);
    expect(t.me.zone('deck').slice(-2)).toEqual([G1, G2]);
    expect([t.me.count('soul'), t.me.energy, t.me.power('FL')]).toEqual([2, 0, 10_000]);
  });
  test('Saosi charges for anyone, but is only stronger under Baromagnes', () => {
    const call = (V: string) => {
      const t = scenario({ me: { V, hand: ['DZ-BT10/025'] } }).call('DZ-BT10/025', 'BL');
      return [t.me.count('soul'), t.me.power('BL')];
    };
    expect(call(PROVIDENCE)).toEqual([1, 13_000]);
    expect(call(G3)).toEqual([1, 8000]);
  });
  test('Zolneillon is stronger with ten cards in soul, on both turns', () => {
    const power = (soul: number, active: 'me' | 'opp' = 'me') =>
      scenario({ active, me: { V: PROVIDENCE, BL: 'DZ-BT14/053', soul } }).me.power('BL');
    expect([power(9), power(10), power(10, 'opp')]).toEqual([8000, 13_000, 13_000]);
  });
  test('Fluid Suffocater guards better for him', () => {
    const defence = (V: string) => {
      const t = scenario({
        active: 'opp',
        phase: 'battle',
        me: { V, hand: ['DZ-BT14/026', G1] },
        opp: { V: G3 },
      });
      return t.attack('V', 'V').guard('DZ-BT14/026').defending;
    };
    expect([defence(PROVIDENCE), defence(G3)]).toEqual([23_000, 18_000]);
  });
  test('Magnereversal Breaker strengthens the front row once ten cards are in soul', () => {
    const play = (soul: number) => {
      const t = scenario({
        me: { V: MASTER, FL: G2, BL: G1, hand: ['D-BT07/066'], soul, damage: 1 },
      });
      t.play('D-BT07/066');
      return t;
    };
    const t = play(7);
    expect([t.me.count('soul'), t.me.faceUpDamage]).toEqual([10, 0]);
    expect([t.me.power('V'), t.me.power('FL'), t.me.power('BL')]).toEqual([18_000, 15_000, 8000]);
    expect(play(6).me.power('V')).toBe(13_000);
    expect(t.endTurn().until('main').me.power('V')).toBe(13_000);
  });
});

test('neither Baromagnes draws before the soul is large enough', () => {
  const drawn = (V: string, soul: number): number => {
    const t = scenario({ me: { V, soul, damage: 1 }, opp: { hand: 1 } })
      .battle()
      .attack('V', 'V')
      .yes();
    return t.until('guard').me.count('hand');
  };
  expect([4, 5].map((soul) => drawn(MASTER, soul))).toEqual([0, 1]);
  expect([9, 10].map((soul) => drawn(PROVIDENCE, soul))).toEqual([0, 1]);
});

describe('units that may leave although their own effect finds nothing', () => {
  test('Depletion Sabbia with ten cards in soul or fewer', () => {
    const t = scenario({ me: { V: PROVIDENCE, BL: 'D-BT07/065', soul: 9, damage: 2 }, opp: { hand: 0 } });
    t.battle().attack('V', 'V').no().until('option').yes().until('main');
    expect([t.me.at('BL'), t.me.count('soul')]).toEqual([null, 9]);
  });
  test('Mafahl under any other vanguard', () => {
    const t = scenario({ me: { V: G3, FL: G2, BL: 'DZ-BT04/080', soul: 12 }, opp: { hand: 0 } });
    t.battle().attack('FL', 'V', true).until('option').yes().until('battle');
    expect(t.me.at('BL')).toBeNull();
  });
});
