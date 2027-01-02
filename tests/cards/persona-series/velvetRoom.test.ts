import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';
import { P3, P3P, P4, P5, personas } from './support.ts';

const ELIZABETH = 'DZ-TBP02/024';
const SHINJIRO = 'DZ-TBP02/033';
const KANJI = 'DZ-TBP02/039';
const IGOR = 'DZ-TBP02/058';
const TWINS = 'DZ-TBP02/059';
const THEODORE = 'DZ-TBP02/082';
const MARGARET = 'DZ-TBP02/083';
const MEROPE = 'DZ-TBP02/084';
const [P3_GRADE_1, P3_GRADE_2] = ['DZ-TBP02/087', 'DZ-TBP02/085'];

/** Rides from the ride deck, for which a card is discarded. */
const ridden = (discard: string, deck: string[]): Scenario =>
  scenario({ phase: 'ride', me: { V: P3_GRADE_1, ride: [P3_GRADE_2], hand: [discard], deck } }).ride(
    P3_GRADE_2,
    discard,
  );

describe('Elizabeth', () => {
  test('finds a card with the Persona ability when she is discarded to ride', () => {
    const t = ridden(ELIZABETH, [G1, SHINJIRO, P3, THEODORE, KANJI]);
    expect(t.ids(t.expect('cards').from)).toEqual([SHINJIRO, KANJI]);
    expect(t.pick(KANJI).me.zone('hand')).toEqual([KANJI]);
  });

  test('goes into the soul from hand or from the field for a Counter-Charge or for energy', () => {
    const places: [string, SideSetup][] = [
      [ELIZABETH, { hand: [ELIZABETH, ELIZABETH] }],
      ['FL', { FL: ELIZABETH, FR: ELIZABETH }],
    ];
    for (const [what, me] of places) {
      const play = (): Scenario => scenario({ me: { ...me, spent: 1 } }).act(what);
      const charged = play().choose('Counter');
      expect([charged.me.zone('soul'), charged.me.faceUpDamage, charged.me.energy]).toEqual([
        [ELIZABETH],
        1,
        0,
      ]);
      const energetic = play().choose('Energy');
      expect([energetic.me.faceUpDamage, energetic.me.energy]).toEqual([0, 3]);
      // Another one has to wait for the next turn.
      expect(energetic.canAct(ELIZABETH)).toBe(false);
      energetic.endTurn().until('main').endTurn().until('main');
      expect(energetic.canAct(ELIZABETH)).toBe(true);
    }
  });

  test('has the power of a vanguard in the back row center', () => {
    const power = (V: string, circle: 'BC' | 'BL'): number =>
      scenario({ me: { V, [circle]: ELIZABETH } }).me.power(circle);
    expect([power(P3, 'BC'), power(P3P, 'BC')]).toEqual([18_001, 18_001]);
    expect([power(P3, 'BL'), power(P3_GRADE_2, 'BC'), power(P4, 'BC')]).toEqual([8000, 8000, 8000]);
  });

  test('uses Megidolaon there after a persona ride', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: P3, hand: [P3], BC: ELIZABETH, damage: 1, energy: 2 },
      opp: { hand: 1 },
    });
    t.ride(P3).act('V', '2').pick().battle().attack('BC', 'V').yes();
    // 10000 more from the protagonist, and 9999 from Megidolaon.
    expect([t.attacking, t.me.critical('BC'), t.me.energy]).toEqual([38_000, 2, 0]);
    const other = scenario({ me: { V: P3, BC: ELIZABETH, damage: 1, energy: 2 }, opp: { hand: 1 } });
    other.act('V').pick().battle().attack('BC', 'V');
    expect([other.attacking, other.me.energy]).toEqual([18_001, 2]);
  });
});

