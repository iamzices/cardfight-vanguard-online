/** Cards that any nation can play. The Energy Generator and the over trigger Olbaria are tested with the rules. */
import { describe, expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../support/scenario.ts';

const defending = { active: 'opp', phase: 'battle' } as const;

test('Protection: Twincast helps from hand, and once more from the drop zone by grade', () => {
  const TWINCAST = 'DZ-BT03/043';
  const t = scenario({ ...defending, me: { hand: [TWINCAST, G1] }, opp: { FL: G2 } });
  t.attack('FL', 'V').blitz(TWINCAST);
  expect(t.me.power('V')).toBe(23_000);
  t.noGuard().until('battle').attack('V', 'V').yes();
  expect([t.me.power('V'), t.me.zone('removed')]).toEqual([28_000, [TWINCAST]]);
  // Playing it takes a vanguard of its grade.
  const small = scenario({ ...defending, me: { V: G1, hand: [TWINCAST] } });
  expect(small.attack('V', 'V').expect('guard').blitz).toEqual([]);
});

describe('Elementaria Sanctitude', () => {
  const SANCTITUDE = 'D-SS08/023';
  test('protects a unit for a card and is removed', () => {
    const t = scenario({ ...defending, me: { FL: G2, hand: [SANCTITUDE, G1, G2] } });
    t.attack('V', 'V').blitz(SANCTITUDE).pick(G1).pick('V');
    expect(t.expect('guard').targets[0]!.cannotBeHit).toBe(true);
    expect([t.me.zone('hand'), t.me.zone('removed')]).toEqual([[G2], [SANCTITUDE]]);
  });
  test('is free against Triple Drive, and cannot be played by a grade 4', () => {
    const GRADE_4 = 'D-BT04/004'; // Diabolos, "Unrivaled" Bruce, with Triple Drive
    const free = scenario({ ...defending, me: { hand: [SANCTITUDE, G1] }, opp: { V: GRADE_4 } });
    free.attack('V', 'V').until('guard').blitz(SANCTITUDE);
    expect(free.expect('guard').targets[0]!.cannotBeHit).toBe(true);
    expect(free.me.zone('hand')).toEqual([G1]);
    const big = scenario({ ...defending, me: { V: GRADE_4, hand: [SANCTITUDE, G1] } });
    expect(big.attack('V', 'V').expect('guard').blitz).toEqual([]);
  });
});

test('Masque of Hydragrum looks for Dragontrees and Masques', () => {
  const [HYDRAGRUM, MASQUES] = ['D-BT10/036', 'DZ-BT06/002'];
  const t = scenario({ me: { hand: [HYDRAGRUM], deck: [G1, MASQUES, G3] } }).play(HYDRAGRUM);
  expect(t.ids(t.expect('cards').from)).toEqual([MASQUES]);
  t.pick(MASQUES);
  expect([t.me.zone('hand'), t.me.zone('drop')]).toEqual([[MASQUES], [HYDRAGRUM]]);
});

test('Shroud in Darkness calls two units whose grades add up to no more than the vanguard has', () => {
  const SHROUD = 'DZ-SS07/019';
  const board = { hand: [SHROUD], drop: [G1, G1, G2, G3] };
  const pair = scenario({ me: board }).play(SHROUD);
  expect(() => pair.pick(G2, G3)).toThrow('do not go together');
  // Copies of a unit have the same name.
  expect(() => pair.pick(G1, G1)).toThrow('do not go together');
  pair.pick(G1, G2).to('FL').to('FR');
  expect([pair.me.at('FL'), pair.me.at('FR'), pair.me.zone('soul')]).toEqual([G1, G2, []]);
  // With one unit or none the card itself goes into soul.
  const alone = scenario({ me: board }).play(SHROUD).pick(G3).to('FL');
  expect([alone.me.at('FL'), alone.me.zone('soul')]).toEqual([G3, [SHROUD]]);
});
