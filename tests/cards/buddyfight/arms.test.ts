import { describe, expect, test } from 'vitest';
import { act } from '#engine/abilities.ts';
import { isInfinite } from '#engine/types.ts';
import { card } from '../../support/card.ts';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const GAUGE_ZONE = 'D-PR/1241';
const GAO = 'DZ-TB01/001';
const TASUKU = 'DZ-TB01/002';
const KYOYA = 'DZ-TB03/019';
/** Arms - Vanguard, for a gauge. */
const SUN_FIST = 'DZ-TB01/029';
const ONIMARU = 'DZ-TB01/068';
/** Arms - Grade 3 or greater card with "Tasuku" in its card name. */
const GOLD_RITTER = 'DZ-TB01/028';
/** Arms that only "Azi Dahaka" can give. */
const AQULTA_GWANEFF = 'DZ-TB01/044';
const DRUM = 'DZ-TB01/007';
const JACKKNIFE = 'DZ-TB01/005';

const becomes = card([act('RC', {}, (c) => c.enterState('Buddyfighter', 'fight'))]);

describe('an Arms order of Buddyfight', () => {
  const armed: SideSetup = { V: GAO, FL: becomes, gauges: { gauge: 1 }, crest: [GAUGE_ZONE] };

  test('can be played by a Buddyfighter only, whose vanguard is armed with it', () => {
    const t = scenario({ me: { ...armed, hand: [SUN_FIST] } });
    expect(t.expect('main').order).toEqual([]);
    t.act('FL').play(SUN_FIST);
    expect([t.me.zone('beside'), t.me.count('gauge'), t.me.power('V')]).toEqual([[SUN_FIST], 0, 18_000]);
  });

  test('is not played if nobody can pay for it', () => {
    const t = scenario({ me: { ...armed, gauges: {}, hand: [SUN_FIST] } }).act('FL');
    expect(t.expect('main').order).toEqual([]);
  });

  test('takes the place of the one before', () => {
    const t = scenario({ me: { ...armed, hand: [ONIMARU], arms: [SUN_FIST] } });
    t.act('FL').play(ONIMARU);
    expect([t.me.zone('beside'), t.me.zone('drop').includes(SUN_FIST)]).toEqual([[ONIMARU], true]);
  });

  test('is passed on when its vanguard is ridden upon, if the next one meets its condition', () => {
    const ridden = (arms: string): string[] => {
      const t = scenario({ me: { V: TASUKU, arms: [arms], hand: [G3] }, phase: 'ride', fresh: true });
      return t.ride(G3).until('main').me.zone('beside');
    };
    expect([ridden(SUN_FIST), ridden(GOLD_RITTER)]).toEqual([[SUN_FIST], []]);
  });

  test('is given only to a vanguard that meets its condition', () => {
    const giver = card([act('RC', {}, (c) => void c.arm(c.hand()))]);
    const given = (vanguard: string, arms: string): string[] =>
      scenario({ me: { V: vanguard, FL: giver, hand: [arms] } })
        .act('FL')
        .me.zone('beside');
    expect(given(TASUKU, GOLD_RITTER)).toEqual([GOLD_RITTER]);
    expect(given(GAO, GOLD_RITTER)).toEqual([]);
  });

  test('can say whose ability has to give it', () => {
    const giver = (name: string) => card([act('RC', {}, (c) => void c.arm(c.hand()))], { name });
    const given = (by: string): string[] =>
      scenario({ me: { V: KYOYA, FL: giver(by), hand: [AQULTA_GWANEFF] } })
        .act('FL')
        .me.zone('beside');
    expect(given('Somebody')).toEqual([]);
    expect(given('Somebody, Azi Dahaka')).toEqual([AQULTA_GWANEFF]);
  });
});

describe('Sun Fist, Sunshine Impact', () => {
  test('makes the [Power] of the vanguard ∞ while a Buddy Monster is in the Link Attack state', () => {
    const buddy = card([act('RC', {}, (c) => c.rule('me', { buddies: ['Drum Bunker Dragon'] }, 'fight'))]);
    const t = scenario({
      me: { V: GAO, FL: DRUM, BC: buddy, arms: [SUN_FIST], hand: [SUN_FIST], deck: [G2, G2, G2] },
      opp: { hand: [G1, G1] },
    });
    t.act('BC').battle().attack('V', 'V');
    // Gao's own ability comes first and rests the Buddy Monster, which brings the other one to life.
    t.yes().pick('FL').yes();
    expect(isInfinite(t.attacking)).toBe(true);
    expect(t.me.critical('V')).toBe(2);
    expect(t.me.zone('drop')).toEqual([SUN_FIST]);
  });
});

describe('Jackknife "Gold Ritter"', () => {
  test('arms the vanguard for a rear-guard with two cards in its Buddy Soul, and lets it stand once', () => {
    const t = scenario({
      me: {
        V: TASUKU,
        FL: JACKKNIFE,
        FR: JACKKNIFE,
        buddySoul: { FL: [G1, G1], FR: [G1] },
        hand: [GOLD_RITTER],
      },
    });
    t.act(GOLD_RITTER);
    expect([t.me.at('FL'), t.me.at('FR'), t.me.zone('beside')]).toEqual([null, JACKKNIFE, [GOLD_RITTER]]);
    expect([t.me.power('V'), t.me.drive()]).toEqual([20_000, 3]);
    t.battle().attack('V', 'V').until('battle');
    expect([t.me.rested('V'), t.me.drive()]).toEqual([false, 0]);
    t.attack('V', 'V').until('battle');
    expect(t.me.rested('V')).toBe(true);
  });
});
