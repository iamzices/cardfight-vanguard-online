/** What abilities cost and how that is paid. The numbers are sections of the comprehensive rules. */
import { describe, expect, test } from 'vitest';
import { act, auto, cont, when } from '#engine/abilities.ts';
import {
  anyNumber,
  counterBlast,
  custom,
  energyBlast,
  move,
  retire,
  retireSelf,
  soulBlast,
} from '#engine/costs.ts';
import { card } from '../support/card.ts';
import { G1, G3, scenario } from '../support/scenario.ts';

describe('costs', () => {
  test('two parts of a cost cannot be paid with the same card', () => {
    const greedy = card([act('RC', { cost: [soulBlast(1), soulBlast(1)] }, () => {})]);
    expect(scenario({ me: { FL: greedy, soul: 1 } }).canAct('FL')).toBe(false);
    expect(scenario({ me: { FL: greedy, soul: 2 } }).canAct('FL')).toBe(true);
  });
  test('two copies of a card do not pay for two “in their different card names”', () => {
    const [CHARMOUT, HAUDIA, COCRIS] = ['D-LBT04/009', 'D-LBT04/079', 'D-LBT04/085'];
    const attacked = (other: string) => {
      const me = { V: CHARMOUT, FL: HAUDIA, FR: other, hand: [CHARMOUT] };
      const t = scenario({ me, opp: { V: G3 }, phase: 'ride' });
      return t.ride(CHARMOUT).until('main').battle().attack('FL', 'V').noGuard();
    };
    expect(attacked(HAUDIA).asking.kind).toBe('battle');
    const t = attacked(COCRIS).yes();
    expect([t.me.at('FL'), t.me.at('FR'), t.me.count('soul')]).toEqual([null, null, 3]);
  });
  test('a unit that “cannot be retired by card effects” can still be retired as a cost (11.1.1.1.1)', () => {
    const stubborn = card([
      cont('RC', (c) => c.flag(c.self, 'cannotBeRetired', 'cannotBeRetiredByYou')),
      act('RC', { cost: [retireSelf()] }, (c) => c.energyCharge(1)),
    ]);
    const mover = card([
      act('RC', { cost: [retire(1, { other: true })] }, (c) => c.energyCharge(1)),
      act('RC', { limit: 'turn' }, (c) => void c.retire(c.rears({ other: true }))),
    ]);
    const board = { me: { FL: mover, FR: stubborn } };
    // An effect cannot do it, a payment can.
    expect(scenario(board).act('FL', '2').me.at('FR')).toBe(stubborn);
    for (const paid of [scenario(board).act('FL', '1'), scenario(board).act('FR')])
      expect([paid.me.at('FR'), paid.me.energy]).toEqual([null, 1]);
    // It is the same for a payment that is written with what effects do.
    const price = custom(
      'Retire your other rear-guards',
      (c) => c.rears({ other: true }).length > 0,
      (c) => void c.retire(c.rears({ other: true })),
    );
    const other = card([act('RC', { cost: [price] }, (c) => c.energyCharge(1))]);
    expect(
      scenario({ me: { FL: other, FR: stubborn } })
        .act('FL')
        .me.at('FR'),
    ).toBe(null);
  });
  test('a hand card paid by its description is shown before it is out of sight (6.2.3.1.1, 7.10)', () => {
    const shown = (...costs: ReturnType<typeof move>[]): number => {
      const t = scenario({ me: { FL: card([act('RC', { cost: costs }, () => {})]), hand: [G1] } });
      let reveals = 0;
      t.match.game.watch((beat) => {
        if (beat.t === 'reveal') reveals++;
      });
      t.act('FL');
      return reveals;
    };
    expect(shown(move(1, 'hand', 'bottom'))).toBe(0);
    expect(shown(move(1, 'hand', 'bottom', { grade: 1 }))).toBe(1);
    expect(shown(move(1, 'hand', 'damage', { grade: 1 }, { faceDown: true }))).toBe(1);
    // The soul is open to both players anyway.
    expect(shown(move(1, 'hand', 'soul', { grade: 1 }))).toBe(0);
  });
  test('an ability stays optional when nothing of its cost is left to pay (1.3.2.3, 11.9.5.2)', () => {
    const cheap = card([
      cont('RC', (c) => c.discount(c.self, { counter: 1 })),
      auto(when.attacks('RC'), { cost: [counterBlast(1)] }, (c) => void c.draw(1)),
    ]);
    const attack = () =>
      scenario({ me: { FL: cheap }, opp: { hand: 1 } })
        .battle()
        .attack('FL', 'V');
    expect([attack().yes().me.count('hand'), attack().no().me.count('hand')]).toEqual([1, 0]);
  });
  test('a Counter-Blast turns over the damage that is worth least, a Counter-Charge what is worth most', () => {
    const turner = card([
      act('RC', { cost: [counterBlast(1)] }, () => {}),
      act('RC', {}, (c) => c.counterCharge(1)),
    ]);
    const HERO = 'D-SD01/001';
    const t = scenario({ me: { FL: turner, damage: [G1, HERO, G3] } });
    const { game } = t.match;
    const { damage } = game.s.players[0];
    const spent = (): string[] => damage.filter((u) => !game.card(u).up).map((u) => game.card(u).def);
    t.act('FL', '1');
    expect(spent()).toEqual([G1]);
    t.act('FL', '1').act('FL', '1');
    expect(spent()).toEqual([G1, HERO, G3]);
    t.act('FL', '2');
    expect(spent()).toEqual([G1, G3]);
  });
  test('a one-time reduction is used up, and the price shown follows', () => {
    const cheap = card([
      act('RC', {}, (c) => c.discount(c.self, { counter: 1, once: true, kind: 'act' }, 'turn')),
      act('RC', { cost: [counterBlast(1)] }, (c) => void c.draw(1)),
    ]);
    const t = scenario({ me: { FL: cheap, damage: 1 } });
    const price = () => t.expect('main').act.find((a) => a.key === '2')?.cost;
    expect(price()).toBe('Counter-Blast 1');
    t.act('FL', '1');
    expect(price()).toBe('');
    t.act('FL', '2');
    expect(t.me.faceUpDamage).toBe(1);
    expect(price()).toBe('Counter-Blast 1');
  });
  test('any number of a cost is up to the player, from one to all that can be paid', () => {
    const generous = card([
      act('RC', { cost: [anyNumber('Energy-Blast any number', energyBlast)] }, () => {}),
    ]);
    const t = scenario({ me: { FL: generous, energy: 3 } }).act('FL');
    expect(t.expect('option').options).toEqual(['Energy-Blast 1', 'Energy-Blast 2', 'Energy-Blast 3']);
    t.choose('Energy-Blast 2');
    expect([t.me.energy, t.act('FL').me.energy]).toEqual([1, 0]);
    expect(t.canAct('FL')).toBe(false);
  });
  test('energy that was charged while there was room for more is kept', () => {
    const WIRBEL_KENIG = 'DZ-BT15/001'; // may have five more
    const t = scenario({ phase: 'ride', me: { V: WIRBEL_KENIG, hand: [G3], energy: 12 } }).ride(G3);
    t.match.game.addEnergy(0, 3);
    expect(t.me.energy).toBe(12);
  });
  test('energy has no limit without an Energy Generator (3.1.3.1)', () => {
    const battery = card([
      act('RC', { limit: 'turn' }, (c) => c.energyCharge(12)),
      act('RC', { cost: [energyBlast(12)] }, () => {}),
    ]);
    const capped = scenario({ me: { FL: battery } });
    capped.act('FL', '1');
    expect(capped.me.energy).toBe(10);
    const free = scenario({ me: { FL: battery, noCrest: true } });
    free.act('FL', '1');
    expect(free.me.energy).toBe(12);
  });
});
