import { describe, expect, test } from 'vitest';
import { type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const SAVIOR = 'DZ-TB01/017';
const POWER_OF_AZI_DAHAKA = 'DZ-TB03/019';
const DEMON_LORD = 'DZ-TB03/016';
const AZI_DAHAKA = 'DZ-TB01/043';
const DEMISE_SWORD = 'DZ-TB01/044';
const DRAGON_SWORD = 'DZ-TB03/038';
/** A unit, a normal order, and an Impact order with <Dragon> in their races. */
const DRAGON = 'DZ-TB03/129';
const FATAL = 'DZ-TB03/132';
const IMPACT = 'DZ-TB03/074';

describe('The Power of Azi Dahaka that Ends the World, Kyoya Gaen', () => {
  const ridden = (more: SideSetup = {}): Scenario =>
    scenario({ phase: 'ride', me: { V: SAVIOR, hand: [POWER_OF_AZI_DAHAKA], ...more } })
      .ride(POWER_OF_AZI_DAHAKA)
      .until('main');

  test('is ridden from the Savior of the World only, which is a persona ride', () => {
    expect(ridden().me.power('V')).toBe(23_000);
    const other = scenario({ phase: 'ride', me: { V: DEMON_LORD, hand: [POWER_OF_AZI_DAHAKA] } });
    expect(() => other.ride(POWER_OF_AZI_DAHAKA)).toThrow();
  });

  test('takes over the card name and the abilities of the Savior of the World', () => {
    const hand = [POWER_OF_AZI_DAHAKA, AZI_DAHAKA];
    const t = ridden({ hand, BL: DRAGON, gauges: { gauge: 3 } });
    t.call(AZI_DAHAKA, 'BC').until('main');
    expect(t.match.game.names(t.me.uid('V'))).toContain('Savior of the World, Kyoya Gaen');
    expect(t.me.power('BL')).toBe(13_000);
    const attackers = t
      .battle()
      .expect('battle')
      .attackers.map(({ uid }) => uid);
    expect(attackers).toContain(t.me.uid('BC'));
  });

  test('calls a unit or takes a normal order from the drop zone, but no Impact order', () => {
    const used = (card: string): Scenario =>
      scenario({ me: { V: POWER_OF_AZI_DAHAKA, drop: [card], damage: 1 } })
        .act('V')
        .until('main');
    expect(used(DRAGON).me.count('drop')).toBe(0);
    expect(used(FATAL).me.zone('hand')).toEqual([FATAL]);
    expect(used(IMPACT).me.zone('drop')).toEqual([IMPACT]);
  });

  test('changes one Aqulta Gwaneff for the other', () => {
    const me = { V: POWER_OF_AZI_DAHAKA, arms: [DEMISE_SWORD], gauges: { gauge: 1 } };
    const t = scenario({ me: { ...me, drop: [DEMISE_SWORD, DRAGON_SWORD] } })
      .act('V')
      .until('cards');
    expect(t.ids(t.expect('cards').from)).toEqual([DRAGON_SWORD]);
    t.pick(DRAGON_SWORD);
    expect([t.me.zone('beside'), t.me.count('gauge')]).toEqual([[DRAGON_SWORD], 0]);
    expect(scenario({ me: { ...me, arms: [] } }).canAct('V')).toBe(false);
  });
});