describe('Igor', () => {
  test('finds a resident of his room when he is discarded in the ride phase', () => {
    const t = ridden(IGOR, [G1, SHINJIRO, MARGARET, IGOR]);
    expect(t.ids(t.expect('cards').from)).toEqual([MARGARET, IGOR]);
    expect(t.pick(MARGARET).me.zone('hand')).toEqual([MARGARET]);
  });

  /** The vanguard is hit, and then another unit can attack. */
  const hit = (deck: string[], damage: string[]): Scenario =>
    scenario({
      active: 'opp',
      turn: 5,
      phase: 'battle',
      me: { V: P3, damage, deck },
      opp: { FL: G3 },
    }).attack('V', 'V');

  test('heals damage in time if the next card is another copy of the vanguard', () => {
    const t = hit([IGOR, P3, G1], [G1, G1, G2, G1, G1]).pick(G2);
    // The healed card makes room for Igor.
    expect([t.match.game.s.winner, t.me.zone('damage')]).toEqual([null, [G1, G1, G1, G1, IGOR]]);
    expect([t.me.zone('drop'), t.me.zone('deck')[0]]).toEqual([[G2], P3]);
  });

  test('cannot save a player whose next card is another one', () => {
    expect(hit([IGOR, G3], [G1, G1, G2, G1, G1]).match.game.s.winner).toBe(1);
  });

  test('has nothing to do before the sixth damage', () => {
    const t = hit([IGOR, P3], [G1, G1, G2, G1]);
    expect([t.asking.kind, t.me.count('damage'), t.me.count('drop')]).toEqual(['battle', 5, 0]);
  });

  test('heals once in a fight', () => {
    const t = hit([IGOR, P3, IGOR, P3], [G1, G1, G2, G1, G1]).pick(G2);
    t.match.game.stackDeck(0, [IGOR, P3]);
    expect(t.attack('FL', 'V').match.game.s.winner).toBe(1);
  });
});

describe('Theodore', () => {
  test('follows another resident from the drop zone', () => {
    const t = scenario({ me: { V: P3P, hand: [IGOR, THEODORE], drop: [THEODORE], damage: 1, energy: 3 } });
    t.call(IGOR, 'FL').yes().choose('Energy').to('FR');
    expect([t.me.at('FR'), t.me.energy, t.me.faceUpDamage]).toEqual([THEODORE, 0, 1]);
    const other = scenario({ me: { V: P3P, hand: [THEODORE], drop: [THEODORE], damage: 1 } });
    expect(other.call(THEODORE, 'FL').asking.kind).toBe('main');
  });

  const attacked = (me: SideSetup, target: 'FL' | 'FR' = 'FL'): Scenario =>
    scenario({
      active: 'opp',
      turn: 5,
      phase: 'battle',
      me: { V: P3P, FL: ELIZABETH, FR: MARGARET, BL: THEODORE, ...me },
    }).attack('V', target);

  test('retires instead of Elizabeth or Margaret in the turn of the opponent', () => {
    for (const target of ['FL', 'FR'] as const) {
      const t = attacked({}, target);
      const sister = t.me.at(target);
      t.yes();
      expect([t.me.at(target), t.me.at('BL'), t.me.zone('drop')]).toEqual([sister, null, [THEODORE]]);
      expect(attacked({}, target).no().me.zone('drop')).toEqual([sister]);
    }
    expect(attacked({ FL: TWINS }).me.zone('drop')).toEqual([TWINS]);
  });

  test('does so when an effect would retire them as well', () => {
    const KOROMARU = 'DZ-TBP02/031';
    const retiring = (active: 'me' | 'opp'): Scenario => {
      const [mine, theirs] = [
        { V: P3P, FL: ELIZABETH, BL: THEODORE },
        { V: P3, hand: [KOROMARU], damage: 1 },
      ];
      return active === 'opp'
        ? scenario({ active, turn: 5, me: mine, opp: theirs })
        : scenario({ me: { ...mine, hand: [G1] } });
    };
    const t = retiring('opp').call(KOROMARU, 'FR').yes().pick('FL').yes();
    expect([t.me.at('FL'), t.me.at('BL'), t.active]).toEqual([ELIZABETH, null, 'opp']);
    // In the turn of his own player she just retires.
    const own = retiring('me').call(G1, 'FL');
    expect([own.asking.kind, own.me.at('BL'), own.me.zone('drop')]).toEqual(['main', THEODORE, [ELIZABETH]]);
  });

  test('guards with 5000 more beside the P3P Protagonist', () => {
    const shield = (V: string): number => {
      const me = { V, hand: [THEODORE, G1] };
      const t = scenario({ active: 'opp', turn: 5, phase: 'battle', me });
      return t.attack('V', 'V').guard(THEODORE).me.shield;
    };
    expect([shield(P3P), shield(P3)]).toEqual([10_000, 5000]);
  });
});

test('Merope finds another copy of a unit with a persona', () => {
  const t = scenario({
    me: {
      V: P5,
      FL: KANJI,
      FR: SHINJIRO,
      BL: MEROPE,
      ...personas('FL', 'Take-Mikazuchi'),
      damage: 1,
      deck: [G1, SHINJIRO, KANJI],
    },
  }).act('BL');
  expect([t.me.zone('soul'), t.me.faceUpDamage]).toEqual([[MEROPE], 0]);
  expect(t.ids(t.expect('cards').from)).toEqual([KANJI]);
  expect(t.pick(KANJI).me.zone('hand')).toEqual([KANJI]);
});
