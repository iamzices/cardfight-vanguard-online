import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, scenario } from '../../support/scenario.ts';

const THOR = 'D-TB02/009';
const STRONGEST = 'D-TB02/020';
const LEGEND = 'D-TB02/024';
const HAMMER = 'D-TB02/035';
const ALL_OUT = 'D-TB02/047';
const RIVAL = 'D-TB02/048';
const GRADE_0 = 'D-TB02/049';
/** A unit and an order of another god: It's me ♡, Zeus, and Final Form of Zeus, "Adamas". */
const IT_IS_ME = 'D-TB02/051';
const ADAMAS = 'D-TB02/036';
/** Wishing for Man's Victory, Göll, a sentinel. */
const SENTINEL = 'D-TTD02/010';

describe('Berserker of Thunder, Thor', () => {
  test('finds a Thor order for resting a rear-guard', () => {
    const t = scenario({ me: { V: THOR, BL: G1, deck: [G1, RIVAL, ADAMAS, HAMMER] } });
    t.act('V', '1');
    expect(t.ids(t.expect('cards').from)).toEqual([HAMMER]);
    t.pick(HAMMER);
    expect([t.me.zone('hand'), t.me.rested('BL')]).toEqual([[HAMMER], true]);
    expect(t.canAct('V')).toBe(false);
  });

  test('has the opponent choose two rear-guards that are retired', () => {
    const t = scenario({
      me: { V: THOR, hand: 1, damage: 1 },
      opp: { FL: G2, FR: G3, BC: G1 },
    });
    t.act('V', '2').expect('cards', 'opp');
    t.pick('FL', 'BC');
    expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BC')]).toEqual([null, G3, null]);
    expect(t.canAct('V')).toBe(false);
  });
});

describe('the ride line of Thor', () => {
  test('finds a Thor order or a normal unit of his, and puts the rest under the deck', () => {
    const deck = [G1, IT_IS_ME, HAMMER, STRONGEST, ADAMAS, G2, G3, G0, THOR, ...Array(20).fill(G1)];
    const t = scenario({ phase: 'ride', me: { V: GRADE_0, ride: [RIVAL], hand: 1, deck } });
    // The grade 0 Thor draws a card first, because you went second.
    t.ride(RIVAL).until('cards');
    expect(t.ids(t.expect('cards').from)).toEqual([HAMMER, STRONGEST]);
    t.pick(STRONGEST);
    expect(t.me.zone('hand')).toEqual([G1, STRONGEST]);
    expect(t.me.zone('deck')[0]).toBe(THOR);
    expect(new Set(t.me.zone('deck').slice(-6))).toEqual(new Set([IT_IS_ME, HAMMER, ADAMAS, G2, G3, G0]));
  });

  test('draws a card and is stronger with the grade 2 Thor', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: RIVAL, ride: [ALL_OUT], hand: 1 },
      opp: { V: G2, FL: G1, FR: G1, hand: 1 },
    });
    t.ride(ALL_OUT);
    expect([t.me.count('hand'), t.me.power('V')]).toEqual([1, 15_000]);
    // Two rear-guards or fewer make his attack stronger still.
    expect(t.until('main').battle().attack('V', 'V').attacking).toBe(20_000);
  });

  test('has a grade 1 that is stronger on (RC) in his own turn', () => {
    const t = scenario({ me: { V: THOR, BL: RIVAL } });
    expect(t.me.power('BL')).toBe(10_000);
    expect(t.endTurn().until('ride').me.power('BL')).toBe(8000);
  });
});

test('All-out Mode, Thor is no stronger against three rear-guards', () => {
  const attacking = (opp: object) =>
    scenario({ me: { V: THOR, FL: ALL_OUT }, opp: { hand: 1, ...opp } })
      .battle()
      .attack('FL', 'V').attacking;
  expect(attacking({ FL: G1, FR: G1 })).toBe(15_000);
  expect(attacking({ FL: G1, FR: G1, BC: G1 })).toBe(10_000);
});

describe('Strongest Norse God, Thor', () => {
  test('retires a rear-guard in his column, and is stronger while the column is empty', () => {
    const t = scenario({
      me: { V: THOR, hand: [STRONGEST], soul: 2 },
      opp: { FL: G2, FR: G2 },
    });
    // The left front of one player faces the right front of the other.
    t.call(STRONGEST, 'FL').yes().until('main');
    expect([t.opp.at('FL'), t.opp.at('FR')].filter(Boolean)).toHaveLength(1);
    expect(t.me.power('FL')).toBe(15_000);
    expect(t.endTurn().until('ride').me.power('FL')).toBe(10_000);
  });

  test('is never stronger opposite a vanguard', () => {
    expect(scenario({ me: { V: THOR, BC: STRONGEST } }).me.power('BC')).toBe(10_000);
  });
});

describe('Legends Passed Down, Thor', () => {
  test('keeps sentinels out of the battles of the vanguard', () => {
    const t = scenario({
      me: { V: THOR, FL: G3, hand: [LEGEND], damage: 1 },
      opp: { FL: G1, hand: [SENTINEL, G0, G1] },
    });
    t.play(LEGEND);
    expect(t.me.power('V')).toBe(23_000);
    t.battle().attack('FL', 'V');
    expect(t.expect('guard').hand).toHaveLength(3);
    t.noGuard().until('battle').attack('V', 'V');
    expect(t.ids(t.expect('guard').hand)).toEqual([G0, G1]);
  });

  test('gives 20,000 against an empty front row, and needs a Thor', () => {
    const t = scenario({
      me: { V: THOR, hand: [LEGEND], damage: 1 },
      opp: { BC: G1 },
    });
    expect(t.play(LEGEND).me.power('V')).toBe(33_000);
    const other = scenario({ me: { V: 'D-TB02/010', hand: [LEGEND], damage: 1 } });
    expect(other.expect('main').order).toHaveLength(0);
  });
});

test("Geirröd Thor's Hammer draws a card and gives a unit power", () => {
  const t = scenario({ me: { V: THOR, FL: G2, hand: [HAMMER] } });
  t.play(HAMMER).pick('FL');
  expect([t.me.count('hand'), t.me.power('FL')]).toEqual([1, 15_000]);
});
