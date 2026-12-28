import { expect, test } from 'vitest';
import { G0, G1, G2, scenario } from '../../support/scenario.ts';

const MARRON = 'DZ-SS13/010';
const AICHI = 'DZ-SS13/001';

test('Little Sage, Marron spares you the discard for a ride on your next turn, and on no later one', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: G0, ride: [MARRON, G2, AICHI], hand: [G1, G1], soul: 1, deck: 20 },
    opp: { hand: 0, deck: 20 },
  });
  t.ride(MARRON, G1).yes();
  /** What could be discarded for a ride from the ride deck on your next turn, which passes without one. */
  const discards = (): number => {
    t.until('main').endTurn().until('main').endTurn().until('ride');
    const { discard } = t.expect('ride', 'me');
    t.answer({ kind: 'ride', uid: null });
    return discard.length;
  };
  expect([discards(), discards() > 0]).toEqual([0, true]);
});
