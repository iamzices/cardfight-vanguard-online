import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type Scenario, scenario } from '../../support/scenario.ts';

const FLAGBURG = 'D-BT03/009';
const AGGRESS = 'D-BT03/023';
const ASCENDANCE = 'D-BT03/050';
const HIGH_RATE = 'D-BT03/052';
const INROAD = 'D-BT03/113';
const INLET_PULSE = 'D-BT04/014';
const ROUSING = 'D-BT07/049';
const FLOAT = 'D-BT07/086';
const BILLOW = 'D-BT07/088';
const ERIANTHE = 'D-BT09/FR36';
const BALLISTIC = 'D-BT12/093';
const SHELLING = 'D-SS05/Re45';
const BOLD = 'DZ-BT02/059';
const BOATPELAGIC = 'DZ-BT05/036';
const COASTAL = 'DZ-BT05/108';
const AGULHAS = 'DZ-BT08/103';
const HEAVY_STRIKE = 'D-BT04/056';
const ADVANCE = 'D-BT04/120';
const ARICKS = 'D-BT07/028';
const MOULDY = 'D-BT09/095';
const WAVE_CREST = 'D-BT12/035';
const WISE = 'DZ-BT08/036';
const STENO = 'DZ-BT10/060';

describe('Flagship Dragon, Flagburg Dragon', () => {
  const board = { me: { V: FLAGBURG, damage: 1 }, opp: { FL: G2, FR: G1, BL: G1, hand: [G1, G1, G1] } };
  const attack = (before: number): Scenario =>
    scenario(board).battle().afterAttacks(before).attack('V', 'V').yes();

  test('draws from the third attack on', () => {
    expect(attack(1).me.count('hand')).toBe(0);
    expect(attack(2).me.count('hand')).toBe(1);
  });

  test('makes the opponent give up two rear-guards from the fourth', () => {
    const t = attack(3);
    expect(t.expect('cards', 'opp').min).toBe(2);
    t.pick('FR', 'BL');
    expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BL')]).toEqual([G2, null, null]);
    expect(t.expect('guard').atLeast).toBe(1);
  });

  test('gains power and can only be guarded with three cards at once from the fifth', () => {
    const t = attack(4).pick('FR', 'BL');
    const guard = t.expect('guard');
    expect([guard.atLeast, guard.targets[0]!.attack]).toEqual([3, 23_000]);
    expect(() => t.guard(G1, G1)).toThrow();
    t.guard(G1, G1, G1);
    expect(t.opp.count('hand')).toBe(0);
  });

  test('costs nothing while Rousing Breath Dragon is behind it in the fifth battle', () => {
    const t = scenario({ me: { V: FLAGBURG, BC: ROUSING }, opp: { hand: 1 } }).battle();
    t.afterAttacks(4).attack('V', 'V').yes();
    expect(t.me.power('V')).toBe(23_000);
    const early = scenario({ me: { V: FLAGBURG, BC: ROUSING }, opp: { hand: 1 } }).battle();
    expect(early.afterAttacks(3).attack('V', 'V').asking.kind).toBe('guard');
  });
});

test('Ascendance Assault and Inroad Shooter jump out of the soul when ridden over', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: INROAD, ride: [ASCENDANCE, FLAGBURG], hand: [G1, G1, INROAD] },
  });
  t.ride(ASCENDANCE, G1).to('BL');
  expect([t.me.at('BL'), t.me.power('BL')]).toEqual([INROAD, 10_000]);
  t.endTurn().until('ride');
  // The soul holds nothing else, so the cost is showing the Inroad Shooter in hand.
  t.ride(FLAGBURG, G1).yes().to('FL');
  expect(t.me.at('FL')).toBe(ASCENDANCE);
  expect(t.me.zone('hand')).toContain(INROAD);
});

