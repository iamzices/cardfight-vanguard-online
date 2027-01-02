import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, scenario } from '../../support/scenario.ts';

const ZEUS = 'D-TB02/010';
const ALL_KNOWING = 'D-TB02/021';
const LEGEND = 'D-TB02/025';
const ADAMAS = 'D-TB02/036';
const FIST = 'D-TB02/050';
const IT_IS_ME = 'D-TB02/051';
const GRADE_0 = 'D-TB02/052';
const CONQUEST = 'D-TB02/068';
const THOR = 'D-TB02/009';
/** Geirröd Thor's Hammer, an order of another god. */
const HAMMER = 'D-TB02/035';

describe('God Father of the Cosmos, Zeus', () => {
  test('finds a Zeus order for resting a rear-guard', () => {
    const t = scenario({ me: { V: ZEUS, BL: G1, deck: [HAMMER, IT_IS_ME, ADAMAS] } });
    t.act('V');
    expect(t.ids(t.expect('cards').from)).toEqual([ADAMAS]);
    t.pick(ADAMAS);
    expect([t.me.zone('hand'), t.me.rested('BL')]).toEqual([[ADAMAS], true]);
  });

  test('stands another Zeus when he attacks', () => {
    const t = scenario({
      me: { V: ZEUS, FL: ALL_KNOWING, FR: G2, rested: ['FL', 'FR'], damage: 1 },
    });
    t.battle().attack('V', 'V').yes();
    expect([t.me.rested('FL'), t.me.rested('FR')]).toEqual([false, true]);
  });
});

describe('the ride line of Zeus', () => {
  test('finds a Zeus order or unit of any grade', () => {
    const deck = [G1, HAMMER, ADAMAS, ZEUS, G2, G3, G0, CONQUEST, ALL_KNOWING];
    const t = scenario({ phase: 'ride', me: { V: GRADE_0, ride: [IT_IS_ME], hand: 1, deck } });
    t.ride(IT_IS_ME).until('cards');
    expect(t.ids(t.expect('cards').from)).toEqual([ADAMAS, ZEUS]);
    t.pick(ADAMAS);
    expect(t.me.zone('hand')).toEqual([G1, ADAMAS]);
    expect(t.me.zone('deck')[0]).toBe(ALL_KNOWING);
  });

  test('calls a God of grade 2 or less with the grade 2 Zeus', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: IT_IS_ME, ride: [FIST], hand: 1, deck: [G1, ZEUS, HAMMER, ALL_KNOWING, G0, CONQUEST] },
    });
    t.ride(FIST);
    expect(t.ids(t.expect('cards').from)).toEqual([ALL_KNOWING]);
    t.pick(ALL_KNOWING).to('FL');
    expect(t.me.at('FL')).toBe(ALL_KNOWING);
  });

  test('has a grade 2 that is stronger in a front row of three Gods', () => {
    const attacking = (FL: string) =>
      scenario({ me: { V: ZEUS, FL, FR: FIST }, opp: { hand: 1 } })
        .battle()
        .attack('FR', 'V').attacking;
    expect([attacking(THOR), attacking(G2)]).toEqual([15_000, 10_000]);
  });
});

describe('All-knowing All-powerful God, Zeus', () => {
  test('is stronger with two cards face down in the damage zone, until the turn ends', () => {
    const attack = (V: string, spent: number) =>
      scenario({ me: { V, FL: ALL_KNOWING, spent }, opp: { hand: 1 } })
        .battle()
        .attack('FL', 'V');
    const t = attack(ZEUS, 2);
    expect(t.attacking).toBe(15_000);
    expect(t.noGuard().until('battle', 'option').me.power('FL')).toBe(15_000);
    expect(attack(ZEUS, 1).attacking).toBe(10_000);
    expect(attack(THOR, 2).attacking).toBe(10_000);
  });

  test('counter-charges for a hit while all of the front row rear-guards are resting', () => {
    const hit = (me: object) =>
      scenario({ me: { V: ZEUS, FL: ALL_KNOWING, soul: 1, spent: 1, ...me }, opp: { V: G0 } })
        .battle()
        .attack('FL', 'V')
        .until('battle', 'option');
    const t = hit({ FR: G2, rested: ['FR'] }).yes();
    expect([t.me.faceUpDamage, t.me.count('soul')]).toEqual([1, 0]);
    expect(hit({}).asking.kind).toBe('option');
    expect(hit({ FR: G2 }).asking.kind).toBe('battle');
  });
});

describe('Legends Passed Down, Zeus', () => {
  test('gives critical and power, and asks for a card from hand or two damage', () => {
    const played = () =>
      scenario({ me: { V: ZEUS, FL: G2, BL: G1, hand: [LEGEND, G0, G1], damage: 4 } }).play(LEGEND);
    const t = played();
    expect([t.me.critical('V'), t.me.power('V'), t.me.power('FL'), t.me.power('BL')]).toEqual([
      2, 23_000, 20_000, 8000,
    ]);
    t.pick(G0);
    expect([t.me.zone('hand'), t.me.faceUpDamage]).toEqual([[G1], 3]);
    const kept = played().pick().until('cards', 'main');
    if (kept.asking.kind === 'cards') kept.until('main');
    expect([kept.me.count('hand'), kept.me.faceUpDamage]).toEqual([2, 1]);
  });

  test('turns as many cards face down as there are, when the hand is empty', () => {
    const t = scenario({ me: { V: ZEUS, hand: [LEGEND], damage: 2 } });
    t.play(LEGEND).until('main');
    expect(t.me.faceUpDamage).toBe(0);
  });
});

test('Final Form of Zeus, "Adamas" calls a Zeus from soul and strengthens the front row', () => {
  const t = scenario({ me: { V: ZEUS, BL: G1, hand: [ADAMAS], soul: [FIST, CONQUEST, G1] } });
  t.play(ADAMAS);
  expect(t.ids(t.expect('cards').from)).toEqual([FIST]);
  t.pick(FIST).to('FL');
  expect([t.me.power('FL'), t.me.power('V'), t.me.power('BL')]).toEqual([15_000, 18_000, 8000]);
});

test('God of Conquest, Adamas damages his own player face down, up to the fifth card', () => {
  const t = scenario({ me: { V: ZEUS, FL: CONQUEST, damage: 4 } });
  t.endTurn().until('ride');
  expect([t.me.count('damage'), t.me.faceUpDamage]).toEqual([5, 4]);
  const five = scenario({ me: { V: ZEUS, FL: CONQUEST, damage: 5 } });
  five.endTurn().until('ride');
  expect(five.me.count('damage')).toBe(5);
});
