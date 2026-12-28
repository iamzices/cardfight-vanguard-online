import { describe, expect, test } from 'vitest';
import { type Moment, moments } from '#app/match/core/pace.ts';
import type { Beat, Circle, PlayerView, Zone } from '#engine';
import { scenario } from '../../support/scenario.ts';

const OVERLORD = 'D-BT02/001'; // grade 3
const NEHALEM = 'D-BT02/027'; // grade 2
const RINO = 'D-SD01/003'; // grade 1
const BLADE = 'D-BT05/005';

type Move = Extract<Beat, { t: 'move' }>;
const spot = (zone: Zone, circle: Circle | null = null, side: 0 | 1 = 0) => ({ zone, side, circle });
const move = (uid: number, why: Move['why'], from = spot('hand'), to = spot('circle', 'V')): Move => ({
  t: 'move',
  why,
  cards: [{ uid, from, to }],
});
const lengthOf = (list: Moment[]): number =>
  list.reduce((sum, { hold, reading = 0 }) => sum + hold + reading, 0);

describe('rides', () => {
  const { match } = scenario({ me: { V: RINO, hand: [RINO, NEHALEM, OVERLORD] } });
  const view = match.view(0);
  const [one, two, three] = view.sides[0].hand as [number, number, number];
  const ride = (uid: number): Moment[] => moments({ beat: move(uid, 'ride'), view }, { before: view });

  test('take the longer, the higher the grade', () => {
    expect([one, two, three].map((uid) => ride(uid)[0]!.weight)).toEqual([1, 2, 3]);
    expect(lengthOf(ride(one))).toBeLessThan(lengthOf(ride(two)));
    expect(lengthOf(ride(two))).toBeLessThan(lengthOf(ride(three)));
  });

  test('bring the new vanguard in front of its own light', () => {
    expect(ride(three).map((m) => m.forward)).toEqual([[], [three]]);
  });
});

describe('checks', () => {
  /** What a card about to be turned over for damage, or for an attack on a defence of 13,000, is staged as. */
  const damageAt = (damage: number): Moment => {
    const { match } = scenario({
      active: 'opp',
      turn: 4,
      phase: 'battle',
      me: { V: OVERLORD, damage, hand: [RINO] },
    });
    const view = match.view(0);
    const uid = view.sides[0].hand[0]!;
    return moments({ beat: move(uid, 'check', spot('deck'), spot('trigger')), view }, { before: view })[0]!;
  };
  const driveWith = (attack: number): Moment => {
    const { match } = scenario({ phase: 'battle', me: { V: OVERLORD, hand: [RINO] } });
    const base = match.view(0);
    const [V, uid] = [base.sides[0].circles.V!, base.sides[0].hand[0]!];
    const target = base.sides[1].circles.V!;
    const battle: PlayerView['battle'] = {
      step: 'drive',
      side: 0,
      attacker: V,
      boosters: [],
      attack,
      targets: [{ uid: target, defence: 23_000 }],
    };
    const view = { ...base, battle };
    return moments({ beat: move(uid, 'check', spot('deck'), spot('trigger')), view }, { before: view })[0]!;
  };

  test('hold their breath before the last damage, and show it to both players', () => {
    expect(damageAt(2)).toMatchObject({ weight: 1, featureSide: 0 });
    expect(damageAt(5)).toMatchObject({ weight: 3, featureSide: null });
    expect(damageAt(5).hold).toBeGreaterThan(2 * damageAt(2).hold);
    expect(damageAt(5).least).toBeGreaterThan(500);
  });

  test('do the same if one more trigger decides whether the attack gets through', () => {
    expect(driveWith(13_000).weight).toBe(3);
    expect(driveWith(23_000).weight).toBe(2); // gets through already
    expect(driveWith(8000).weight).toBe(2); // one trigger is not enough
  });
});

describe('calls', () => {
  const { match } = scenario({ me: { V: OVERLORD, FL: NEHALEM, hand: [RINO] } });
  const view = match.view(0);
  const old = view.sides[0].circles.FL!;
  const called = view.sides[0].hand[0]!;
  const retire = move(old, 'retire', spot('circle', 'FL'), spot('drop'));
  const above = (next?: Beat): Moment['above'] =>
    moments({ beat: retire, view }, { before: view, next })[0]!.above;

  test('keep the called card above its circle until the unit there has gone', () => {
    expect(above(move(called, 'normal', spot('hand'), spot('circle', 'FL')))).toEqual({
      uid: called,
      side: 0,
      circle: 'FL',
    });
  });

  test('have nobody waiting above any other circle', () => {
    expect(above(move(called, 'normal', spot('hand'), spot('circle', 'FR')))).toBeNull();
    expect(above()).toBeNull();
  });
});

describe('abilities of the opponent', () => {
  const view = scenario({ opp: { FL: BLADE } }).match.view(0);
  const use = (def: string, text: number | null, side: 0 | 1 = 1): Beat => ({
    t: 'ability',
    side,
    uid: 1,
    def,
    text,
  });
  const shown = (beat: Beat, isKnown = false): Moment[] => moments({ beat, view }, { before: view, isKnown });

  test('stay for as long as it takes to read them', () => {
    const [short, long] = [shown(use('D-BT01/062', 1))[0], shown(use(BLADE, 1))[0]];
    expect(long!.reading).toBeGreaterThan(1200);
    expect(long!.reading).toBeLessThanOrEqual(3600);
    expect(short!.reading).toBeLessThan(long!.reading!);
  });

  test('need no time for reading when they are your own, or have been read before', () => {
    expect(shown(use(BLADE, 1, 0))[0]!.reading).toBe(0);
    expect(shown(use(BLADE, 1), true)[0]!.reading).toBe(0);
  });

  test('do not stop the match for the energy of every turn', () => {
    expect(shown(use('DZ-TD01/005', 3))).toEqual([]);
  });
});
