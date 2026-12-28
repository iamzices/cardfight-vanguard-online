import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const VIOLENCE = 'D-SD02/001'; // Diabolos, "Violence" Bruce
const VIAMANCE = 'D-BT09/005'; // Diabolos, "Viamance" Bruce
const UNRIVALED = 'D-BT04/004'; // Diabolos, "Unrivaled" Bruce
const EDEN = 'D-BT01/004';
const LENARD = 'D-BT02/004';
const STEVE = 'D-SD02/003';
const JAMIL = 'D-BT09/024';

/** A turn from the beginning of the ride phase on, where most Bruce enter the Final Rush. */
const rush = (me: SideSetup, opp: SideSetup = {}): Scenario =>
  scenario({ phase: 'ride', fresh: true, me: { V: VIOLENCE, ...me }, opp: { hand: 0, ...opp } }).until(
    'main',
  );

describe('Diabolos, "Violence" Bruce', () => {
  test('starts the Final Rush in the ride phase, for this turn only', () => {
    const t = rush({ FL: EDEN });
    expect(t.me.power('FL')).toBe(15_000);
    t.endTurn().until('main');
    expect(t.active).toBe('opp');
    expect(t.me.power('FL')).toBe(10_000);
  });
  test('stands the front row for five cards from the soul', () => {
    const t = rush({ FL: EDEN, FR: G2, BL: G1, soul: 5 });
    t.battle().attack('FL', 'V', true).until('battle');
    t.attack('FR', 'V').until('battle');
    t.attack('V', 'V').yes().until('battle');
    expect([t.me.rested('FL'), t.me.rested('FR'), t.me.rested('BL')]).toEqual([false, false, true]);
    // Eden was stood up by a card effect.
    expect(t.me.critical('FL')).toBe(2);
    expect(t.me.critical('FR')).toBe(1);
  });
  test('cannot do so outside the Final Rush', () => {
    const t = scenario({ me: { V: VIOLENCE, FL: G2, soul: 5 }, opp: { hand: 1 } });
    t.battle().attack('V', 'V').expect('guard');
  });
});

describe('Diabolos, "Unrivaled" Bruce', () => {
  test('stands up with the whole front row and then checks a single trigger', () => {
    const t = rush({ V: UNRIVALED, FL: G2, rested: ['FL'], soul: 5, damage: 1 });
    expect(t.me.drive()).toBe(3);
    t.battle().attack('V', 'V').until('option').yes();
    expect([t.me.rested('V'), t.me.rested('FL')]).toEqual([false, false]);
    expect(t.me.drive()).toBe(1);
  });
  test('is found by Impediment Slicer and keeps the Final Rush that is already on', () => {
    const t = rush({ FL: 'DZ-SS01/Re10', FR: EDEN, deck: [G1, UNRIVALED], soul: [G1], damage: 1 }, { V: G3 });
    t.act('FL').pick(UNRIVALED);
    expect(t.me.at('V')).toBe(UNRIVALED);
    expect(t.me.rested('V')).toBe(false);
    expect(t.me.at('FL')).toBeNull();
    expect(t.me.power('FR')).toBe(15_000);
  });
  test('may be missing from the deck, which Impediment Slicer searches all the same', () => {
    const t = rush({ FL: 'DZ-SS01/Re10', damage: 1 }, { V: G3 }).act('FL');
    expect(t.expect('cards').from).toEqual([]);
    expect(t.expect('cards').among).toHaveLength(t.me.count('deck'));
    t.pick();
    expect([t.me.at('V'), t.me.at('FL')]).toEqual([VIOLENCE, null]);
  });
});

