import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const GREEDON = 'D-BT03/003'; // Avaricious Demonic Dragon, Greedon
const ARVALI = 'D-BT11/SECP02'; // Greed Dominator, Arvali
const MASQUES = 'D-BT11/FFR04'; // Avaricious Demonic Dragon King, Greedon Masques
const BOSHOKKU = 'D-BT03/034';
const GOUMAN = 'D-BT03/078';
const WALZUURE = 'D-BT04/038';
const BUBETSUU = 'D-BT04/005';
const KUVISGEE = 'D-BT06/026';
const FUUJO = 'D-BT10/021';
const MOUSHEEN = 'D-BT13/021';
const GOUJOU = 'DZ-BT01/033';
const SHUCHAKKU = 'DZ-BT13/038';
const HEEKOU = 'D-PR/125';
/** Four plain units to be eaten. */
const FEAST = { FL: G2, FR: G2, BL: G1, BR: G1 };

describe('Avaricious Demonic Dragon, Greedon', () => {
  test('eats four standing rear-guards to stand up, stronger with ten cards left in soul', () => {
    const t = scenario({ me: { V: GREEDON, ...FEAST, soul: 8 }, opp: { hand: 0 } });
    t.battle().attack('V', 'V').until('option').yes().pick(G1, G1).until('battle');
    expect(t.me.rested('V')).toBe(false);
    expect(t.me.count('soul')).toBe(10);
    expect(t.me.power('V')).toBe(28_000);
    expect([t.me.at('FL'), t.me.at('BR')]).toEqual([null, null]);
  });
  test('gets no bonus with fewer cards, and needs units that are still standing', () => {
    const t = scenario({ me: { V: GREEDON, ...FEAST, soul: 7 }, opp: { hand: 0 } });
    t.battle().attack('V', 'V').until('option').yes().pick(G1, G1).until('battle');
    expect(t.me.power('V')).toBe(13_000);
    const tired = scenario({
      me: { V: GREEDON, ...FEAST, rested: ['FL'], soul: 8 },
      opp: { hand: 0 },
    });
    tired.battle().attack('V', 'V').until('battle');
    expect(tired.me.rested('V')).toBe(true);
  });
  test('survives six damage with another Greedon in soul', () => {
    const hitAtFive = (soul: string[]) =>
      scenario({ active: 'opp', phase: 'battle', me: { V: GREEDON, soul, damage: 5 }, opp: { V: G3 } })
        .attack('V', 'V')
        .until('battle', 'main', 'ride').match.winner;
    expect(hitAtFive([GREEDON])).toBeNull();
    expect(hitAtFive([ARVALI])).toBeNull();
    expect(hitAtFive([G3])).toBe(1);
  });
});

describe('Greed Dominator, Arvali', () => {
  test('is Greedon in every respect, down to the persona ride', () => {
    const t = scenario({ phase: 'ride', me: { V: GREEDON, hand: [ARVALI], soul: [WALZUURE], damage: 1 } });
    t.ride(ARVALI).yes().to('FL');
    expect(t.me.count('hand')).toBe(1);
    expect(t.me.at('FL')).toBe(WALZUURE);
  });
});

describe('Greedon Masques', () => {
  test('needs only three units, once per turn, if three Desire Devils are in the soul', () => {
    const board = { V: MASQUES, ...FEAST, BC: G1 };
    const t = scenario({ me: { ...board, soul: [GOUMAN, GOUMAN, BOSHOKKU] }, opp: { hand: 0 } });
    t.battle().attack('V', 'V').until('option').yes().pick('BL', 'BR', 'BC').until('battle');
    expect(t.me.rested('V')).toBe(false);
    expect(t.me.power('V')).toBe(18_000);
    const poor = scenario({ me: { ...board, soul: [GOUMAN, GOUMAN, G2] }, opp: { hand: 0 } });
    poor.battle().attack('V', 'V').until('battle');
    expect(poor.me.rested('V')).toBe(true);
  });
});

