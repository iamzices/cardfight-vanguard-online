import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const UNICA = 'D-BT09/004'; // Almajestar, Astroea=Unica
const BICO = 'D-BT10/005'; // Xeno Almajestar, Astroea=Bico Masques
const DYNA = 'D-BT09/067'; // Almajestar, Turan=Dyna
const SPARDA = 'D-BT09/070'; // Almajestar, Schwart=Sparda
const VILNIES = 'D-BT13/070';
const ZELRITEOUS = 'DZ-BT13/035';
const STJERNEBORG = 'DZ-BT05/024';
const MONTMEGANTIEC = 'DZ-BT14/029';
const CRITICAL = 'D-BT01/077';
const DRAW = 'D-BT01/078';

describe('Astroea=Unica', () => {
  test('hands out power for every trigger unit it spends', () => {
    const t = scenario({
      me: { V: UNICA, FL: G2, soul: [DRAW, CRITICAL, G1, G1] },
      opp: { FL: G2, hand: 1 },
    });
    t.battle().attack('V', 'V').yes().pick(DRAW, CRITICAL, G1);
    // Two triggers, two bonuses; the spent critical is bound and retires a unit.
    t.pick('FL').pick('V');
    expect(t.me.power('FL')).toBe(15_000);
    expect(t.me.power('V')).toBe(18_000);
    expect(t.me.zone('bind')).toEqual([CRITICAL]);
    expect(t.me.zone('drop').toSorted()).toEqual([G1, DRAW].toSorted());
    expect(t.opp.at('FL')).toBeNull();
    expect(t.me.critical('V')).toBe(1);
  });
  test('grows with the criticals already bound', () => {
    const attack = (bind: number) => {
      const t = scenario({
        me: { V: UNICA, soul: [G1, G1, G1], bind: Array<string>(bind).fill(CRITICAL) },
        opp: { FL: G2, hand: 1 },
      });
      t.battle().attack('V', 'V').yes().expect('guard');
      return [t.opp.at('FL'), t.me.critical('V'), t.me.drive()];
    };
    expect(attack(0)).toEqual([G2, 1, 2]);
    expect(attack(1)).toEqual([null, 1, 2]);
    expect(attack(2)).toEqual([null, 2, 2]);
    expect(attack(3)).toEqual([null, 2, 3]);
  });
});