describe('Diabolos, "Viamance" Bruce', () => {
  const team = { V: VIAMANCE, FL: EDEN, BL: STEVE, damage: 2 };
  test('reaches the Final Burst against a grade 3, through the next turn of the opponent', () => {
    const t = scenario({ me: { ...team, FR: JAMIL }, opp: { V: G3, hand: 0 } });
    expect(t.me.power('FR')).toBe(10_000);
    t.battle();
    expect(t.me.power('FR')).toBe(20_000);
    expect(t.me.power('FL')).toBe(15_000);
    t.endTurn().until('main');
    expect(t.active).toBe('opp');
    expect(t.me.power('FR')).toBe(20_000);
    t.endTurn().until('main');
    expect(t.me.power('FR')).toBe(10_000);
  });
  test('stays at the Final Rush against a lower grade, and gets neither with a stranger in the team', () => {
    const early = scenario({ me: { ...team, FR: JAMIL }, opp: { V: G2 } }).battle();
    expect([early.me.power('FL'), early.me.power('FR')]).toEqual([15_000, 10_000]);
    const mixed = scenario({ me: { ...team, FR: G2 }, opp: { V: G3 } }).battle();
    expect(mixed.me.power('FL')).toBe(10_000);
  });
  test('stands a column of Diabolos when it attacks', () => {
    const t = scenario({
      me: { ...team, FR: JAMIL, rested: ['FL', 'BL', 'FR'] },
      opp: { V: G3, hand: 1 },
    });
    t.battle().attack('V', 'V').yes().to('BL');
    expect([t.me.rested('FL'), t.me.rested('BL'), t.me.rested('FR')]).toEqual([false, false, true]);
    expect(t.me.power('FL')).toBe(20_000);
    expect(t.me.critical('FL')).toBe(2);
    // With units in a single column there is nothing to ask.
    const single = scenario({ me: { ...team, rested: ['FL', 'BL'] }, opp: { V: G3, hand: 1 } });
    single.battle().attack('V', 'V').yes().expect('guard');
    expect([single.me.rested('FL'), single.me.rested('BL')]).toEqual([false, false]);
    // Without a team there is nothing to pay for.
    const alone = scenario({ me: { V: VIAMANCE, damage: 2 }, opp: { V: G3, hand: 1 } });
    expect(alone.battle().attack('V', 'V').expect('option').idle).toBe(true);
  });
  test('triggers Greg and Derek once each as it begins', () => {
    const t = scenario({
      me: { V: VIAMANCE, FL: 'D-BT09/065', BL: 'D-BT12/042', soul: 2, spent: 1 },
      opp: { V: G3, hand: 3 },
    });
    t.battle().first('D-BT12/042').yes();
    expect(t.me.faceUpDamage).toBe(1);
    expect([t.me.power('FL'), t.me.power('BL')]).toEqual([18_000, 13_000]);
    t.attack('FL', 'V', true);
    expect(t.expect('guard').atLeast).toBe(2);
    t.until('battle').endTurn();
    expect(t.me.at('BL')).toBeNull();
  });
});

describe('Lenard', () => {
  test('battles a whole column in the Final Rush and collects for every hit', () => {
    const t = rush({ FL: LENARD, soul: [G2, G3], deck: [G1, G0, G0] }, { V: G2, FL: G1, BL: G1, FR: G1 });
    t.battle();
    // Units in the back row can be picked as well.
    expect(t.expect('battle').attackers.find((a) => a.uid === t.me.uid('FL'))!.targets).toHaveLength(4);
    t.attack('FL', 'BL').pick(G3).to('FR').pick(G2).to('BC').until('battle');
    expect([t.opp.at('FL'), t.opp.at('BL'), t.opp.at('FR')]).toEqual([null, null, G1]);
    expect([t.me.at('FR'), t.me.at('BC')]).toEqual([G3, G2]);
    expect(t.me.count('soul')).toBe(2);
  });
  test('attacks like anybody else before that', () => {
    const t = scenario({ me: { V: VIOLENCE, FL: LENARD }, opp: { FL: G1, BL: G1 } }).battle();
    expect(t.expect('battle').attackers.find((a) => a.uid === t.me.uid('FL'))!.targets).toHaveLength(2);
  });
});

test('Mabel gives Triple Drive, which adds nothing to a unit that has it already', () => {
  const drive = (V: string): number =>
    rush({ V, BC: 'D-BT02/016', damage: 1 }, { hand: 1 }).battle().attack('V', 'V', true).yes().me.drive();
  expect(drive(VIOLENCE)).toBe(3);
  expect(drive(UNRIVALED)).toBe(3);
});

test('Patrick drags units onto the guardian circle, two of them in the Final Burst', () => {
  const t = scenario({
    me: { V: VIAMANCE, FL: 'D-BT10/020', soul: 1 },
    opp: { V: G3, FL: G2, FR: G2, BL: G3, hand: 1 },
  });
  t.battle().attack('FL', 'V').yes().pick('FL', 'BL');
  expect([t.opp.at('FL'), t.opp.at('BL'), t.opp.at('FR')]).toEqual([null, null, G2]);
  // The grade 2 brings its shield along, the grade 3 has none.
  expect(t.defending).toBe(18_000);
  t.noGuard().until('battle');
  expect(t.opp.zone('drop').toSorted()).toEqual([G2, G3]);
});

