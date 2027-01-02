import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';
import { P3, P4, P5, personas } from './support.ts';

const card = (number: number): string => `DZ-TBP02/${String(number).padStart(3, '0')}`;
/** The cards of P3, P4, and P5 that say the same of their own series. */
const inEach = (...numbers: [number, number, number]): [id: string, V: string][] => [
  [card(numbers[0]), P3],
  [card(numbers[1]), P4],
  [card(numbers[2]), P5],
];

/** The opponent's turn, with an attack at the vanguard that one of these cards guards. */
const guarding = (id: string, me: SideSetup, opp: SideSetup = {}): Scenario =>
  scenario({ active: 'opp', turn: 5, phase: 'battle', me: { hand: [id, G1], ...me }, opp })
    .attack('V', 'V')
    .guard(id);

describe('the trigger orders', () => {
  test('guard with the shield that their text gives them', () => {
    const shields: [shield: number, numbers: number[]][] = [
      [50_000, [25, 27, 28]],
      [5000, [35, 44, 54, 106, 119, 131]],
      [10_000, [37, 38, 46, 47, 56, 57]],
      [15_000, [36, 45, 55, 65, 66, 72, 73, 80, 81, 103, 104, 105, 107, 118, 120, 128, 129, 130, 132]],
    ];
    for (const [shield, numbers] of shields) {
      for (const number of numbers) {
        const t = guarding(card(number), { V: G3 });
        expect([number, t.asking.kind, t.me.shield]).toEqual([number, 'guard', shield]);
      }
    }
  });

  test('guard with more for a soul or for two energy', () => {
    for (const [id, V] of inEach(35, 44, 54)) {
      const guard = (me: SideSetup, opp?: SideSetup): Scenario =>
        guarding(id, { V, soul: [G0], energy: 2, ...me }, opp).yes();
      const souled = guard({}).choose('Soul');
      expect([id, souled.me.shield, souled.me.count('soul'), souled.me.energy]).toEqual([id, 20_000, 0, 2]);
      const charged = guard({}).choose('Energy');
      expect([id, charged.me.shield, charged.me.count('soul'), charged.me.energy]).toEqual([
        id,
        20_000,
        1,
        0,
      ]);
      // Against a grade 2, the vanguard has to be of a lower grade for the greater bonus.
      expect([id, guard({ energy: 0 }, { V: G2 }).me.shield]).toEqual([id, 15_000]);
      expect([id, guarding(id, { V, energy: 1 }).me.shield]).toEqual([id, 5000]);
    }
    const P3_GRADE_1 = 'DZ-TBP02/087';
    expect(guarding(card(35), { V: P3_GRADE_1, soul: [G0] }, { V: G2 }).yes().me.shield).toBe(20_000);
  });

  test('may go into the soul after they have guarded', () => {
    for (const [id, V] of inEach(36, 45, 55)) {
      const guarded = (vanguard: string): Scenario => guarding(id, { V: vanguard }).noGuard();
      expect([id, guarded(V).yes().me.zone('soul')]).toEqual([id, [id]]);
      expect([id, guarded(V).no().me.zone('drop')]).toEqual([id, [id]]);
      expect([id, guarded(G3).until('battle').me.zone('drop')]).toEqual([id, [id]]);
    }
  });

  test('guard with more against a critical that an ability increased, or that is 2 from the start', () => {
    const [CRITICAL_TRIGGER, EXTIRPATION] = [card(103), 'DZ-BT16/010'];
    for (const [id, V] of inEach(37, 46, 56)) {
      const attacked = (opp: SideSetup): Scenario =>
        scenario({ active: 'opp', turn: 5, phase: 'battle', me: { V, hand: [id, id] }, opp });
      const messiah = { V: P3, energy: 2, ...personas('V', 'Orpheus (Male)', 'Messiah') };
      const strong = attacked(messiah).attack('V', 'V').choose('Megidolaon').guard(id);
      expect([id, strong.opp.critical('V'), strong.me.shield]).toEqual([id, 2, 25_000]);
      expect([id, attacked({ V: EXTIRPATION }).attack('V', 'V').guard(id).me.shield]).toEqual([id, 25_000]);
      // The effect of a trigger is none of an ability.
      const lucky = attacked({ FL: G2, deck: [CRITICAL_TRIGGER] })
        .attack('V', 'V')
        .noGuard();
      const FL = lucky.opp.uid('FL');
      lucky.answer({ kind: 'trigger', power: FL, critical: FL }).until('battle').attack('FL', 'V').guard(id);
      expect([id, lucky.opp.critical('FL'), lucky.me.shield]).toEqual([id, 2, 10_000]);
    }
  });

  test('guard with more against a unit that attacks for the second time', () => {
    for (const [id, V] of inEach(38, 47, 57)) {
      const t = scenario({
        active: 'opp',
        turn: 5,
        phase: 'battle',
        me: { V, hand: [id, id, G1], FL: G1 },
        opp: { V: P5, FL: G2, soul: [G0], ...personas('V', 'Cendrillon', 'Ella') },
      });
      t.attack('V', 'FL').choose('Masquerade').until('battle');
      // Another unit that attacks for the first time does not count.
      expect([id, t.attack('FL', 'V').guard(id).me.shield]).toEqual([id, 10_000]);
      t.noGuard().until('battle').attack('V', 'V');
      expect([id, t.guard(id).me.shield]).toEqual([id, 25_000]);
    }
  });

  test('charge energy when they guard', () => {
    for (const [id, V] of inEach(65, 72, 80)) {
      expect([id, guarding(id, { V }).me.energy, guarding(id, { V: G3 }).me.energy]).toEqual([id, 1, 0]);
    }
  });

  test('guard with more against a grade 3', () => {
    for (const [id, V] of inEach(66, 73, 81)) {
      const shield = (me: string, opp: string): number => guarding(id, { V: me }, { V: opp }).me.shield;
      expect([id, shield(V, G3), shield(V, G2), shield(G3, G3)]).toEqual([id, 20_000, 15_000, 15_000]);
    }
  });

  test('let a rear-guard stand after its battle, or call one, when the [Over] is revealed', () => {
    for (const number of [25, 27, 28]) {
      const revealed = (me: SideSetup): Scenario =>
        scenario({ phase: 'battle', me: { V: G2, deck: [card(number), G1, G0], ...me }, opp: { hand: 0 } })
          .attack('V', 'V')
          .until('cards');
      const standing = revealed({ FL: G2, FR: G1 }).pick('FL').until('battle');
      expect([number, standing.me.zone('hand'), standing.me.power('V') > 100_000_000]).toEqual([
        number,
        [G1],
        true,
      ]);
      for (const rested of [false, true]) {
        standing.attack('FL', 'V').until('battle');
        expect([number, standing.me.rested('FL')]).toEqual([number, rested]);
      }
      const alone = revealed({ hand: [G2] });
      expect([number, alone.ids(alone.expect('cards').from)]).toEqual([number, [G2, G1, G0]]);
      alone.pick(G2).to('FL').until('battle');
      expect([number, alone.me.at('FL'), alone.me.zone('hand')]).toEqual([number, G2, [G1, G0]]);
    }
  });
});
