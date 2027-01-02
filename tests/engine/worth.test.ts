/** What is offered first when a card has to be given up should be what an experienced player would let go. */
import { describe, expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../support/scenario.ts';

const OVERLORD = 'D-BT02/001'; // grade 3 with a persona ride
const RINO = 'D-SD01/003'; // grade 1
const BERSERK = 'D-BT02/028'; // grade 2
const CRITICAL = 'D-SD01/011'; // 15,000 shield
const DRAW = 'D-SD01/012'; // 5,000 shield
const PERFECT = 'D-BT01/031';
const OVER = 'D-BT01/013';

/** The card that is offered for riding the next grade from the ride deck. */
function forRide(hand: string[], { V = G1, ride = [G2, OVERLORD] }: { V?: string; ride?: string[] } = {}) {
  const t = scenario({ phase: 'ride', me: { V, ride, hand } });
  return t.ids(t.expect('ride').suggest);
}

describe('the card offered for a ride', () => {
  test('is a grade 3 that nothing can be ridden with, then a second copy, then a small shield', () => {
    expect(forRide([CRITICAL, RINO, RINO, G3, DRAW])).toEqual([G3]);
    expect(forRide([CRITICAL, DRAW, RINO, BERSERK, RINO])).toEqual([RINO]);
    expect(forRide([CRITICAL, RINO, DRAW, BERSERK])).toEqual([DRAW]);
    expect(forRide([CRITICAL, BERSERK, PERFECT])).toEqual([BERSERK]);
  });

  test('is a unit that cannot be called yet rather than one that can', () => {
    expect(forRide([RINO, BERSERK, CRITICAL], { V: 'BLANK/0', ride: [G1, G2, OVERLORD] })).toEqual([BERSERK]);
    expect(forRide([RINO, BERSERK, CRITICAL])).toEqual([RINO]);
  });

  test('is a great shield, a perfect guard or the next vanguard only if nothing else is left', () => {
    expect(forRide([OVER, PERFECT, OVERLORD, CRITICAL])).toEqual([CRITICAL]);
    expect(forRide([OVERLORD, PERFECT])).toEqual([PERFECT]);
    expect(forRide([OVERLORD, OVER])).toEqual([OVER]);
    // Two persona rides are worth waiting for, a third is not.
    expect(forRide([OVERLORD, OVERLORD, CRITICAL])).toEqual([CRITICAL]);
    expect(forRide([OVERLORD, DRAW, OVERLORD, OVERLORD])).toEqual([OVERLORD]);
  });

  test('is not another vanguard that the deck is meant to go on to', () => {
    const [MAELSTROM, GLORY_MAELSTROM] = ['D-BT08/009', 'DZ-BT06/018'];
    expect(forRide([GLORY_MAELSTROM, CRITICAL, G3], { ride: [G2, MAELSTROM] })).toEqual([G3]);
    expect(forRide([GLORY_MAELSTROM, CRITICAL], { ride: [G2, MAELSTROM] })).toEqual([CRITICAL]);
  });

  test('is not there when the ride costs nothing', () => {
    expect(forRide([OVERLORD, CRITICAL], { V: OVERLORD, ride: [] })).toEqual([]);
  });
});

describe('what is offered for a cost', () => {
  test('of a perfect guard is no shield', () => {
    const me = { V: OVERLORD, hand: [PERFECT, CRITICAL, G3, RINO] };
    const t = scenario({ active: 'opp', phase: 'battle', me }).attack('V', 'V').guard(PERFECT).until('cards');
    expect(t.ids(t.expect('cards').suggest)).toEqual([G3]);
  });

  test('is not the card that one in Training makes way for', () => {
    const [EQUIPMENT, ICHIGO, ICHIGO_KIWAME] = ['D-TB04/035', 'D-TB01/012', 'D-TB04/008'];
    const HIRANO = 'D-TB04/073'; // draws a card, and then a card is discarded
    const me = { V: G2, hand: [HIRANO, ICHIGO_KIWAME, CRITICAL], deck: [OVER] };
    const offered = (training: string[]): string[] => {
      const t = scenario({ me: { ...me, order: [EQUIPMENT], training } })
        .call(HIRANO, 'BL')
        .yes();
      return t.ids(t.expect('cards').suggest);
    };
    expect([offered([ICHIGO]), offered([BERSERK])]).toEqual([[CRITICAL], [ICHIGO_KIWAME]]);
  });

  test('of two cards leaves one of a pair', () => {
    const THE_END = 'D-BT05/001'; // [Counter-Blast 1, discard two cards]
    const me = { V: THE_END, damage: 1, hand: [RINO, RINO, DRAW, CRITICAL], deck: [BERSERK, PERFECT] };
    const t = scenario({ me, opp: { hand: 0 } })
      .battle()
      .attack('V', 'V')
      .until('option')
      .yes();
    expect(t.ids(t.expect('cards').suggest).sort()).toEqual([DRAW, RINO].sort());
  });
});
