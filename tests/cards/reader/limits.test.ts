/** What cards may not do, or need not do, for cards that have no script of their own. */
import { describe, expect, test } from 'vitest';
import { act } from '#engine/abilities.ts';
import { card } from '../../support/card.ts';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

test('a card in the soul can pay for the ride in place of a discard', () => {
  // Rising Star, Vyrgilla
  const t = scenario({ phase: 'ride', me: { V: 'DZ-BT02/072', hand: [G1], soul: 1, ride: [G2] } });
  const { deck, instead } = t.expect('ride');
  expect(instead).toBe('Soul-Blast 1');
  t.answer({ kind: 'ride', uid: deck[0]! });
  expect(t.me.at('V')).toBe(G2);
  expect(t.me.zone('hand')).toContain(G1);
  expect(t.me.count('drop')).toBe(1);
});
test('and its player says which one, if there are different ones', () => {
  // Gear Rhinos of Barrelling Impulsion
  const me = { V: 'D-SS07/002', hand: [G1], soul: [G0, G1, G2], ride: [G3] };
  const t = scenario({ phase: 'ride', me });
  t.answer({ kind: 'ride', uid: t.expect('ride').deck[0]! });
  expect(t.ids(t.expect('cards').suggest)).toEqual([G0]);
  t.pick(G1).until('main');
  expect([t.me.at('V'), t.me.zone('drop'), t.me.zone('hand').includes(G1)]).toEqual([G3, [G1], true]);
});

describe('calling', () => {
  test('some cards need a marker on the circle', () => {
    // Wastelander Dragon
    const DRAGON = 'D-BT13/057';
    const t = scenario({ me: { V: G3, hand: [DRAGON, G2], markers: { BL: ['Dragontree'] } } });
    const { call, only } = t.expect('main');
    expect(t.ids(call).toSorted()).toEqual([G2, DRAGON]);
    expect(Object.values(only!)).toEqual([['BL']]);
    expect(() => t.call(DRAGON, 'FL')).toThrow();
    expect(t.call(DRAGON, 'BL').me.at('BL')).toBe(DRAGON);
  });

  test('mates come with their vanguard alone', () => {
    // Ezerwur and Vyrgilla
    const MATE = 'DZ-SS04/006';
    const callable = (vanguard: string): string[] => {
      const t = scenario({ me: { V: vanguard, hand: [MATE] } });
      return t.ids(t.expect('main').call);
    };
    expect(callable(G3)).toEqual([]);
    expect(callable('DZ-BT02/043')).toEqual([MATE]);
    expect(scenario({ phase: 'ride', me: { V: G1, hand: [MATE] } }).match.decisions[0]?.kind).not.toBe(
      'ride',
    );
  });

  test('Stolas brings a card from the drop zone once a turn, however many of her there are', () => {
    const [STOLAS, FRIEND] = ['DZ-SS01/FFR12', 'D-LBT02/007'];
    const me = { V: 'D-LBT02/004', hand: [STOLAS, STOLAS], soul: [G0, G1], drop: [FRIEND, FRIEND] };
    const t = scenario({ me }).call(STOLAS, 'FL').pick(G0).pick(FRIEND).to('BL');
    t.call(STOLAS, 'FR').pick(FRIEND).expect('main');
    expect([t.me.at('BL'), t.me.zone('drop')]).toEqual([FRIEND, [FRIEND, G0, G1]]);
  });
});

