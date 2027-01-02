import { describe, expect, test } from 'vitest';
import type { Circle } from '#engine';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const KIWAME = 'D-TB01/006';
const TOKU = 'D-TB01/029';
const SENTOU = 'D-TB01/066';
const KASEN = 'D-TB01/067';
const KIWAME_SENTOU = 'D-TB04/003';
const ATTIRE = 'DZ-TB02/005';
const INVESTIGATION = 'DZ-TB02/167';
const FORGE = 'DZ-TB02/T01';

/** Rear-guards on every circle. */
const rears: Partial<Record<Circle, string>> = { FL: G2, FR: G2, BL: G1, BC: G1, BR: G1 };

const ride = (me: SideSetup): Scenario => scenario({ phase: 'ride', me });

describe('the ride line of Kasen Kanesada', () => {
  test('draws for who went second', () => {
    const me = { V: KASEN, ride: [SENTOU], hand: [G0], deck: [G2] };
    expect(ride(me).ride(SENTOU).me.zone('hand')).toEqual([G2]);
    expect(scenario({ phase: 'ride', turn: 5, me }).ride(SENTOU).me.count('hand')).toBe(0);
  });

  test('brings a Forge token, an investigation, and power', () => {
    const t = ride({ V: SENTOU, ride: [TOKU, KIWAME], hand: 1, deck: [G0, INVESTIGATION] }).ride(TOKU);
    expect(t.expect('stack').items.map(({ def }) => def)).toEqual([SENTOU, SENTOU, TOKU]);
    t.first(SENTOU).yes().first(SENTOU).pick(INVESTIGATION).expect('main');
    expect([t.me.zone('order'), t.me.zone('hand')]).toEqual([[FORGE], [INVESTIGATION]]);
    expect(t.me.power('V')).toBe(20_000);
  });

  test('charges soul and strengthens its grade 3, be it the Sentou', () => {
    for (const id of [KIWAME, KIWAME_SENTOU]) {
      const t = ride({ V: TOKU, ride: [id], hand: 1, deck: [G0] }).ride(id);
      expect([t.me.power('V'), t.me.zone('soul')]).toEqual([18_000, [TOKU, G0]]);
    }
    expect(
      ride({ V: TOKU, hand: [G3] })
        .ride(G3)
        .me.zone('soul'),
    ).toEqual([TOKU]);
  });

  test('has a little more power in your turn as rear-guards', () => {
    const t = scenario({ me: { FL: SENTOU, FR: TOKU } });
    expect([t.me.power('FL'), t.me.power('FR')]).toEqual([10_000, 12_000]);
  });
});

describe('Kasen Kanesada Kiwame', () => {
  const use = (...resting: Circle[]): Scenario =>
    scenario({ me: { V: KIWAME, ...rears, soul: 1 }, opp: { hand: 3 } })
      .act('V')
      .pick(...resting);

  test('gets 5000 for each unit that it rests', () => {
    const t = use('FL', 'BL', 'BC');
    expect([t.me.power('V'), t.me.count('soul')]).toEqual([28_000, 0]);
    const resting = (['FL', 'FR', 'BL', 'BC', 'BR'] as const).filter((circle) => t.me.rested(circle));
    expect(resting).toEqual(['FL', 'BL', 'BC']);
    expect(t.canAct('V')).toBe(false);
  });

  test('has to be guarded with two cards at once from 30000 on', () => {
    const attacking = (...resting: Circle[]): number =>
      use(...resting)
        .battle()
        .attack('V', 'V')
        .expect('guard').atLeast;
    expect([attacking('FL', 'BL', 'BC'), attacking('FL', 'FR', 'BL', 'BC')]).toEqual([1, 2]);
  });

  test('counts the boost for that', () => {
    // 28000 of its own, and 8000 of the unit behind it
    const t = use('FL', 'FR', 'BL').battle().attack('V', 'V', true);
    expect([t.attacking, t.expect('guard').atLeast]).toEqual([36_000, 2]);
  });
});

