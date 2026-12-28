import { describe, expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const HEXAORB = 'D-BT01/008';
const AQUAMARINE = 'D-BT10/011';
const PENTAGLEAM = 'D-BT01/046';
const TIER_SQUARE = 'D-BT01/099';
const DIAGLASS = 'D-BT02/022';
const OLWEIN = 'D-BT02/044';
const LALARITA = 'D-BT04/012';
const ESUNONO = 'D-BT04/099';
const LIGHT = 'D-BT03/107';
const CRITICAL = 'D-BT01/102';
const FRONT = 'D-BT01/104';
const DRAW = 'D-BT01/103';

describe('Hexaorb Sorceress', () => {
  test('strengthens a rear-guard for every trigger her drive checks reveal', () => {
    const t = scenario({
      me: { V: HEXAORB, FL: G1, FR: G1, deck: [CRITICAL, CRITICAL] },
      opp: { hand: 0 },
    });
    t.battle().attack('V', 'V').trigger('FL').pick('FL').trigger('FL').pick('FR').until('battle');
    expect([t.me.power('FL'), t.me.power('FR')]).toEqual([38_000, 18_000]);
  });

  test('puts a trigger from hand on top and checks once more, after a persona ride only', () => {
    const setup = () =>
      scenario({
        phase: 'ride',
        me: { V: HEXAORB, hand: [HEXAORB, FRONT, DRAW], damage: 1 },
      });
    const t = setup().ride(HEXAORB);
    t.act('V');
    const offered = t.ids(t.expect('cards').from);
    expect(offered).toEqual([FRONT]);
    t.pick(FRONT);
    expect(t.me.zone('deck')[0]).toBe(FRONT);
    expect(t.me.drive()).toBe(3);
    const stayed = scenario({ me: { V: HEXAORB, hand: [FRONT], soul: 1, damage: 1 } });
    expect(stayed.canAct('V')).toBe(false);
  });
});

describe('Hexaorb Sorceress, "Aquamarine"', () => {
  test('after a persona ride checks three times, with stronger triggers that stand rear-guards', () => {
    const t = scenario({
      phase: 'ride',
      me: {
        V: AQUAMARINE,
        FL: G1,
        hand: [HEXAORB, AQUAMARINE],
        soul: 2,
        deck: [G1, CRITICAL, G1, G1],
        rested: ['FL'],
      },
      opp: { hand: 0 },
    });
    // She is regarded as Hexaorb Sorceress on (VC), so either name is a persona ride.
    t.ride(AQUAMARINE).battle();
    expect(t.me.drive()).toBe(3);
    t.attack('V', 'V').trigger('FL').yes().until('battle');
    expect(t.me.rested('FL')).toBe(false);
    // 8,000, persona ride 10,000, trigger 10,000 and another 10,000 for the stronger trigger.
    expect(t.me.power('FL')).toBe(38_000);
  });

  test('counts as Hexaorb Sorceress for the cards that name her', () => {
    const t = scenario({ me: { V: AQUAMARINE, FL: 'D-BT03/008' } });
    expect(t.me.power('FL')).toBe(12_000);
    expect(scenario({ me: { V: PENTAGLEAM, FL: 'D-BT03/008' } }).me.power('FL')).toBe(10_000);
  });
});

test('Pentagleam Sorceress arranges the top three cards when Hexaorb is ridden', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: PENTAGLEAM, ride: [HEXAORB], hand: 1, deck: [G1, G2, G3] },
  });
  const { cards } = t.ride(HEXAORB).expect('arrange');
  t.answer({ kind: 'arrange', cards: [cards[2]!, cards[0]!, cards[1]!] });
  expect(t.me.zone('deck').slice(0, 3)).toEqual([G3, G1, G2]);
});

test('Tier Square Sorceress draws in the ride phase and later removes a front row unit', () => {
  const ride = scenario({ phase: 'ride', me: { V: TIER_SQUARE, ride: [PENTAGLEAM], hand: 1, damage: 1 } });
  ride.ride(PENTAGLEAM).yes();
  expect(ride.me.count('hand')).toBe(1);
  const t = scenario({
    me: { V: HEXAORB, BL: TIER_SQUARE, damage: 1, deck: [DRAW] },
    opp: { FL: G1, BR: G1, hand: 0 },
  });
  t.battle().attack('V', 'V').trigger('V').first(TIER_SQUARE).yes();
  expect([t.opp.at('FL'), t.opp.at('BR')]).toEqual([null, G1]);
});

test('Diaglass Sorceress calls two units and puts the others back on top', () => {
  const t = scenario({
    me: { V: HEXAORB, hand: [DIAGLASS, G1], damage: 1, deck: [G2, LIGHT] },
  });
  t.call(DIAGLASS, 'BL').yes().pick(G2).to('FL');
  expect(t.me.at('FL')).toBe(G2);
  expect(t.me.zone('deck')[0]).toBe(LIGHT);
});

test('Exquisite Knight, Olwein keeps chosen cards on top and sinks the rest', () => {
  const t = scenario({ me: { V: HEXAORB, hand: [OLWEIN], soul: 1, deck: [G2, CRITICAL, G3] } });
  t.call(OLWEIN, 'FL').yes().pick(CRITICAL);
  expect(t.me.zone('deck').slice(0, 2)).toEqual([CRITICAL, G3]);
  expect(t.me.zone('deck').at(-1)).toBe(G2);
});

test('Recurring Magic, Lalarita trades itself for another attack, once a trigger was checked', () => {
  const board = (top: string) =>
    scenario({
      me: { V: HEXAORB, FL: G2, BL: LALARITA, soul: 1, damage: 1, deck: [top], rested: ['FL'] },
      opp: { hand: 0 },
    });
  const t = board(DRAW);
  t.battle().attack('V', 'V').until('option').yes().until('battle');
  expect([t.me.rested('FL'), t.me.at('BL')]).toEqual([false, null]);
  const nothing = board(G1).battle().attack('V', 'V').until('option', 'ride', 'main');
  expect(nothing.asking.kind).not.toBe('option');
});

test('Yearnful Magic, Esunono prepares the next checks and gains power, for a discard', () => {
  const t = scenario({
    me: { V: HEXAORB, FL: ESUNONO, hand: 1, deck: [G1, CRITICAL] },
    opp: { hand: 1 },
  });
  t.battle().attack('FL', 'V').yes().pick(CRITICAL).expect('guard');
  expect(t.me.power('FL')).toBe(20_000);
  expect(t.me.zone('deck')[0]).toBe(CRITICAL);
});

test('Light that Shines upon the Truth gives 10000 power, or 40000 for two damage', () => {
  const guard = (pay: boolean) => {
    const t = scenario({
      active: 'opp',
      me: { V: HEXAORB, hand: [LIGHT, G1], damage: 2 },
      opp: { V: G3 },
    });
    t.battle().attack('V', 'V').blitz(LIGHT);
    (pay ? t.yes() : t.no()).expect('guard');
    return t.me.power('V');
  };
  expect([guard(false), guard(true)]).toEqual([23_000, 53_000]);
});