describe('Desire Devils that were eaten', () => {
  const feast = (extra: SideSetup) =>
    scenario({ me: { V: GREEDON, ...FEAST, soul: 8, ...extra }, opp: { FL: G2, hand: 0 } })
      .battle()
      .attack('V', 'V')
      .until('option')
      .yes()
      .pick(G1, G1);

  test('Kuvisgee turns one damage face up, however many of them are eaten', () => {
    const t = feast({ BL: KUVISGEE, BR: KUVISGEE, spent: 2 }).until('battle');
    expect(t.me.faceUpDamage).toBe(1);
  });
  test('Fuujo retires a unit', () => {
    expect(feast({ FR: FUUJO }).pick('FL').until('battle').opp.at('FL')).toBeNull();
  });
  test('Goujou returns to the hand for energy', () => {
    const t = feast({ BL: GOUJOU, energy: 3 }).yes().until('battle');
    expect(t.me.zone('hand')).toContain(GOUJOU);
    expect(t.me.energy).toBe(0);
  });
  test('Shuchakku returns for another card from the soul', () => {
    const t = feast({ BL: SHUCHAKKU }).yes();
    // Any card but itself: two were spent and four came in.
    expect(t.expect('cards').from).toHaveLength(9);
    t.pick(G2).until('battle');
    expect(t.me.zone('hand')).toContain(SHUCHAKKU);
  });
  test('Bubetsuu calls a unit from hand even when it is eaten as well', () => {
    const t = feast({ BL: BUBETSUU, hand: [G3], damage: 1 })
      .yes()
      .pick(G3);
    // Its own circle is free again, too.
    expect(t.expect('circle').circles).toHaveLength(5);
    t.to('FL').until('battle');
    expect(t.me.at('FL')).toBe(G3);
    // Ten cards in soul: one from Bubetsuu, two from drive checks.
    expect(t.me.count('hand')).toBe(1 + 2);
  });
});

test('Shuchakku stands again after boosting the first attack of the turn', () => {
  const t = scenario({ me: { V: GREEDON, BC: SHUCHAKKU, FL: G2, BL: SHUCHAKKU }, opp: { hand: 0 } });
  t.battle().attack('V', 'V', true).until('battle');
  expect(t.me.rested('BC')).toBe(false);
  t.attack('FL', 'V', true).until('main');
  expect(t.me.rested('BL')).toBe(true);
});

describe('Mousheen', () => {
  test.each<[string, SideSetup]>([
    ['Greedon', { V: GREEDON, ...FEAST, soul: [MOUSHEEN, G1, G1, G1] }],
    ['Arvali', { V: ARVALI, ...FEAST, soul: [MOUSHEEN, G1, G1, G1] }],
    [
      'Greedon Masques, who eats three',
      { V: MASQUES, FL: G2, FR: G2, BL: G1, soul: [MOUSHEEN, GOUMAN, GOUMAN, GOUMAN] },
    ],
  ])('joins the second battle of the turn and refuses to be eaten by %s', (_, me) => {
    const t = scenario({ me, opp: { hand: 0 } });
    t.battle().attack('FL', 'V').until('battle');
    t.attack('V', 'V').yes().to('FL');
    expect(t.me.power('FL')).toBe(18_000);
    // Without Mousheen one standing unit is missing.
    t.until('battle', 'option').expect('battle');
    expect(t.me.rested('V')).toBe(true);
  });
  test('stays in the soul during other battles', () => {
    const t = scenario({ me: { V: GREEDON, soul: [MOUSHEEN] }, opp: { hand: 1 } });
    t.battle().attack('V', 'V').expect('guard');
  });
});

describe('the ride line', () => {
  test('Boshokku finds another one, for which Saasyou in the deck can pass', () => {
    const setup = (deck: string[]) =>
      scenario({
        phase: 'ride',
        me: { V: BOSHOKKU, hand: [G1, G2], ride: [GREEDON], soul: [GOUMAN], deck },
      });
    const t = setup([G3, 'D-BT11/FR14']);
    t.ride(GREEDON, G1).yes().pick('D-BT11/FR14');
    expect(t.me.zone('hand')).toEqual(['D-BT11/FR14']);
  });
  test('Gouman draws for showing Greedon in the ride deck', () => {
    const t = scenario({
      phase: 'ride',
      turn: 4,
      me: { V: GOUMAN, hand: 1, ride: [BOSHOKKU, GREEDON] },
    });
    t.ride(BOSHOKKU).yes().expect('main');
    expect(t.me.count('hand')).toBe(1);
  });
  test('Walzuure comes out of the soul for Greedon, but not when it was the vanguard itself', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: BOSHOKKU, hand: [G1, G1], ride: [GREEDON], soul: [WALZUURE], damage: 1 },
    });
    t.ride(GREEDON).first(WALZUURE).yes().to('FL');
    expect(t.me.at('FL')).toBe(WALZUURE);
    const self = scenario({ phase: 'ride', me: { V: WALZUURE, hand: [GREEDON], damage: 1 } });
    self.ride(GREEDON).expect('main');
  });
});