test('cards that you cannot bind from drop stay there, whoever would bind them: Mutawalli', () => {
  const [DRACONIS, MUTAWALLI] = ['DZ-BT10/010', 'DZ-BT17/021'];
  const helper = card(
    [act('RC', {}, (c) => void c.retire(c.oppRears())), act('RC', {}, (c) => c.toBind(c.drop()))],
    { trigger: 'draw' },
  );
  const me = {
    V: DRACONIS,
    FL: helper,
    soul: ['D-BT01/077'],
    energy: 4,
    hand: 1,
    drop: [MUTAWALLI, MUTAWALLI],
  };
  const t = scenario({ me, opp: { V: G3, FL: G2 } });
  // "[COST][Energy-Blast 4 & bind a normal unit from (RC) or drop]"
  expect(t.canAct('V')).toBe(true);
  t.act('FL', '1').until('main');
  expect(t.me.zone('bind')).toEqual([MUTAWALLI]);
  expect(t.canAct('V')).toBe(false);
  t.act('FL', '2');
  expect(t.me.zone('drop').filter((id) => id === MUTAWALLI)).toEqual([MUTAWALLI]);
});

test('an order can be played from the soul where it says so', () => {
  // Inferno Ritual and Amon
  const playable = (vanguard: string): string[] => {
    const t = scenario({ me: { V: vanguard, soul: ['DZ-BT15/049'] } });
    return t.ids(t.expect('main').order);
  };
  expect(playable(G3)).toEqual([]);
  expect(playable('DZ-BT15/007')).toEqual(['DZ-BT15/049']);
});

describe('blitz orders for whoever is behind', () => {
  // Go! Blitz Securities!, of grade 2
  const ORDER = 'DZ-BT15/031';
  const attacked = (active: 'first' | 'second', vanguard: string) =>
    scenario({
      active: 'opp',
      phase: 'battle',
      turn: active === 'first' ? 5 : 6,
      me: { V: G1, hand: [ORDER, ORDER, G1], damage: 1 },
      opp: { V: vanguard },
    }).attack('V', 'V');

  test('are played whatever their grade, and bring a Persona Shield to whoever went second', () => {
    const t = attacked('first', G3).blitz(ORDER);
    expect(t.me.power('V')).toBe(8000 + 15_000);
    expect(t.me.zone('hand')).toContain('TOKEN/persona-shield');
    // Removed, and nothing but the ticket can be played after it.
    expect(t.me.zone('drop')).toEqual([]);
    expect(t.ids(t.expect('guard').blitz)).toEqual(['TOKEN/persona-shield']);
  });
  test('bring no ticket to whoever went first', () => {
    expect(attacked('second', G3).blitz(ORDER).me.zone('hand')).toEqual([ORDER, G1]);
  });
  test('need their grade against a vanguard of the same grade', () => {
    const { blitz } = attacked('first', G1).expect('guard');
    expect(blitz).toEqual([]);
  });
});

test('a unit that attacks a rear-guard battles the whole front row', () => {
  // Break Up Dragon
  const hits = (order: number, target: 'V' | 'FR'): number => {
    const t = scenario({
      phase: 'battle',
      me: { V: G3, FL: 'DZ-BT15/078', order },
      opp: { V: G3, FL: G1, FR: G1, BL: G1, hand: [G1] },
    });
    t.attack('FL', target);
    return t.expect('guard').targets.length;
  };
  expect([hits(2, 'FR'), hits(1, 'FR'), hits(2, 'V')]).toEqual([2, 1, 1]);
});

test('a unit that cannot attack from the front row stays out of battles there', () => {
  // Sylvan Horned Beast, Barometz
  const t = scenario({ phase: 'battle', me: { V: G3, FL: 'D-BT03/112' }, opp: { V: G3 } });
  expect(t.ids(t.expect('battle').attackers.map(({ uid }) => uid))).toEqual([G3]);
});

describe('a unit that attacks a rear-guard battles the units in the same column as well', () => {
  const battled = (t: Scenario): string[] => t.ids(t.match.game.s.battle!.targets).toSorted();
  const opp = { V: G3, FL: G1, BL: G2, BC: G1, hand: [G1] };

  test.each([
    ['the vanguard among them: Dragritter, Sahlih', 'BC', [G1, G3]],
    ['but nothing else when it attacks the vanguard: Sahlih', 'V', [G3]],
  ] as const)('%s', (_, target, units) => {
    // Flame Dragon Bombardment, which opens the back row
    const ORDER = 'D-BT02/067';
    const me = { V: G3, FL: 'DZ-BT16/075', hand: [ORDER], damage: 2 };
    expect(battled(scenario({ me, opp }).play(ORDER).battle().yes().attack('FL', target))).toEqual(units);
  });
});

