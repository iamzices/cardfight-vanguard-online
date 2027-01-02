import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const KIWAME = 'D-TB01/007';
const TOKU = 'D-TB01/030';
const SENTOU = 'D-TB01/068';
const MUTSUNOKAMI = 'D-TB01/069';
const KIWAME_SENTOU = 'D-TB04/004';
const ATTIRE = 'DZ-TB02/006';
const INVESTIGATION = 'DZ-TB02/168';
const FORGE = 'DZ-TB02/T01';

const ride = (me: SideSetup, opp: SideSetup = {}): Scenario => scenario({ phase: 'ride', me, opp });

describe('the ride line of Mutsunokami Yoshiyuki', () => {
  test('draws for who went second', () => {
    const me = { V: MUTSUNOKAMI, ride: [SENTOU], hand: [G0], deck: [G2] };
    expect(ride(me).ride(SENTOU).me.zone('hand')).toEqual([G2]);
    expect(scenario({ phase: 'ride', turn: 5, me }).ride(SENTOU).me.count('hand')).toBe(0);
  });

  describe('from grade 1 to grade 2', () => {
    const me = { V: SENTOU, ride: [TOKU, KIWAME], hand: 1, deck: [G0, INVESTIGATION] };
    const begin = (opp: SideSetup): Scenario =>
      ride(me, opp).ride(TOKU).first(TOKU).pick(INVESTIGATION).first(SENTOU).yes();

    test('brings a Forge token and an investigation, and retires a unit of the back row', () => {
      const t = begin({ BL: G1, FL: G1 }).pick('BL');
      expect([t.opp.at('BL'), t.opp.at('FL'), t.me.zone('soul')]).toEqual([null, G1, [SENTOU]]);
      expect([t.me.zone('order'), t.me.zone('hand')]).toEqual([[FORGE], [INVESTIGATION]]);
    });

    test('charges soul if nobody is retired', () => {
      const t = begin({ FL: G1 }).until('main');
      expect([t.opp.at('FL'), t.me.count('soul')]).toEqual([G1, 2]);
      const kept = begin({ BL: G1 }).pick().until('main');
      expect([kept.opp.at('BL'), kept.me.count('soul')]).toEqual([G1, 2]);
    });
  });

  test('retires another one under its grade 3, or draws', () => {
    for (const id of [KIWAME, KIWAME_SENTOU]) {
      const begin = (opp: SideSetup): Scenario =>
        ride({ V: TOKU, ride: [id], hand: 1, soul: 1, deck: [G0] }, opp)
          .ride(id)
          .yes();
      const t = begin({ BL: G1 }).pick(G1).pick('BL');
      expect([t.opp.at('BL'), t.me.count('hand')]).toEqual([null, 0]);
      const none = begin({ FL: G1 }).until('main');
      expect([none.opp.at('FL'), none.me.zone('hand')]).toEqual([G1, [G0]]);
    }
  });

  test('has a little more power in your turn as rear-guards', () => {
    const t = scenario({ me: { FL: SENTOU, FR: TOKU } });
    expect([t.me.power('FL'), t.me.power('FR')]).toEqual([10_000, 12_000]);
  });
});

describe('Mutsunokami Yoshiyuki Kiwame', () => {
  test('is a little stronger while nobody stands in the back row of your opponent', () => {
    const power = (opp: SideSetup): number =>
      scenario({ active: 'opp', me: { V: KIWAME }, opp }).me.power('V');
    expect([power({ FL: G2 }), power({ BC: G1 })]).toEqual([15_000, 13_000]);
  });

  test('retires a unit of the back row, and gets power for each open circle there', () => {
    const attackWith = (opp: SideSetup): Scenario =>
      scenario({ me: { V: KIWAME, damage: 1 }, opp: { hand: 1, ...opp } })
        .battle()
        .attack('V', 'V')
        .yes();
    const two = attackWith({ BL: G1, BR: G1, FR: G1 }).pick('BR');
    // The circle that it has just emptied counts.
    expect([two.opp.at('BR'), two.attacking]).toEqual([null, 23_000]);
    expect(attackWith({ BL: G1 }).attacking).toBe(30_000);
    // Nobody is there to be retired.
    const none = attackWith({ FL: G2 });
    expect([none.opp.at('FL'), none.attacking]).toEqual([G2, 30_000]);
  });
});

