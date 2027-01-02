import { describe, expect, test } from 'vitest';
import type { Circle } from '#engine';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const KIWAME = 'D-TB01/009';
const TOKU = 'D-TB01/032';
const SENTOU = 'D-TB01/073';
const HACHISUKA = 'D-TB01/074';
const URASHIMA = 'D-TB01/075';
const KIWAME_SENTOU = 'D-TB04/006';
const KORYUU_KIWAME = 'D-TB04/010';
const ATTIRE = 'DZ-TB02/008';
const INVESTIGATION = 'DZ-TB02/169';
const FORGE = 'DZ-TB02/T01';

const ride = (me: SideSetup): Scenario => scenario({ phase: 'ride', me });
const powers = (t: Scenario, ...circles: Circle[]): number[] => circles.map((c) => t.me.power(c));

describe('the ride line of Hachisuka Kotetsu', () => {
  test('draws for who went second', () => {
    const me = { V: HACHISUKA, ride: [SENTOU], hand: [G0], deck: [G2] };
    expect(ride(me).ride(SENTOU).me.zone('hand')).toEqual([G2]);
    expect(scenario({ phase: 'ride', turn: 5, me }).ride(SENTOU).me.count('hand')).toBe(0);
  });

  test('takes a card back from drop for two forms in the ride deck', () => {
    const me = { V: SENTOU, ride: [TOKU, KIWAME], soul: 1, drop: [G0, G2] };
    const t = scenario({ me }).act('V').pick(G2);
    expect([t.me.zone('hand'), t.me.zone('drop'), t.me.count('soul')]).toEqual([[G2], [G0, G1], 0]);
    expect([t.canAct('V'), t.me.zone('ride')]).toEqual([false, [TOKU, KIWAME]]);
    expect(scenario({ me: { ...me, ride: [TOKU] } }).canAct('V')).toBe(false);
  });

  test('brings a Forge token, an investigation, and Urashima Kotetsu', () => {
    const me = { V: SENTOU, ride: [TOKU, KIWAME], hand: 1, damage: 1, deck: [G0, INVESTIGATION, URASHIMA] };
    const t = ride(me).ride(TOKU).first(SENTOU).yes();
    t.answer({ kind: 'stack', pick: 0 }).pick(INVESTIGATION).yes().pick(URASHIMA).to('FL').expect('main');
    expect([t.me.zone('order'), t.me.zone('hand'), t.me.at('FL')]).toEqual([
      [FORGE],
      [INVESTIGATION],
      URASHIMA,
    ]);
    expect(t.me.faceUpDamage).toBe(0);
  });

  test('has a little more power in your turn as rear-guards', () => {
    expect(powers(scenario({ me: { FL: SENTOU, FR: TOKU } }), 'FL', 'FR')).toEqual([10_000, 12_000]);
  });
});

describe('Hachisuka Kotetsu Kiwame', () => {
  const five = { FL: G2, FR: G2, BL: G2, BC: G1, BR: G1 };

  test('strengthens the front row, and has all of the back row boost, with five rear-guards', () => {
    const t = scenario({ active: 'opp', me: { V: KIWAME, ...five } });
    expect(powers(t, 'V', 'FL', 'FR', 'BL')).toEqual([13_000, 15_000, 15_000, 10_000]);
    expect([t.me.has('BL', 'boost'), t.me.has('FL', 'boost')]).toEqual([true, false]);
    const four = scenario({ me: { V: KIWAME, ...five, BR: undefined } });
    expect([four.me.power('FL'), four.me.has('BL', 'boost')]).toEqual([10_000, false]);
  });

  test('has Koryuu Kagemitsu Kiwame boost, who is stronger for that', () => {
    const me = { V: KIWAME, ...five, BL: KORYUU_KIWAME, damage: 3 };
    const t = scenario({ me, opp: { hand: 1 } })
      .battle()
      .attack('FL', 'V', true);
    expect(t.attacking).toBe(30_000);
  });
});

