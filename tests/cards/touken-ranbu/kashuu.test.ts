import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const KIWAME = 'D-TTD01/001';
const TOKU = 'D-TTD01/002';
const SENTOU = 'D-TTD01/003';
const KASHUU = 'D-TTD01/004';
const YASUSADA = 'D-TTD01/007';
const SHINKEN_HISSATSU = 'D-TTD01/016';
const KIWAME_SENTOU = 'D-TB04/002';
const YASUSADA_KIWAME = 'D-TB04/024';
const ATTIRE = 'DZ-TB02/004';
const INVESTIGATION = 'DZ-TB02/170';
const FORGE = 'DZ-TB02/T01';

const ride = (me: SideSetup): Scenario => scenario({ phase: 'ride', me });

describe('the ride line of Kashuu Kiyomitsu', () => {
  test('draws for who went second', () => {
    const me = { V: KASHUU, ride: [SENTOU], hand: [G0], deck: [G2] };
    expect(ride(me).ride(SENTOU).me.zone('hand')).toEqual([G2]);
    expect(scenario({ phase: 'ride', turn: 5, me }).ride(SENTOU).me.count('hand')).toBe(0);
  });

  test('brings a Forge token, an investigation, and the top card', () => {
    const me = { V: SENTOU, ride: [TOKU, KIWAME_SENTOU], hand: 1, deck: [G0, G2, INVESTIGATION] };
    const t = ride(me).ride(TOKU);
    // Two abilities of the unit below, and one of the unit that was placed
    expect(t.expect('stack').items.map(({ def }) => def)).toEqual([SENTOU, SENTOU, TOKU]);
    t.first(SENTOU).yes().first(SENTOU).pick(G0).pick(INVESTIGATION).expect('main');
    expect([t.me.zone('order'), t.me.zone('soul'), t.me.zone('hand')]).toEqual([
      [FORGE],
      [SENTOU, G0],
      [INVESTIGATION],
    ]);
  });

  test('has no Forge token without a grade 3 Kashuu Kiyomitsu to show, and leaves the top card if you like', () => {
    const t = ride({ V: SENTOU, ride: [TOKU, 'D-TB04/006'], hand: 1, deck: [G0] }).ride(TOKU);
    expect(t.expect('stack').items.map(({ def }) => def)).toEqual([SENTOU, TOKU]);
    t.first(SENTOU).pick().until('main');
    expect([t.me.count('order'), t.me.count('soul')]).toEqual([0, 1]);
  });

  test('finds Yamatonokami Yasusada under its grade 3, be it the Sentou', () => {
    for (const id of [KIWAME, KIWAME_SENTOU]) {
      const t = ride({ V: TOKU, ride: [id], hand: 1, deck: [G0, YASUSADA_KIWAME, YASUSADA] }).ride(id);
      expect(t.ids(t.expect('cards').from)).toEqual([YASUSADA]);
      expect(t.pick(YASUSADA).me.zone('hand')).toEqual([YASUSADA]);
    }
    ride({ V: TOKU, hand: [G3] })
      .ride(G3)
      .expect('main');
  });

  test('has a little more power in your turn as rear-guards', () => {
    const me = { FL: SENTOU, FR: TOKU };
    const powers = (active: 'me' | 'opp'): number[] => {
      const t = scenario({ me, active });
      return [t.me.power('FL'), t.me.power('FR')];
    };
    expect([powers('me'), powers('opp')]).toEqual([
      [10_000, 12_000],
      [8000, 10_000],
    ]);
  });
});

describe('Kashuu Kiyomitsu Kiwame', () => {
  test('is strong in your turn while no damage card is face up', () => {
    const power = (damage: number, active: 'me' | 'opp' = 'me'): number =>
      scenario({ active, me: { V: KIWAME, damage, spent: 1 } }).me.power('V');
    expect([power(1), power(0), power(0, 'opp')]).toEqual([13_000, 23_000, 13_000]);
  });

  test('draws the top card, or the one after it', () => {
    const use = (): Scenario => scenario({ me: { V: KIWAME, damage: 1, soul: 1, deck: [G0, G2] } }).act('V');
    const kept = use().pick();
    expect([kept.me.zone('hand'), kept.me.faceUpDamage, kept.me.count('soul')]).toEqual([[G0], 0, 0]);
    const next = use().pick(G0);
    expect([next.me.zone('hand'), next.me.zone('deck').at(-1)]).toEqual([[G2], G0]);
    expect(next.canAct('V')).toBe(false);
  });
});

test('Yamatonokami Yasusada is stronger next to Kashuu Kiyomitsu Kiwame', () => {
  const use = (V: string): number =>
    scenario({ me: { V, FL: YASUSADA, damage: 1 } })
      .act('FL')
      .me.power('FL');
  // The Sentou is regarded as him, too.
  expect([use(G3), use(KIWAME), use(KIWAME_SENTOU)]).toEqual([15_000, 20_000, 20_000]);
});

