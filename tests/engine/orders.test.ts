/** What it takes to play an order, by itself or together with another one. */
import { describe, expect, test } from 'vitest';
import { act, cont, note, play } from '#engine/abilities.ts';
import { counterBlast } from '#engine/costs.ts';
import { card } from '../support/card.ts';
import { G0, G1, G2, scenario } from '../support/scenario.ts';

/** The ids of the orders that can be played right now. */
const orders = (t: ReturnType<typeof scenario>): string[] => t.ids(t.expect('main').order);

describe('an order', () => {
  /** "Play this with [COST][discard a card from hand]!" */
  const HELHEIM = 'D-BT04/042';
  /** "Play this with [COST][discard an Order card from hand]!" */
  const GATHER = 'D-BT04/030';
  const SANCTITUDE = 'D-SS08/023';

  test('is not discarded to pay for itself', () => {
    expect(orders(scenario({ me: { hand: [HELHEIM] } }))).toEqual([]);
    const t = scenario({ me: { hand: [HELHEIM, G1], drop: [] } });
    expect(orders(t)).toEqual([HELHEIM]);
    t.play(HELHEIM);
    expect(t.me.zone('drop').toSorted()).toEqual([G1, HELHEIM]);
  });
  test('needs another one to discard where an order is asked for', () => {
    expect(orders(scenario({ me: { hand: [GATHER, G0, G1, G2] } }))).toEqual([]);
    expect(orders(scenario({ me: { hand: [GATHER, SANCTITUDE, G1] } }))).toEqual([GATHER]);
  });
  test('cannot save anybody as the last card in hand if it costs one', () => {
    for (const [hand, playable] of [
      [[SANCTITUDE], []],
      [[SANCTITUDE, G1], [SANCTITUDE]],
    ] as const) {
      const t = scenario({ opp: { hand: [...hand] } });
      t.battle().attack('V', 'V');
      expect(t.ids(t.expect('guard').blitz)).toEqual(playable);
    }
  });
});

describe('Alchemagic', () => {
  const ZORGA = 'D-BT01/009';
  /** "The next time you would Alchemagic an order and play it this turn, reduce the cost by [Counter-Blast 1]". */
  const HEADHUNTER = 'D-BT02/010';
  const COSTS_COUNTER = 'D-SS02/035';
  const COSTS_SOUL = 'D-BT01/053';
  const fusing = (damage: number) =>
    scenario({
      me: { V: ZORGA, hand: [HEADHUNTER, COSTS_COUNTER], drop: [COSTS_SOUL], damage, spent: 2, soul: 4 },
    }).call(HEADHUNTER, 'FL');

  test('can be what makes an order payable, and then it cannot be declined', () => {
    const t = fusing(0);
    expect(orders(t)).toEqual([COSTS_COUNTER]);
    t.play(COSTS_COUNTER);
    expect(t.expect('cards').min).toBe(1);
    t.pick(COSTS_SOUL);
    expect(t.expect('cards').prompt).toBe('Soul-Blast 2');
  });
  test('is up to the player where an order can be paid for by itself', () => {
    const t = fusing(1).play(COSTS_COUNTER);
    expect(t.expect('cards').min).toBe(0);
    t.pick();
    expect(t.me.faceUpDamage).toBe(0);
  });
  test('fused orders have to be payable together (7.44.1.3)', () => {
    const fuser = card([cont('VC', (c) => c.rule('me', { alchemagic: ['drop'] }))], { grade: 3 });
    const order = card([play({ cost: [counterBlast(1)] }, (c) => void c.draw(1))], {
      kind: 'order',
      order: 'normal',
      grade: 1,
      power: 0,
      shield: null,
    });
    const poor = scenario({ me: { V: fuser, hand: [order], drop: [order], damage: 1 } });
    poor.play(order);
    expect(poor.asking.kind).toBe('main');
    const rich = scenario({ me: { V: fuser, hand: [order], drop: [order], damage: 2 } });
    rich.play(order).pick(order);
    expect(rich.me.count('hand')).toBe(2);
  });
  test('Alchemagic is offered in the name of the paragraph that allows it', () => {
    const order = card([play(() => {})], { kind: 'order', order: 'normal', grade: 1, shield: null });
    const fuser = card([note(), cont('VC', (c) => c.rule('me', { alchemagic: ['drop'] }))], { grade: 3 });
    const teacher = card([
      note(),
      note(),
      act('RC', {}, (c) => c.rule('me', { alchemagic: ['drop'] }, 'turn')),
    ]);
    const board = { FL: teacher, hand: [order], drop: [order] };
    expect(scenario({ me: { V: fuser, ...board } }).play(order).asking.source).toMatchObject({
      def: fuser,
      text: 2,
    });
    const taught = scenario({ me: board });
    expect(taught.act('FL').play(order).asking.source).toEqual({
      uid: taught.me.uid('FL'),
      def: teacher,
      text: 3,
    });
  });
});
