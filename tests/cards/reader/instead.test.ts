/** A sentence that changes what the one before it does, and those that wait for the end of a battle with it. */
import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type Scenario, scenario } from '../../support/scenario.ts';

/** How many cards may be chosen, at least and at most. */
const range = (t: Scenario): number[] => {
  const { min, max } = t.expect('cards');
  return [min, max];
};

describe('"choose two instead of one"', () => {
  test('Alcasal searches for two cards if you persona rode', () => {
    const [ALCASAL, ORDER] = ['DZ-BT12/005', 'DZ-BT12/050'];
    const riding = (V: string) =>
      scenario({ phase: 'ride', me: { V, hand: [ALCASAL], deck: [ORDER, ORDER, ORDER] } }).ride(ALCASAL);
    expect([range(riding(G2)), range(riding(ALCASAL))]).toEqual([
      [0, 1],
      [0, 2],
    ]);
  });
  test('Vortex Dragon chooses a second column', () => {
    const VORTEX = 'DZ-SS14/006';
    const me = { V: VORTEX, FL: G2, BL: G1, FR: G2, soul: [VORTEX], damage: 1, hand: [VORTEX] };
    const t = scenario({ phase: 'ride', me, opp: { V: G3 } })
      .ride(VORTEX)
      .until('main');
    t.act('V').pick(VORTEX).battle().attack('FL', 'V', true).attack('FR', 'V');
    t.attack('V', 'V').yes().to('FL');
    expect((['FL', 'BL', 'FR'] as const).map((circle) => t.me.rested(circle))).toEqual([false, false, false]);
  });
  test('Inferno Ritual and Pumpkin call up to two, not two in any case', () => {
    const [AMON, RITUAL, GRANFIA, PUMPKIN] = ['DZ-BT15/007', 'DZ-BT15/049', 'D-BT09/013', 'D-BT09/FR37'];
    const me = { V: AMON, soul: 14, damage: 1, hand: [RITUAL] };
    expect(range(scenario({ me }).play(RITUAL).yes())).toEqual([0, 2]);
    const t = scenario({ me: { V: GRANFIA, FL: PUMPKIN, soul: 1 } }).act('FL');
    expect(t.expect('option').options).toEqual(['2', '1', 'None']);
  });
  test('Enter the Battlers! calls two units, but strengthens only one that is attacked', () => {
    const [BATTLERS, BREAK_UP, G4] = ['DZ-BT05/094', 'DZ-BT15/078', 'DZ-SS02/017'];
    const me = { V: G3, FL: G2, FR: G2, soul: 1, hand: [BATTLERS], deck: [G1, G1, G1] };
    const opp = { V: G3, FL: BREAK_UP, order: [G1, G1], gzone: [G4], strode: [G4] };
    const t = scenario({ active: 'opp', phase: 'battle', me, opp }).attack('FL', 'FL').blitz(BATTLERS);
    expect(range(t)).toEqual([1, 1]);
    expect(range(t.pick(G2))).toEqual([0, 2]);
  });
  test('Calliopeia pays once more and then binds two Tidings', () => {
    const [CALLIOPEIA, TIDING] = ['DZ-BT07/013', 'DZ-BT07/091'];
    const me = { V: CALLIOPEIA, damage: 1, energy: 5, order: [TIDING, TIDING, TIDING] };
    const attacking = () =>
      scenario({ phase: 'battle', me, opp: { V: G3 } })
        .attack('V', 'V')
        .yes();
    expect(range(attacking().yes())).toEqual([2, 2]);
    expect(range(attacking().no())).toEqual([1, 1]);
  });
});

test('"instead of this unit": Venus Luquier gives the front row only what she would get herself', () => {
  const [VENUS, LUQUIER] = ['DZ-BT03/007', 'D-BT08/003'];
  const powers = (soul: string[], active: 'me' | 'opp'): number[] => {
    const { me } = scenario({ active, me: { V: VENUS, FL: G2, BL: G1, soul }, opp: { V: G3 } });
    return [me.power('V'), me.power('FL'), me.power('BL')];
  };
  expect(powers([LUQUIER], 'me')).toEqual([18_000, 15_000, 8000]);
  expect(powers([G1], 'me')).toEqual([13_000, 10_000, 8000]);
  expect(powers([LUQUIER], 'opp')).toEqual([13_000, 10_000, 8000]);
});