describe('Kashuu Kiyomitsu Kiwame Sentou', () => {
  const me = { V: KIWAME_SENTOU, hand: [G0, KIWAME_SENTOU], FL: G2, deck: 30 };
  const attackWith = (more: SideSetup = {}): Scenario =>
    scenario({ me: { ...me, ...more }, opp: { deck: 30 } })
      .battle()
      .attack('V', 'V')
      .until('option', 'battle');

  test('puts a copy of itself into soul and discards a card to stand, with one drive check', () => {
    const t = attackWith();
    t.yes().until('battle');
    expect([t.me.rested('V'), t.me.drive(), t.me.critical('V')]).toEqual([false, 1, 1]);
    expect([t.me.zone('soul'), t.me.count('drop')]).toEqual([[KIWAME_SENTOU], 1]);
    // Once a turn
    t.attack('V', 'V').until('battle', 'option');
    expect([t.asking.kind, t.me.rested('V')]).toEqual(['battle', true]);
  });

  test('takes the copy from a circle as well, but no card of another name', () => {
    const t = attackWith({ hand: 0, FR: KIWAME_SENTOU });
    t.yes().until('battle');
    expect([t.me.at('FR'), t.me.zone('soul')]).toEqual([null, [KIWAME_SENTOU]]);
    // Its name is Kashuu Kiyomitsu Kiwame as well only while it stands on a circle.
    expect(attackWith({ hand: [G0, G0], FR: G2 }).asking.kind).toBe('battle');
  });

  test('gets critical from a trigger on top of the one it has been set to', () => {
    const CRITICAL = 'D-TTD01/012';
    const t = scenario({ me: { ...me, deck: [CRITICAL, G1, CRITICAL, G1] }, opp: { deck: 30 } });
    t.battle().attack('V', 'V').noGuard().trigger('V').until('option');
    expect(t.me.critical('V')).toBe(2);
    t.yes().until('battle');
    expect(t.me.critical('V')).toBe(1);
    t.attack('V', 'V').noGuard().trigger('V');
    expect(t.opp.count('damage')).toBe(4);
  });

  test('stands a second time with two grade 3 forms in soul', () => {
    const t = attackWith({ soul: [KIWAME], damage: 1 });
    // The ability that it gets waits for the end of this battle as well (10.8.1.3).
    t.yes().until('option').no();
    expect([t.asking.kind, t.me.drive()]).toEqual(['battle', 1]);
    t.attack('V', 'V').until('option').yes();
    expect([t.me.rested('V'), t.me.drive(), t.me.faceUpDamage]).toEqual([false, 0, 0]);
    const before = t.me.count('hand');
    t.attack('V', 'V').until('battle');
    expect([t.me.count('hand'), t.me.rested('V')]).toEqual([before, true]);
  });

  test('may pay with one damage card after a persona ride', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: KIWAME_SENTOU, hand: [KIWAME_SENTOU], damage: 1, deck: 30 },
      opp: { deck: 30 },
    });
    t.ride(KIWAME_SENTOU).battle().attack('V', 'V').until('option').yes().until('battle');
    expect([t.me.rested('V'), t.me.faceUpDamage, t.me.count('drop')]).toEqual([false, 0, 0]);
  });

  test('keeps the only copy in your hand from being discarded', () => {
    const t = attackWith({ hand: [KIWAME_SENTOU], deck: [G0, G1] }).yes();
    expect(t.ids(t.expect('cards').from).sort()).toEqual([G0, G1]);
    // With another copy on a circle it is a card like any other.
    const both = attackWith({ hand: [KIWAME_SENTOU], FR: KIWAME_SENTOU, deck: [G0, G1] }).yes();
    expect(both.ids(both.expect('cards').from)).toContain(KIWAME_SENTOU);
  });
});

describe('Yamatonokami Yasusada Kiwame', () => {
  const me = { hand: [YASUSADA_KIWAME], damage: 1, drop: [KASHUU, YASUSADA, SHINKEN_HISSATSU] };

  test('finds a grade 3 Kashuu Kiyomitsu in the deck, or else any from drop', () => {
    const call = (deck: string[]): Scenario =>
      scenario({ me: { ...me, deck } })
        .call(YASUSADA_KIWAME, 'FL')
        .yes();
    const found = call([TOKU, KIWAME, KIWAME_SENTOU]);
    expect(found.ids(found.expect('cards').from)).toEqual([KIWAME, KIWAME_SENTOU]);
    expect(found.pick(KIWAME_SENTOU).me.zone('hand')).toEqual([KIWAME_SENTOU]);
    // The order of that name is no unit.
    const other = call([TOKU]).until('main');
    expect([other.me.zone('hand'), other.me.zone('drop')]).toEqual([[KASHUU], [YASUSADA, SHINKEN_HISSATSU]]);
  });

  test('is stronger once an ability has stood Kashuu Kiyomitsu', () => {
    const t = scenario({
      me: { V: KIWAME_SENTOU, FL: YASUSADA_KIWAME, hand: [G0, KIWAME_SENTOU], deck: 30 },
      opp: { deck: 30 },
    });
    expect(t.me.power('FL')).toBe(10_000);
    t.battle().attack('V', 'V').until('option').yes().until('battle');
    expect(t.me.power('FL')).toBe(20_000);
  });
});

