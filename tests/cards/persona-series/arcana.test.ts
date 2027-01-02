import { describe, expect, test } from 'vitest';
import { ARCANA_MARKERS } from '#cards/personas.ts';
import { G1, G2, scenario } from '../../support/scenario.ts';
import { ALLIES, arcana, called, level, P3, P3P, P4, P5, personas, token } from './support.ts';

const PHAROS = 'DZ-TBP02/010';
const SHINJIRO = 'DZ-TBP02/033';
const KANJI = 'DZ-TBP02/039';
const HARU = 'DZ-TBP02/051';
const ADACHI = 'DZ-TBP02/068';
const NISHIWAKI = 'DZ-TBP02/096';

/** The team of each protagonist, and a member of it. */
const TEAMS: Record<string, [team: string, member: string]> = {
  [P3]: ['SEES', SHINJIRO],
  [P3P]: ['SEES', SHINJIRO],
  [P4]: ['Investigation Team', KANJI],
  [P5]: ['The Phantom Thieves of Hearts', HARU],
};

describe('the allies of the protagonists', () => {
  const all = [...ALLIES];

  test('intercept from any row with a marker of their Arcana', () => {
    for (const [id, { V }] of all) {
      const intercepting = (order: string[], vanguard = V): number => {
        const me = { V: vanguard, FL: id, BC: id, order };
        const t = scenario({ active: 'opp', turn: 5, phase: 'battle', me });
        t.attack('V', 'V');
        return t.asking.kind === 'guard' ? t.expect('guard').intercept.length : 0;
      };
      const { order } = level(id, 1);
      const other = ALLIES.get(id)!.name === 'The World' ? 'The Sun' : 'The World';
      expect([id, intercepting([token(other)]), intercepting(order as string[])]).toEqual([id, 0, 2]);
      expect([id, intercepting(order as string[], V === P4 ? P5 : P4)]).toEqual([id, 0]);
    }
  });

  test('guard with 5000 more with two markers', () => {
    for (const [id] of all) {
      const shield = (n: number): number => {
        const me = { ...level(id, n), hand: [id, G1] };
        return scenario({ active: 'opp', turn: 5, phase: 'battle', me }).attack('V', 'V').guard(id).me.shield;
      };
      // The third marker adds as much again for Yuko Nishiwaki.
      expect([id, shield(1), shield(2), shield(3)]).toEqual([
        id,
        5000,
        10_000,
        id === NISHIWAKI ? 15_000 : 10_000,
      ]);
    }
  });

  test('use their ability once a turn for each card name', () => {
    // These have another limit, or another time for it.
    for (const [id, { V }] of all.filter(([ally]) => ![PHAROS, ADACHI, NISHIWAKI].includes(ally))) {
      const [, member] = TEAMS[V]!;
      const t = called(
        id,
        0,
        {
          hand: [G1, G1, G1, id],
          FR: member,
          ...personas('FR', 'Milady'),
          damage: 2,
          spent: 1,
          energy: 5,
          soul: 5,
          drop: [PHAROS, HARU, G1],
        },
        { FL: G2, FR: G2, hand: 3 },
      );
      const left = (): number[] => [
        t.me.faceUpDamage,
        t.me.energy,
        ...(['hand', 'soul', 'drop', 'deck'] as const).map((zone) => t.me.count(zone)),
        ...(['hand', 'drop'] as const).map((zone) => t.opp.count(zone)),
      ];
      const [damage, energy, hand, ...others] = t.until('main') && left();
      t.call(id, 'BL').until('main');
      expect([id, ...left()]).toEqual([id, damage, energy, hand! - 1, ...others]);
      expect([id, t.match.view(0).cards[t.me.uid('BL')]!.used?.length]).toEqual([id, 1]);
    }
  });

  test('add the marker of their Arcana, before they do anything else', () => {
    for (const [id, { V, name }] of all) {
      const t = called(id, 0, { order: [token(TEAMS[V]![0])] });
      expect([id, arcana(t, name)]).toEqual([id, 1]);
    }
  });
});

test('every Arcana marker counts for P3 Protagonist', () => {
  for (const { id, name } of ARCANA_MARKERS) {
    const t = scenario({ phase: 'ride', me: { V: P3, hand: [P3], order: [id] } });
    // 10000 come from the persona ride.
    expect([name, t.ride(P3).act('V', '3').me.power('V')]).toEqual([name, 13_000 + 10_000 + 1000]);
  }
});