describe('Hachisuka Kotetsu Kiwame Sentou', () => {
  const rears: SideSetup = { FL: G2, FR: G2, BL: G2, BR: G1 };

  test('has three rear-guards boost, with more power', () => {
    const t = scenario({ me: { V: KIWAME_SENTOU, ...rears, damage: 2 } })
      .act('V')
      .pick('FL', 'BL', 'BR');
    expect(powers(t, 'FL', 'FR', 'BL', 'BR')).toEqual([15_000, 10_000, 15_000, 13_000]);
    expect([t.me.has('BL', 'boost'), t.me.has('FR', 'boost'), t.canAct('V')]).toEqual([true, false, false]);
  });

  const attackWith = (more: SideSetup): Scenario =>
    scenario({
      me: { V: KIWAME_SENTOU, ...rears, rested: ['FL', 'BL', 'BR'], hand: [KIWAME_SENTOU], ...more },
    })
      .battle()
      .attack('V', 'V')
      .yes();

  test('puts a copy of itself into soul after its attack to stand a rear-guard', () => {
    const t = attackWith({}).pick('FL');
    expect([t.me.rested('FL'), t.me.rested('BL'), t.me.zone('soul')]).toEqual([false, true, [KIWAME_SENTOU]]);
  });

  test('stands two of them with two grade 3 forms in soul', () => {
    const t = attackWith({ soul: [KIWAME] });
    expect(t.expect('cards')).toMatchObject({ min: 2, max: 2 });
    t.pick('FL', 'BL');
    expect([t.me.rested('FL'), t.me.rested('BL'), t.me.rested('BR')]).toEqual([false, false, true]);
  });

  test('may pay with one damage card after a persona ride', () => {
    const me = { V: KIWAME_SENTOU, hand: [KIWAME_SENTOU], damage: 1, FL: G2, rested: ['FL' as const] };
    const t = ride(me).ride(KIWAME_SENTOU).battle().attack('V', 'V').yes();
    expect([t.me.rested('FL'), t.me.faceUpDamage]).toEqual([false, 0]);
  });
});

describe('Hachisuka Kotetsu Ceremonial Attire', () => {
  const me: SideSetup = { V: ATTIRE, FL: G1, FR: G2, BL: G1, BC: G0 };

  test('gets the power of units that boost, as many as the grade of the other vanguard', () => {
    const begin = (V: string): Scenario => scenario({ me: { ...me, energy: 3 }, opp: { V } }).act('V');
    const three = begin(G3);
    expect(three.ids(three.expect('cards').from)).toEqual([G1, G1, G0]);
    three.pick('FL', 'BL', 'BC');
    expect([three.me.power('V'), three.me.drive(), three.me.energy]).toEqual([35_000, 3, 0]);
    const two = begin(G2);
    expect(two.expect('cards').max).toBe(2);
    two.pick('BL', 'BC');
    expect([two.me.power('V'), two.me.drive()]).toEqual([27_000, 2]);
  });

  test('stands a rear-guard as it attacks, with all of its column against a grade 3 vanguard', () => {
    const attackWith = (V: string): Scenario =>
      scenario({ me: { ...me, rested: ['FL', 'BL', 'BC'], damage: 2 }, opp: { V, hand: 1 } })
        .battle()
        .attack('V', 'V')
        .yes()
        .pick('FL');
    const rested = (t: Scenario): boolean[] => [t.me.rested('FL'), t.me.rested('BL'), t.me.rested('BC')];
    expect(rested(attackWith(G3))).toEqual([false, false, true]);
    expect(rested(attackWith(G2))).toEqual([false, true, true]);
  });
});

describe('Special Investigation: Tenpou Edo', () => {
  test('finds Minamoto Kiyomaro or Suishinshi Masahide', () => {
    const [KIYOMARO, SUISHINSHI] = ['DZ-TB02/032', 'DZ-TB02/013'];
    const t = scenario({ me: { V: ATTIRE, hand: [INVESTIGATION], deck: [KIYOMARO, G0, SUISHINSHI] } });
    t.play(INVESTIGATION);
    expect(t.ids(t.expect('cards').from)).toEqual([KIYOMARO, SUISHINSHI]);
  });

  test('rests to have a rear-guard boost with more power, each of them another one', () => {
    const me = { V: ATTIRE, FL: G2, BL: G2, energy: 3, order: [INVESTIGATION, INVESTIGATION] };
    const t = scenario({ me }).act(INVESTIGATION).pick('BL');
    expect([t.me.has('BL', 'boost'), t.me.has('FL', 'boost')]).toEqual([true, false]);
    expect(powers(t, 'FL', 'BL')).toEqual([10_000, 15_000]);
    t.act(INVESTIGATION).expect('main');
    expect([...powers(t, 'FL', 'BL'), t.canAct(INVESTIGATION)]).toEqual([15_000, 15_000, false]);
    // The vanguard gets the original power of both.
    expect(t.act('V').pick('FL', 'BL').me.power('V')).toBe(33_000);
    expect(scenario({ me, opp: { V: G1 } }).canAct(INVESTIGATION)).toBe(false);
  });
});