test('Deryck feeds a unit to the soul, retires by its size and fills the field', () => {
  const t = rush(
    { FL: 'D-BT03/004', BL: G1, soul: 7, deck: [G1, G2, G3, G0, 'D-BT12/068'], damage: 1 },
    { FL: G2, FR: G2, BL: G1 },
  );
  t.act('FL').pick('BL').pick('FL', 'FR');
  // Eight cards in soul retire two units, which leaves four open circles.
  expect(t.expect('cards').from).toHaveLength(4);
  t.pick(G2, G3).to('FR').to('BR');
  expect([t.me.at('FR'), t.me.at('BR')]).toEqual([G2, G3]);
  expect(t.me.count('soul')).toBe(8 + 2);
});

test('Geno stands its column when the vanguard attacks, and slips away at the end of the turn', () => {
  const t = scenario({
    me: { V: VIAMANCE, FL: 'D-BT12/020', BL: STEVE, rested: ['FL', 'BL'], soul: [EDEN, G1, G1], damage: 4 },
    opp: { V: G3, hand: 0 },
  });
  t.battle().attack('V', 'V').first('D-BT12/020').yes().pick(G1, G1).no().until('battle');
  expect([t.me.rested('FL'), t.me.rested('BL')]).toEqual([false, false]);
  expect(t.me.power('FL')).toBe(15_000);
  t.endTurn().yes().pick(EDEN);
  expect(t.me.at('FL')).toBeNull();
  expect(t.me.zone('hand')).toContain(EDEN);
});

test('Julian soul-charges by damage and calls as many units', () => {
  const t = rush({ FL: 'D-BT06/004', soul: [G2], deck: [G1, G3, 'D-BT01/077'], damage: 5 }, { hand: 1 });
  t.battle().attack('FL', 'V').yes();
  expect(t.me.power('FL')).toBe(23_000);
  expect(t.expect('cards').max).toBe(2);
  t.pick(G2, G3).to('BC').to('BR');
  expect(t.me.count('soul')).toBe(1);
});

describe('late helpers', () => {
  test('Orlindo is called for energy when discarded, and rebuilds the front row', () => {
    const t = scenario({
      phase: 'ride',
      turn: 5,
      me: { V: 'D-SD02/002', hand: ['DZ-SS08/Re09'], ride: [VIOLENCE], energy: 3 },
    });
    t.ride(VIOLENCE).yes().to('BC');
    expect(t.me.at('BC')).toBe('DZ-SS08/Re09');
    const late = rush({ BC: 'DZ-SS08/Re09', FL: EDEN, FR: EDEN, BL: LENARD });
    late.battle().attack('FL', 'V').yes().pick('BL').to('FL').until('battle');
    expect([late.me.at('FL'), late.me.at('FR'), late.me.at('BL')]).toEqual([LENARD, null, null]);
    expect(late.me.count('hand')).toBe(1);
  });
  test('Hines recovers a damage when a card retires it in the Final Rush', () => {
    const t = rush({ hand: ['DZ-SS15/Re16'], drop: [EDEN], soul: 1, spent: 1 }, { V: G3 });
    t.call('DZ-SS15/Re16', 'BL').pick(EDEN);
    expect(t.me.power('BL')).toBe(18_000);
    t.battle().endTurn().yes().pick(G1);
    expect(t.me.at('BL')).toBeNull();
    expect(t.me.faceUpDamage).toBe(1);
  });
  test('Nile only becomes a wall after Bruce was hit this turn', () => {
    const NILE = 'D-SS02/017';
    const shieldAfterHitOn = (target: 'V' | 'FL', V = VIOLENCE): number => {
      const t = scenario({
        active: 'opp',
        phase: 'battle',
        me: { V, FL: G2, hand: [NILE, G1] },
        opp: { V: G3, FL: G3 },
      });
      t.attack('FL', target).noGuard().until('battle').attack('V', 'V').guard(NILE);
      return t.defending - 13_000;
    };
    expect(shieldAfterHitOn('V')).toBe(20_000);
    expect(shieldAfterHitOn('FL')).toBe(5000);
    expect(shieldAfterHitOn('V', G3)).toBe(5000);
  });
});

