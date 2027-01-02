/** What it takes to play an order, by itself or together with another one. */
import { describe, expect, test } from 'vitest';
import { act, cont, note, play } from '#engine/abilities.ts';
import { counterBlast } from '#engine/costs.ts';
import { card } from '../support/card.ts';
import { G0, G1, G2, G3, scenario } from '../support/scenario.ts';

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

describe('a trigger order (17.16.13)', () => {
  /** "If your opponent's vanguard is grade 3 or greater, this unit gets [Shield] +5000." */
  const HELP = 'DZ-TB01/076';
  /** "When this unit is retired from (GC), you may put this card into soul." */
  const CHARGE = 'DZ-TB01/046';
  /** Gives an <Armordragon> [Power] +3000 when it is played, and can guard as well. */
  const ENERGY = 'DZ-TB01/091';
  const ARMORDRAGON = 'DZ-TB01/081';
  /** "Choose one of your vanguards, until end of turn, it gets [Critical] +1", and it cannot guard. */
  const KASHUU = 'D-TTD01/016';
  /** "During the battle this unit attacked, your opponent cannot call trigger units from hand to (GC)." */
  const ALESTIEL = 'D-LBT01/034';

  const guarding = (me: string, ...hand: string[]) =>
    scenario({ me: { V: me }, opp: { hand } })
      .battle()
      .attack('V', 'V');

  test('guards from hand with the shield that its text gives it, and goes to the drop zone', () => {
    const t = guarding(G3, HELP, KASHUU);
    expect(t.ids(t.expect('guard').hand)).toEqual([HELP]);
    t.guard(HELP);
    expect([t.opp.shield, t.defending]).toEqual([10_000, 23_000]);
    t.noGuard();
    expect(t.opp.zone('drop')).toEqual([HELP]);
  });
  test('uses the abilities that it gets as a unit', () => {
    const t = guarding(G2, CHARGE, HELP).guard(HELP);
    expect(t.opp.shield).toBe(5000);
    t.guard(CHARGE).noGuard().yes();
    expect([t.opp.zone('soul'), t.opp.zone('drop')]).toEqual([[CHARGE], [HELP]]);
  });
  test('is a trigger unit to whatever keeps those from guarding', () => {
    const attacked = (bind: string[]) => {
      const t = scenario({ me: { V: ALESTIEL, bind }, opp: { hand: [HELP, G1] } })
        .battle()
        .attack('V', 'V');
      return t.ids(t.expect('guard').hand);
    };
    expect([attacked([G1]), attacked([G2])]).toEqual([[HELP, G1], [G1]]);
  });
  test('is played as the one order of the turn if it has an effect of its own', () => {
    const t = scenario({ me: { V: ARMORDRAGON, hand: [HELP, ENERGY, KASHUU] } });
    expect(orders(t).toSorted()).toEqual([KASHUU, ENERGY]);
    const before = t.me.power('V');
    t.play(ENERGY).until('main');
    expect([t.me.power('V') - before, t.me.zone('drop'), orders(t)]).toEqual([3000, [ENERGY], []]);
  });
  test('does one thing when it is played and another when it is revealed', () => {
    const played = scenario({ me: { hand: [KASHUU], FL: G2 } })
      .play(KASHUU)
      .until('main');
    expect([played.me.critical('V'), played.me.critical('FL')]).toEqual([2, 1]);
    const revealed = scenario({ me: { deck: [KASHUU], FL: G2 }, opp: { hand: 0 } });
    revealed.battle().attack('V', 'V').until('battle');
    expect([revealed.me.critical('V'), revealed.me.critical('FL')]).toEqual([2, 2]);
    expect(revealed.me.power('V') + revealed.me.power('FL')).toBeGreaterThan(100_000_000);
  });
});
