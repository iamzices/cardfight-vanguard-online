/** Silva, one of the Ten Priests, and his Silver Arms. */
import { describe, expect, test } from 'vitest';
import { type Circle, FRONT_ROW } from '#engine';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const SILVA = 'D-TB03/067';
const WING = 'D-TB03/120';
const ROD = 'D-TB03/121';
const TAIL = 'D-TB03/122';
const HORN = 'D-TB03/123';
const SHIELD = 'D-TB03/124';
const TEST = 'D-TB03/163'; // Silva's Test
const ORDERS = 'D-TB03/166'; // Goldva's Orders

describe('Silva', () => {
  test('keeps the top card if it is one of his, and discards it otherwise', () => {
    const call = (top: string) => {
      const t = scenario({ me: { hand: [SILVA], deck: [top] } }).call(SILVA, 'FL');
      return [t.me.zone('hand'), t.me.zone('drop')];
    };
    expect(call(WING)).toEqual([[WING], []]);
    expect(call(ORDERS)).toEqual([[ORDERS], []]);
    expect(call(TEST)).toEqual([[], [TEST]]);
    expect(call(G1)).toEqual([[], [G1]]);
  });
  test('trades five different Silver Arms for the test', () => {
    const arms: SideSetup = { BL: WING, FR: ROD, BR: TAIL, BC: TAIL, hand: [HORN, SHIELD, SHIELD] };
    const t = scenario({ me: { FL: SILVA, ...arms, deck: [G1, TEST] } }).act('FL');
    expect(t.ids(t.expect('cards').from).sort()).toEqual([WING, ROD, TAIL, TAIL, HORN, SHIELD, SHIELD]);
    t.pick('BL', 'FR', 'BR', HORN, SHIELD).pick(TEST);
    expect([t.me.zone('hand'), t.me.at('BC'), t.me.zone('soul').sort()]).toEqual([
      [SHIELD, TEST],
      TAIL,
      [WING, ROD, TAIL, HORN, SHIELD],
    ]);
    const four = scenario({ me: { FL: SILVA, ...arms, FR: WING } });
    expect(four.canAct('FL')).toBe(false);
  });
  test('passes the test with five different Silver Arms in the soul', () => {
    const soul = [WING, ROD, TAIL, HORN, SHIELD, SHIELD];
    const t = scenario({ me: { FL: SILVA, BL: TAIL, soul, hand: [TEST] } }).play(TEST);
    t.pick(WING, ROD, TAIL, HORN, SHIELD);
    expect([t.me.power('FL'), t.me.critical('FL'), t.me.zone('soul')]).toEqual([60_000, 6, [SHIELD]]);
    const plays = (me: SideSetup) => scenario({ me: { hand: [TEST], ...me } }).expect('main').order.length;
    expect([plays({ V: SILVA, soul }), plays({ FL: TAIL, soul })]).toEqual([1, 0]);
    expect(plays({ V: SILVA, soul: [WING, ROD, TAIL, SHIELD, SHIELD, SHIELD] })).toBe(0);
  });
  test('has orders that draw a card, or find his units among two', () => {
    const play = (way: number, ...deck: string[]) => {
      const t = scenario({ me: { hand: [ORDERS], deck } })
        .play(ORDERS)
        .choose(way);
      return [t.me.zone('hand'), t.me.zone('drop')];
    };
    expect(play(0, G3, SILVA)).toEqual([[G3], [ORDERS]]);
    expect(play(1, TAIL, SILVA)).toEqual([[TAIL, SILVA], [ORDERS]]);
    expect(play(1, G3, SILVA)).toEqual([[SILVA], [G3, ORDERS]]);
    expect(play(1, TEST, ORDERS)).toEqual([[TEST], [ORDERS, ORDERS]]);
  });
});

describe('the Silver Arms', () => {
  test('Silver Wing protects those in its column, itself included', () => {
    const targets = (me: SideSetup) => {
      const t = scenario({ active: 'opp', turn: 5, me }).battle();
      const { targets } = t.expect('battle').attackers[0]!;
      return FRONT_ROW.filter((circle) => me[circle] && targets.includes(t.me.uid(circle)));
    };
    expect(targets({ FL: HORN, BL: WING, FR: HORN, BR: HORN })).toEqual(['FR']);
    expect(targets({ FL: SILVA, BL: WING, FR: WING })).toEqual(['FL']);
  });
  test('Silver Rod boosts a unit in another column instead of the one behind it', () => {
    const boosted = (me: SideSetup, attacker: Circle) => {
      const t = scenario({ me, opp: { hand: 1 } }).battle();
      return t.attack(attacker, 'V', true);
    };
    const t = boosted({ FL: G2, BL: G1, BR: ROD }, 'FL');
    expect(t.ids(t.expect('cards').from)).toEqual([G1, ROD]);
    t.pick(ROD);
    expect([t.attacking, t.me.rested('BR'), t.me.rested('BL')]).toEqual([18_000, true, false]);
    expect(boosted({ BL: ROD }, 'V').attacking).toBe(21_000);
    const boosters = (me: SideSetup) =>
      scenario({ me })
        .battle()
        .expect('battle')
        .attackers.map(({ booster }) => booster);
    expect(boosters({ FR: ROD })).toEqual([null, null]);
    expect(boosters({ BL: ROD, rested: ['BL'] })).toEqual([null]);
  });
  test('Silver Tail fights better next to another of them on its own turn', () => {
    const power = (circle: Circle, me: SideSetup, active: 'me' | 'opp' = 'me') =>
      scenario({ active, turn: 5, me }).me.power(circle);
    expect(power('FL', { FL: TAIL, BL: HORN })).toBe(13_000);
    expect(power('BC', { V: SILVA, BC: TAIL })).toBe(13_000);
    expect(power('FL', { FL: TAIL, BL: G1, FR: HORN })).toBe(8000);
    expect(power('FL', { FL: TAIL, BL: HORN }, 'opp')).toBe(8000);
  });
  test('Silver Horn turns a card of the soul into power once a turn', () => {
    const t = scenario({ me: { FL: HORN, soul: 2 } })
      .act('FL')
      .pick(G1);
    expect([t.me.power('FL'), t.me.count('soul'), t.canAct('FL')]).toEqual([13_000, 1, false]);
  });
  test('Silver Shield guards better for a rear-guard of his', () => {
    const shield = (me: SideSetup) =>
      scenario({ active: 'opp', turn: 5, me: { ...me, hand: [SHIELD, G1] } })
        .battle()
        .attack('V', 'V')
        .guard(SHIELD).me.shield;
    expect([shield({ FL: SILVA }), shield({ BL: HORN })]).toEqual([10_000, 10_000]);
    expect([shield({ V: SILVA }), shield({ FL: G2 })]).toEqual([5000, 5000]);
  });
});
