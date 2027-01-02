import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const ATTIRE = 'DZ-TB02/002';
const TOKU = 'DZ-TB02/125';
const SENTOU = 'DZ-TB02/126';
const ONIMARU = 'DZ-TB02/127';
const HAKATA = 'DZ-TB02/023';
const CHEST = 'DZ-TB02/165';
const COIN_BOX = 'DZ-TB02/161';
const FORGE = 'DZ-TB02/T01';

const ride = (me: SideSetup): Scenario => scenario({ phase: 'ride', me });

describe('the ride line of Onimaru Kunitsuna', () => {
  test('draws for who went second', () => {
    const me = { V: ONIMARU, ride: [SENTOU], hand: [G0], deck: [G2] };
    expect(ride(me).ride(SENTOU).me.zone('hand')).toEqual([G2]);
    expect(scenario({ phase: 'ride', turn: 5, me }).ride(SENTOU).me.count('hand')).toBe(0);
  });

  test('brings a Forge token and the Underground Treasure Chest', () => {
    const t = ride({ V: SENTOU, ride: [TOKU, ATTIRE], hand: 1, deck: [G0, CHEST] }).ride(TOKU);
    t.first(SENTOU).yes().pick(CHEST).expect('main');
    expect([t.me.zone('order'), t.me.zone('hand')]).toEqual([[FORGE], [CHEST]]);
  });

  test('has no Forge token without a grade 3 Onimaru Kunitsuna to show, and nothing for another unit', () => {
    const t = ride({ V: SENTOU, ride: [TOKU, G3], hand: 1, deck: [CHEST] })
      .ride(TOKU)
      .pick(CHEST);
    expect(t.me.count('order')).toBe(0);
    ride({ V: SENTOU, ride: [ATTIRE], hand: [G2], deck: [CHEST] })
      .ride(G2)
      .expect('main');
  });
});

describe('Onimaru Kunitsuna Ceremonial Attire', () => {
  const attackWith = (order: string[] = []): Scenario =>
    scenario({ me: { V: ATTIRE, FL: G2, damage: 2, deck: [G2, G0], order } })
      .battle()
      .attack('V', 'V');

  test('puts the top card into soul as it attacks, or leaves it', () => {
    expect(attackWith().pick(G2).me.zone('soul')).toEqual([G2]);
    const t = attackWith().pick();
    expect([t.me.count('soul'), t.me.zone('hand')[0]]).toEqual([0, G2]);
  });

  test('stands after its attack with two drive checks less, or one with three Treasure Chests', () => {
    const t = attackWith([CHEST, CHEST]).until('option').yes();
    expect([t.me.rested('V'), t.me.drive(), t.me.faceUpDamage]).toEqual([false, 0, 1]);
    expect(attackWith([CHEST, CHEST, CHEST]).until('option').yes().me.drive()).toBe(1);
    // Once a turn
    t.attack('V', 'V').pick().until('battle', 'option');
    expect([t.asking.kind, t.me.rested('V')]).toEqual(['battle', true]);
  });
});

describe('Underground Treasure Chest', () => {
  test('finds a Toushirou, and others with two more copies', () => {
    const [GOTOU, SHINANO, HOUCHOU, MOURI] = ['DZ-TB02/079', 'DZ-TB02/080', 'DZ-TB02/085', 'DZ-TB02/107'];
    const five = [HAKATA, GOTOU, SHINANO, HOUCHOU, MOURI];
    const HAKUSAN = 'D-TB01/040';
    const find = (order: string[]): string[] => {
      // Akita Toushirou is not one of them.
      const deck = [...five, 'DZ-TB02/082', HAKUSAN, TOKU, G0];
      const t = scenario({ me: { V: ATTIRE, hand: [CHEST], order, deck } }).play(CHEST);
      return t.ids(t.expect('cards').from);
    };
    expect([find([]), find([CHEST])]).toEqual([five, five]);
    expect(find([CHEST, CHEST])).toEqual([...five, HAKUSAN, TOKU]);
  });

  test('has Gold Coin Box give critical in the drive check of your vanguard with Hakata Toushirou', () => {
    const LAGRELE = 'D-BT03/007';
    const attackWith = (from: 'V' | 'FL', me: SideSetup): Scenario =>
      scenario({ me: { V: 'D-TB01/004', order: [CHEST], deck: [COIN_BOX, G0], ...me } })
        .battle()
        .attack(from, 'V');
    const t = attackWith('V', { FL: HAKATA, FR: G2 }).pick('FR').trigger('FL');
    expect([t.me.critical('FR'), t.me.power('FL'), t.me.zone('hand')]).toEqual([2, 18_000, [G0, COIN_BOX]]);
    attackWith('V', { FL: G1, FR: G2 }).expect('trigger');
    // Lagrele checks the top card, too.
    attackWith('FL', { FL: LAGRELE, FR: HAKATA, damage: 2 }).yes().pick().expect('trigger');
  });

  test('makes Gold Coin Box worth 10000 on (GC) with Hakata Toushirou', () => {
    const guard = (me: SideSetup): number =>
      scenario({ active: 'opp', phase: 'battle', me: { hand: [COIN_BOX, G0], order: [CHEST], ...me } })
        .attack('V', 'V')
        .guard(COIN_BOX).me.shield;
    expect([guard({ V: ATTIRE, FL: HAKATA }), guard({ V: ATTIRE }), guard({ V: G3, FL: HAKATA })]).toEqual([
      10_000, 5000, 5000,
    ]);
  });
});
