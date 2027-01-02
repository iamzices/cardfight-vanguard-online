import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const ATTIRE = 'DZ-TB02/011';
const TOKU = 'DZ-TB02/143';
const SENTOU = 'DZ-TB02/144';
const BUZENGOU = 'DZ-TB02/145';
const VILLAGE = 'DZ-TB02/171';
const GAKKIHEI = 'DZ-TB02/162';
const FORGE = 'DZ-TB02/T01';

const ride = (me: SideSetup): Scenario => scenario({ phase: 'ride', me });

describe('the ride line of Buzengou', () => {
  test('draws for who went second', () => {
    const me = { V: BUZENGOU, ride: [SENTOU], hand: [G0], deck: [G2] };
    expect(ride(me).ride(SENTOU).me.zone('hand')).toEqual([G2]);
    expect(scenario({ phase: 'ride', turn: 5, me }).ride(SENTOU).me.count('hand')).toBe(0);
  });

  test('brings a Forge token and the Hidden Treasure Village', () => {
    const t = ride({ V: SENTOU, ride: [TOKU, ATTIRE], hand: 1, deck: [G0, VILLAGE] }).ride(TOKU);
    t.first(SENTOU).yes().pick(VILLAGE).expect('main');
    expect([t.me.zone('order'), t.me.zone('hand')]).toEqual([[FORGE], [VILLAGE]]);
  });

  test('has no Forge token without a grade 3 Buzengou to show, and nothing for another unit', () => {
    const t = ride({ V: SENTOU, ride: [TOKU, G3], hand: 1, deck: [VILLAGE] })
      .ride(TOKU)
      .pick(VILLAGE);
    expect(t.me.count('order')).toBe(0);
    ride({ V: SENTOU, ride: [ATTIRE], hand: [G2], deck: [VILLAGE] })
      .ride(G2)
      .expect('main');
  });
});

describe('Buzengou Ceremonial Attire', () => {
  test('calls the top card of the deck, or discards it if it is no unit', () => {
    const use = (top: string): Scenario =>
      scenario({ me: { V: ATTIRE, soul: [G0, G1], deck: [top] } })
        .act('V')
        .pick(G0);
    const t = use(G3).to('FL');
    expect([t.me.at('FL'), t.me.zone('soul'), t.canAct('V')]).toEqual([G3, [G1], false]);
    expect(use(VILLAGE).me.zone('drop')).toEqual([G0, VILLAGE]);
  });

  describe('as it attacks', () => {
    const attackWith = (...returning: string[]): Scenario => {
      const me = { V: ATTIRE, FL: G2, FR: G2, BR: G1, hand: [G3], damage: 1 };
      return scenario({ me, opp: { hand: 1 } })
        .battle()
        .attack('V', 'V')
        .yes()
        .pick(...returning);
    };

    test('returns two rear-guards, and calls two cards into one column', () => {
      const t = attackWith('FL', 'FR').pick(G3, G2).to('FR');
      // The unit that stood behind has to go.
      expect([t.me.at('FR'), t.me.at('BR'), t.me.zone('drop')]).toEqual([G3, G2, [G1]]);
      expect([t.me.at('FL'), t.me.zone('hand'), t.me.faceUpDamage]).toEqual([null, [G2], 0]);
    });

    test('calls as many cards as have returned', () => {
      const t = attackWith('BR').pick(G3).to('BL');
      expect([t.me.at('BR'), t.me.at('BL'), t.me.zone('hand')]).toEqual([null, G3, [G1]]);
      const none = attackWith();
      none.expect('guard');
      expect(none.me.zone('hand')).toEqual([G3]);
    });
  });
});

describe('Hidden Treasure Village', () => {
  test('finds any of the other Gou', () => {
    const GOU = ['051', '112', '033', '115', '116', '118', '122'].map((number) => `DZ-TB02/${number}`);
    const t = scenario({ me: { V: ATTIRE, hand: [VILLAGE], deck: [...GOU, TOKU, G0] } }).play(VILLAGE);
    expect(t.ids(t.expect('cards').from)).toEqual(GOU);
  });

  test('has Gakkihei strengthen the front row by 5000 more in your drive check', () => {
    const attackWith = (order: string[]): number =>
      scenario({ me: { V: TOKU, FL: G2, order, deck: [GAKKIHEI] } })
        .battle()
        .attack('V', 'V')
        .until('battle')
        .me.power('FL');
    expect([attackWith([]), attackWith([VILLAGE]), attackWith([VILLAGE, VILLAGE])]).toEqual([
      20_000, 25_000, 30_000,
    ]);
    const me = { V: TOKU, FL: G2, order: [VILLAGE], deck: [GAKKIHEI] };
    const t = scenario({ active: 'opp', me, opp: { FL: G2 } });
    t.battle().attack('V', 'V').until('battle');
    expect([t.me.zone('damage'), t.me.power('FL')]).toEqual([[GAKKIHEI], 20_000]);
  });

  test('rests along with another copy to put a Gakkihei from drop under the deck', () => {
    const me = { V: ATTIRE, drop: [G0, GAKKIHEI], order: [VILLAGE, VILLAGE] };
    const t = scenario({ me }).act(VILLAGE);
    expect([t.me.zone('deck').at(-1), t.me.zone('drop'), t.canAct(VILLAGE)]).toEqual([GAKKIHEI, [G0], false]);
    expect(scenario({ me: { ...me, order: [VILLAGE] } }).canAct(VILLAGE)).toBe(false);
  });
});