test('Eli reveals two teammates, calls one and boosts in the Final Rush', () => {
  const t = rush({ hand: ['DZ-BT04/006'], deck: [G1, EDEN, G2, STEVE, G3], energy: 0 });
  // The beginning of the ride phase brought three energy.
  t.call('DZ-BT04/006', 'BL').yes().pick(EDEN, STEVE).pick(EDEN).to('FL');
  expect(t.me.at('FL')).toBe(EDEN);
  expect(t.me.zone('soul')).toEqual([STEVE]);
  t.battle();
  const eden = t.expect('battle').attackers.find((a) => a.uid === t.me.uid('FL'))!;
  expect(eden.booster).toBe(t.me.uid('BL'));
});

test('nullifying a player does not end the Final Rush, which is a state', () => {
  const t = rush({ FL: EDEN });
  t.match.game.modify({ on: [], side: 0, rule: { nullified: true } }, 'turn', 1);
  expect(t.me.power('FL')).toBe(15_000);
});

describe('the supporting cast', () => {
  /** Attacks from the front left with one card of an idle opponent in the way of the battle ending. */
  const attackWith = (id: string, me: SideSetup = {}, opp: SideSetup = {}, boost = false): Scenario =>
    rush({ FL: id, ...me }, { hand: 1, ...opp })
      .battle()
      .attack('FL', 'V', boost);
  const calm = (id: string, me: SideSetup = {}, opp: SideSetup = {}): Scenario =>
    scenario({ me: { V: VIOLENCE, FL: id, ...me }, opp: { hand: 1, ...opp } });

  test('attackers that get stronger in the Final Rush', () => {
    expect(attackWith('D-SS02/004').me.power('FL')).toBe(20_000);
    expect(calm('D-SS02/004').battle().attack('FL', 'V').me.power('FL')).toBe(10_000);
    expect(attackWith('D-BT02/071', { soul: 1 }).yes().me.power('FL')).toBe(28_000);
    expect(calm('D-BT02/071', { soul: 1 }).battle().attack('FL', 'V').yes().me.power('FL')).toBe(18_000);
    expect(attackWith('D-BT02/074', { damage: 2 }).yes().me.power('FL')).toBe(20_000);
    expect(attackWith('D-PR/080', { damage: 1 }).yes().pick('FL').me.power('FL')).toBe(23_000);
    const meryl = attackWith('D-BT03/071', { soul: 1 }).yes();
    expect([meryl.me.power('FL'), meryl.me.power('V')]).toEqual([12_000, 23_000]);
  });
  test('attackers that want a booster, and boosters that shine', () => {
    expect(attackWith('D-BT06/071', { BL: G1 }, {}, true).me.power('FL')).toBe(15_000);
    expect(attackWith('D-BT06/071').me.power('FL')).toBe(10_000);
    expect(attackWith(G2, { BL: 'D-BT10/072' }, {}, true).me.power('BL')).toBe(13_000);
    const chester = rush({ BC: 'D-BT02/079' }, { hand: 1 }).battle().attack('V', 'V', true);
    expect(chester.me.power('BC')).toBe(13_000);
    expect(attackWith(G2, { BL: 'D-BT02/079' }, {}, true).me.power('BL')).toBe(8000);
    // Acrobat Presenter charges twice in the Final Rush.
    expect(attackWith(G2, { BL: 'D-SD02/008' }, {}, true).me.count('soul')).toBe(2);
    const calmly = calm(G2, { BL: 'D-SD02/008' }).battle().attack('FL', 'V', true);
    expect(calmly.me.count('soul')).toBe(1);
  });
  test('units that keep the opponent from intercepting', () => {
    const intercepts = (t: Scenario): number => t.expect('guard').intercept.length;
    const wall = { FL: G2, FR: G2 };
    expect(intercepts(attackWith(G2, {}, wall))).toBe(2);
    expect(intercepts(attackWith('D-SS01/014', {}, wall))).toBe(0);
    expect(intercepts(attackWith(G3, { BL: 'D-BT03/076' }, wall, true))).toBe(0);
    expect(intercepts(attackWith(G2, { BL: 'D-BT03/076' }, wall, true))).toBe(2);
    const grantory = rush({ FL: 'D-BT02/033', soul: 1 }, { ...wall, hand: 1 }).act('FL');
    expect(grantory.me.power('FL')).toBe(15_000);
    expect(intercepts(grantory.battle().attack('FL', 'V'))).toBe(0);
  });
  test('units that help from the main phase', () => {
    const bryan = rush({ FL: 'D-BT03/032', BL: G1, soul: 2 }).act('FL');
    expect([bryan.me.power('V'), bryan.me.power('FL'), bryan.me.power('BL')]).toEqual([18_000, 18_000, 8000]);
    expect(bryan.me.critical('V')).toBe(2);
    const wade = rush({ BL: 'D-BT04/082' }).act('BL');
    expect([wade.me.power('V'), wade.me.zone('soul')]).toEqual([23_000, ['D-BT04/082']]);
    const jared = rush({ FL: 'D-SS01/014', soul: 1, damage: 1 }).act('FL').pick('V');
    expect(jared.me.power('V')).toBe(23_000);
    const regina = rush({ BL: 'D-BT03/015', FL: G1, FR: G1, soul: [G3], damage: 1 })
      .act('BL')
      .pick(G3)
      .to('FL');
    expect([regina.me.power('FL'), regina.me.power('BL')]).toEqual([23_000, 18_000]);
  });
  test('Nate battles the whole front row after paying for it', () => {
    const t = rush({ FL: 'D-BT03/069', soul: 1, damage: 1 }, { FL: G2, FR: G2, BL: G1, hand: 1 }).act('FL');
    t.battle().attack('FL', 'V');
    expect(t.expect('guard').targets).toHaveLength(3);
    expect(t.me.power('FL')).toBe(18_000);
  });
  test('units that count the soul or your damage when called', () => {
    const call = (id: string, me: SideSetup = {}) => rush({ hand: [id], ...me }).call(id, 'BL');
    expect(call('D-BT04/040', { soul: 7 }).me.power('BL')).toBe(18_000);
    const lyle = call('D-BT04/021', { damage: 1, deck: [G1, G3] })
      .yes()
      .pick(G3)
      .to('FL');
    expect([lyle.me.power('BL'), lyle.me.at('FL'), lyle.me.zone('soul')]).toEqual([15_000, G3, [G1]]);
    const shena = call('D-BT06/041', { FL: G2, deck: [G3] })
      .yes()
      .pick(G3)
      .to('FR');
    expect([shena.me.at('FR'), shena.me.zone('soul')]).toEqual([G3, [G2]]);
    // An order cannot be called, so that only the soul is left for it.
    const ORDER = 'DZ-BT13/055';
    const swallowed = call('D-BT06/041', { FL: G2, deck: [ORDER] }).yes();
    expect(swallowed.expect('cards').from).toEqual([]);
    expect(swallowed.pick().me.zone('soul')).toEqual([G2, ORDER]);
    // Regina brings the other two back from the soul.
    const fromSoul = (id: string) =>
      rush({ BL: 'D-BT03/015', FL: G1, FR: G1, soul: [id], damage: 5 })
        .act('BL')
        .pick(id)
        .to('FL');
    expect(fromSoul('D-BT06/072').me.power('FL')).toBe(10_000 + 20_000 + 10_000);
    expect(fromSoul('D-BT06/074').me.count('soul')).toBe(2 + 4);
  });
  test('Emmett helps any Bruce and rewards the grade 4', () => {
    const call = (V: string) =>
      rush({ V, hand: ['D-SS02/016'], damage: 1, spent: 1 })
        .call('D-SS02/016', 'FL')
        .yes();
    const violence = call(VIOLENCE);
    expect([violence.me.power('V'), violence.me.power('FL'), violence.me.count('soul')]).toEqual([
      18_000, 18_000, 0,
    ]);
    const unrivaled = call(UNRIVALED);
    expect([unrivaled.me.faceUpDamage, unrivaled.me.count('soul')]).toEqual([1, 1]);
  });
  test('Belinda charges every main phase, Stefanie and Davan feed on the company', () => {
    const belinda = rush({ BL: 'D-BT03/077' });
    expect([belinda.me.power('BL'), belinda.me.count('soul')]).toEqual([13_000, 1]);
    const stefanie = rush({ BC: 'D-BT04/081', FL: G2 });
    expect([stefanie.me.power('V'), stefanie.me.power('BC'), stefanie.me.power('FL')]).toEqual([
      18_000, 8000, 10_000,
    ]);
    const davan = rush({ FL: 'D-BT04/073', FR: G2, rested: ['FL', 'FR'], soul: 5 }, { hand: 1 });
    davan.battle().attack('V', 'V').yes();
    expect(davan.me.power('FL')).toBe(23_000);
  });
  test('Reese charges for a hit on the vanguard, Ivanka swaps the attacker for a card', () => {
    const reese = rush({ FL: 'D-BT04/077', BL: G1 }).battle().attack('FL', 'V', true).pick('V');
    expect([reese.me.count('soul'), reese.me.power('V')]).toEqual([2, 23_000]);
    const ivanka = rush({ FL: G2, BL: 'D-BT06/025', damage: 1 }).battle().attack('FL', 'V', true).yes();
    expect([ivanka.me.at('FL'), ivanka.me.zone('deck').at(-1), ivanka.me.count('hand')]).toEqual([
      null,
      G2,
      1,
    ]);
    expect(ivanka.me.power('V')).toBe(18_000);
  });
  test('Trish guards better in the Final Burst, on the turn of the opponent', () => {
    const TRISH = 'D-BT09/071';
    const t = scenario({ me: { V: VIAMANCE, hand: [TRISH, G1] }, opp: { V: G3, hand: 0 } });
    t.battle().endTurn().until('battle').attack('V', 'V').guard(TRISH);
    expect(t.defending).toBe(13_000 + 10_000);
    const calmly = scenario({
      active: 'opp',
      phase: 'battle',
      me: { V: VIAMANCE, hand: [TRISH, G1] },
      opp: { V: G3 },
    });
    calmly.attack('V', 'V').guard(TRISH);
    expect(calmly.defending).toBe(13_000 + 5000);
  });
  test('Natalia, under any of her names, guards better against a grade 3', () => {
    const defence = (id: string, V: string) => {
      const t = scenario({ active: 'opp', phase: 'battle', me: { V: VIOLENCE, hand: [id, G1] }, opp: { V } });
      return t.attack('V', 'V').guard(id).defending - 13_000;
    };
    for (const id of ['D-BT02/035', 'D-PR/506', 'D-PR/801'])
      expect([defence(id, G2), defence(id, G3)]).toEqual([15_000, 20_000]);
  });
  test('the ride line pulls Matt back out and cashes in a unit', () => {
    const steve = scenario({
      phase: 'ride',
      turn: 2,
      me: { V: 'D-SD02/004', hand: 1, ride: [STEVE] },
    });
    steve.ride(STEVE).until('main');
    expect(steve.me.at('BC')).toBe('D-SD02/004');
    expect(steve.me.count('soul')).toBe(1);
    const richard = scenario({
      phase: 'ride',
      turn: 4,
      me: { V: STEVE, BC: G0, hand: 1, ride: ['D-SD02/002'] },
    });
    richard.ride('D-SD02/002').yes();
    expect([richard.me.at('BC'), richard.me.count('hand')]).toEqual([null, 1]);
  });
  test('the Violence Yell is a blitz order for that Bruce alone', () => {
    const YELL = 'D-BT02/081';
    const attacked = (V: string) =>
      scenario({ active: 'opp', phase: 'battle', me: { V, hand: [YELL, G1] }, opp: { V: G3 } }).attack(
        'V',
        'V',
      );
    const t = attacked(VIOLENCE).blitz(YELL);
    expect(t.defending).toBe(33_000);
    expect(attacked(VIAMANCE).expect('guard').blitz).toHaveLength(0);
  });
});