test('Heekou needs a second Heekou to bind', () => {
  const pair = scenario({ me: { V: GREEDON, soul: [HEEKOU, HEEKOU] }, opp: { hand: 0 } });
  pair.battle().attack('V', 'V').yes().to('BC');
  expect(pair.me.at('BC')).toBe(HEEKOU);
  expect(pair.me.zone('bind')).toEqual([HEEKOU]);
  const single = scenario({ me: { V: GREEDON, soul: [HEEKOU] }, opp: { hand: 1 } });
  single.battle().attack('V', 'V').expect('guard');
});

test('Desire Devils in the soul act from there', () => {
  const t = scenario({
    me: {
      V: GREEDON,
      soul: ['D-BT03/079', 'DZ-BT05/083', 'DZ-BT05/025', 'DZ-BT10/049', G1],
      deck: [G3],
      damage: 1,
    },
    opp: { FL: G2 },
  });
  t.act('D-BT03/079').act('DZ-BT05/083');
  expect(t.me.power('V')).toBe(23_000);
  expect(t.me.energy).toBe(1);
  t.act('DZ-BT05/025').pick(G1);
  expect(t.opp.zone('soul')).toEqual([G2]);
  t.act('DZ-BT10/049').pick(G3).to('FL');
  expect(t.me.at('FL')).toBe(G3);
  expect(t.me.zone('bind').toSorted()).toEqual(['DZ-BT05/025', 'DZ-BT05/083', 'DZ-BT10/049']);
});

test('Kodooku returns two or more Desire Devils, but only four make it stronger', () => {
  const devils = [GOUMAN, BOSHOKKU, FUUJO, KUVISGEE];
  const setup = { me: { V: GREEDON, FL: 'D-BT06/073', drop: devils }, opp: { hand: 1 } };
  const four = scenario(setup)
    .battle()
    .attack('FL', 'V')
    .pick(...devils);
  expect(four.me.power('FL')).toBe(20_000);
  expect(four.me.count('drop')).toBe(0);
  const one = scenario(setup).battle().attack('FL', 'V').pick(GOUMAN);
  expect(one.me.count('drop')).toBe(4);
  const two = scenario(setup).battle().attack('FL', 'V').pick(GOUMAN, FUUJO);
  expect(two.me.count('drop')).toBe(2);
  expect(two.me.power('FL')).toBe(10_000);
});

