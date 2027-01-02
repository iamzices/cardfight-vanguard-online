import { describe, expect, test } from 'vitest';
import { act } from '#engine/abilities.ts';
import { card } from '../../support/card.ts';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const SOPHIA = 'DZ-TB03/005';
const ASTRAEUS = 'DZ-TB03/028';
const STELLAR_ASTRAEUS = 'DZ-TB03/055';
const CAPELLA_ORIGAR = 'DZ-TB03/105';
const YOUNG_SOPHIA = 'DZ-TB03/103';
const LEGEND_WORLD = 'DZ-TB03/107';
const STAR_BOW = 'DZ-TB03/109';
const FROZEN_STARS = 'DZ-TB03/061';
/** Has an original [Power] of 410 without its ability. */
const PROVINCE_BARON = 'DZ-TB03/024';
const SENTINEL = 'DZ-TB03/049';
/** A <Star> without an ability on the field, apart from "[AUTO]" when it is placed. */
const SELENE = 'DZ-TB03/027';
const GIANT = card([], { power: 50_000 });

describe('Sophia Sakharov', () => {
  test('gives her front row <Star> and herself [Power] for the <Star> in drop, on her turn', () => {
    const t = scenario({ me: { V: SOPHIA, FL: SELENE, FR: G1, BL: SELENE, drop: [SELENE, SELENE, G1] } });
    expect([t.me.power('V'), t.me.power('FL'), t.me.power('FR'), t.me.power('BL')]).toEqual([
      15_000, 8000, 8000, 6000,
    ]);
    t.endTurn().until('ride');
    expect([t.active, t.me.power('V'), t.me.power('FL')]).toEqual(['opp', 13_000, 6000]);
  });

  test('exchanges a card, and lets a <Star> stand once after its attack', () => {
    const t = scenario({ me: { V: SOPHIA, FL: SELENE, hand: [G2], soul: 1, damage: 2 }, opp: { V: G1 } });
    t.act('V', t.acts('V')[0]!.key);
    expect([t.me.zone('drop'), t.me.count('hand')]).toEqual([[G2], 1]);
    t.act('V', t.acts('V')[0]!.key);
    t.battle().attack('FL', 'V').until('battle');
    expect([t.me.rested('FL'), t.me.faceUpDamage]).toEqual([false, 1]);
    t.attack('FL', 'V').until('battle');
    expect([t.me.rested('FL'), t.me.faceUpDamage]).toEqual([true, 1]);
  });
});

test('Aibo Academy, Sophia Sakharov exchanges a card, and another one if her player went second', () => {
  const ridden = (turn: number): Scenario => {
    const me = { V: LEGEND_WORLD, ride: [YOUNG_SOPHIA], hand: 3 };
    return scenario({ turn, phase: 'ride', fresh: true, me, opp: { V: G0 } }).ride(YOUNG_SOPHIA);
  };
  // One card has been discarded for the ride.
  const second = (): Scenario => ridden(2).until('option');
  const exchanged = [ridden(1), second().no(), second().yes()].map((t) => t.until('main'));
  expect(exchanged.map((t) => [t.me.count('hand'), t.me.count('drop')])).toEqual([
    [2, 2],
    [2, 2],
    [2, 3],
  ]);
});

test('Star Bow, Artemis Arrow lets a <Star> attack a grade 3 vanguard from the back row center', () => {
  const canAttack = (unit: string, opponent: string): boolean => {
    const me = { V: SOPHIA, arms: [STAR_BOW], BL: SELENE, BC: unit };
    const t = scenario({ me, opp: { V: opponent } }).battle();
    const attackers = t.expect('battle').attackers.map(({ uid }) => uid);
    expect(attackers).not.toContain(t.me.uid('BL'));
    return attackers.includes(t.me.uid('BC'));
  };
  expect([canAttack(SELENE, G3), canAttack(SELENE, G2), canAttack(G1, G3)]).toEqual([true, false, false]);
});

