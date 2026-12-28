import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const EYES = 'D-LBT04/002';
const GIFT = 'DZ-LBT02/003';
const GRADE_1 = 'D-LBT04/077';
const GRADE_2 = 'D-LBT04/059';
const THERETHEAS = 'D-LBT04/010';
const JUNNO = 'D-LBT04/029';
const RUEBOA = 'D-LBT04/054';
const NOORTJE = 'D-LBT04/058';
const ASTER = 'DZ-LBT01/027';
const LURUMI = 'DZ-LBT01/062';
const PAASTI = 'DZ-LBT01/070';
const REIRIN = 'DZ-LBT02/015';
const WHIERO = 'DZ-LBT02/041';
const ARAHEIL = 'DZ-LBT02/058';
const LEVRANC = 'DZ-SS08/Re36';
const STILLE_NACHT = 'DZ-LBT02/019';
const TRIGGER = 'D-LBT01/103';

describe('Gorgon Eyes, Siana', () => {
  test('counts guardians and the front row, so guarding with enough cards takes her bonus away', () => {
    const board = { me: { V: EYES }, opp: { FL: G1, BC: G1, hand: 4 } };
    const t = scenario(board);
    t.battle().attack('V', 'V');
    expect([t.me.critical('V'), t.me.drive()]).toEqual([2, 3]);
    t.guard(G1);
    expect([t.me.critical('V'), t.me.drive()]).toEqual([2, 3]);
    t.guard(G1);
    expect([t.me.critical('V'), t.me.drive()]).toEqual([1, 2]);
    // One guardian: three drive checks. Two guardians: two.
    expect(t.noGuard().me.count('hand')).toBe(2);
  });

  test('gets +15000 power for a trigger unit when she is attacked', () => {
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      me: { V: EYES, hand: [TRIGGER, G1] },
      opp: { FL: G3 },
    });
    t.attack('FL', 'V').yes();
    expect(t.me.power('V')).toBe(28_000);
    expect(t.me.zone('soul')).toEqual([TRIGGER]);
  });

  test('petrifies a rear-guard that nobody blocked, unless the opponent discards', () => {
    const attack = (from: 'FL' | 'V', me: SideSetup = {}, opp: SideSetup = {}) => {
      const t = scenario({
        active: 'opp',
        phase: 'battle',
        me: { V: EYES, ...me },
        opp: { FL: G3, FR: G2, hand: 1, ...opp },
      });
      return t.attack(from, 'V');
    };
    const t = attack('FL');
    t.expect('cards', 'opp');
    t.pick();
    expect([t.opp.at('FL'), t.opp.zone('bind')]).toEqual([null, [G3]]);
    const paid = attack('FL').pick(G1);
    expect([paid.opp.at('FL'), paid.opp.count('hand')]).toEqual([G3, 0]);
    expect(attack('FL', {}, { hand: 0 }).opp.at('FL')).toBeNull();
    const guarded = attack('FL', { hand: [G1] }).guard(G1);
    expect(guarded.opp.at('FL')).toBe(G3);
    expect(attack('V').until('battle').opp.at('V')).toBe(G3);
  });
});

describe('Gorgon Gift, Siana', () => {
  test('calls a unit or takes a blitz order from five cards, then turns back resting', () => {
    const t = scenario({
      phase: 'ride',
      me: {
        V: EYES,
        hand: [GIFT],
        deck: [G1, TRIGGER, STILLE_NACHT, 'D-LBT01/047', ASTER, G2],
      },
      opp: { hand: 1 },
    });
    // One card is drawn for the persona ride, whose name she shares.
    t.ride(GIFT);
    const offered = t.ids(t.expect('cards').from);
    expect(offered).toEqual([STILLE_NACHT, ASTER, G2]);
    t.pick(G2).to('FL');
    expect(t.me.power('V')).toBe(23_000);
    t.endTurn();
    expect([t.me.at('V'), t.me.rested('V')]).toEqual([EYES, true]);
    // That ride is no persona ride.
    expect(t.me.count('hand')).toBe(1);
  });

  test('only turns into a card whose original name is Gorgon Eyes, Siana', () => {
    const t = scenario({ me: { V: GIFT, soul: [GIFT] }, opp: { hand: 0 } });
    t.endTurn();
    expect(t.me.at('V')).toBe(GIFT);
  });
});