describe('"… instead of calling it", "… instead of retiring it"', () => {
  test('Nobia puts the card into the hand without asking for a circle', () => {
    const [NOBIA, REZAEL] = ['DZ-BT01/012', 'DZ-BT01/010'];
    const me = { V: REZAEL, FL: G1, FR: G1, BL: G1, BC: G1, BR: G1, drop: [NOBIA], damage: 2, deck: [G2] };
    const opp = { V: G3, hand: [G0] };
    const t = scenario({ phase: 'battle', me, opp }).attack('V', 'V').yes().pick(NOBIA).to('FL');
    expect(t.yes().expect('cards').verb).toBe('Take');
    t.pick(G2);
    expect([t.me.zone('hand'), t.me.at('FL')]).toEqual([[G2], NOBIA]);
  });
  test('Ligetung binds a unit that has not been retired on the way', () => {
    const [LIGETUNG, THUNDER_DRAGON, BOLT_SHAKER] = ['DZ-BT03/063', 'D-BT04/061', 'D-PR/079'];
    const me = { V: THUNDER_DRAGON, FL: BOLT_SHAKER, hand: [LIGETUNG], damage: 1, soul: 1 };
    const t = scenario({ me, opp: { V: G3, FL: G1 } }).play(LIGETUNG);
    // Bolt Shaker Dragon would go off for a unit that is retired.
    expect([t.opp.zone('bind'), t.asking.kind]).toEqual([[G1], 'main']);
  });
  test.each([
    ['Bind', 'D-BT04/061'],
    ['Retire', G3],
  ])('Ligetung asks for a unit to %s', (verb, V) => {
    const LIGETUNG = 'DZ-BT03/063';
    const t = scenario({ me: { V, hand: [LIGETUNG], damage: 1 }, opp: { FL: G1, FR: G2 } }).play(LIGETUNG);
    expect(t.expect('cards')).toMatchObject({ verb, intent: 'harm' });
  });
  test('Syppi is asked at the end of the battle where to go', () => {
    const [SYPPI, ORDER] = ['DZ-BT09/061', 'DZ-BT03/063'];
    const attacking = () => {
      const me = { V: G3, FL: SYPPI, hand: [ORDER], damage: 1 };
      return scenario({ me, opp: { V: G3, hand: [G0] } })
        .play(ORDER)
        .battle()
        .attack('FL', 'V')
        .noGuard();
    };
    expect(attacking().yes().me.zone('soul')).toEqual([SYPPI]);
    expect(attacking().no().me.zone('drop')).toEqual([ORDER, SYPPI]);
  });
});

describe('"at the end of that battle, …. If …, …"', () => {
  test('Bolt Blamer Dragon draws only for a unit that was not retired then', () => {
    const [BLAMER, SCARLET_FLAME] = ['DZ-SS01/Re03', 'D-BT10/001'];
    const me = { V: SCARLET_FLAME, FL: BLAMER, damage: 1, drop: [G2] };
    const t = scenario({ phase: 'battle', me, opp: { V: G3, FL: G1, hand: [G0] } }).attack('FL', 'V');
    expect([t.asking.kind, t.me.count('hand')]).toEqual(['guard', 0]);
    t.noGuard().yes();
    expect([t.opp.at('FL'), t.me.count('hand')]).toEqual([null, 0]);
  });
  test('Aloisia retires herself for the card that she has fetched', () => {
    const [ALOISIA, FELTYROSA] = ['DZ-LBT01/026', 'D-LBT01/008'];
    const me = { V: G3, FL: ALOISIA, soul: [FELTYROSA] };
    const t = scenario({ phase: 'battle', me, opp: { V: G3 } })
      .attack('FL', 'V')
      .pick(FELTYROSA);
    expect([t.me.zone('hand'), t.me.at('FL')]).toEqual([[FELTYROSA], null]);
  });
  test('Fulblume returns up to two if there are four cards in the damage zone', () => {
    const me = { V: G3, FL: 'DZ-SS08/014', FR: G1, energy: 3, damage: 4 };
    const t = scenario({ phase: 'battle', me, opp: { V: G3 } })
      .attack('FL', 'V')
      .yes();
    expect(range(t)).toEqual([0, 2]);
  });
  test('Wepp and Irene send away the unit that they boosted, not themselves', () => {
    const [WEPP, MYUN, IRENE, GHOST] = ['DZ-BT17/123', 'DZ-BT17/019', 'D-LBT02/024', 'DZ-BT02/044'];
    const boosting = (V: string, FL: string, BL: string) =>
      scenario({ phase: 'battle', me: { V, FL, BL, soul: 1 }, opp: { V: G3 } })
        .attack('FL', 'V', true)
        .yes();
    expect(boosting(MYUN, G2, WEPP).me.zone('hand')).toEqual([G2]);
    expect(boosting(G3, GHOST, IRENE).me.zone('deck').at(-1)).toBe(GHOST);
  });
});
