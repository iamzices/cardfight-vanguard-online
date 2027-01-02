/** The Protection Charm: a gauge that a rear-guard discards to stay on its circle. */
import { describe, expect, test } from 'vitest';
import { G0, G1, G2, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const CHARM = 'DZ-TB02/064';
/** A rear-guard in the left column that has one. */
const WORN: SideSetup = { FL: G2, BL: G1, gauges: { 'Protection Charm': [CHARM] }, gaugesOn: 'FL' };

describe('a Protection Charm in your hand', () => {
  test('becomes the gauge of a rear-guard that has none, and cannot be played', () => {
    const t = scenario({ me: { FL: G2, FR: G2, hand: [CHARM, CHARM, CHARM] } });
    expect(t.expect('main').order).toEqual([]);
    t.act(CHARM).pick('FL').act(CHARM).expect('main');
    expect([t.me.count('gauge'), t.me.count('hand')]).toEqual([2, 1]);
    // Nobody is left who could take the last one.
    expect(t.acts(CHARM)[0]!.idle).toBe(true);
  });
});

describe('a rear-guard with a Protection Charm', () => {
  const attacked = (me: SideSetup = {}, opp: SideSetup = {}): Scenario =>
    scenario({ active: 'opp', phase: 'battle', me: { ...WORN, ...me }, opp: { FL: G2, ...opp } });
  const left = (t: Scenario): unknown[] => [t.me.at('FL'), t.me.at('BL'), t.me.zone('drop')];

  test('may stay when an attack hits it', () => {
    const begin = (): Scenario => attacked().attack('V', 'FL');
    expect(left(begin().yes())).toEqual([G2, G1, [CHARM]]);
    // Its gauge goes with it.
    expect(left(begin().no())).toEqual([null, G1, [G2, CHARM]]);
  });

  test('may stay when an effect of your opponent would retire it', () => {
    const RETIRES_COLUMN = 'D-BT10/040';
    const opp = { hand: [RETIRES_COLUMN], damage: 3, soul: 3, energy: 5 };
    const t = scenario({ active: 'opp', me: WORN, opp }).play(RETIRES_COLUMN).until('option').yes();
    expect(left(t)).toEqual([G2, null, [CHARM, G1]]);
  });

  test('leaves without a question in your turn, and to intercept', () => {
    // Its cost is to retire two rear-guards.
    const THEGREA = 'D-BT05/011';
    const t = scenario({ me: { ...WORN, V: THEGREA } }).act('V');
    expect(left(t.until('main'))).toEqual([null, null, [G2, CHARM, G1]]);
    const intercepts = attacked({ hand: [G0] })
      .attack('V', 'V')
      .guard('FL')
      .noGuard();
    expect(left(intercepts)).toEqual([null, G1, [G2, CHARM]]);
  });
});