describe('standing up again', () => {
  test('Ascendance Assault after another rear-guard attacks the vanguard, once', () => {
    const t = scenario({
      me: { V: FLAGBURG, FL: ASCENDANCE, FR: G2, damage: 2, rested: ['FL'] },
      opp: { hand: 0 },
    });
    t.battle().attack('FR', 'V').yes();
    expect(t.me.rested('FL')).toBe(false);
    expect(t.me.faceUpDamage).toBe(1);
  });

  test('Aggress Blue Dragon after fighting a rear-guard, not the vanguard', () => {
    const attack = (target: 'FL' | 'V', V = FLAGBURG) =>
      scenario({ me: { V, FL: AGGRESS, soul: 1 }, opp: { FL: G1, hand: 0 } })
        .battle()
        .attack('FL', target);
    expect(attack('FL').yes().me.rested('FL')).toBe(false);
    expect([attack('V').asking.kind, attack('FL', G3).asking.kind]).toEqual(['battle', 'battle']);
  });

  test('Inlet Pulse Dragon after the first battle, and the soul takes it after four', () => {
    const t = scenario({ me: { V: FLAGBURG, FL: INLET_PULSE, soul: 1 }, opp: { hand: 0 } });
    t.battle().attack('FL', 'V').yes();
    expect(t.me.rested('FL')).toBe(false);
    t.attack('FL', 'V');
    t.afterAttacks(2).endTurn().yes();
    expect(t.me.zone('soul')).toEqual([INLET_PULSE]);
    expect(t.me.count('hand')).toBe(1);
    // After three attacks the next question is the opponent's.
    const early = scenario({ me: { V: FLAGBURG, FL: INLET_PULSE }, opp: { hand: 0 } }).battle();
    expect(early.afterAttacks(3).endTurn().asking.side).toBe(1);
  });

  test('a unit chosen by High Rate Burst Dragon in the first battle', () => {
    const attack = (before: number): Scenario => {
      const me = { V: FLAGBURG, FL: G2, hand: [HIGH_RATE], damage: 1, soul: 1 };
      const t = scenario({ me, opp: { hand: 0 } })
        .call(HIGH_RATE, 'BL')
        .battle();
      return t.afterAttacks(before).attack('FL', 'V');
    };
    expect(attack(0).yes().me.rested('FL')).toBe(false);
    expect(attack(1).asking.kind).toBe('battle');
  });

  test('Float and Billow Assault when their attack hits and the vanguard still stands', () => {
    const t = scenario({ me: { V: FLAGBURG, FL: FLOAT, BL: BILLOW }, opp: { hand: 0 } });
    t.battle().attack('FL', 'V', true).first(FLOAT).yes().yes();
    expect([t.me.rested('FL'), t.me.rested('BL')]).toEqual([false, false]);
    const tired = scenario({ me: { V: FLAGBURG, FL: FLOAT, rested: ['V'] }, opp: { hand: 0 } });
    tired.battle().attack('FL', 'V').until('main', 'ride');
    expect(tired.active).toBe('opp');
  });

  test('Boatpelagic Dragon for energy or damage, and Coastal Assault behind it', () => {
    const t = scenario({
      me: { V: FLAGBURG, FL: BOATPELAGIC, BL: COASTAL, damage: 1, energy: 5 },
      opp: { hand: 0 },
    });
    t.battle().attack('FL', 'V', true).yes().choose(1).yes();
    expect([t.me.rested('FL'), t.me.rested('BL')]).toEqual([false, false]);
    expect([t.me.power('FL'), t.me.energy, t.me.faceUpDamage]).toEqual([23_000, 0, 1]);
  });
});

test('Shelling Cannon Dragon moves along the back row, and attacks from the centre', () => {
  const t = scenario({
    me: { V: FLAGBURG, BC: SHELLING, BR: G1, damage: 1 },
    opp: { hand: 0 },
  });
  expect(t.canAct('BR')).toBe(false);
  t.act('BC').to('BR');
  expect([t.me.at('BC'), t.me.at('BR')]).toEqual([G1, SHELLING]);
  expect(t.canAct('BR')).toBe(false);
  const centre = scenario({ me: { V: FLAGBURG, BC: SHELLING, damage: 1 }, opp: { hand: 0 } });
  centre.battle().yes().attack('BC', 'V');
  expect(centre.me.power('BC')).toBe(23_000);
  const early = scenario({ me: { V: FLAGBURG, BC: SHELLING, damage: 1 }, opp: { V: G2 } });
  expect(early.battle().asking.kind).toBe('battle');
});

test('Agulhas Assault teaches grade 3 Tear Dragons to intercept', () => {
  const t = scenario({
    active: 'opp',
    me: { V: FLAGBURG, FL: BOATPELAGIC, BL: AGULHAS, FR: G3, hand: 1 },
    opp: { FL: G2 },
  });
  t.battle().attack('FL', 'V');
  expect(t.expect('guard').intercept).toEqual([t.me.uid('FL')]);
  t.guard('FL');
  // A shield of 0, and 5,000 from Agulhas Assault on (RC).
  expect(t.defending).toBe(18_000);
});