describe('units put on (GC) from (RC) lose their abilities: Elegant Fiend of Ice Petals, Mafuyu', () => {
  // Has [Shield] +5000 on (GC) against a grade 3 vanguard
  const BELLIGEACRO = 'DZ-BT12/003';
  // Fluctuate Buster Barrage, which calls it to (GC) from the drop zone
  const BARRAGE = 'D-BT11/FR23';
  const attacked = (opp: SideSetup): Scenario =>
    scenario({ me: { V: G3, FL: 'DZ-BT04/020', FR: G2 }, opp: { V: G3, damage: 3, energy: 9, ...opp } })
      .battle()
      .attack('FR', 'V');

  test('when they intercept', () => {
    expect(attacked({ FL: BELLIGEACRO, hand: [G1] }).guard('FL').opp.shield).toBe(5000);
  });
  test('but not when they are called there from drop, even after they have intercepted', () => {
    const t = attacked({ FL: BELLIGEACRO, hand: [BARRAGE, G1] })
      .guard('FL')
      .noGuard()
      .until('battle');
    expect(t.attack('V', 'V').blitz(BARRAGE).pick(BELLIGEACRO).opp.shield).toBe(10_000);
  });
});

describe('units that cannot be moved', () => {
  const TRIUMPH = card([], { grade: 3, name: 'Triumph Dragon' });
  const [RASHAD, HOLLY] = ['DZ-BT04/069', 'D-PR/109'];
  const source = (t: Scenario): string | null =>
    'source' in t.asking && t.asking.source ? t.asking.source.def : null;

  test.each([
    ['in another column does so', 'FR', null],
    ['in the same column as Dragritter, Rashad stays', 'FL', 'DZ-BT16/092'],
  ] as const)('a unit that would move itself to (GC) %s', (_, circle, left) => {
    // PiCKeR 1-Q, on the opponent's right
    const PICKER = 'DZ-BT16/092';
    const opp = { V: G3, FR: PICKER, drop: [PICKER] };
    const t = scenario({ me: { V: TRIUMPH, [circle]: RASHAD }, opp })
      .battle()
      .attack('V', 'V');
    expect(source(t)).toBe(PICKER);
    expect(t.yes().opp.at('FR')).toBe(left);
  });
  test.each([
    ['in other columns do so', 'BC', [G2, G1]],
    ['of which one is in the same column as Rashad stay', 'FL', [G1, G2]],
  ] as const)('two units that would swap positions %s', (_, circle, front) => {
    // Enjoy Summer Days! Holly
    const me = { V: G3, BC: HOLLY, FL: G1, FR: G2, soul: 2 };
    const t = scenario({ me, opp: { V: TRIUMPH, [circle]: RASHAD } })
      .act('BC')
      .pick(G1)
      .pick('FL', 'FR');
    expect([t.me.at('FL'), t.me.at('FR')]).toEqual(front);
  });
  test.each([
    ['Blast', 'DZ-SS10/T01'],
    ['Noblesserose', 'D-BT09/T01'],
    ['Noblesserose "Rosarossa"', 'DZ-BT10/T01'],
  ])('%s is not moved to (GC) either', (_, token) => {
    // Sylvan Horned Beast, Aftir
    const AFTIR = 'DZ-BT08/107';
    const t = scenario({ me: { V: G3, FL: AFTIR, damage: 2 }, opp: { V: G3, FL: token } });
    t.battle().attack('FL', 'V').yes();
    expect(t.opp.at('FL')).toBe(token);
  });
});