describe('the supporting cast', () => {
  const call = (id: string, me: SideSetup = {}) =>
    scenario({ me: { V: GREEDON, hand: [id], damage: 2, energy: 3, ...me } }).call(id, 'FL');

  test('units that call a partner from the soul', () => {
    const mucca = call('D-BT03/035', { soul: [G3, G1, G2] })
      .yes()
      .pick(G1, G2)
      .to('BL');
    expect(mucca.me.at('BL')).toBe(G3);
    const gahmettsu = scenario({
      me: { V: GREEDON, FL: 'D-BT04/074', hand: 1, soul: [G3], damage: 1 },
    });
    gahmettsu.act('FL').to('FR');
    expect(gahmettsu.me.at('FR')).toBe(G3);
    // Araakre only calls a differently named Desire Devil.
    const araakre = call('DZ-BT01/006', { soul: ['DZ-BT01/006', G3, GOUMAN] })
      .yes()
      .to('BL');
    expect(araakre.me.at('BL')).toBe(GOUMAN);
  });
  test('units that find Desire Devils', () => {
    const akuenn = call('DZ-BT05/025', { deck: [G1, FUUJO] })
      .yes()
      .pick(FUUJO);
    expect(akuenn.me.zone('hand')).toEqual([FUUJO]);
    const omonel = call('DZ-BT10/026', { deck: [G1, GREEDON] }).pick(GREEDON);
    // The found card is also the only one that can go to the soul.
    expect(omonel.me.zone('soul')).toEqual([GREEDON]);
    const dokusen = call('DZ-BT01/086', { drop: [GOUMAN, G3], soul: [GREEDON, FUUJO, KUVISGEE] }).pick(
      GOUMAN,
    );
    expect(dokusen.me.power('FL')).toBe(18_000);
    const stroller = call('D-BT11/070', { drop: [GOUMAN], soul: 1 }).yes();
    expect(stroller.me.zone('soul')).toEqual([GOUMAN]);
    expect(stroller.me.power('FL')).toBe(13_000);
  });
  test('Dofund charges and grows a critical with two Greedon in soul', () => {
    expect(call('D-SS02/003').yes().me.count('soul')).toBe(2);
    const t = scenario({
      me: { V: GREEDON, FL: 'D-SS02/003', soul: [GREEDON, ARVALI], damage: 1 },
      opp: { hand: 1 },
    });
    t.battle().attack('FL', 'V').yes();
    expect(t.me.critical('FL')).toBe(2);
  });
  test('Araakre cheers on the vanguard once per turn, more with four damage', () => {
    const t = scenario({ me: { V: GREEDON, FR: 'DZ-BT01/006', damage: 4 }, opp: { hand: 1 } });
    t.battle().attack('V', 'V').yes();
    expect([t.me.power('V'), t.me.power('FR')]).toEqual([18_000, 15_000]);
  });
  test('Boshokku strengthens Greedon from the soul with four damage', () => {
    const power = (damage: number) =>
      scenario({ me: { V: GREEDON, soul: [BOSHOKKU, BOSHOKKU], damage } }).me.power('V');
    expect([power(3), power(4)]).toEqual([13_000, 23_000]);
  });
  test('Phamaan adds a critical while it is alone', () => {
    const boost = (extra: SideSetup) => {
      const t = scenario({ me: { V: GREEDON, BC: 'D-BT06/042', damage: 1, ...extra }, opp: { hand: 1 } });
      t.battle().attack('V', 'V', true);
      if (t.asking.kind === 'option') t.yes();
      return t.me.critical('V');
    };
    expect(boost({})).toBe(2);
    expect(boost({ BL: G1 })).toBe(1);
  });
  test('Guutaran trades a drive check for power, Goutsuuk two cards for a Greedon', () => {
    const feast = (extra: SideSetup) =>
      scenario({ me: { V: GREEDON, ...FEAST, soul: [G1, G1, GREEDON, G1], ...extra }, opp: { hand: 0 } })
        .battle()
        .attack('V', 'V')
        .until('option')
        .yes()
        .pick(G1, G1);
    const guutaran = feast({ BL: 'D-BT10/043' }).yes().until('battle');
    expect([guutaran.me.power('V'), guutaran.me.drive()]).toEqual([28_000, 1]);
    const goutsuuk = feast({ BL: 'D-BT13/072' }).yes();
    expect(goutsuuk.me.zone('hand')).toEqual([GREEDON]);
  });
  test('Gouman makes guards come in pairs for the rest of the turn', () => {
    const t = scenario({
      me: { V: GREEDON, ...FEAST, BL: GOUMAN, soul: 2, damage: 1 },
      opp: { V: G3, hand: 3 },
    });
    t.battle().attack('V', 'V').noGuard().until('option').yes().yes().until('battle');
    expect(t.attack('V', 'V').expect('guard').atLeast).toBe(2);
  });
  test('Gouman is not held back by Fuujo, whose effect ends with the battle', () => {
    const t = scenario({
      me: { V: GREEDON, ...FEAST, BL: GOUMAN, soul: [FUUJO, G1, G1], damage: 1 },
      opp: { V: G3, hand: 3 },
    });
    t.battle().attack('V', 'V').yes().noGuard().until('option').yes().yes().until('battle');
    expect(t.attack('V', 'V').expect('guard').atLeast).toBe(2);
  });
  test('Fuujo does the same for one battle from the soul', () => {
    const t = scenario({ me: { V: GREEDON, soul: [FUUJO, FUUJO] }, opp: { hand: 3 } });
    t.battle().attack('V', 'V').yes();
    // The other one would change nothing any more.
    expect(t.expect('option').idle).toBe(true);
    expect(t.no().expect('guard').atLeast).toBe(2);
    expect(t.me.zone('soul')).toEqual([FUUJO]);
  });
});

