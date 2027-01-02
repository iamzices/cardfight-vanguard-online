import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const KIWAME = 'D-TB04/001';
const TOKU = 'D-TB04/063';
const SENTOU = 'D-TB04/071';
const MIKAZUKI = 'D-TB04/084';
const ATTIRE = 'DZ-TB02/001';
const FORGE = 'D-TB04/091';

const ride = (me: SideSetup): Scenario => scenario({ phase: 'ride', me });

describe('the ride line of Mikazuki Munechika', () => {
  test('draws for who went second', () => {
    const me = { V: MIKAZUKI, ride: [SENTOU], hand: [G0], deck: [G2] };
    expect(ride(me).ride(SENTOU).me.zone('hand')).toEqual([G2]);
    expect(scenario({ phase: 'ride', turn: 5, me }).ride(SENTOU).me.count('hand')).toBe(0);
  });

  test('calls a low card from the top two, and puts the other where you like', () => {
    const begin = (deck: string[]): Scenario => ride({ V: SENTOU, ride: [TOKU], hand: 1, deck }).ride(TOKU);
    const t = begin([G3, G2, G0]);
    expect(t.ids(t.expect('cards').from)).toEqual([G2]);
    t.pick(G2).to('FL');
    expect(t.me.at('FL')).toBe(G2);
    // The grade 3 card goes under the deck.
    t.pick(G3).expect('main');
    expect([t.me.zone('deck')[0], t.me.zone('deck').at(-1)]).toEqual([G0, G3]);
    // Any grade 2 card with the name will do.
    ride({ V: SENTOU, hand: ['D-TB01/001'] })
      .ride('D-TB01/001')
      .expect('cards');
    ride({ V: SENTOU, hand: [G2] })
      .ride(G2)
      .expect('main');
  });

  test('is ridden without a discard with two forms in soul', () => {
    const begin = (soul: string[], line = [KIWAME]): Scenario =>
      ride({ V: TOKU, soul, ride: line, hand: [G0] });
    expect(begin([SENTOU, MIKAZUKI]).expect('ride').discard).toEqual([]);
    expect(begin([SENTOU, MIKAZUKI]).ride(KIWAME).me.zone('hand')).toEqual([G0]);
    expect(begin([SENTOU, G0]).ride(KIWAME).me.count('hand')).toBe(0);
    expect(begin([SENTOU, MIKAZUKI], ['D-TTD01/001']).ride('D-TTD01/001').me.count('hand')).toBe(0);
  });
});

describe('Mikazuki Munechika Kiwame', () => {
  test('is stronger while three rear-guards stand', () => {
    const t = scenario({ me: { V: KIWAME, FL: G2, FR: G2, BL: G1 } });
    expect([t.me.power('V'), t.me.critical('V')]).toEqual([18_000, 2]);
    const rested = scenario({ me: { V: KIWAME, FL: G2, FR: G2, BL: G1, rested: ['BL'] } });
    expect([rested.me.power('V'), rested.me.critical('V')]).toEqual([13_000, 1]);
    const waiting = scenario({ active: 'opp', me: { V: KIWAME, FL: G2, FR: G2, BL: G1 } });
    expect([waiting.me.power('V'), waiting.me.critical('V')]).toEqual([13_000, 1]);
  });

  test('calls one of the top two cards, and arranges the other', () => {
    const use = (): Scenario => scenario({ me: { V: KIWAME, soul: 1, deck: [G3, G2, G0] } }).act('V');
    const t = use().pick(G3).to('FL').pick();
    expect([t.me.at('FL'), t.me.zone('deck')[0], t.canAct('V')]).toEqual([G3, G2, false]);
    const none = use().pick().pick(G3, G2).until('main');
    expect(none.me.zone('deck')[0]).toBe(G0);
  });

  test('discards two cards to stand the front row as it attacks a grade 3 unit', () => {
    const me = { V: KIWAME, FL: G2, FR: G2, BL: G1, rested: ['FL', 'FR', 'BL'] as const, hand: 2 };
    const attack = (opp: SideSetup, target: 'V' | 'FL' = 'V'): Scenario =>
      scenario({ me: { ...me, rested: [...me.rested] }, opp: { hand: 1, ...opp } })
        .battle()
        .attack('V', target);
    const t = attack({}).yes();
    expect([t.me.rested('FL'), t.me.rested('FR'), t.me.rested('BL')]).toEqual([false, false, true]);
    expect([t.me.count('hand'), t.me.count('drop')]).toEqual([0, 2]);
    attack({ FL: G3 }, 'FL').expect('option', 'me');
    attack({ V: G2 }).expect('guard');
  });
});