describe('the Shinken Hissatsu cards', () => {
  const CARDS = [SHINKEN_HISSATSU, 'D-TB01/SP13', 'D-TB01/SP14', 'D-TB01/SP15', 'D-TB01/SP16'];

  test.each(CARDS)('%s is an [Over] trigger that gives all units critical', (id) => {
    const t = scenario({ me: { FL: G2, BL: G1, deck: [id, G0, G1, G1] }, opp: { deck: 30 } });
    t.battle().attack('V', 'V').noGuard().trigger('FL');
    expect([t.me.power('FL'), t.me.zone('removed')]).toEqual([100_010_000, [id]]);
    expect([t.me.critical('V'), t.me.critical('FL'), t.me.critical('BL')]).toEqual([2, 2, 2]);
    // The damage check removes it and draws, too, but has no additional effect.
    const hit = scenario({ active: 'opp', me: { FL: G2, deck: [id, G0] }, opp: { FR: G2 } });
    hit.battle().attack('V', 'V').noGuard().trigger('V');
    expect([hit.me.critical('V'), hit.me.zone('removed'), hit.me.zone('hand')]).toEqual([1, [id], [G0]]);
  });

  test.each(CARDS)('%s can be played for critical, and for power with five damage', (id) => {
    const play = (damage: number): Scenario => scenario({ me: { FL: G2, hand: [id], damage } }).play(id);
    const four = play(4);
    expect([four.me.critical('V'), four.me.critical('FL'), four.me.power('FL')]).toEqual([2, 1, 10_000]);
    const five = play(5);
    expect([five.me.critical('V'), five.me.power('V'), five.me.power('FL')]).toEqual([2, 23_000, 20_000]);
    expect(five.me.zone('drop')).toEqual([id]);
  });
});

describe('Kashuu Kiyomitsu Ceremonial Attire', () => {
  const attack = (t: Scenario): Scenario => t.attack('V', 'V').until('option', 'battle');
  const attackWith = (more: SideSetup = {}, opp: SideSetup = {}): Scenario =>
    attack(scenario({ me: { V: ATTIRE, FL: G2, damage: 2, soul: 2, ...more }, opp }).battle());

  test('stands after its attack, with fewer drive checks', () => {
    const t = attackWith().yes();
    expect([t.me.rested('V'), t.me.drive(), t.me.faceUpDamage]).toEqual([false, 1, 1]);
    expect(attackWith({}, { V: G2 }).yes().me.drive()).toBe(0);
    // Once a turn
    expect([attack(t).asking.kind, t.me.rested('V')]).toEqual(['battle', true]);
  });

  test('stands after its second attack with three investigations', () => {
    const order = [INVESTIGATION, INVESTIGATION, INVESTIGATION];
    const t = attack(attackWith({ order }).yes()).yes();
    expect([t.me.rested('V'), t.me.drive(), t.me.count('soul')]).toEqual([false, 0, 0]);
    expect(attack(t).asking.kind).toBe('battle');
    expect(attack(attackWith({ order: order.slice(1) }).yes()).asking.kind).toBe('battle');
  });
});

describe('Special Investigation: Keiou Koufu', () => {
  test('finds Ichimonji Norimune', () => {
    const NORIMUNE = 'DZ-TB02/015';
    const t = scenario({ me: { V: ATTIRE, hand: [INVESTIGATION], deck: [G0, NORIMUNE] } }).play(
      INVESTIGATION,
    );
    t.pick(NORIMUNE);
    expect([t.me.zone('order'), t.me.zone('hand')]).toEqual([[INVESTIGATION], [NORIMUNE]]);
  });

  test('strengthens a Kashuu Kiyomitsu for two Events that rest', () => {
    const me = { V: ATTIRE, FL: TOKU, FR: G2, order: [INVESTIGATION, INVESTIGATION] };
    const t = scenario({ me }).act(INVESTIGATION);
    expect(t.ids(t.expect('cards').from)).toEqual([ATTIRE, TOKU]);
    t.pick('V');
    expect([t.me.power('V'), t.canAct(INVESTIGATION)]).toEqual([18_000, false]);
    expect(scenario({ me: { ...me, V: TOKU } }).canAct(INVESTIGATION)).toBe(false);
    // The Forge is no Event.
    expect(scenario({ me: { ...me, order: [INVESTIGATION, FORGE] } }).canAct(INVESTIGATION)).toBe(false);
  });
});
