/** Cards that any nation can play. The Energy Generator and the over trigger Olbaria are tested with the rules. */
import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type SideSetup, scenario } from '../support/scenario.ts';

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

describe('Valnout and the over triggers that are regarded as him', () => {
  const VALNOUTS = [
    'D-SS05/001', // Spiritual King of Ignition, Valnout
    'BCS2425/VGS01', // Ancestral Dragon King of Zenith Colors, Founaherdio
    'BCS2425/VGS02', // Great Dragon Emperor of Distant Blaze, Gidoradevalt
    'BCS2425/VGS06', // Wise Dragon Emperor of Valiant Valor, Colleodegras
    'BSF2025/01A', // Sword Emperor Dragon of Supremacy, Mordigarrah
    'BSF2025/01B', // Star Quaking Dragon of Maximal Destruction, Vazquais
    'BSF2025/04', // Beauteous Eternity, Lururatye
  ];
  const revealed = (over: string, me: SideSetup) =>
    scenario({ me: { ...me, deck: [over, G1, G2] }, opp: { V: G3, hand: 0 } })
      .battle()
      .attack('V', 'V')
      .trigger('V');
  test.each(VALNOUTS)('let a [Stand] rear-guard attack twice (%s)', (over) => {
    const t = revealed(over, { FL: G2, FR: G2, rested: ['FR'] }).until('battle');
    t.attack('FL', 'V').yes();
    expect(t.me.rested('FL')).toBe(false);
    // There is nothing left that could attack after the second time.
    expect(t.attack('FL', 'V').until('main').active).toBe('opp');
  });
  test.each(VALNOUTS)('call a unit from hand if nobody could be chosen (%s)', (over) => {
    const t = revealed(over, { FL: G2, rested: ['FL'] });
    // One card came for the trigger, and another one for this.
    expect(t.ids(t.expect('cards').from)).toEqual([G1, G2]);
    t.pick(G2).to('FR');
    expect(t.me.at('FR')).toBe(G2);
  });
});

test.each(['D-PR/316', 'D-PR/579'])('%s gives a second unit [Power] +100 Million', (over) => {
  const t = scenario({ me: { V: G3, FL: G2, FR: G2, deck: [over] }, opp: { hand: 0 } });
  t.battle().attack('V', 'V').trigger('V').pick('FL');
  expect([t.me.power('FL'), t.me.power('FR')]).toEqual([100_010_000, 10_000]);
});

test('Bellringer Angel protects a unit, for a card if your hand has two or more', () => {
  const BELLRINGER = 'D-PR/794';
  const guarded = (...rest: string[]) => {
    const t = scenario({ ...defending, me: { hand: [BELLRINGER, ...rest] } }).attack('V', 'V');
    return t.guard(BELLRINGER);
  };
  const t = guarded(G1, G2, G3).pick(G1);
  expect([t.expect('guard').targets[0]!.cannotBeHit, t.me.zone('hand')]).toEqual([true, [G2, G3]]);
  const last = guarded(G1);
  expect([last.expect('guard').targets[0]!.cannotBeHit, last.me.zone('hand')]).toEqual([true, [G1]]);
});

test('The Quintessential Quintuplets draws a card for a grade 1 sister if you went second', () => {
  const [QUINTUPLETS, ICHIKA] = ['D-PR/291', 'DZ-BT02/EX12'];
  const ridden = (ride: string, turn: number) =>
    scenario({ turn, phase: 'ride', me: { V: QUINTUPLETS, ride: [ride], hand: [G0] } })
      .ride(ride)
      .until('main')
      .me.count('hand');
  expect([ridden(ICHIKA, 2), ridden(ICHIKA, 1), ridden(G1, 2)]).toEqual([1, 0, 0]);
});
