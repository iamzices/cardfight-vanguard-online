import { describe, expect, test } from 'vitest';
import { act } from '#engine/abilities.ts';
import { card } from '../../support/card.ts';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const DAVIDE = 'DZ-TB03/008';
const SHIDO = 'DZ-TB03/011';
const MAVELTAKER = 'DZ-TB03/063';
const VROUKALAKAS = 'DZ-TB03/064';
const COLD_BLADE = 'DZ-TB03/128';
/** A blitz order. */
const BATTLE_AURA_CIRCLE = 'DZ-TB03/050';
const DARK_ENERGY = 'DZ-TB03/134';
const DEVIL_STIGMA = 'DZ-TB03/136';
const DRAGON_SHIELD = 'DZ-TB03/137';
const GAUGE_ZONE = 'D-PR/1241';

describe('Spectral Strike', () => {
  test('deals damage for a rear-guard that is hit, unless the vanguard has the greater grade', () => {
    const dealt = (mine: string, theirs: string): number => {
      const me = { V: mine, FL: COLD_BLADE };
      return scenario({ me, opp: { V: theirs, FL: G1 } })
        .battle()
        .attack('FL', 'FL')
        .opp.count('damage');
    };
    expect([dealt(G3, G3), dealt(G2, G3), dealt(G3, G2)]).toEqual([1, 1, 0]);
  });

  test('lets Maveltaker attack twice while the vanguard stands', () => {
    const me = { V: DAVIDE, FL: MAVELTAKER, damage: 2 };
    const t = scenario({ me, opp: { FL: G2 } })
      .battle()
      .attack('FL', 'FL')
      .yes();
    expect([t.me.rested('FL'), t.me.faceUpDamage, t.opp.count('damage')]).toEqual([false, 1, 1]);
  });
});

test('Shadow Dive keeps the opponent from intercepting, and from blitz orders as well under Shido', () => {
  const answers = (vanguard: string): number[] => {
    const t = scenario({
      me: { V: vanguard, FL: VROUKALAKAS, FR: G2 },
      opp: { FL: G2, hand: [BATTLE_AURA_CIRCLE, G1] },
    });
    return ['FL', 'FR'].flatMap((circle) => {
      const { intercept, blitz } = t
        .battle()
        .attack(circle as 'FL', 'V')
        .expect('guard');
      t.noGuard().until('battle');
      return [intercept.length, blitz.length];
    });
  };
  expect(answers(DAVIDE)).toEqual([0, 1, 1, 1]);
  expect(answers(SHIDO)).toEqual([0, 0, 1, 1]);
});

describe('a trigger order of Darkness Dragon World', () => {
  const ready = (more: SideSetup): Scenario => scenario({ me: { V: DAVIDE, ...more } });

  test('keeps a rear-guard from being retired by the opponent until the end of the next turn', () => {
    const retirer = card([act('RC', {}, (c) => void c.retire(c.oppRears()))]);
    const me = { hand: [DARK_ENERGY], FL: G2, FR: G2, gauges: { gauge: 1 } };
    const t = scenario({ me, opp: { FL: retirer } })
      .play(DARK_ENERGY)
      .pick('FL');
    t.endTurn().until('main').act('FL');
    expect([t.me.at('FL'), t.me.at('FR')]).toEqual([G2, null]);
  });

  test('turns a rear-guard into two gauges and a card', () => {
    expect(ready({ hand: [DEVIL_STIGMA] }).expect('main').order).toEqual([]);
    const t = ready({ hand: [DEVIL_STIGMA], FL: G2, crest: [GAUGE_ZONE] }).play(DEVIL_STIGMA);
    expect([t.me.at('FL'), t.me.count('gauge'), t.me.count('hand')]).toEqual([null, 2, 1]);
  });

  test('turns damage face up for a card from hand when it guards, if there is none left', () => {
    const guarded = (damage: number): Scenario =>
      scenario({ active: 'opp', me: { hand: [DRAGON_SHIELD, G1, G1], damage, spent: 1 } })
        .battle()
        .attack('V', 'V')
        .guard(DRAGON_SHIELD);
    const t = guarded(0).yes().pick(G1);
    expect([t.me.faceUpDamage, t.me.count('hand'), t.me.shield]).toEqual([1, 1, 15_000]);
    expect(guarded(1).asking.kind).toBe('guard');
  });
});
