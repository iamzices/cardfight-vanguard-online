import { describe, expect, test } from 'vitest';
import { decide } from '#ai';
import { LEVELS } from '#ai/level.ts';
import { G1, G2, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const KIRI = 'DZ-TB03/004';
const MASKED_KIRI = 'DZ-TB03/042';
const LOKI = 'DZ-TB03/057';
const SYMBEL_GARD = 'DZ-TB03/007';
const BREATHEN_GARD = 'DZ-TB03/111';
const BERSERK_GARD = 'DZ-TB03/112';
const ALGIS_GARD = 'DZ-TB03/113';
const SULIZERS_GARD = 'DZ-TB03/114';
const THUNDER_OF_ZEUS = 'DZ-TB03/058';
const FIMBULWINTER = 'DZ-TB03/108';
const RAGNAROK = 'DZ-TB03/059';
const GLEIPNIR = 'DZ-TB03/029';
const RUNE_STAFF = 'DZ-TB03/110';
/** Has a [Call Cost] and [Soulguard]. */
const BLOODY_KING = 'DZ-TB03/025';
const FENRIR = 'DZ-TB03/T01';
const GAUGE_ZONE = 'D-PR/1241';

const playable = (t: Scenario): string[] => t.ids(t.expect('main').order);
/** What lies beneath the card in the order zone. */
const beneath = (t: Scenario): string[] => t.ids(t.match.game.gaugesOf(t.match.game.s.players[0].order[0]!));

describe('Kiri Hyoryu', () => {
  test('lets a rear-guard stand after an order, and its column as well after a Great Spell', () => {
    const attacked = (order: string): Scenario => {
      const me: SideSetup = { FL: G2, BL: G1, rested: ['FL', 'BL'], hand: [order, order, SYMBEL_GARD] };
      const t = scenario({ me: { V: KIRI, ...me, drop: [BREATHEN_GARD], damage: 1, deck: [LOKI, LOKI] } });
      t.play(order).until('main');
      expect(playable(t)).toEqual(order === SYMBEL_GARD ? [] : [SYMBEL_GARD]);
      return t.battle().attack('V', 'V').until('option').yes().pick('FL');
    };
    const spell = attacked(SYMBEL_GARD).until('battle');
    expect([spell.me.rested('FL'), spell.me.rested('BL'), spell.me.faceUpDamage]).toEqual([false, true, 0]);
    const great = attacked(FIMBULWINTER).pick('BL').until('battle');
    expect([great.me.rested('FL'), great.me.rested('BL')]).toEqual([false, false]);
  });

  test('searches for a Great Spell or Gleipnir, and for two different ones after a persona ride', () => {
    const me = { V: KIRI, deck: [FIMBULWINTER, FIMBULWINTER, G1], gauges: { gauge: 1 } };
    const t = scenario({ me }).act('V').pick(FIMBULWINTER);
    expect([t.me.zone('hand'), t.me.count('gauge')]).toEqual([[FIMBULWINTER], 0]);
    const ridden = (): Scenario =>
      scenario({ phase: 'ride', me: { ...me, deck: [G1, ...me.deck], hand: [KIRI], drop: [GLEIPNIR] } })
        .ride(KIRI)
        .until('main')
        .act('V')
        .choose('deck');
    const both = ridden().pick(FIMBULWINTER, GLEIPNIR);
    expect(both.me.zone('hand')).toEqual([G1, FIMBULWINTER, GLEIPNIR]);
    expect(() => ridden().pick(FIMBULWINTER, FIMBULWINTER)).toThrow();
  });
});

describe('Great Spell, Fimbulwinter', () => {
  const played = (...deck: string[]): Scenario =>
    scenario({ me: { V: KIRI, hand: [FIMBULWINTER], deck } }).play(FIMBULWINTER);

  test('loses one of two <Asgard> beneath it at the beginning of each turn, and draws a card for the last', () => {
    const t = played(LOKI, G1, LOKI).pick(LOKI, LOKI);
    expect([t.me.zone('order'), beneath(t)]).toEqual([[FIMBULWINTER], [LOKI, LOKI]]);
    const nextTurn = (): Scenario => t.endTurn().until('main').endTurn().until('main');
    nextTurn();
    // The turn itself draws a card.
    expect([beneath(t), t.me.zone('drop'), t.me.count('hand')]).toEqual([[LOKI], [LOKI], 1]);
    nextTurn();
    expect([beneath(t), t.me.zone('order'), t.me.count('hand')]).toEqual([[], [FIMBULWINTER], 3]);
  });

  test('goes to drop unless there are two', () => {
    const t = played(LOKI).pick(LOKI);
    expect([t.me.zone('order'), t.me.zone('drop').sort()]).toEqual([[], [LOKI, FIMBULWINTER].sort()]);
  });
});

describe('Great Spell, Ragnarok', () => {
  const held = (more: SideSetup = {}): Scenario =>
    scenario({
      me: { V: KIRI, hand: [RAGNAROK], order: [FIMBULWINTER], gauges: { gauge: 2 }, ...more },
      opp: { FL: BLOODY_KING, buddySoul: { FL: [G1] }, FR: G2 },
    });

  test('retires all rear-guards of the opponent, whose abilities are nullified', () => {
    const t = held().play(RAGNAROK).until('main');
    expect([t.opp.at('FL'), t.opp.at('FR'), t.me.count('damage')]).toEqual([null, null, 1]);
    expect([t.me.zone('order'), t.me.zone('drop').includes(FIMBULWINTER)]).toEqual([[], true]);
  });

  test('needs a Great Spell, Fimbulwinter with nothing beneath it', () => {
    expect(playable(held({ order: [] }))).toEqual([]);
    const full = held({ order: [], hand: [FIMBULWINTER, RAGNAROK], deck: [LOKI, LOKI] });
    full.play(FIMBULWINTER).pick(LOKI, LOKI);
    expect(playable(full)).toEqual([]);
  });
});

test.each([
  ['normal unit', BLOODY_KING, false],
  ['Fenrir', FENRIR, true],
])('Gleipnir lets a %s out without its [Call Cost], and only Fenrir can attack', (way, unit, attacks) => {
  const hand = [GLEIPNIR, RAGNAROK];
  const me = { V: KIRI, hand, drop: [BLOODY_KING], order: [FIMBULWINTER], gauges: { gauge: 2 } };
  const t = scenario({ me }).play(GLEIPNIR).choose(way);
  t.play(RAGNAROK).until('cards').pick(unit).to('FL').until('main');
  expect([t.me.at('FL'), t.me.zone('order')]).toEqual([unit, []]);
  t.battle();
  const attackers = t.ids(t.expect('battle').attackers.map(({ uid }) => uid));
  expect([attackers.includes(unit), attackers.includes(KIRI)]).toEqual([attacks, true]);
});

test('Rune Staff saves a gauge and the card in the damage zone for a Great Spell only', () => {
  const armed = (hand: string[], gauge: number): Scenario =>
    scenario({ me: { V: KIRI, arms: [RUNE_STAFF], hand, damage: 1, gauges: { gauge } } });
  const t = armed([THUNDER_OF_ZEUS, G1], 1).play(THUNDER_OF_ZEUS);
  expect([t.me.count('gauge'), t.me.count('damage'), t.me.count('hand')]).toEqual([0, 1, 0]);
  expect(playable(armed([SYMBEL_GARD], 0))).toEqual([]);
});

describe("the Buddy Soul of any player's card", () => {
  const called = (unit: string): Scenario =>
    scenario({
      me: { V: KIRI, hand: [unit], FR: G1, buddySoul: { FR: [G1] }, drop: 1, crest: [GAUGE_ZONE] },
      opp: { FL: G2, buddySoul: { FL: [G1, G2] }, FR: G2 },
    }).call(unit, 'FL');

  test('loses one card to Masked Swordsman, Kiri, who puts a card into gauge for it', () => {
    const t = called(MASKED_KIRI);
    expect(t.ids(t.expect('cards').from)).toHaveLength(2);
    t.pick('FL').pick(G2);
    expect([t.opp.zone('drop'), t.opp.count('gauge'), t.me.count('gauge')]).toEqual([[G2], 1, 2]);
    const declined = called(MASKED_KIRI).pick();
    expect([declined.opp.count('gauge'), declined.me.count('gauge')]).toEqual([2, 1]);
  });

  test('is lost altogether to Loki the Ehrgeiz', () => {
    const t = called(LOKI).pick('FL');
    expect([t.opp.zone('drop').sort(), t.opp.count('gauge')]).toEqual([[G1, G2], 0]);
  });
});

test('Masked Swordsman, Kiri is exchanged for a unit, for a card from soul or a gauge', () => {
  const t = scenario({
    me: { V: KIRI, FL: MASKED_KIRI, soul: 1, hand: [LOKI], drop: [MASKED_KIRI], gauges: { gauge: 1 } },
  });
  t.act('FL').choose('Pay a gauge').to('FR');
  expect([t.me.at('FL'), t.me.at('FR'), t.me.count('soul'), t.me.count('gauge')]).toEqual([null, LOKI, 1, 0]);
});

test('Symbel Gard is played for nothing while Breathen Gard is in drop', () => {
  const held = (drop: string[], gauge = 0, damage = 1): Scenario =>
    scenario({ me: { V: KIRI, hand: [SYMBEL_GARD], drop, damage, gauges: { gauge } } });
  expect(playable(held([]))).toEqual([]);
  expect(playable(held([BREATHEN_GARD], 0, 0))).toEqual([]);
  const t = held([BREATHEN_GARD], 1).play(SYMBEL_GARD);
  expect([t.me.count('hand'), t.me.count('gauge')]).toEqual([2, 1]);
  const paid = held([], 1).play(SYMBEL_GARD);
  expect([paid.me.count('hand'), paid.me.count('gauge')]).toEqual([2, 0]);
});

describe('Great Spell, Thunder of Zeus', () => {
  const held = (damage: number): Scenario =>
    scenario({
      me: { V: KIRI, hand: [THUNDER_OF_ZEUS, G1], damage, gauges: { gauge: 2 } },
      opp: { FL: G1, FR: G2, damage: 1 },
    });

  test('costs its player a card in the damage zone, and deals damage', () => {
    const t = held(1).play(THUNDER_OF_ZEUS);
    expect([t.me.count('damage'), t.opp.count('damage')]).toEqual([2, 2]);
    expect([t.opp.at('FL'), t.opp.at('FR'), t.me.count('gauge')]).toEqual([null, G2, 0]);
  });

  test('goes from the damage zone to drop for the top card of the deck', () => {
    const t = scenario({ me: { V: KIRI, damage: [THUNDER_OF_ZEUS, G2], deck: [LOKI] } });
    t.act(THUNDER_OF_ZEUS);
    expect([t.me.zone('damage'), t.me.zone('drop')]).toEqual([[G2, LOKI], [THUNDER_OF_ZEUS]]);
  });

  test.each(LEVELS)('is not played by the computer on %s if it would lose the match for it', (level) => {
    const t = held(5);
    for (let i = 0; i < 20 && t.asking.kind !== 'battle'; i++)
      t.answer(decide(t.match, t.asking.side, level));
    expect(t.me.count('damage')).toBe(5);
  });
});

describe('a trigger order of Legend World', () => {
  const held = (order: string, more: SideSetup = {}): Scenario =>
    scenario({ me: { V: KIRI, hand: [order], FL: G2, crest: [GAUGE_ZONE], ...more }, opp: { FL: G2 } });

  test('strengthens a rear-guard, and goes back into hand for two gauges after a Symbel Gard', () => {
    const t = held(BERSERK_GARD, { drop: [SYMBEL_GARD], gauges: { gauge: 2 } })
      .play(BERSERK_GARD)
      .yes();
    expect([t.me.power('FL'), t.me.zone('hand'), t.me.count('gauge')]).toEqual([13_000, [BERSERK_GARD], 0]);
    expect(t.me.zone('drop')).not.toContain(BERSERK_GARD);
    const without = held(BERSERK_GARD, { gauges: { gauge: 2 } }).play(BERSERK_GARD);
    expect(without.me.zone('drop')).toEqual([BERSERK_GARD]);
  });

  test('brings a gauge and a card when five of them that are <Rune> are in drop', () => {
    const rune = [BREATHEN_GARD, BERSERK_GARD, ALGIS_GARD, SULIZERS_GARD];
    const elixir = 'DZ-TB03/115';
    expect(playable(held(ALGIS_GARD, { drop: [...rune, elixir, SYMBEL_GARD] }))).toEqual([]);
    const t = held(ALGIS_GARD, { drop: [...rune, ALGIS_GARD] }).play(ALGIS_GARD);
    expect([t.me.count('gauge'), t.me.count('hand')]).toEqual([1, 1]);
  });

  test('lets a unit deal damage once when it hits a rear-guard', () => {
    const t = held(SULIZERS_GARD).play(SULIZERS_GARD).battle().attack('FL', 'FL').yes();
    expect([t.me.power('FL'), t.opp.at('FL'), t.opp.count('damage')]).toEqual([12_000, null, 1]);
  });
});
