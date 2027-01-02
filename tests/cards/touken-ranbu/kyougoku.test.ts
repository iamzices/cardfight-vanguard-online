import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const ATTIRE = 'DZ-TB02/018';
const TOKU = 'DZ-TB02/149';
const SENTOU = 'DZ-TB02/150';
const KYOUGOKU = 'DZ-TB02/151';
const MONOYOSHI = 'DZ-TB02/026';
const INFILTRATION = 'DZ-TB02/164';
const FORGE = 'DZ-TB02/T01';

const ride = (me: SideSetup): Scenario => scenario({ phase: 'ride', me });

describe('the ride line of Kyougoku Masamune', () => {
  test('draws for who went second', () => {
    const me = { V: KYOUGOKU, ride: [SENTOU], hand: [G0], deck: [G2] };
    expect(ride(me).ride(SENTOU).me.zone('hand')).toEqual([G2]);
    expect(scenario({ phase: 'ride', turn: 5, me }).ride(SENTOU).me.count('hand')).toBe(0);
  });

  test('brings a Forge token and the Edo Castle Infiltration Investigation', () => {
    const t = ride({ V: SENTOU, ride: [TOKU, ATTIRE], hand: 1, deck: [G0, INFILTRATION] }).ride(TOKU);
    t.first(SENTOU).yes().pick(INFILTRATION).expect('main');
    expect([t.me.zone('order'), t.me.zone('hand')]).toEqual([[FORGE], [INFILTRATION]]);
  });

  test('has no Forge token without a grade 3 Kyougoku Masamune to show, and nothing for another unit', () => {
    const t = ride({ V: SENTOU, ride: [TOKU, G3], hand: 1, deck: [INFILTRATION] }).ride(TOKU);
    expect(t.pick(INFILTRATION).me.count('order')).toBe(0);
    ride({ V: SENTOU, ride: [ATTIRE], hand: [G2], deck: [INFILTRATION] })
      .ride(G2)
      .expect('main');
  });

  test('has more power as a rear-guard with a grade 3 Masamune', () => {
    const power = (V: string, active: 'me' | 'opp' = 'me'): number =>
      scenario({ active, me: { V, FL: SENTOU } }).me.power('FL');
    expect([power(ATTIRE), power(TOKU), power(G3), power(ATTIRE, 'opp')]).toEqual([13_000, 8000, 8000, 8000]);
  });
});

describe('Kyougoku Masamune Ceremonial Attire', () => {
  test('stands a rear-guard as it attacks', () => {
    const me: SideSetup = { V: ATTIRE, FL: G2, FR: G2, rested: ['FL', 'FR'], damage: 1 };
    const t = scenario({ me, opp: { hand: 1 } })
      .battle()
      .attack('V', 'V')
      .yes()
      .pick('FR');
    expect([t.me.rested('FL'), t.me.rested('FR'), t.me.faceUpDamage]).toEqual([true, false, 0]);
  });

  test('takes 10000 from the front row of your opponent as it is attacked', () => {
    const defend = (soul: string[]): Scenario =>
      scenario({ active: 'opp', me: { V: ATTIRE, soul, hand: 1 }, opp: { FL: G2, BL: G1 } })
        .battle()
        .attack('V', 'V');
    const t = defend([TOKU, G0, SENTOU]).yes();
    expect([t.attacking, t.opp.power('FL'), t.opp.power('BL'), t.me.zone('soul')]).toEqual([
      3000,
      0,
      8000,
      [G0],
    ]);
    // Until the end of the turn
    t.until('battle');
    expect(t.opp.power('V')).toBe(3000);
    defend([TOKU, G0]).expect('guard');
  });
});

describe('Edo Castle Infiltration Investigation', () => {
  test('finds Monoyoshi Sadamune, or one of four others among seven cards', () => {
    const [NANSEN, KOGARASUMARU, OOCHIDORI] = ['DZ-TB02/110', 'D-TB01/025', 'D-TB04/061'];
    const deck = [NANSEN, KOGARASUMARU, OOCHIDORI, TOKU, MONOYOSHI, G0, G0, ATTIRE];
    const play = (way: string): string[] => {
      const t = scenario({ me: { V: ATTIRE, hand: [INFILTRATION], deck } })
        .play(INFILTRATION)
        .choose(way);
      return t.ids(t.expect('cards').from);
    };
    expect(play('Search')).toEqual([MONOYOSHI]);
    expect(play('Look')).toEqual([NANSEN, KOGARASUMARU, OOCHIDORI, TOKU]);
  });

  test('goes into drop for power, and for a third drive check with Monoyoshi Sadamune', () => {
    const use = (FL: string): number[] => {
      const t = scenario({ me: { V: ATTIRE, FL, order: [INFILTRATION] } }).act(INFILTRATION);
      expect([t.me.count('order'), t.me.zone('drop')]).toEqual([0, [INFILTRATION]]);
      return [t.me.power('V'), t.me.drive()];
    };
    expect([use(MONOYOSHI), use(G1)]).toEqual([
      [18_000, 3],
      [18_000, 2],
    ]);
  });
});
