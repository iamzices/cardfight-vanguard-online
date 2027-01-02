import { describe, expect, test } from 'vitest';
import { INFINITE, isInfinite } from '#engine/types.ts';
import { G1, G2, type Scenario, scenario } from '../../support/scenario.ts';

const GAO = 'DZ-TB01/001';
const DRUM = 'DZ-TB01/007';
const THUNDER_KNIGHTS = 'DZ-TB01/049';
const CRIMSON_BATTLER = 'DZ-TB01/047';

describe('the Link Attack state', () => {
  const linked = (unit: string): Scenario =>
    scenario({ me: { V: GAO, FL: unit, BC: G1 }, opp: { hand: [G1] } })
      .battle()
      .attack('V', 'V', true)
      .yes()
      .until('guard');

  test('adds the [Power] of the units in it to the attack, next to that of the booster', () => {
    const t = linked(DRUM);
    expect([t.me.rested('FL'), t.attacking]).toEqual([true, 13_000 + 8000 + 10_000]);
    expect(t.me.states('FL')).toContain('Link Attack');
  });

  test('follows the [Power] of these units, which see that they have entered it', () => {
    expect(linked(THUNDER_KNIGHTS).attacking).toBe(13_000 + 8000 + 15_000);
    expect(linked(CRIMSON_BATTLER).me.critical('FL')).toBe(2);
  });

  test('ends with the battle, after Gao Mikado has let these units stand', () => {
    const t = scenario({ me: { V: GAO, FL: G2, FR: G1, damage: 1, rested: ['FR'] }, opp: { V: G2 } });
    t.battle().attack('V', 'V').yes().noGuard().until('option').yes().until('battle');
    expect([t.me.rested('FL'), t.me.rested('FR'), t.me.states('FL')]).toEqual([false, true, []]);
  });
});

test('a [Power] of ∞ is above every number, whatever is taken away from it', () => {
  // Even that of an over trigger.
  expect([isInfinite(INFINITE - 50_000), isInfinite(100_000_000)]).toEqual([true, false]);
});