describe('the rest of the team', () => {
  test('Eden retires a unit when he hits', () => {
    const hit = (opp: SideSetup) => {
      const t = scenario({ me: { V: VIOLENCE, FL: EDEN, BL: G1, damage: 1 }, opp: { hand: 0, ...opp } });
      t.battle().attack('FL', 'V', true).until('option', 'battle');
      return t;
    };
    const t = hit({ FL: G2 }).yes();
    expect([t.opp.at('FL'), t.me.faceUpDamage]).toEqual([null, 0]);
    expect(hit({}).expect('option').idle).toBe(true);
  });
  test('Jamil brings a teammate from the soul to an open circle', () => {
    const t = scenario({
      me: { V: VIAMANCE, FR: G2, hand: [JAMIL], soul: [EDEN, G3], deck: [G1], damage: 1 },
    });
    t.call(JAMIL, 'FL').yes().pick(EDEN);
    expect(t.expect('circle').circles.toSorted()).toEqual(['BC', 'BL', 'BR']);
    t.to('BL');
    expect([t.me.at('BL'), t.me.zone('soul').toSorted()]).toEqual([EDEN, [G1, G3]]);
  });
  test('Richard is stronger in the Final Rush once he left the vanguard circle', () => {
    expect(rush({ FL: 'D-SD02/002' }).me.power('FL')).toBe(15_000);
    expect(scenario({ me: { V: VIOLENCE, FL: 'D-SD02/002' } }).me.power('FL')).toBe(10_000);
  });
  test('Acrobat Presenter charges as an attacker too', () => {
    const t = rush({ FL: 'D-SD02/008' }, { hand: 1 }).battle().attack('FL', 'V');
    expect(t.me.count('soul')).toBe(2);
  });
  test('Impediment Slicer guards with 15000 for the grade 4 Bruce', () => {
    const shield = (V: string) => {
      const t = scenario({
        active: 'opp',
        phase: 'battle',
        me: { V, hand: ['DZ-SS01/Re10', G1] },
        opp: { V: G3 },
      });
      return t.attack('V', 'V').guard('DZ-SS01/Re10').defending - 13_000;
    };
    expect([shield(UNRIVALED), shield(VIOLENCE)]).toEqual([15_000, 5000]);
  });
  test('Orlindo runs onto the field when he is discarded for the ride', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: 'D-SD02/002', BL: G1, hand: ['DZ-SS08/Re09', G1], ride: [VIOLENCE], energy: 3 },
    });
    t.ride(VIOLENCE, 'DZ-SS08/Re09').yes();
    expect(t.expect('circle').circles.toSorted()).toEqual(['BC', 'BR']);
    t.to('BC');
    expect([t.me.at('BC'), t.me.energy]).toEqual(['DZ-SS08/Re09', 0]);
  });
  test('Orlindo also comes when he is charged into the soul', () => {
    const t = scenario({
      me: { V: VIAMANCE, hand: [JAMIL], deck: ['DZ-SS08/Re09'], damage: 1, energy: 3 },
    });
    // Jamil charges him and could call him as well, but leaves him there.
    t.call(JAMIL, 'FL').yes().pick().yes().to('BL');
    expect([t.me.at('BL'), t.me.count('soul'), t.me.energy]).toEqual(['DZ-SS08/Re09', 0, 0]);
  });
});