describe('Mutsunokami Yoshiyuki Kiwame Sentou', () => {
  test('retires any rear-guard, and gets power for each open circle of the back row', () => {
    const t = scenario({ me: { V: KIWAME_SENTOU, damage: 2 }, opp: { FL: G2, BL: G1 } }).act('V');
    t.pick('FL');
    expect([t.opp.at('FL'), t.me.power('V'), t.canAct('V')]).toEqual([null, 23_000, false]);
  });

  describe('as it attacks a vanguard', () => {
    const me = { V: KIWAME_SENTOU, hand: [KIWAME_SENTOU], deck: [G0, G2, G3, G1] };
    const attackWith = (more: SideSetup = {}): Scenario =>
      scenario({ me: { ...me, ...more }, opp: { hand: 1, FL: G2 } })
        .battle()
        .attack('V', 'V');

    test('puts a copy of itself into soul, and calls one of seven cards', () => {
      const t = attackWith().yes();
      expect(t.expect('cards')).toMatchObject({ min: 0, max: 1 });
      expect(t.expect('cards').from).toHaveLength(7);
      t.pick(G3).to('FL').expect('guard');
      expect([t.me.at('FL'), t.me.zone('soul')]).toEqual([G3, [KIWAME_SENTOU]]);
    });

    test('calls two with two grade 3 forms in soul', () => {
      const t = attackWith({ soul: [KIWAME] }).yes();
      t.pick(G3, G2).to('FL').to('FR').expect('guard');
      expect([t.me.at('FL'), t.me.at('FR')]).toEqual([G3, G2]);
    });

    test('does nothing as it attacks a rear-guard', () => {
      scenario({ me, opp: { hand: 1, FL: G2 } })
        .battle()
        .attack('V', 'FL')
        .expect('guard');
    });

    test('may pay with one damage card after a persona ride', () => {
      const t = ride({ ...me, damage: 1 })
        .ride(KIWAME_SENTOU)
        .battle()
        .attack('V', 'V')
        .yes();
      t.pick(G3).to('FL');
      expect([t.me.at('FL'), t.me.faceUpDamage, t.me.zone('soul')]).toEqual([G3, 0, [KIWAME_SENTOU]]);
    });
  });
});

describe('Mutsunokami Yoshiyuki Ceremonial Attire', () => {
  test('retires a rear-guard for the power of the center column', () => {
    const t = scenario({ me: { V: ATTIRE, FL: G2, BC: G1, energy: 6 }, opp: { FL: G2, BL: G1 } }).act('V');
    t.pick('FL');
    expect([t.opp.at('FL'), t.opp.at('BL'), t.me.energy]).toEqual([null, G1, 3]);
    expect([t.me.power('V'), t.me.power('BC'), t.me.power('FL')]).toEqual([18_000, 13_000, 10_000]);
    expect(t.canAct('V')).toBe(false);
  });

  test('draws two cards', () => {
    const t = scenario({ me: { V: ATTIRE, damage: 2, deck: [G0, G2] } }).act('V');
    expect([t.me.zone('hand'), t.me.faceUpDamage, t.canAct('V')]).toEqual([[G0, G2], 1, false]);
  });

  test('strengthens the attack of a rear-guard while you have five cards in hand', () => {
    const attackWith = (hand: number, from: 'V' | 'FL' = 'FL'): Scenario =>
      scenario({ me: { V: ATTIRE, FL: G2, hand }, opp: { hand: 1 } })
        .battle()
        .attack(from, 'V');
    const t = attackWith(5);
    expect([t.attacking, attackWith(4).attacking, attackWith(5, 'V').attacking]).toEqual([
      15_000, 10_000, 13_000,
    ]);
    expect(t.until('battle').me.power('FL')).toBe(10_000);
  });
});

describe('Special Investigation: Bunkyuu Tosahan', () => {
  const [HIZEN, NANKAI] = ['DZ-TB02/012', 'DZ-TB02/031'];

  test('finds Hizen Tadahiro, or Nankaitarouchouson with another copy', () => {
    const find = (order: string[]): string[] => {
      const t = scenario({ me: { V: ATTIRE, hand: [INVESTIGATION], order, deck: [HIZEN, NANKAI] } });
      t.play(INVESTIGATION);
      return t.ids(t.expect('cards').from);
    };
    expect([find([]), find([INVESTIGATION])]).toEqual([[HIZEN], [HIZEN, NANKAI]]);
  });

  test('rests for energy', () => {
    const t = scenario({ me: { V: ATTIRE, order: [INVESTIGATION] } }).act(INVESTIGATION);
    expect([t.me.energy, t.canAct(INVESTIGATION)]).toEqual([1, false]);
  });
});