describe('Mikazuki Munechika Ceremonial Attire', () => {
  describe('called by the Forge', () => {
    const me: SideSetup = {
      V: KIWAME,
      rested: ['V'],
      order: [FORGE],
      hand: [ATTIRE],
      drop: [G0],
      deck: [ATTIRE],
    };
    const forge = (more: SideSetup = {}, opp: SideSetup = {}): Scenario =>
      scenario({ me: { ...me, ...more }, opp })
        .act(FORGE)
        .to('FL');

    test('returns to your hand, and is ridden from there', () => {
      const t = forge().yes().pick(ATTIRE);
      expect([t.me.at('V'), t.me.at('FL'), t.me.rested('V')]).toEqual([ATTIRE, null, false]);
      expect([t.me.zone('hand'), t.me.zone('soul')]).toEqual([[ATTIRE], [KIWAME]]);
    });

    test('is not ridden if it stays, or if a vanguard is not grade 3', () => {
      const stays = forge().no();
      expect([stays.me.at('FL'), stays.me.at('V')]).toEqual([ATTIRE, KIWAME]);
      for (const t of [forge({ V: TOKU }), forge({}, { V: G2 })]) {
        t.yes().expect('main');
        expect(t.me.zone('hand')).toEqual([ATTIRE, ATTIRE]);
      }
      // Another vanguard does not ask for it at all.
      forge({ V: G3 }).expect('main');
    });
  });

  test('has what the grade 3 forms in its soul can do, and strengthens the front row', () => {
    const me = { V: ATTIRE, FL: G2, BL: G1, soul: [TOKU, KIWAME] };
    const numbers = (t: Scenario): number[] => [
      t.me.critical('V'),
      ...(['V', 'FL', 'BL'] as const).map((circle) => t.me.power(circle)),
    ];
    const t = scenario({ me: { ...me, deck: [G3] } });
    expect(numbers(t)).toEqual([2, 18_000, 15_000, 8000]);
    t.act('V').pick(TOKU).pick(G3).to('FR').until('main');
    expect([t.me.at('FR'), t.canAct('V')]).toEqual([G3, false]);
    expect(numbers(scenario({ active: 'opp', me }))).toEqual([2, 18_000, 15_000, 8000]);
    const without = scenario({ me: { ...me, soul: [TOKU, SENTOU] } });
    expect([...numbers(without), without.canAct('V')]).toEqual([1, 13_000, 10_000, 8000, false]);
  });

  test('has the ability of each of them', () => {
    const t = scenario({ me: { V: ATTIRE, soul: [G0, G0, KIWAME, KIWAME] } });
    t.act('V').pick(G0).until('main').act('V').pick(G0).until('main');
    expect([t.me.zone('soul'), t.canAct('V')]).toEqual([[KIWAME, KIWAME], false]);
  });

  describe('as it attacks', () => {
    const attackWith = (hand: string[]): Scenario =>
      scenario({ me: { V: ATTIRE, FL: G2, FR: G2, rested: ['FL', 'FR'], hand }, opp: { hand: 1 } })
        .battle()
        .attack('V', 'V');

    test('discards two cards to stand two units of the front row with power', () => {
      const t = attackWith([G0, G1]).yes();
      expect([t.me.rested('FL'), t.me.rested('FR'), t.me.count('hand')]).toEqual([false, false, 0]);
      expect([t.me.power('FL'), t.me.power('FR')]).toEqual([20_000, 20_000]);
      attackWith([G0]).expect('guard');
    });

    test('may discard one card of its name instead', () => {
      const t = attackWith([G0, TOKU]).yes().choose('Discard a card');
      expect([t.me.rested('FL'), t.me.rested('FR'), t.me.zone('hand')]).toEqual([false, false, [G0]]);
    });
  });
});