test('Whiero returns for energy and rides Gorgon Gift with a persona ride, if nothing was ridden yet', () => {
  const t = scenario({ me: { V: EYES, drop: [WHIERO], energy: 3, deck: [G2, GIFT] } });
  t.act(WHIERO).to('BL');
  expect(t.me.power('BL')).toBe(10_000);
  t.act('BL').pick(GIFT).until('main');
  expect([t.me.at('V'), t.me.power('V')]).toEqual([GIFT, 23_000]);
  const after = scenario({
    phase: 'ride',
    me: { V: EYES, BL: WHIERO, hand: [EYES], deck: [G1, G2, GIFT] },
  });
  after.ride(EYES).act('BL').pick(GIFT).until('main');
  // One persona ride, not two.
  expect(after.me.power('V')).toBe(23_000);
  const blocked = scenario({ me: { V: EYES, drop: [WHIERO], energy: 3 }, opp: { FL: G1 } });
  expect(blocked.canAct(WHIERO)).toBe(false);
  expect(scenario({ me: { V: GIFT, BL: WHIERO } }).canAct('BL')).toBe(false);
});

test('The smaller Sianas clear the front row and take back a trigger or blitz order', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: GRADE_1, ride: [GRADE_2], hand: 1 },
    opp: { FL: G2, FR: G1, BL: G1 },
  });
  t.ride(GRADE_2).yes();
  expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BL')]).toEqual([null, null, G1]);
  expect(t.me.count('hand')).toBe(1);
  const three = scenario({
    phase: 'ride',
    me: { V: GRADE_2, ride: [EYES], hand: [G2], drop: [G1, STILLE_NACHT, TRIGGER] },
  });
  three.ride(EYES);
  expect(three.expect('cards').from).toHaveLength(2);
  three.pick(STILLE_NACHT);
  expect(three.me.zone('hand')).toEqual([STILLE_NACHT]);
});

describe('Friends who clear the front row', () => {
  test('Theretheas sends a unit home and is stronger for every open circle', () => {
    const t = scenario({
      me: { V: EYES, hand: [THERETHEAS], damage: 1 },
      opp: { FL: G2, FR: G2, BL: G1, hand: 1 },
    });
    t.call(THERETHEAS, 'FL');
    // Front row only.
    expect(t.expect('cards').from).toHaveLength(2);
    t.pick('FL').battle().attack('FL', 'V').yes();
    expect([t.me.power('FL'), t.me.count('hand')]).toEqual([15_000, 0]);
    const empty = scenario({ me: { V: EYES, FL: THERETHEAS, damage: 1 }, opp: { hand: 1 } });
    empty.battle().attack('FL', 'V').yes();
    expect([empty.me.power('FL'), empty.me.count('hand')]).toEqual([20_000, 1]);
  });

  test('Junno pays with a trigger unit for +10000', () => {
    const board = { V: EYES, FL: JUNNO };
    const t = scenario({ me: { ...board, soul: [TRIGGER, G1] }, opp: { FR: G2 } });
    t.act('FL').pick(TRIGGER).pick('FR');
    expect([t.opp.at('FR'), t.me.power('V'), t.me.power('FL')]).toEqual([null, 23_000, 20_000]);
    const plain = scenario({ me: { ...board, soul: [G1] } });
    expect(plain.act('FL').me.power('V')).toBe(13_000);
  });

  test('Aster is paid with a Siana or trigger card only, and stands for an empty front row', () => {
    const t = scenario({
      me: { V: EYES, hand: [ASTER], soul: [G1, GRADE_1], damage: 1 },
      opp: { FL: G2, hand: 1 },
    });
    t.call(ASTER, 'FL').pick('FL').yes();
    expect([t.me.power('FL'), t.me.zone('soul')]).toEqual([20_000, [G1]]);
    t.battle().attack('FL', 'V').noGuard().attack('V', 'V').yes();
    expect(t.me.rested('FL')).toBe(false);
    const nobody = scenario({ me: { V: EYES, hand: [ASTER], soul: [G1] } });
    nobody.call(ASTER, 'FL').expect('main');
  });

  test('Noortje and Paasti send the whole front row home', () => {
    const opp = { FL: G2, FR: G2, BC: G1, hand: 1 };
    const t = scenario({ me: { V: EYES, FL: NOORTJE, soul: 1 }, opp });
    t.battle().attack('FL', 'V').yes();
    expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BC')]).toEqual([null, null, G1]);
    expect(t.me.power('FL')).toBe(18_000);
    const paasti = scenario({ me: { V: EYES, hand: [PAASTI], soul: [TRIGGER], energy: 3 }, opp });
    paasti.call(PAASTI, 'FL').yes();
    expect([paasti.opp.at('FL'), paasti.opp.at('FR')]).toEqual([null, null]);
    paasti.endTurn().yes();
    expect(paasti.me.zone('hand')).toEqual([PAASTI]);
  });

  test('Reirin charges the soul when nobody is there, and stands a unit after a persona ride', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: EYES, FL: G2, FR: G2, hand: [EYES, REIRIN], rested: ['FL'] },
      opp: { hand: 1 },
    });
    t.ride(EYES).call(REIRIN, 'BL').yes();
    expect(t.me.count('soul')).toBe(2);
    t.battle().attack('V', 'V').yes();
    // A unit that stands already may be chosen as well.
    expect(t.expect('cards').from).toHaveLength(2);
    t.pick('FL');
    expect([t.me.rested('FL'), t.me.at('BL')]).toEqual([false, null]);
    const plain = scenario({
      me: { V: EYES, FL: G2, BL: REIRIN, rested: ['FL'] },
      opp: { hand: 1 },
    });
    plain.battle().attack('V', 'V').yes();
    expect([plain.me.rested('FL'), plain.me.count('hand')]).toEqual([true, 1]);
  });

  test('Lurumi strengthens a unit for open circles when she boosts Siana', () => {
    const t = scenario({ me: { V: EYES, BC: LURUMI, soul: [TRIGGER] }, opp: { FL: G1, hand: 1 } });
    expect(t.me.power('BC')).toBe(10_000);
    t.battle().attack('V', 'V', true).yes().pick('V');
    expect(t.me.power('V')).toBe(18_000);
  });
});