describe('payments that are worth making although their own effect finds nothing', () => {
  const PATRICK = 'D-BT10/020';

  test('Deryck feeds the soul before the Final Rush, and his teammates spend it there', () => {
    const t = scenario({
      me: { V: VIAMANCE, FL: PATRICK, BL: 'D-BT03/004', damage: 1 },
      opp: { V: G3, hand: 1 },
    });
    t.act('BL').pick('BL').battle().attack('FL', 'V').yes();
    expect([t.me.at('BL'), t.me.count('soul'), t.me.count('drop')]).toEqual([null, 0, 1]);
  });
  test('Patrick frees the over trigger that Crucial Dragon needs in the drop zone', () => {
    const OVER = 'D-BT01/016';
    const t = rush({ FL: PATRICK, FR: 'D-SS05/006', BR: G1, soul: [OVER] }, { V: G3, hand: [G1, G2, G0] });
    t.battle().attack('FL', 'V').yes().noGuard().until('battle');
    t.attack('FR', 'V').yes().yes();
    expect(t.me.zone('removed')).toEqual([OVER]);
    expect(t.expect('guard').hand).toHaveLength(1);
  });
  test('Orlindo spends energy without a free circle, which Forcalor rewards', () => {
    const t = scenario({
      phase: 'ride',
      me: {
        V: 'D-SD02/002',
        FL: G2,
        BL: 'DZ-BT03/008',
        BC: G1,
        BR: G1,
        hand: ['DZ-SS08/Re09'],
        ride: [VIOLENCE],
        energy: 3,
      },
      opp: { hand: 0 },
    });
    t.ride(VIOLENCE).yes().battle().attack('FL', 'V', true).until('option').yes();
    expect([t.me.energy, t.me.at('BL'), t.me.count('hand')]).toEqual([0, null, 1]);
  });
});
