import { describe, expect, test } from 'vitest';
import { act } from '#engine/abilities.ts';
import { card } from '../../support/card.ts';
import { G1, G2, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const KYOYA = 'DZ-TB03/016';
const HIDDEN_CROSSBOW = 'DZ-TB03/096';
const PILLAR_OF_FIRE = 'DZ-TB03/097';
const ORACLE_OF_TUVAL = 'DZ-TB03/098';
const ROLLING_STONE = 'DZ-TB03/099';
const QUIESCENCE = 'DZ-TB03/100';

describe('a trigger order of Dungeon World', () => {
  const me = (order: string, more: SideSetup = {}): SideSetup => ({
    V: KYOYA,
    hand: [order],
    damage: 1,
    ...more,
  });

  test('retires a rear-guard by its grade, or the back row centers of both players', () => {
    const field: SideSetup = { FL: G2, BL: G1, BC: G2 };
    const left = ({ opp }: Scenario): (string | null)[] => [opp.at('FL'), opp.at('BL'), opp.at('BC')];
    const low = scenario({ me: me(HIDDEN_CROSSBOW), opp: field }).play(HIDDEN_CROSSBOW);
    expect(left(low)).toEqual([G2, null, G2]);
    const high = scenario({ me: me(PILLAR_OF_FIRE), opp: field })
      .play(PILLAR_OF_FIRE)
      .pick('FL');
    expect(left(high)).toEqual([null, G1, G2]);
    const both = scenario({ me: me(ROLLING_STONE, field), opp: field }).play(ROLLING_STONE);
    expect([left(both), both.me.at('BC'), both.me.at('BL')]).toEqual([[G2, G1, null], null, G1]);
  });

  test('exchanges the whole hand for two cards with four or more damage', () => {
    const hand = [ORACLE_OF_TUVAL, G1, G2, G2];
    const t = scenario({ me: me(ORACLE_OF_TUVAL, { hand, damage: 4 }) }).play(ORACLE_OF_TUVAL);
    expect([t.me.count('hand'), t.me.faceUpDamage]).toEqual([2, 3]);
    const early = scenario({ me: me(ORACLE_OF_TUVAL, { hand, damage: 3 }) });
    expect(early.expect('main').order).toEqual([]);
  });

  test('takes one off the damage of each ability until the end of the turn of the opponent', () => {
    const burner = card([act('RC', {}, (c) => c.dealDamage('opp', 2))]);
    const t = scenario({ me: me(QUIESCENCE), opp: { FL: burner, FR: burner } }).play(QUIESCENCE);
    t.endTurn().until('main').act('FL').act('FR');
    expect(t.me.count('damage')).toBe(3);
    // That of an attack is no damage from an ability.
    t.battle().attack('V', 'V').until('battle');
    expect(t.me.count('damage')).toBe(4);
  });
});