describe('the rest of the household', () => {
  const ARAAKRE = 'DZ-BT01/006';

  test('Arvali eats like Greedon himself', () => {
    const t = scenario({ me: { V: ARVALI, ...FEAST, soul: 8 }, opp: { hand: 0 } });
    t.battle().attack('V', 'V').until('option').yes().pick(G1, G1).until('battle');
    expect([t.me.rested('V'), t.me.power('V'), t.me.count('soul')]).toEqual([false, 28_000, 10]);
  });
  test('Greedon Masques trades another Greedon for a Desire Devil', () => {
    const t = scenario({ me: { V: MASQUES, hand: [GREEDON], deck: [G1, GOUMAN, G3] } });
    t.act('V');
    expect(t.expect('cards').from).toHaveLength(1);
    t.pick(GOUMAN);
    expect([t.me.zone('hand'), t.me.zone('removed')]).toEqual([[GOUMAN], [GREEDON]]);
    expect(t.canAct('V')).toBe(false);
  });
  test('Mucca cheers after a persona ride only', () => {
    const gain = (first: string) => {
      const t = scenario({
        phase: 'ride',
        me: { V: first, FL: 'D-BT03/035', hand: [GREEDON] },
        opp: { hand: 1 },
      });
      t.ride(GREEDON).battle();
      const before = t.me.power('V');
      return t.attack('V', 'V').me.power('V') - before;
    };
    expect([gain(GREEDON), gain(G3)]).toEqual([5000, 0]);
  });
  test('Kuvisgee strengthens whatever a card calls, from the soul and with four damage', () => {
    const call = (damage: number) => {
      const t = scenario({
        me: { V: GREEDON, hand: [ARAAKRE], soul: [KUVISGEE, GOUMAN], damage, energy: 3 },
      });
      t.call(ARAAKRE, 'FL').yes().pick(GOUMAN).to('BL');
      return [t.me.power('FL'), t.me.power('BL')];
    };
    expect(call(4)).toEqual([10_000, 13_000]);
    expect(call(3)).toEqual([10_000, 8000]);
  });
  test('Omonel brings a card from the drop zone along when it is eaten', () => {
    const t = scenario({
      me: { V: GREEDON, FL: G2, FR: G2, BL: G1, BR: 'DZ-BT10/026', soul: 2, drop: [G3, G2] },
      opp: { hand: 0 },
    });
    t.battle().attack('V', 'V').until('option').yes().pick(G3);
    expect(t.me.zone('drop')).not.toContain(G3);
    expect(t.me.zone('soul')).toContain(G3);
  });
  test('Goujou and Saasyou guard better for a hungry Greedon', () => {
    const shield = (id: string, me: SideSetup) => {
      const t = scenario({
        active: 'opp',
        phase: 'battle',
        me: { V: GREEDON, hand: [id, G1], ...me },
        opp: { V: G3 },
      });
      return t.attack('V', 'V').guard(id).defending - 13_000;
    };
    expect([3, 4].map((damage) => shield(GOUJOU, { damage }))).toEqual([5000, 10_000]);
    expect(shield(GOUJOU, { V: G3, damage: 4 })).toBe(5000);
    const SAASYOU = 'D-BT11/FR14';
    expect(shield(SAASYOU, { soul: [GOUMAN, FUUJO] })).toBe(5000);
    expect(shield(SAASYOU, { soul: [GOUMAN, FUUJO, KUVISGEE] })).toBe(10_000);
    const t = scenario({ me: { V: GREEDON, FL: SAASYOU, soul: [GOUMAN, FUUJO, KUVISGEE] } });
    expect(t.me.power('FL')).toBe(15_000);
  });
});

describe('payments that are worth making although their own effect finds nothing', () => {
  test('Araakre spends energy with nobody to call, which Forcalor rewards', () => {
    const ARAAKRE = 'DZ-BT01/006';
    const t = scenario({
      me: { V: GREEDON, FL: G2, BL: 'DZ-BT03/008', hand: [ARAAKRE], soul: [ARAAKRE, G3], energy: 3 },
      opp: { hand: 0 },
    });
    t.call(ARAAKRE, 'FR').yes().battle().attack('FL', 'V', true).until('option').yes();
    expect([t.me.energy, t.me.at('BL'), t.me.count('hand')]).toEqual([0, null, 1]);
  });
  test('Mucca drops the last two cards of the soul, which completes the four for Kodooku', () => {
    const MUCCA = 'D-BT03/035';
    const spent = [GOUMAN, FUUJO];
    const dropped = [BOSHOKKU, KUVISGEE];
    const t = scenario({
      me: { V: GREEDON, FL: 'D-BT06/073', hand: [MUCCA], soul: spent, drop: dropped, damage: 1 },
      opp: { hand: 1 },
    });
    t.call(MUCCA, 'FR').yes().battle();
    t.attack('FL', 'V').pick(...spent, ...dropped);
    expect(t.me.power('FL')).toBe(20_000);
  });
  test('Gahmettsu discards Flauros, who goes to the empty soul', () => {
    const FLAUROS = 'DZ-SS11/008';
    const t = scenario({ me: { V: GREEDON, FL: 'D-BT04/074', hand: [FLAUROS], damage: 1 } });
    expect(t.act('FL').yes().me.zone('soul')).toEqual([FLAUROS]);
  });
  test('Goutsuuk fills the soul from hand without getting a Greedon back', () => {
    const t = scenario({
      me: { V: GREEDON, ...FEAST, BL: 'D-BT13/072', soul: 2, hand: 2 },
      opp: { hand: 0 },
    });
    t.battle().attack('V', 'V').until('option').yes().until('option').yes().until('battle');
    // Two cards were spent, then four units and two cards from hand came in.
    expect(t.me.count('soul')).toBe(2 - 2 + 4 + 2);
  });
});
