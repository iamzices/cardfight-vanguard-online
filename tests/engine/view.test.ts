import { describe, expect, test } from 'vitest';
import type { Unseen } from '#engine';
import { type SideSetup, scenario } from '../support/scenario.ts';

const CRITICAL = 'D-SD03/011';
const HEAL = 'D-SD03/014';
const OVER = 'D-BT01/022';

/** What you cannot see of an opponent's main deck. The deck has twenty cards, those named here included. */
const unseen = (opp: SideSetup): Unseen => scenario({ opp }).match.view(0).sides[1].unseen;

describe('what cannot be seen of a main deck', () => {
  test('are the cards in the deck, in the other hand and face down', () => {
    expect(unseen({ deck: [CRITICAL, HEAL], hand: [CRITICAL, 'BLANK/1'] })).toMatchObject({
      cards: 22,
      triggers: 3,
    });
    expect(unseen({ boundFaceDown: [CRITICAL] })).toMatchObject({ cards: 21, triggers: 1 });
  });

  test('is less with every card that lies open', () => {
    const open = { drop: [CRITICAL], damage: [HEAL], spent: 1, soul: [CRITICAL], bind: [HEAL], FL: CRITICAL };
    expect(unseen({ ...open, deck: [CRITICAL] })).toMatchObject({ cards: 20, triggers: 1 });
  });

  test('leaves out the ride deck and the G zone, from which nothing is checked', () => {
    const [G_UNIT, GRADE_3] = ['D-SS09/017', 'D-BT05/004'];
    expect(unseen({ ride: [GRADE_3], gzone: [G_UNIT] })).toMatchObject({ cards: 20, triggers: 0 });
  });

  test('is your deck alone when it comes to your own cards', () => {
    const { unseen: own } = scenario({ me: { deck: [CRITICAL], hand: [CRITICAL] } }).match.view(0).sides[0];
    expect(own).toMatchObject({ cards: 20, triggers: 1 });
  });
});

describe('an over trigger', () => {
  test('could be there or not, and nothing tells which', () => {
    const [withIt, without] = [OVER, HEAL].map((id) => unseen({ deck: [CRITICAL, id] }));
    expect(withIt).toEqual({ cards: 20, triggers: 2, over: true });
    expect(without).toEqual(withIt);
  });

  test('cannot be there once it has been seen, or without a trigger left', () => {
    expect(unseen({ deck: [CRITICAL], drop: [OVER] }).over).toBe(false);
    expect(unseen({ deck: 20 }).over).toBe(false);
  });

  test('cannot be there if it belongs to the ride deck', () => {
    expect(unseen({ V: 'D-BT09/097', ride: [OVER], deck: [CRITICAL] }).over).toBe(false);
  });
});

describe('the most that a trigger gives', () => {
  const most = (me: SideSetup, before = (_: ReturnType<typeof scenario>): void => {}): number => {
    const t = scenario({ me });
    before(t);
    return t.match.view(1).sides[0].triggerPower;
  };

  test('is 10,000 for anybody', () => {
    expect(most({})).toBe(10_000);
  });

  test('is more where the triggers of some cards give more', () => {
    const FOLIA = 'DZ-LBT02/006';
    expect(most({ V: FOLIA })).toBe(15_000);
  });
});

test('a growth factor lies beneath its unit for both players, and not with the gauges', () => {
  const [seed, baby] = ['DZ-SS05/089', 'DZ-SS05/019'];
  const t = scenario({ me: { FL: seed, hand: [baby] } }).call(baby, 'FL');
  for (const side of [0, 1] as const) {
    const { cards, sides } = t.match.view(side);
    const [factor, ...others] = cards[sides[0].circles.FL!]!.under!;
    expect([cards[factor!], others, sides[0].gauge]).toMatchObject([{ def: seed, zone: 'under' }, [], []]);
  }
});

test('a check says what the trigger gives, which depends on the card', () => {
  const [FOLIA, DRAGOROID] = ['DZ-LBT02/006', 'D-LBT01/106'];
  const t = scenario({
    phase: 'battle',
    turn: 7,
    me: { V: FOLIA, deck: [DRAGOROID, 'BLANK/1', CRITICAL] },
  });
  const powers: number[] = [];
  t.match.game.watch((beat) => {
    if (beat.t === 'check' && beat.drive) powers.push(beat.power);
  });
  t.attack('V', 'V').until('battle');
  expect(powers).toEqual([15_000, 10_000]);
});
