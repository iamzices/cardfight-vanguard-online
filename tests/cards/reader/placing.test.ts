/** Effects whose size or kind depends on a number, for cards that have no script of their own. */
import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';
import { attack, call, through } from './support.ts';

test('the grade of the card that went into the soul decides what the unit gets', () => {
  // Mage of Bone Staff, Grievenea
  const called = (top: string) =>
    scenario({ me: { V: G3, hand: ['DZ-BT08/076'], deck: [top] } }).call('DZ-BT08/076', 'BL');
  const low = called(G1);
  expect([low.me.power('BL'), low.me.has('BL', 'boost'), low.me.has('BL', 'intercept')]).toEqual([
    18_000,
    true,
    false,
  ]);
  const high = called(G2);
  expect([high.me.power('BL'), high.me.has('BL', 'boost'), high.me.has('BL', 'intercept')]).toEqual([
    13_000,
    false,
    true,
  ]);
});

test('a card that only says how much a unit gets is asked for as just that: Servant Falcracia', () => {
  const [FALCRACIA, BURNER] = ['DZ-SS01/Re08', 'D-BT10/041'];
  const me = { V: G3, FL: FALCRACIA, drop: [BURNER, BURNER] };
  const t = scenario({ phase: 'battle', me, opp: { V: G3, hand: 1 } }).attack('FL', 'V');
  expect(t.expect('cards').prompt).toBe('Choose up to one card');
  expect(t.pick(BURNER).me.power('FL')).toBe(20_000);
});

test('attacks of low grades cannot hit a unit that says so', () => {
  // Aurora Battle Princess, Derii Violet, with a card of the opponent in the Prison
  const damageFrom = (attacker: string): number => {
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      me: { V: G1, hand: ['D-BT02/017'], soul: 1, order: ['D-BT02/118'] },
      opp: { V: G3, FL: attacker, hand: [G1] },
    });
    t.match.game.move([t.match.game.s.players[1].hand[0]!], 'order', { by: null, side: 0 } as never);
    t.attack('FL', 'V').guard('D-BT02/017');
    if (t.asking.kind === 'option') t.yes();
    if (t.asking.kind === 'cards') t.pick('V');
    t.until('battle');
    return t.me.count('damage');
  };
  expect([damageFrom(G2), damageFrom(G3)]).toEqual([0, 1]);
});

describe('a price that is lower at some times', () => {
  // Knight of Exigency, Ynwnyl, whose [Soul-Blast 1] costs nothing in the main phase, and Sarevsael
  const retired = (phase: 'main' | 'battle') => {
    const t = scenario({
      phase,
      me: { V: 'DZ-TD04/001', BL: 'DZ-SS08/027', soul: 1, deck: [G2, G1, G1], hand: [G1] },
    });
    t.match.game.retire([t.me.uid('BL')], null);
    if (phase === 'main') t.call(G1, 'FL');
    else t.attack('V', 'V');
    return t;
  };
  test('is nothing in the main phase', () => {
    const t = retired('main');
    t.yes().pick(G2);
    expect(t.me.count('soul')).toBe(1);
  });
  test('is asked for as printed in the battle phase', () => {
    const t = retired('battle');
    t.yes().pick(G2);
    expect(t.me.count('soul')).toBe(0);
  });
});