describe('Friends who protect Siana', () => {
  const attacked = (me: SideSetup) =>
    scenario({
      active: 'opp',
      phase: 'battle',
      me: { V: EYES, hand: [G1], ...me },
      opp: { FL: G3, hand: 1 },
    }).attack('FL', 'V');

  test('Rueboa and Levranc go to the soul for power', () => {
    const rueboa = attacked({ BC: RUEBOA }).yes();
    expect([rueboa.me.power('V'), rueboa.me.zone('soul')]).toEqual([23_000, [RUEBOA]]);
    const levranc = attacked({ BC: LEVRANC, energy: 3 }).yes();
    expect(levranc.me.power('V')).toBe(28_000);
    // Rueboa also helps when Siana attacks, Levranc does not.
    const own = scenario({ me: { V: EYES, BC: RUEBOA, BL: LEVRANC, energy: 3 }, opp: { hand: 1 } });
    own.battle().attack('V', 'V').yes();
    expect(own.me.power('V')).toBe(23_000);
    own.expect('guard');
  });

  test('Levranc takes a card from the soul', () => {
    const t = scenario({ me: { V: EYES, hand: [LEVRANC], damage: 1, soul: [GRADE_1], deck: [TRIGGER] } });
    t.call(LEVRANC, 'BL').yes().pick(TRIGGER);
    expect([t.me.zone('hand'), t.me.zone('soul')]).toEqual([[TRIGGER], [GRADE_1]]);
  });

  test('Araheil recycles a Siana when called or guarding from hand', () => {
    const t = scenario({ me: { V: EYES, hand: [ARAHEIL], drop: [GIFT] } });
    t.call(ARAHEIL, 'FL').pick(GIFT).choose(0);
    expect(t.me.zone('soul')).toEqual([GIFT]);
    const guard = attacked({ hand: [ARAHEIL, G1], drop: [EYES] })
      .guard(ARAHEIL)
      .pick(EYES)
      .choose(1);
    expect(guard.me.zone('deck').at(-1)).toBe(EYES);
  });
});