describe('Astroea=Bico Masques', () => {
  test('stands a rear-guard and shares power with it', () => {
    const t = scenario({
      me: { V: BICO, FL: G2, rested: ['FL'], soul: [CRITICAL, G1, G1], bind: [CRITICAL, DRAW], damage: 1 },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').yes().expect('guard');
    expect(t.me.rested('FL')).toBe(false);
    expect([t.me.power('V'), t.me.power('FL')]).toEqual([18_000, 15_000]);
  });
  test('trades another Astroea for a retire and a drive check', () => {
    const t = scenario({ me: { V: BICO, drop: [UNICA] }, opp: { FL: G2 } });
    t.act('V');
    expect(t.me.zone('removed')).toEqual([UNICA]);
    expect(t.opp.at('FL')).toBeNull();
    expect(t.me.drive()).toBe(3);
  });
});

test('the ride line comes back to the field', () => {
  const t = scenario({
    phase: 'ride',
    turn: 4,
    me: { V: SPARDA, hand: 1, ride: [DYNA, UNICA], deck: [G2, CRITICAL, G3] },
  });
  t.ride(DYNA);
  expect(t.me.zone('soul')).toEqual([SPARDA, G2, CRITICAL]);
  expect(t.me.zone('hand')).toEqual([G3]);
  const next = scenario({ phase: 'ride', me: { V: DYNA, hand: 1, ride: [UNICA], soul: [SPARDA] } });
  next.ride(UNICA).to('BL').to('FL');
  expect([next.me.at('BL'), next.me.at('FL')]).toEqual([SPARDA, DYNA]);
});

test('Sparda and Dyna move triggers around for power', () => {
  const t = scenario({
    me: { V: UNICA, FL: DYNA, BL: SPARDA, soul: [DRAW], drop: [CRITICAL, G2, DRAW, DRAW], damage: 1 },
    opp: { V: G3 },
  });
  t.act('BL');
  expect(t.me.power('BL')).toBe(18_000);
  expect(t.me.zone('bind')).toEqual([DRAW]);
  t.act('FL').pick(CRITICAL, DRAW);
  expect(t.me.power('FL')).toBe(15_000);
  expect(t.me.zone('soul')).toEqual([CRITICAL, DRAW]);
  expect(t.canAct('FL')).toBe(false);
});

test('Vilnies reacts to being chosen by Astroea, once per turn', () => {
  const t = scenario({
    me: { V: UNICA, FL: VILNIES, soul: [DRAW, DRAW, G1], deck: [G3] },
    opp: { hand: 1 },
  });
  t.battle().attack('V', 'V').yes().pick('FL').first(VILNIES).yes().pick('FL');
  expect(t.me.power('FL')).toBe(8000 + 5000 + 5000 + 5000);
  expect(t.me.zone('soul')).toEqual([G3]);
});

describe('Zelriteous', () => {
  test('returns from the drop zone, once per turn at the price of a rear-guard instead of damage', () => {
    const t = scenario({
      me: { V: UNICA, FL: G2, FR: G2, drop: [ZELRITEOUS, ZELRITEOUS], damage: 0 },
    });
    t.act(ZELRITEOUS).pick('FL').to('FL');
    expect(t.me.at('FL')).toBe(ZELRITEOUS);
    expect(t.me.zone('bind')).toEqual([G2]);
    // One of them is on the field now.
    expect(t.expect('main').act).toHaveLength(0);
  });
  test('needs a grade 3 opponent for its big numbers and a push from the vanguard for the critical', () => {
    const attack = (V: string) => {
      const t = scenario({
        me: { V: BICO, FL: ZELRITEOUS, rested: ['FL'], soul: 3, damage: 1 },
        opp: { V, hand: 1 },
      });
      t.battle().attack('V', 'V').yes().noGuard().until('battle');
      t.attack('FL', 'V');
      return [t.me.power('FL'), t.me.critical('FL')];
    };
    expect(attack(G3)).toEqual([25_000, 2]);
    expect(attack(G2)).toEqual([15_000, 1]);
    const alone = scenario({ me: { V: BICO, FL: ZELRITEOUS }, opp: { V: G3, hand: 1 } });
    alone.battle().attack('FL', 'V');
    expect([alone.me.power('FL'), alone.me.critical('FL')]).toEqual([25_000, 1]);
  });
});

test('Stjerneborg gains a critical when Astroea stands it up with four criticals bound', () => {
  const t = scenario({
    me: {
      V: BICO,
      FL: STJERNEBORG,
      rested: ['FL'],
      soul: 3,
      bind: [CRITICAL, CRITICAL, CRITICAL, CRITICAL],
      damage: 1,
    },
    opp: { hand: 1 },
  });
  t.battle().attack('V', 'V').yes().expect('guard');
  expect(t.me.critical('FL')).toBe(2);
  expect(t.me.power('FL')).toBe(20_000);
});

test('Montmegantiec cheers its neighbour on, then leaves with a card for you', () => {
  const board = { V: BICO, FL: G2, FR: G2, BL: MONTMEGANTIEC, rested: ['FL' as const], soul: 3, damage: 1 };
  const t = scenario({ me: board, opp: { hand: 0 } });
  t.battle().attack('V', 'V').yes().pick('FL').yes().until('battle');
  expect([t.me.power('FL'), t.me.power('FR'), t.me.power('V')]).toEqual([15_000, 15_000, 13_000]);
  const before = t.me.count('hand');
  t.endTurn();
  expect(t.me.at('BL')).toBeNull();
  expect(t.me.count('hand')).toBe(before + 1);
});

describe('Bifrons', () => {
  test('sorts three cards into hand, soul and drop', () => {
    const t = scenario({
      me: { V: UNICA, hand: ['DZ-BT02/006'], deck: [G1, CRITICAL, G3], damage: 1 },
    });
    t.call('DZ-BT02/006', 'BL').yes().pick(G3).pick(CRITICAL);
    expect(t.me.zone('hand')).toEqual([G3]);
    expect(t.me.zone('soul')).toEqual([CRITICAL]);
    expect(t.me.zone('drop')).toEqual([G1]);
  });
  test('loads a critical from the deck and calls a unit from the drop zone', () => {
    const t = scenario({
      me: { V: UNICA, BL: 'DZ-BT02/006', soul: [G1], drop: [G3], deck: [G1, CRITICAL], energy: 3 },
    });
    t.act('BL').pick(CRITICAL).pick(G3).to('FL');
    expect(t.me.zone('soul')).toEqual([CRITICAL]);
    expect(t.me.at('FL')).toBe(G3);
    expect(t.me.zone('drop')).toEqual([G1]);
  });
});

test('Airam Capricornus turns a trigger from hand into a fresh card', () => {
  const t = scenario({
    me: { V: UNICA, FL: G2, BL: 'D-BT09/069', hand: [DRAW], drop: [CRITICAL], deck: [G3] },
    opp: { hand: 1 },
  });
  t.battle().attack('FL', 'V', true).pick(DRAW);
  expect(t.me.zone('soul')).toEqual([DRAW]);
  expect(t.me.zone('hand')).toEqual([G3]);
});

describe('the supporting cast', () => {
  const call = (id: string, me: SideSetup = {}) =>
    scenario({ me: { V: UNICA, hand: [id], damage: 2, energy: 3, ...me } }).call(id, 'FL');

  test('Kitz Peak Griffin gathers two triggers and grows with a bound critical', () => {
    const t = call('D-BT09/021', { drop: [CRITICAL, G3, DRAW, DRAW], bind: [CRITICAL] }).pick(CRITICAL, DRAW);
    expect(t.me.zone('soul')).toEqual([CRITICAL, DRAW]);
    expect(t.me.power('FL')).toBe(15_000);
    expect(call('D-BT09/021', { bind: [DRAW] }).me.power('FL')).toBe(10_000);
  });
  test('Rollnick Cerberus does the same for a damage', () => {
    const t = scenario({ me: { V: UNICA, FL: 'D-BT09/066', drop: [DRAW, DRAW], damage: 1 } }).act('FL');
    expect([t.me.power('FL'), t.me.count('soul')]).toEqual([18_000, 2]);
  });
  test('Phonograph Operastar draws and counts pairs of criticals', () => {
    const t = call('D-BT13/023', { bind: [CRITICAL, CRITICAL, CRITICAL, CRITICAL, CRITICAL] }).yes();
    expect([t.me.count('hand'), t.me.power('FL')]).toEqual([1, 20_000]);
    call('D-BT13/023', { V: DYNA }).expect('main');
  });
  test('Gifforz Cetos returns criticals from the bind zone to the soul', () => {
    const t = scenario({ me: { V: UNICA, BL: 'D-BT10/069', bind: [CRITICAL, DRAW, CRITICAL] } });
    t.act('BL').pick(CRITICAL, CRITICAL);
    expect([t.me.zone('soul'), t.me.zone('bind')]).toEqual([[CRITICAL, CRITICAL], [DRAW]]);
    expect(t.me.at('BL')).toBeNull();
    // It may also leave for nothing, as a unit that Bifrons can call from the drop zone.
    const early = scenario({ me: { V: UNICA, BL: 'D-BT10/069' } }).act('BL');
    expect(early.me.zone('drop')).toEqual(['D-BT10/069']);
  });
  test('Griffith Chimaera trades a card for the better of two', () => {
    const t = call('DZ-BT02/049', { hand: ['DZ-BT02/049', G1], deck: [G2, G3] })
      .yes()
      .pick(G3)
      .pick(G2);
    expect([t.me.zone('hand'), t.me.zone('soul'), t.me.power('FL')]).toEqual([[G3], [G2], 15_000]);
    const kept = call('DZ-BT02/049', { hand: ['DZ-BT02/049', G1], deck: [G2, G3] })
      .yes()
      .pick(G3)
      .pick();
    expect(kept.me.zone('deck')[0]).toBe(G2);
  });
  test('Stjerneborg grows for a trigger under a grade 3', () => {
    expect(
      call(STJERNEBORG, { drop: [DRAW] })
        .pick(DRAW)
        .me.power('FL'),
    ).toBe(15_000);
    expect(
      call(STJERNEBORG, { drop: [G3] })
        .pick(G3)
        .me.power('FL'),
    ).toBe(10_000);
    expect(
      call(STJERNEBORG, { V: DYNA, drop: [DRAW] })
        .pick(DRAW)
        .me.power('FL'),
    ).toBe(10_000);
  });
  test('Goethe Link and Plutonic Prospector look for a grade 3 after the battle', () => {
    const boost = (id: string) => {
      const t = scenario({
        me: { V: UNICA, FL: G2, BL: id, deck: [G1, BICO], damage: 1 },
        opp: { hand: 0 },
      });
      t.battle().attack('FL', 'V', true).until('option').yes().pick(BICO);
      return [t.me.zone('hand'), t.me.at('BL')];
    };
    expect(boost('DZ-BT05/081')).toEqual([[BICO], 'DZ-BT05/081']);
    expect(boost('DZ-SS08/Re11')).toEqual([[BICO], null]);
  });
  test('Prospector and Zuqaqip as guardians', () => {
    const guard = (id: string, me: SideSetup) => {
      const t = scenario({
        active: 'opp',
        phase: 'battle',
        me: { V: UNICA, hand: [id, G1], ...me },
        opp: { V: G3 },
      });
      t.attack('V', 'V').guard(id);
      return t.defending - 13_000;
    };
    expect(guard('DZ-SS08/Re11', { bind: [DRAW, CRITICAL] })).toBe(15_000);
    expect(guard('DZ-SS08/Re11', { bind: [DRAW, G1] })).toBe(5000);
    expect(guard('D-BT10/067', { V: BICO })).toBe(10_000);
    expect(guard('D-BT10/067', {})).toBe(5000);
  });
});

test('Montmegantiec Chimaera returns an Astroea or a critical trigger to the soul when called', () => {
  const t = scenario({ me: { V: UNICA, hand: [MONTMEGANTIEC], drop: [CRITICAL, DRAW, BICO, G3] } });
  t.call(MONTMEGANTIEC, 'BL');
  expect(t.expect('cards').from).toHaveLength(2);
  expect(t.pick(BICO).me.zone('soul')).toEqual([BICO]);
});
test('and does so for Dualmajestar, whose name has "Almajestar" in it as well', () => {
  const t = scenario({ me: { V: 'DZ-BT07/004', hand: [MONTMEGANTIEC], drop: [CRITICAL] } });
  expect(t.call(MONTMEGANTIEC, 'BL').pick(CRITICAL).me.zone('soul')).toEqual([CRITICAL]);
});

test('Plutonic Prospector also searches after attacking itself', () => {
  const t = scenario({ me: { V: UNICA, FL: 'DZ-SS08/Re11', deck: [G1, BICO] }, opp: { hand: 0 } });
  t.battle().attack('FL', 'V').until('option').yes().pick(BICO);
  expect([t.me.zone('hand'), t.me.at('FL'), t.me.zone('soul')]).toEqual([[BICO], null, ['DZ-SS08/Re11']]);
});

test('Celestage draws one card for a critical trigger on the field, and two for one from hand', () => {
  const CELESTAGE = 'DZ-BT16/T01';
  const drawn = (where: SideSetup): number => {
    const t = scenario({ me: { V: UNICA, order: [CELESTAGE], ...where } })
      .act(CELESTAGE)
      .choose('Draw');
    expect(t.me.zone('order')).toEqual([CELESTAGE, CRITICAL]);
    return t.me.count('hand');
  };
  expect([drawn({ FL: CRITICAL }), drawn({ hand: [CRITICAL] })]).toEqual([1, 2]);
});