describe('Great Fate, Frozen Stars', () => {
  const ready = (me: SideSetup = {}): SideSetup => ({
    V: SOPHIA,
    FL: SELENE,
    FR: SELENE,
    order: [FROZEN_STARS],
    ...me,
  });
  const opp: SideSetup = { FL: PROVINCE_BARON, FR: G2, hand: [SENTINEL, G1] };
  const cannotBeHit = (t: Scenario): boolean => t.expect('guard').targets[0]!.cannotBeHit;

  test('nullifies the abilities of the opponent between two <Star>, but not those of sentinels', () => {
    const t = scenario({ me: ready(), opp });
    const powers = [
      t,
      scenario({ me: ready({ FR: G1 }), opp }),
      scenario({ active: 'opp', me: ready(), opp }),
    ];
    expect(powers.map(({ opp }) => opp.power('FL'))).toEqual([410, 8000, 8000]);
    t.battle().attack('FL', 'V');
    expect(t.expect('guard').intercept).toEqual([]);
    expect(cannotBeHit(t.guard(SENTINEL).until('guard'))).toBe(true);
  });

  test.each([
    ['one', 'me', 'opp'],
    ['the other', 'opp', 'me'],
  ] as const)('nullifies sentinels as well after a persona ride of %s player', (_, active, attacked) => {
    const t = scenario({ active, phase: 'ride', [active]: ready({ hand: [SOPHIA] }), [attacked]: opp });
    t.ride(SOPHIA).until('main').battle().attack('FL', 'V');
    expect(cannotBeHit(t.guard(SENTINEL).until('guard'))).toBe(false);
  });
});

describe('Stellar Deity, Astraeus', () => {
  /** Attacked on the opponent's turn by a rear-guard, or retired by its ability. */
  const attacked = (me: SideSetup): Scenario => {
    const retirer = card([act('RC', {}, (c) => void c.retire(c.oppRears()))], { power: 50_000 });
    return scenario({ active: 'opp', me: { V: SOPHIA, ...me }, opp: { FL: retirer } });
  };

  test('keeps the front row <Star> on the field, whether they are hit or retired by an ability', () => {
    const t = attacked({ FL: STELLAR_ASTRAEUS, FR: SELENE, BL: SELENE, BR: G1 });
    t.act('FL');
    expect([t.me.at('FL'), t.me.at('FR'), t.me.at('BL'), t.me.at('BR')]).toEqual([
      STELLAR_ASTRAEUS,
      SELENE,
      null,
      null,
    ]);
    t.battle().attack('FL', 'FR').until('main');
    expect(t.me.at('FR')).toBe(SELENE);
  });

  test('has more [Power] between two <Star>, and two of them give every <Star> more [Shield]', () => {
    const one = attacked({ FL: STELLAR_ASTRAEUS, FR: SELENE, hand: [SELENE] });
    const two = attacked({ FL: STELLAR_ASTRAEUS, FR: STELLAR_ASTRAEUS, hand: [SELENE] });
    const alone = attacked({ FL: STELLAR_ASTRAEUS, FR: G1 });
    expect([one, two, alone].map((t) => t.me.power('FL'))).toEqual([15_000, 15_000, 10_000]);
    const shields = [one, two].map((t) => t.battle().attack('FL', 'V').guard(SELENE).me.shield);
    expect(shields).toEqual([5000, 10_000]);
  });
});

describe('from the drop zone', () => {
  test('Capella Origar strengthens an attacked Sophia once a turn, and more between two <Star>', () => {
    const defended = (front: string): number => {
      const t = scenario({
        active: 'opp',
        phase: 'battle',
        me: { V: SOPHIA, FL: SELENE, FR: front, hand: 1, drop: [CAPELLA_ORIGAR, CAPELLA_ORIGAR] },
        opp: { FL: GIANT },
      });
      t.attack('FL', 'V').until('guard');
      expect(t.me.zone('drop')).toEqual([CAPELLA_ORIGAR]);
      return t.defending;
    };
    expect([defended(G1), defended(SELENE)]).toEqual([18_000, 23_000]);
  });

  test('Astraeus comes to the back row center, and turns into cards between two <Star>', () => {
    const t = scenario({
      me: { V: SOPHIA, FL: SELENE, FR: SELENE, drop: [ASTRAEUS, SELENE], gauges: { gauge: 1 } },
    });
    t.act(ASTRAEUS);
    expect([t.me.at('BC'), t.me.power('BC')]).toEqual([ASTRAEUS, 11_000]);
    t.battle().yes();
    // One <Star> and the card that paid for it are in drop.
    expect([t.me.power('BC'), t.me.count('hand')]).toEqual([12_000, 1]);
    t.endTurn().until('ride');
    expect(t.me.at('BC')).toBeNull();
  });
});