describe('"… if it is …, and … if it is not": a card goes one way or the other, never both', () => {
  const SET_ORDER = 'D-SS12/054';
  const DYNAST = 'DZ-BT14/002'; // Drægforce Dynast
  const FRIEND = 'D-LBT02/007';
  const ARMS = 'D-BT11/075';

  /** Where the card went that was revealed. */
  const wentTo = (t: ReturnType<typeof scenario>, id: string): string =>
    (['hand', 'drop', 'deck'] as const).find((zone) => t.me.zone(zone).includes(id)) ?? 'circle';

  test.each<[id: string, top: string, where: string, me: SideSetup]>([
    ['D-BT02/100', G3, 'hand', { FR: G1 }],
    ['D-BT02/100', G2, 'circle', { FR: G1 }],
    ['DZ-BT10/018', FRIEND, 'hand', { V: 'D-LBT02/004' }],
    ['DZ-BT10/018', G2, 'circle', { V: 'D-LBT02/004' }],
    ['DZ-BT14/001', DYNAST, 'hand', { V: 'DZ-BT14/001', hand: [G1] }],
    ['DZ-BT14/001', G2, 'circle', { V: 'DZ-BT14/001', hand: [G1] }],
    ['DZ-BT11/054', SET_ORDER, 'hand', { FL: G1, BL: 'DZ-BT11/054' }],
    ['DZ-BT11/054', G2, 'drop', { FL: G1, BL: 'DZ-BT11/054' }],
    ['D-BT11/FR24', ARMS, 'hand', { order: ['D-BT11/FR24'], drop: [ARMS] }],
    ['D-BT11/FR24', ARMS, 'drop', { order: ['D-BT11/FR24'] }],
    ['D-SD04/008', SET_ORDER, 'hand', { FL: 'D-SD04/008', soul: [G0, G0] }],
    ['D-SD04/008', G2, 'circle', { FL: 'D-SD04/008', soul: [G0, G0] }],
    ['DZ-BT02/034', G3, 'deck', { V: 'D-BT10/010', hand: ['DZ-BT02/034', G3], deck: [G0, G1, G0, G0, G0] }],
  ])('%s: %s goes to %s', (id, top, where, me) => {
    const t = scenario({ me: { V: G3, hand: [id], damage: 2, deck: [top, G0, G0], ...me } });
    if (me.BL) attack(t, true);
    else if (me.order || me.V === id || me.FL === id) through(t.act(id));
    else call(t, id);
    expect([wentTo(t, top)]).toEqual([where]);
  });

  test('Embracer of Diverse Atoms leaves if a card came to hand, and stays if it was discarded', () => {
    const after = [SET_ORDER, G2].map((top) => {
      const me = { V: G3, FL: G1, BL: 'DZ-BT11/054', deck: [top] };
      return attack(scenario({ me }), true).me.at('BL');
    });
    expect(after).toEqual([null, 'DZ-BT11/054']);
  });
});

describe('"Call it … or put it …": what cannot be called can only be put there', () => {
  const ORDER = 'DZ-BT13/055';

  test.each<[what: string, top: string, others: SideSetup]>([
    ['an order', ORDER, {}],
    ['a unit without an open (RC)', G2, { FR: G1, BL: G1, BC: G1, BR: G1 }],
  ])('Seeya takes %s into hand', (_, top, others) => {
    const SEEYA = 'D-LTD01/009';
    const t = scenario({ me: { hand: [SEEYA, G0], soul: 1, deck: [top], ...others } });
    // The card is shown, and another one is discarded for it.
    t.call(SEEYA, 'FL').yes().pick().pick(G0);
    expect(t.me.zone('hand')).toEqual([top]);
  });
  test('Heavenly Bright leaves an order on top of the deck', () => {
    const me = { V: G3, hand: ['DZ-BT01/119', G1], energy: 2, deck: [ORDER] };
    const t = scenario({ active: 'opp', phase: 'battle', me }).attack('V', 'V').blitz('DZ-BT01/119').pick();
    t.expect('guard');
    expect(t.me.zone('deck')[0]).toBe(ORDER);
  });
  test('Absage Adler does not ask where to put a card that nobody has chosen', () => {
    const [ADLER, OBSCUDEID] = ['D-BT11/FR17', 'D-BT05/017'];
    const me = { V: 'D-BT11/FFR08', hand: [ADLER, G1], drop: [OBSCUDEID] };
    const t = scenario({ active: 'opp', phase: 'battle', me }).attack('V', 'V').guard(ADLER).pick();
    t.expect('guard');
    expect(t.me.zone('drop')).toEqual([OBSCUDEID]);
  });
});