test('Bold Brave Shooter boosts, then leaves its strength behind', () => {
  const t = scenario({ me: { V: FLAGBURG, BL: BOLD, FL: G2, FR: G2 }, opp: { hand: 0 } });
  t.battle().attack('FL', 'V', true).yes().pick('FR');
  expect([t.me.at('BL'), t.me.power('FR')]).toEqual([null, 15_000]);
});

test('Erianthe calls a unit back, and Ballistic Dragon guards best late in the turn', () => {
  const t = scenario({ me: { V: FLAGBURG, BL: ERIANTHE, hand: 1, drop: [G2], damage: 1 } });
  t.act('BL').pick(G2).to('FL');
  expect(t.me.power('FL')).toBe(15_000);

  const guard = (battle: number): number => {
    const s = scenario({ active: 'opp', me: { V: FLAGBURG, hand: [BALLISTIC, G1] }, opp: { FL: G3 } });
    s.battle()
      .afterAttacks(battle - 1)
      .attack('FL', 'V')
      .guard(BALLISTIC);
    return s.defending;
  };
  expect([guard(3), guard(4)]).toEqual([18_000, 28_000]);
});

test('Aricks stands up in the second battle only', () => {
  const attack = (battle: number): Scenario => {
    const t = scenario({ me: { V: FLAGBURG, FL: ARICKS, soul: 1 }, opp: { hand: 0 } }).battle();
    return t.afterAttacks(battle - 1).attack('FL', 'V');
  };
  const second = attack(2).yes();
  expect([second.me.rested('FL'), second.me.power('FL')]).toEqual([false, 15_000]);
  expect([attack(1).asking.kind, attack(3).asking.kind]).toEqual(['battle', 'battle']);
});

test('Steno strengthens its column on your turn, Heavy Strike itself for the whole turn', () => {
  const me = { V: FLAGBURG, FL: HEAVY_STRIKE, BL: STENO, FR: G2 };
  const t = scenario({ me, opp: { hand: 0 } });
  expect([t.me.power('FL'), t.me.power('BL'), t.me.power('FR')]).toEqual([15_000, 8000, 10_000]);
  t.battle().attack('FL', 'V');
  expect(t.me.power('FL')).toBe(20_000);
  expect(scenario({ active: 'opp', me }).me.power('FL')).toBe(10_000);
});

test('Advance of Great Cause and Mouldy Shooter protect the flagship', () => {
  const t = scenario({ active: 'opp', me: { V: FLAGBURG, hand: [ADVANCE, G1] }, opp: { FL: G3 } });
  t.battle().attack('FL', 'V').blitz(ADVANCE);
  expect(t.defending).toBe(33_000);
  const m = scenario({ active: 'opp', me: { V: FLAGBURG, BL: MOULDY, hand: [MOULDY, G1] }, opp: { FL: G3 } });
  expect(m.me.power('BL')).toBe(10_000);
  m.battle().attack('FL', 'V').guard(MOULDY);
  expect(m.defending).toBe(23_000);
});

test('Wave-crest Brave Shooter finds the flagship or pays you back', () => {
  const call = (deck: string[]) =>
    scenario({ me: { V: FLAGBURG, hand: [WAVE_CREST], damage: 1, deck } })
      .call(WAVE_CREST, 'BL')
      .yes();
  const found = call([G1, ASCENDANCE, INROAD]).pick(ASCENDANCE);
  expect([found.me.zone('hand'), found.me.faceUpDamage]).toEqual([[ASCENDANCE], 0]);
  const missed = call([G1, INROAD]).pick();
  expect([missed.me.count('hand'), missed.me.faceUpDamage]).toEqual([0, 1]);

  const t = scenario({ me: { V: FLAGBURG, FL: G2, BL: WAVE_CREST }, opp: { hand: 0 } }).battle();
  t.afterAttacks(3).attack('FL', 'V', true).yes();
  expect(t.me.zone('soul')).toEqual([WAVE_CREST]);
});

test('Wise Brave Shooter salvages a Tear Dragon, and boosts', () => {
  const t = scenario({ me: { V: FLAGBURG, hand: [WISE], energy: 3, drop: [G3, BOATPELAGIC] } });
  t.call(WISE, 'BL').yes().to('FL');
  expect([t.me.at('FL'), t.me.energy]).toEqual([BOATPELAGIC, 0]);
  expect(t.battle().expect('battle').attackers).toContainEqual(
    expect.objectContaining({ uid: t.me.uid('FL'), booster: t.me.uid('BL') }),
  );
});
