import { describe, expect, test } from 'vitest';
import type { DecisionOf } from '#engine';
import { card } from '../../support/card.ts';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const DAVIDE = 'DZ-TB03/008';
const GALLOWS = 'DZ-TB03/034';
const DEATH_GRIP = 'DZ-TB03/070';
const MIDNIGHT_SHADOW = 'DZ-TB03/071';
const EVIL_DEATH_SCYTHE = 'DZ-TB03/072';
const KNIGHT_DAVIDE = 'DZ-TB03/039';
const DEATHGAZE = 'DZ-TB03/013';
const DEATH_ASTRAY = 'DZ-TB03/135';
const YOUNG_DAVIDE = 'DZ-TB03/121';
const CHEATING_DAVIDE = 'DZ-TB03/116';
const DARKNESS_DRAGON_WORLD = 'DZ-TB03/130';
const GAUGE_ZONE = 'D-PR/1241';
const GIANT = card([], { power: 50_000 });

describe('Davide Yamazaki', () => {
  /** The opponent attacks him with two rear-guards, one after the other. */
  const attacked = (me: SideSetup): Scenario =>
    scenario({ active: 'opp', phase: 'battle', me: { V: DAVIDE, ...me }, opp: { FL: GIANT, FR: GIANT } });

  test('is protected from the drop zone by one Death Grip each turn', () => {
    const t = attacked({ hand: 1, drop: [DEATH_GRIP, DEATH_GRIP], gauges: { gauge: 2 } });
    t.attack('FL', 'V').until('guard');
    expect([t.defending, t.me.zone('bind'), t.me.count('gauge')]).toEqual([28_000, [DEATH_GRIP], 1]);
    t.noGuard().until('battle').attack('FR', 'V').until('guard');
    expect([t.defending, t.me.zone('bind')]).toEqual([13_000, [DEATH_GRIP]]);
  });

  test('gains [Power] once from the ability that Midnight Shadow gives him', () => {
    const t = attacked({ hand: [MIDNIGHT_SHADOW, G1, G1] });
    t.attack('FL', 'V').blitz(MIDNIGHT_SHADOW).until('battle').attack('FR', 'V').until('guard');
    expect([t.me.count('damage'), t.defending]).toEqual([0, 23_000]);
    t.noGuard().until('battle');
    expect(t.me.count('damage')).toBe(1);
  });

  test('deals damage with the scythe he is armed with when he hits a rear-guard', () => {
    const hit = (opponent: string): number => {
      const t = scenario({ me: { V: DAVIDE, arms: [EVIL_DEATH_SCYTHE] }, opp: { V: opponent, FL: G1 } });
      expect(t.me.power('V')).toBe(18_000);
      t.battle().attack('V', 'FL').until('battle');
      return t.opp.count('damage');
    };
    expect([hit(G3), hit(G2)]).toEqual([1, 0]);
  });
});

test('Davide Yamazaki prepares his hand as he is ridden in the order of his grades', () => {
  const ride = [YOUNG_DAVIDE, CHEATING_DAVIDE, DAVIDE];
  const begin = { phase: 'ride', fresh: true } as const;
  const first = scenario({
    ...begin,
    turn: 2,
    me: { V: DARKNESS_DRAGON_WORLD, ride, hand: 1 },
    opp: { V: G1 },
  });
  first.ride(YOUNG_DAVIDE).yes().pick(G1, G1, G1).until('main');
  expect([first.me.count('bind'), first.me.boundFaceDown]).toEqual([3, 3]);
  // A <Black Dragon>, a normal order, one that is neither, and a Sentinel
  const deck = [DEATHGAZE, DEATH_GRIP, GALLOWS, MIDNIGHT_SHADOW];
  const me = { V: YOUNG_DAVIDE, ride: ride.slice(1), hand: 1, deck };
  const second = scenario({ ...begin, turn: 4, me }).ride(CHEATING_DAVIDE);
  const { from, max } = second.expect('cards');
  expect([second.ids(from), max]).toEqual([[DEATHGAZE, DEATH_GRIP], 1]);
});

test('Death Dragon Knight, Davide keeps the opponent from intercepting units with Spectral Strike', () => {
  const t = scenario({
    me: { V: DAVIDE, hand: [KNIGHT_DAVIDE], FR: GIANT, BC: DEATHGAZE },
    opp: { V: G3, FL: G2, BR: G1 },
  });
  t.call(KNIGHT_DAVIDE, 'FL').until('main').battle();
  const interceptors = (circle: 'FL' | 'FR' | 'V'): string[] => {
    const { intercept } = t.attack(circle, 'V').until('guard', 'battle').asking as DecisionOf<'guard'>;
    return t.ids(intercept ?? []);
  };
  expect(interceptors('FR')).toEqual([G2]);
  t.noGuard().until('battle');
  expect(interceptors('FL')).toEqual([]);
});

test('Death Astray does one of two things, and is not played in the main phase again', () => {
  const t = scenario({
    me: { V: DAVIDE, hand: [DEATH_ASTRAY, DEATH_ASTRAY, G1], damage: 2, deck: [G2, G3] },
  });
  t.play(DEATH_ASTRAY).choose('Discard');
  expect(t.me.zone('hand')).toEqual([G2, G3]);
  const again = scenario({
    me: { V: DAVIDE, hand: [DEATH_ASTRAY, DEATH_ASTRAY], damage: 2, deck: [DAVIDE] },
  });
  again.play(DEATH_ASTRAY).choose('Search').pick(DAVIDE);
  expect([again.me.zone('hand').sort(), again.asking]).toMatchObject([
    [DEATH_ASTRAY, DAVIDE].sort(),
    { order: [] },
  ]);
});

describe('Death Ruler, Gallows', () => {
  const gallows = (more: SideSetup = {}): Scenario =>
    scenario({ me: { V: DAVIDE, FL: GALLOWS, FR: GALLOWS, damage: 2, drop: 3, ...more } }).battle();

  test('stands again only while none of its player has stood a rear-guard this battle phase', () => {
    const t = gallows();
    t.attack('FL', 'V').until('battle');
    expect([t.me.rested('FL'), t.me.faceUpDamage]).toEqual([false, 1]);
    t.attack('FL', 'V').until('battle').attack('FR', 'V').until('battle');
    expect([t.me.rested('FL'), t.me.rested('FR'), t.me.faceUpDamage]).toEqual([true, true, 1]);
  });

  test('draws one card each turn for all of its name together, and puts a card into gauge each time', () => {
    const t = scenario({
      me: { V: DAVIDE, FL: GALLOWS, FR: GALLOWS, drop: 3, crest: [GAUGE_ZONE] },
      opp: { V: G1 },
    });
    t.battle().attack('FL', 'V').until('battle').attack('FR', 'V').until('battle');
    expect([t.me.count('hand'), t.me.count('gauge'), t.me.count('drop')]).toEqual([1, 2, 1]);
  });
});
