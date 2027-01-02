import { describe, expect, test } from 'vitest';
import { G0, G1, G2, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const KIWAME = 'D-TB01/008';
const TOKU = 'D-TB01/031';
const SENTOU = 'D-TB01/070';
const YAMANBAGIRI = 'D-TB01/071';
const KIWAME_SENTOU = 'D-TB04/005';
const ATTIRE = 'DZ-TB02/007';
const CHOUGI = 'DZ-TB02/010';
const INVESTIGATION = 'DZ-TB02/166';
const FORGE = 'DZ-TB02/T01';

const ride = (me: SideSetup): Scenario => scenario({ phase: 'ride', me });

describe('the ride line of Yamanbagiri Kunihiro', () => {
  test('draws for who went second', () => {
    const me = { V: YAMANBAGIRI, ride: [SENTOU], hand: [G0], deck: [G2] };
    expect(ride(me).ride(SENTOU).me.zone('hand')).toEqual([G2]);
    expect(scenario({ phase: 'ride', turn: 5, me }).ride(SENTOU).me.count('hand')).toBe(0);
  });

  test('brings a Forge token, an investigation, and a card for a price', () => {
    const me = { V: SENTOU, ride: [TOKU, KIWAME], hand: 1, damage: 1, deck: [G0, INVESTIGATION] };
    const t = ride(me).ride(TOKU);
    t.first(SENTOU).yes().first(SENTOU).yes().pick(INVESTIGATION).expect('main');
    expect([t.me.zone('order'), t.me.zone('hand')]).toEqual([[FORGE], [G0, INVESTIGATION]]);
    expect(t.me.faceUpDamage).toBe(0);
  });

  test('swaps a card for another copy of its grade 3, be it the Sentou that has come', () => {
    for (const id of [KIWAME, KIWAME_SENTOU]) {
      const t = ride({ V: TOKU, ride: [id], hand: [G0, G1], deck: [KIWAME_SENTOU, KIWAME] });
      t.ride(id, G1).yes();
      // In the deck only the printed name counts.
      expect(t.ids(t.expect('cards').from)).toEqual([KIWAME]);
      t.pick(KIWAME);
      expect([t.me.zone('hand'), t.me.zone('drop')]).toEqual([[KIWAME], [G1, G0]]);
    }
  });

  test('has a little more power in your turn as rear-guards', () => {
    const t = scenario({ me: { FL: SENTOU, FR: TOKU } });
    expect([t.me.power('FL'), t.me.power('FR')]).toEqual([10_000, 12_000]);
  });
});

describe('Yamanbagiri Kunihiro Kiwame', () => {
  const me = { V: KIWAME, hand: [G2], deck: [G0, G1, G1] };
  const attackWith = (more: SideSetup): Scenario =>
    scenario({ me: { ...me, ...more }, opp: { hand: 1 } })
      .battle()
      .attack('V', 'V');

  test('draws and calls a unit as it attacks', () => {
    const t = attackWith({ damage: 1 }).yes().pick(G2).to('FL');
    expect([t.me.at('FL'), t.me.zone('hand'), t.me.faceUpDamage]).toEqual([G2, [G0], 0]);
    const kept = attackWith({ damage: 1 }).yes().pick();
    expect(kept.me.zone('hand')).toEqual([G2, G0]);
  });

  test('pays with itself from soul as well, and with no other card', () => {
    const t = attackWith({ soul: [G1, KIWAME] })
      .yes()
      .pick(G2)
      .to('FL');
    expect([t.me.zone('soul'), t.me.zone('drop')]).toEqual([[G1], [KIWAME]]);
    attackWith({ soul: [G1, TOKU, KIWAME_SENTOU] }).expect('guard');
  });

  test('lets you say how to pay', () => {
    const t = attackWith({ damage: 1, soul: [KIWAME] }).yes();
    expect(t.expect('option').options).toHaveLength(2);
    t.choose('Soul-Blast').pick().expect('guard');
    expect([t.me.faceUpDamage, t.me.count('soul')]).toEqual([1, 0]);
  });

  test('has more critical after a persona ride', () => {
    const t = ride({ V: KIWAME, hand: [KIWAME] }).ride(KIWAME);
    expect([t.me.critical('V'), scenario({ me: { V: KIWAME } }).me.critical('V')]).toEqual([2, 1]);
  });
});

describe('Yamanbagiri Kunihiro Kiwame Sentou', () => {
  const me = { V: KIWAME_SENTOU, FL: G2, BL: G1 };

  test('strengthens the front row with two grade 3 forms in soul', () => {
    const t = scenario({ me: { ...me, soul: [KIWAME, KIWAME_SENTOU] } });
    expect([t.me.power('V'), t.me.power('FL'), t.me.power('BL'), t.me.critical('V')]).toEqual([
      18_000, 15_000, 8000, 2,
    ]);
    const other = scenario({ me: { ...me, soul: [KIWAME, TOKU] } });
    expect([other.me.power('V'), other.me.critical('V')]).toEqual([13_000, 1]);
    const waiting = scenario({ active: 'opp', me: { ...me, soul: [KIWAME, KIWAME] } });
    expect([waiting.me.power('V'), waiting.me.critical('V')]).toEqual([13_000, 1]);
  });

  test('puts a copy of itself into soul after its attack, and calls a strong unit', () => {
    const t = scenario({ me: { ...me, FL: undefined, hand: [KIWAME_SENTOU, G2], deck: [G1, G1, G0] } });
    t.battle().attack('V', 'V').yes();
    expect(t.me.count('hand')).toBe(4);
    t.pick(G2).to('FR');
    expect([t.me.power('FR'), t.me.critical('FR'), t.me.zone('soul')]).toEqual([20_000, 2, [KIWAME_SENTOU]]);
  });

  test('may pay with one damage card after a persona ride', () => {
    const t = ride({ V: KIWAME_SENTOU, hand: [KIWAME_SENTOU], damage: 1, FL: G2 }).ride(KIWAME_SENTOU);
    t.battle().attack('V', 'V').until('option').yes().until('battle');
    expect([t.me.faceUpDamage, t.me.zone('soul')]).toEqual([0, [KIWAME_SENTOU]]);
  });
});

describe('Yamanbagiri Kunihiro Ceremonial Attire', () => {
  const me = { V: ATTIRE, FL: CHOUGI, BL: G1, damage: 1 };
  const powers = (t: Scenario): number[] => [t.me.power('V'), t.me.power('FL')];

  test('draws, and gets as much power from abilities as Yamanbagiri Chougi', () => {
    const t = scenario({ me: { ...me, order: [INVESTIGATION, INVESTIGATION] } }).act('V');
    expect([t.me.count('hand'), t.me.faceUpDamage, t.canAct('V')]).toEqual([1, 0, false]);
    // What the first investigation gives comes before it has the ability.
    t.battle().first(INVESTIGATION).yes().first(ATTIRE).yes().expect('battle');
    expect(powers(t)).toEqual([18_000, 20_000]);
    // A boost is no increase by an ability.
    t.attack('FL', 'V', true).until('battle');
    expect(powers(t)).toEqual([18_000, 20_000]);
  });

  test('gets what a trigger gives to Yamanbagiri Chougi, until the end of the turn', () => {
    const CRITICAL = 'DZ-TB02/066';
    const begin = (): Scenario => scenario({ me: { ...me, deck: [G0, CRITICAL, G0] } });
    const t = begin().act('V').battle().attack('V', 'V').noGuard().trigger('FL').until('battle');
    expect(powers(t)).toEqual([23_000, 20_000]);
    t.endTurn().until('main');
    expect(powers(t)).toEqual([13_000, 10_000]);
    const without = begin().battle().attack('V', 'V').noGuard().trigger('FL').until('battle');
    expect(powers(without)).toEqual([13_000, 20_000]);
  });

  test('has more critical in your battle phase with three damage', () => {
    const begin = (damage: number): Scenario => scenario({ me: { V: ATTIRE, FL: G2, damage, spent: 1 } });
    expect(begin(2).me.critical('V')).toBe(1);
    expect([begin(2).battle().me.critical('V'), begin(1).battle().me.critical('V')]).toEqual([2, 1]);
  });
});

describe('Special Investigation: Jurakutei', () => {
  test('finds Yamanbagiri Chougi, and turns a damage card up as the third', () => {
    const play = (order: string[]): Scenario => {
      const me = { V: ATTIRE, hand: [INVESTIGATION], order, spent: 1, deck: [G0, CHOUGI] };
      return scenario({ me }).play(INVESTIGATION).pick(CHOUGI);
    };
    const t = play([INVESTIGATION, INVESTIGATION]);
    expect([t.me.zone('hand'), t.me.faceUpDamage]).toEqual([[CHOUGI], 1]);
    expect(play([INVESTIGATION]).me.faceUpDamage).toBe(0);
  });

  test('rests at the beginning of the battle phase to strengthen Yamanbagiri Chougi', () => {
    const begin = (V: string): Scenario =>
      scenario({ me: { V, FL: CHOUGI, order: [INVESTIGATION] } }).battle();
    expect(begin(ATTIRE).yes().me.power('FL')).toBe(15_000);
    begin(TOKU).expect('battle');
  });
});