describe('Kasen Kanesada Kiwame Sentou', () => {
  const me = { V: KIWAME_SENTOU, hand: [G0, KIWAME_SENTOU], deck: 30 };

  test('puts a copy of itself into soul for power and another drive check', () => {
    const t = scenario({ me, opp: { hand: 3 } })
      .battle()
      .attack('V', 'V')
      .yes();
    expect([t.attacking, t.me.drive(), t.me.zone('soul')]).toEqual([23_000, 3, [KIWAME_SENTOU]]);
    expect(t.expect('guard').atLeast).toBe(1);
    t.noGuard();
    expect(t.me.count('hand')).toBe(4);
  });

  test('may put a Kasen Kanesada Kiwame from a circle into soul as well', () => {
    const t = scenario({ me: { V: KIWAME_SENTOU, FL: KIWAME, FR: TOKU, hand: [G0] } });
    t.battle().attack('V', 'V').yes();
    expect([t.me.at('FL'), t.me.at('FR'), t.me.zone('soul')]).toEqual([null, TOKU, [KIWAME]]);
  });

  test('has to be guarded with three cards at once with two grade 3 forms in soul', () => {
    const attackWith = (soul: string[]): Scenario =>
      scenario({ me: { ...me, soul }, opp: { hand: 3 } })
        .battle()
        .attack('V', 'V')
        .yes();
    expect(attackWith([KIWAME]).expect('guard').atLeast).toBe(3);
    expect(attackWith([TOKU]).expect('guard').atLeast).toBe(1);
  });

  test('may pay with one damage card after a persona ride', () => {
    const t = ride({ V: KIWAME_SENTOU, hand: [KIWAME_SENTOU], damage: 1 }).ride(KIWAME_SENTOU);
    t.battle().attack('V', 'V').yes().until('battle', 'main');
    expect([t.me.faceUpDamage, t.me.count('soul')]).toEqual([0, 1]);
  });
});

describe('Kasen Kanesada Ceremonial Attire', () => {
  const use = (...resting: Circle[]): Scenario =>
    scenario({ me: { V: ATTIRE, ...rears }, opp: { hand: 3 } })
      .act('V')
      .pick(...resting);

  test('gets 5000 for each unit that it rests', () => {
    const t = use('FL', 'BL');
    expect([t.me.power('V'), t.canAct('V')]).toEqual([23_000, false]);
    const resting = (['FL', 'FR', 'BL', 'BC', 'BR'] as const).filter((circle) => t.me.rested(circle));
    expect(resting).toEqual(['FL', 'BL']);
  });

  test('does more the stronger it is as it attacks', () => {
    /** Its power, the cards in your hand, the power of the front row, its critical, and how many have to guard. */
    const attackWith = (t: Scenario, boost = false): number[] => {
      t.battle().attack('V', 'V', boost);
      const { atLeast } = t.expect('guard');
      return [t.attacking, t.me.count('hand'), t.me.power('FR'), t.me.critical('V'), atLeast];
    };
    expect(attackWith(use('FL', 'BL', 'BR'))).toEqual([28_000, 0, 10_000, 1, 1]);
    const four = ['FL', 'FR', 'BL', 'BR'] as const;
    expect(attackWith(use(...four))).toEqual([33_000, 1, 15_000, 1, 1]);
    expect(attackWith(use(...four), true)).toEqual([41_000, 1, 15_000, 2, 1]);
    // A persona ride draws a card as well, and gives the front row 10000.
    const t = scenario({ phase: 'ride', me: { V: ATTIRE, ...rears, hand: [ATTIRE] }, opp: { hand: 3 } });
    t.ride(ATTIRE)
      .act('V')
      .pick(...four);
    expect(attackWith(t, true)).toEqual([51_000, 2, 25_000, 2, 3]);
  });
});

describe('Special Investigation: Keichou Kumamoto', () => {
  const [KOKINDENJU, JIZOU] = ['DZ-TB02/014', 'DZ-TB02/057'];

  test('finds Kokindenjunotachi, or Jizou Yukihira with another copy', () => {
    const find = (order: string[]): string[] => {
      const t = scenario({ me: { V: ATTIRE, hand: [INVESTIGATION], order, deck: [KOKINDENJU, JIZOU] } });
      t.play(INVESTIGATION);
      return t.ids(t.expect('cards').from);
    };
    expect([find([]), find([INVESTIGATION])]).toEqual([[KOKINDENJU], [KOKINDENJU, JIZOU]]);
  });

  test('rests at the beginning of the battle phase to stand a rear-guard', () => {
    const begin = (V: string): Scenario =>
      scenario({ me: { V, FL: G2, rested: ['FL'], order: [INVESTIGATION] } }).battle();
    expect(begin(ATTIRE).yes().me.rested('FL')).toBe(false);
    begin(TOKU).expect('battle');
  });
});
