import { afterEach, describe, expect, test, vi } from 'vitest';
import { decide, think } from '#ai';
import { battle, threats } from '#ai/habits/battle.ts';
import { Formation } from '#ai/habits/formation.ts';
import { guardOptions } from '#ai/habits/guard.ts';
import { LEVELS } from '#ai/level.ts';
import { balance } from '#ai/position.ts';
import { cardDb } from '#cards';
import { type Answer, type AnswerOf, type DecisionKind, type DeckList, Match } from '#engine';
import { cont } from '#engine/abilities.ts';
import { cloneState } from '#engine/state.ts';
import { P3, personas, token } from '../cards/persona-series/support.ts';
import { card } from '../support/card.ts';
import { type Scenario, type Setup, type SideSetup, scenario } from '../support/scenario.ts';

const PERSONA = 'D-SD01/001';
const PERFECT_GUARD = 'D-BT01/031';
/** A perfect guard too, but only if a card is discarded for it. */
const ESCORT = 'D-SD01/008';
const CRITICAL = 'D-SD01/011';
const [G1, G2, G3] = ['BLANK/1', 'BLANK/2', 'BLANK/3'];

// Whoever has to improvise has not decided anything, and may still give the right answer.
const complaints = vi.spyOn(console, 'error');
afterEach(() => expect(complaints).not.toHaveBeenCalled());

/** What the computer answers when it is next asked something of this kind. */
function answerTo<K extends DecisionKind>(t: Scenario, kind: K, level: (typeof LEVELS)[number]): AnswerOf<K> {
  const { side } = t.expect(kind);
  return decide(t.match, side, level) as AnswerOf<K>;
}
/** The same without looking ahead, which is how it plays on in its mind and on a slow phone. */
function habitOf<K extends DecisionKind>(t: Scenario, kind: K): AnswerOf<K> {
  const { side } = t.expect(kind);
  return think(t.match, side, 'habit') as AnswerOf<K>;
}

describe.each(LEVELS)('on %s, the computer', (level) => {
  test('attacks the vanguard when that wins the match', () => {
    const t = scenario({ me: { V: G3, FL: G3 }, opp: { damage: 5, hand: 0, FR: G2 }, phase: 'battle' });
    expect(answerTo(t, 'battle', level).target).toBe(t.opp.uid('V'));
  });

  test('guards an attack that would lose the match', () => {
    const setup: Setup = {
      active: 'opp',
      phase: 'battle',
      opp: { FL: G3 },
      me: { damage: 5, hand: [G1, G1, CRITICAL] },
    };
    const t = scenario(setup);
    t.attack('FL', 'V');
    expect(answerTo(t, 'guard', level).do).toBe('guard');
    t.answer(decide(t.match, 0, level)).until('battle', 'ride', 'main');
    expect(t.match.winner).toBeNull();
  });

  test('uses a perfect guard when nothing else would hold', () => {
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      opp: { V: PERSONA, BC: 'TOKEN/shadow-army' },
      me: { damage: 5, hand: [PERFECT_GUARD, G1] },
    });
    t.attack('V', 'V', true);
    const answer = answerTo(t, 'guard', level);
    expect(answer.do === 'guard' && t.match.game.def(answer.cards[0]!).sentinel).toBe(true);
  });

  test('keeps its cards when no shield can stop the attack', () => {
    const MAGNUS = 'DZ-BT10/004'; // the power of the vanguard that it attacks becomes 0
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      opp: { V: MAGNUS, soul: ['BLANK/0', G1, G2, G3] },
      me: { V: G3, damage: 4, hand: [CRITICAL, CRITICAL, CRITICAL] },
    });
    t.attack('V', 'V').yes();
    expect(answerTo(t, 'guard', level).do).toBe('done');
  });

  test('pays for its perfect guard, whatever that costs', () => {
    // On easy it overlooks an ability now and then, depending on the situation.
    for (let soul = 0; soul < (level === 'easy' ? 12 : 1); soul++) {
      const t = scenario({
        active: 'opp',
        phase: 'battle',
        opp: { V: PERSONA, BC: 'TOKEN/shadow-army' },
        me: { V: PERSONA, damage: 5, hand: [ESCORT, PERSONA], soul },
      });
      t.attack('V', 'V', true);
      while (t.match.game.s.battle && t.match.decisions[0]?.side === 0) t.answer(decide(t.match, 0, level));
      expect([t.match.winner, t.me.zone('drop').sort()]).toEqual([null, [PERSONA, ESCORT]]);
    }
  });

  test('keeps guarding to the end, even if one of the attacks still to come should get through', () => {
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      opp: { FL: G3, BL: G1, FR: G3, BR: G1, V: G3, BC: G1 },
      me: { damage: 5, hand: [CRITICAL, CRITICAL, G1] },
    });
    t.attack('FL', 'V', true);
    expect(answerTo(t, 'guard', level).do).toBe('guard');
  });

  test('performs a persona ride', () => {
    const t = scenario({ phase: 'ride', me: { V: PERSONA, hand: [G1, PERSONA, G2] } });
    expect(t.match.game.def(answerTo(t, 'ride', level).uid!).name).toBe(t.match.game.def(t.me.uid('V')).name);
  });

  test('does not discard its persona ride on the way up', () => {
    const t = scenario({ phase: 'ride', me: { V: G2, ride: [PERSONA], hand: [PERSONA, G1, CRITICAL] } });
    const { uid, discard } = answerTo(t, 'ride', level);
    expect(uid).not.toBeNull();
    expect(t.match.game.def(discard!).id).not.toBe(PERSONA);
  });

  test('lets a third persona ride go rather than a great shield', () => {
    const hand = [CRITICAL, PERSONA, PERSONA, PERSONA];
    const t = scenario({ phase: 'ride', me: { V: G2, ride: [PERSONA], hand } });
    if (level !== 'easy') expect(t.ids([answerTo(t, 'ride', level).discard!])).toEqual([PERSONA]);
  });

  test('does not throw away the shield of an over trigger', () => {
    const OVER = 'D-BT01/013';
    for (const hand of [
      [OVER, G1, G2],
      [G2, OVER, CRITICAL],
      [G1, G2, G3, OVER],
    ]) {
      const t = scenario({ phase: 'ride', me: { V: G1, ride: [G2], hand } });
      const { discard } = answerTo(t, 'ride', level);
      if (level !== 'easy') expect(t.ids([discard!])).not.toEqual([OVER]);
    }
  });

  test('fills an empty front row with attackers, and leaves sentinels in hand', () => {
    const t = scenario({ me: { hand: [G3, G3, G1, PERFECT_GUARD, CRITICAL] }, opp: { hand: 3 } });
    for (let i = 0; i < 20 && t.asking.kind !== 'battle'; i++) t.answer(decide(t.match, 0, level));
    expect([t.me.at('FL'), t.me.at('FR')]).toEqual([G3, G3]);
    expect(['FL', 'FR', 'BL', 'BC', 'BR'].map((c) => t.me.at(c as 'FL'))).not.toContain(PERFECT_GUARD);
  });
});

test.each(['normal', 'hard'] as const)('on %s, it keeps its cards while damage is low', (level) => {
  const t = scenario({
    active: 'opp',
    phase: 'battle',
    opp: { FL: G3, BL: G1 },
    me: { damage: 0, hand: [G1, G1, G2] },
  });
  t.attack('FL', 'V', true);
  expect(answerTo(t, 'guard', level).do).toBe('done');
});

describe('cards that are easily misread', () => {
  test('an order that may be called is left alone, as it would only go to the drop zone', () => {
    const [ZORGA, ORDER] = ['D-BT01/009', 'D-PR/904'];
    const t = scenario({ me: { V: ZORGA, drop: [ORDER, G1], damage: 1 } });
    t.act('V');
    for (const level of LEVELS) {
      const [picked] = answerTo(t, 'cards', level).cards;
      expect(t.match.game.def(picked!).id).toBe(G1);
    }
  });

  test('resting a card in the order zone is free, so a scouted hero comes to guard', () => {
    const [CROZARD, BASE, HERO] = ['DZ-BT08/007', 'D-SS12/068', 'DZ-BT11/028'];
    const t = scenario({ me: { V: CROZARD, hand: [BASE], soul: 1, damage: 2, deck: [HERO] } });
    t.play(BASE).pick().pick(HERO).endTurn().until('battle').attack('V', 'V');
    for (const level of LEVELS) expect(answerTo(t, 'option', level).picks).toEqual([0]);
  });

  test('a card from hand is only ridden when it is a persona ride or a better vanguard', () => {
    const [MAELSTROM, GLORY_MAELSTROM] = ['D-BT08/009', 'DZ-BT06/018'];
    const rides = (V: string, hand: string[], level: (typeof LEVELS)[number]): string | null => {
      const t = scenario({ phase: 'ride', me: { V, hand } });
      if (t.asking.kind !== 'ride') return null;
      const { uid } = answerTo(t, 'ride', level);
      return uid === null ? null : t.match.game.def(uid).id;
    };
    for (const level of LEVELS) {
      expect(rides('BLANK/0', [CRITICAL, 'BLANK/0'], level)).toBeNull();
      expect(rides(G1, [G1, PERFECT_GUARD], level)).toBeNull();
      expect(rides(MAELSTROM, [G3, G1], level)).toBeNull();
      expect(rides(MAELSTROM, [G3, MAELSTROM], level)).toBe(MAELSTROM);
    }
    expect(rides(MAELSTROM, [G3, GLORY_MAELSTROM], 'normal')).toBe(GLORY_MAELSTROM);
  });

  test('a vanguard made to be ridden by an ability is not ridden without it', () => {
    const [BRAVERN, BANG_BRAVERN, BIG_BRAVERN] = ['DZ-BT11/EX02', 'DZ-BT11/EX09', 'DZ-BT11/EX01'];
    const t = scenario({ phase: 'ride', me: { V: BRAVERN, hand: [BANG_BRAVERN, BIG_BRAVERN] } });
    for (const level of LEVELS) expect(answerTo(t, 'ride', level).uid).toBeNull();
  });

  test('a vanguard that rises by itself is left alone, and takes its cards in the order of their grades', () => {
    const [DRAGON, KIRYU] = ['DZ-BT16/EX37', 'DZ-BT16/EX01'];
    const [YUMI, THE_GIRL, REINA] = ['DZ-BT16/EX25', 'DZ-BT16/EX15', 'DZ-BT16/EX10'];
    const climb = (ride: string[], fromRide: string[]): Scenario =>
      scenario({ phase: 'ride', me: { V: DRAGON, ride, fromRide, hand: [KIRYU, G1], deck: [G1, KIRYU] } });
    const t = climb([REINA, THE_GIRL, YUMI], []);
    for (const level of LEVELS) expect(answerTo(t, 'ride', level).uid).toBeNull();
    t.answer({ kind: 'ride', uid: null });
    expect(t.ids(habitOf(t, 'cards').cards)).toEqual([YUMI]);

    // The one from the deck is taken, and the one in hand is left for a persona ride.
    const last = climb([REINA], [YUMI, THE_GIRL]).answer({ kind: 'ride', uid: null }).pick(REINA);
    expect(last.expect('option').options).toEqual(['Your hand', 'Your deck']);
    expect(habitOf(last, 'option').picks).toEqual([1]);
  });

  test('several cards that may come from hand and from the deck are looked for in both', () => {
    const [STARTER, FLAT, PUNCHES] = ['D-BT13/EX10', 'D-BT13/EX08', 'D-BT13/EX11'];
    const me: SideSetup = { V: STARTER, ride: [FLAT], hand: [PUNCHES, G1], deck: [PUNCHES, G2] };
    const t = scenario({ phase: 'ride', me }).ride(FLAT, G1);
    expect(t.expect('option').options).toEqual(['Your hand', 'Your hand and deck']);
    expect(habitOf(t, 'option').picks).toEqual([1]);
  });

  test('a card in hand stays there if the drop zone has the same one', () => {
    const [SNOW, PURELIGHT, UPGRADER] = ['D-SD05/001', 'D-BT04/007', 'DZ-SS01/Re15'];
    const copies = { hand: [PURELIGHT], drop: [PURELIGHT], deck: [PURELIGHT] };
    const t = scenario({ me: { V: SNOW, FL: UPGRADER, ...copies } }).act('FL');
    expect(t.expect('option').options).toEqual(['Your hand', 'Your drop', 'Your deck']);
    expect(habitOf(t, 'option').picks).toEqual([1]);
  });

  test('Music is kept for a vanguard with which several can be played in a turn', () => {
    const [KASUMI, HEART, LAYER, ADDICT] = ['DZ-TBP01/001', 'DZ-TBP01/045', 'DZ-TBP01/031', 'DZ-TBP01/063'];
    const discarded = (vanguard: string, music: string): string[] => {
      const t = scenario({ phase: 'ride', me: { V: G2, ride: [vanguard], hand: [music, G1] } });
      return t.ids([habitOf(t, 'ride').discard!]);
    };
    expect(discarded(KASUMI, HEART)).toEqual([HEART]);
    expect(discarded(LAYER, ADDICT)).toEqual([G1]);
  });

  test('a unit is called to the circle on which its ability works, and stays there', () => {
    const [KIRYU, MINE, KANDA] = ['DZ-BT16/EX01', 'DZ-BT16/EX07', 'DZ-BT16/EX33'];
    const t = scenario({ me: { V: KIRYU, hand: [MINE, KANDA] } });
    expect(habitOf(t, 'main')).toMatchObject({ do: 'call', circle: 'FL' });
    // Kanda can attack from behind Mine, and has more power than he has in front of him.
    t.call(MINE, 'FL').call(KANDA, 'BL');
    expect(habitOf(t, 'main').do).not.toBe('move');
  });

  test('a scout is somebody the vanguard can hand over to', () => {
    const [ELKYS, CROZARD, DIANOS, BASE] = ['DZ-BT11/053', 'DZ-BT08/007', 'D-BT06/007', 'D-SS12/068'];
    const HEROES = ['DZ-BT11/028', 'DZ-BT05/087', 'DZ-BT08/027'];
    const deck = [CROZARD, ...HEROES, DIANOS, ...HEROES];
    const t = scenario({ me: { V: ELKYS, ride: [CROZARD], order: [BASE], hand: 1, deck } });
    t.act('V');
    for (const level of LEVELS) {
      const picked = answerTo(t, 'cards', level).cards.map((u) => t.match.game.def(u).id);
      expect(picked).toContain(DIANOS);
    }
  });

  describe('Training', () => {
    const [EQUIPMENT, ICHIGO, ICHIGO_KIWAME] = ['D-TB04/035', 'D-TB01/012', 'D-TB04/008'];

    test('is for a card with a Kiwame form in the deck, without which the vanguard can still climb', () => {
      const [STARTER, HORIKAWA, KOUSETSU] = ['D-TB01/054', 'D-TB01/020', 'D-TB01/018'];
      const ride = [STARTER, HORIKAWA, KOUSETSU, ICHIGO, EQUIPMENT];
      const deck: DeckList = {
        name: '',
        nation: 'touken-ranbu',
        ride,
        main: { [ICHIGO_KIWAME]: 4, [KOUSETSU]: 46 },
      };
      for (const level of LEVELS) {
        const match = Match.create({ seed: level, first: 0, decks: [deck, deck] }, cardDb);
        for (const side of [0, 1] as const) match.answer(side, { kind: 'mulligan', cards: [] });
        const { cards } = decide(match, 0, level) as AnswerOf<'cards'>;
        expect(cards.map((uid) => match.game.def(uid).id)).toEqual([ICHIGO]);
      }
    });

    test('ends with the ride of that form as soon as the ride deck is empty', () => {
      const me = { V: G2, order: [EQUIPMENT], training: [ICHIGO], hand: 0, deck: [ICHIGO_KIWAME] };
      for (const level of LEVELS) expect(answerTo(scenario({ me }), 'main', level).do).toBe('act');
    });
  });

  test('an ability is not paid for when it has nothing to work on', () => {
    const [GREEDON, AKUENN] = ['D-BT03/003', 'DZ-BT05/025'];
    const isUsed = (opp: Setup['opp']): boolean => {
      const t = scenario({ me: { V: GREEDON, soul: [AKUENN, G1], hand: 0 }, opp });
      for (let i = 0; i < 20 && t.asking.kind !== 'battle'; i++) t.answer(decide(t.match, 0, 'normal'));
      return !t.me.zone('soul').includes(AKUENN);
    };
    expect(isUsed({ FL: G3 })).toBe(true);
    expect(isUsed({})).toBe(false);
  });

  test('nor is one that could be used all the same', () => {
    // She retires herself for an order in the drop zone, and there is none.
    const t = scenario({ me: { V: G3, FL: 'DZ-BT10/108', hand: 0 } });
    expect(t.canAct('FL')).toBe(true);
    for (const level of LEVELS) expect(answerTo(t, 'main', level).do).not.toBe('act');
  });

  test('a trigger goes where it reaches two units', () => {
    const PASSING = card([cont('RC', (c) => c.flag(c.self, 'passesTriggers'))], { power: 8000 });
    const SHARING = card([cont('RC', (c) => c.flag(c.self, 'sharesTriggers'))], { power: 13_000 });
    const gift = (me: Setup['me']) => {
      const t = scenario({ me: { deck: [CRITICAL, G1], ...me } })
        .battle()
        .attack('V', 'V')
        .noGuard();
      const { power, critical } = habitOf(t, 'trigger');
      return t.ids([power, critical!]);
    };
    // The attack hits anyway, so the [Critical] is for the vanguard, and the [Power] for the next attacker.
    expect(gift({ FL: G3, FR: PASSING })).toEqual([G3, PASSING]);
    expect(gift({ FL: G2, FR: SHARING })).toEqual([G3, G3]);
  });

  test('two perfect guards stop two attacks', () => {
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      opp: { V: G3, FL: G3 },
      me: { damage: 4, hand: [PERFECT_GUARD, PERFECT_GUARD, G3, G3] },
    });
    t.match.game.modify({ on: [t.opp.uid('V'), t.opp.uid('FL')], give: { critical: 1 } }, 'turn', 1);
    t.attack('V', 'V');
    const options = guardOptions(t.match.game, t.expect('guard'));
    expect(options.map((o) => o.answer)).not.toContainEqual({ kind: 'guard', do: 'done' });
    // With one of them left for the second attack, the match is far from lost.
    expect(Math.max(...options.map((o) => o.value))).toBeGreaterThan(0.05);
  });

  test('a perfect guard that costs a card is no help as the last one in hand', () => {
    const guardsWith = (hand: string[], { boosted = true, atLeast = 1 } = {}): string[] => {
      const me = { damage: 5, hand, FL: G2 };
      const t = scenario({ active: 'opp', phase: 'battle', opp: { V: G3, BC: G1 }, me });
      t.match.game.modify({ on: [], side: 0, rule: { guardAtLeast: atLeast } }, 'turn', 1);
      t.attack('V', 'V', boosted);
      const answer = habitOf(t, 'guard');
      return 'cards' in answer ? t.ids(answer.cards).sort() : [];
    };
    // The unit in front stops the vanguard alone, but not with a booster behind it.
    expect(guardsWith([ESCORT], { boosted: false })).toEqual([G2]);
    expect(guardsWith([ESCORT])).toEqual([]);
    expect(guardsWith([ESCORT, G3])).toEqual([ESCORT]);
    // Most of them ask for a card only if there is one to spare.
    expect(guardsWith([PERFECT_GUARD])).toEqual([PERFECT_GUARD]);
    // What has to be called along with it cannot be discarded for it.
    expect(guardsWith([ESCORT, G3], { atLeast: 2 })).toEqual([]);
    expect(guardsWith([ESCORT, G3, G3], { atLeast: 2 })).toEqual([G3, ESCORT]);
  });

  test('a unit that may come along guards as well when the one that intercepts is not enough', () => {
    const [BIG_BRAVERN, DINGO, SHELLEY] = ['DZ-BT11/EX01', 'DZ-BT11/EX10', 'DZ-BT11/EX21'];
    const guardsWith = (attacker: string): string[] => {
      const me = { V: BIG_BRAVERN, FL: DINGO, BL: SHELLEY, damage: 5 };
      const t = scenario({ active: 'opp', phase: 'battle', opp: { V: G3, FL: attacker, BL: G1 }, me });
      const answer = habitOf(t.attack('FL', 'V', true), 'guard');
      return 'cards' in answer ? t.ids(answer.cards).sort() : [];
    };
    // 13,000 is attacked with 16,000, and then with 18,000.
    expect(guardsWith(G1)).toEqual([DINGO]);
    expect(guardsWith(G2)).toEqual([DINGO, SHELLEY]);
  });

  test.each([
    ['Sairei', 'DZ-BT15/023'],
    ['Insetti Omerta', 'DZ-BT15/040'],
    ['Elementaria Sanctitude', 'D-SS08/023'],
    ['its second version', 'DZ-SS01/004'],
  ])('an order saves the match where no guard would: %s', (_, order) => {
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      opp: { V: G3, FL: G2, BL: G1, rested: ['V'] },
      me: { V: G3, damage: 5, energy: 5, hand: [order, G3] },
    });
    t.attack('FL', 'V', true);
    while (t.match.game.s.battle && t.match.winner === null) {
      const { side } = t.match.decisions[0]!;
      t.answer(think(t.match, side, 'habit'));
    }
    expect(t.match.winner).toBeNull();
  });

  test('a guard is meant to hold against triggers as strong as the attacker makes them', () => {
    const AQUAMARINE = 'D-BT10/011';
    const t = scenario({
      active: 'opp',
      phase: 'ride',
      opp: { V: AQUAMARINE, hand: [AQUAMARINE] },
      me: { hand: Array<string>(6).fill(CRITICAL) },
    });
    // After the persona ride she attacks with 23,000 and checks three times, for 20,000 with every trigger.
    t.ride(AQUAMARINE).battle().attack('V', 'V');
    const sizes = guardOptions(t.match.game, t.expect('guard')).map(({ answer }) =>
      'cards' in answer ? answer.cards.length : 0,
    );
    expect(sizes).toEqual([0, 1, 3, 4, 5]);
  });

  test('Products are put into play, and the best of them is used', () => {
    const [WELSTRA, FREISCHUTZ, EURYANTHE] = ['DZ-BT01/007', 'D-BT07/073', 'DZ-BT01/062'];
    const t = scenario({
      me: {
        V: WELSTRA,
        hand: [FREISCHUTZ, G1, EURYANTHE],
        damage: 1,
        order: [FREISCHUTZ, EURYANTHE],
        energy: 2,
      },
    });
    t.act('V');
    const { cards } = habitOf(t, 'cards');
    expect(t.ids(cards).sort()).toEqual([FREISCHUTZ, EURYANTHE].sort());
    t.answer({ kind: 'cards', cards: [] }).battle().attack('V', 'V').yes();
    expect(t.ids(habitOf(t, 'cards').cards)).toEqual([EURYANTHE]);
  });

  test('a vanguard is armed, but not with the same once more', () => {
    const [LU_BU, RANDGRIZ] = ['D-TB02/004', 'D-TB02/017'];
    for (const level of ['normal', 'hard'] as const) {
      const does = (arms: string[]): string =>
        answerTo(scenario({ me: { V: LU_BU, arms, hand: [RANDGRIZ] } }), 'main', level).do;
      expect([does([]), does([RANDGRIZ]) === 'order']).toEqual(['order', false]);
    }
  });

  test('an Attack is left to the unit that it suits best', () => {
    const [TARANDUS, ELEPHANT] = ['D-BT13/EX01', 'D-BT13/EX04'];
    const [PUNCHES, CLUTCH_HOLD, MACHINE] = ['D-BT13/EX11', 'D-BT13/EX15', 'D-BT13/EX20'];
    const t = scenario({
      me: { V: TARANDUS, FL: ELEPHANT, order: [PUNCHES, CLUTCH_HOLD], crest: [MACHINE] },
      phase: 'battle',
    });
    const used = (attacker: 'FL' | 'V'): string[] => {
      t.attack(attacker, 'V').yes();
      const { cards } = habitOf(t, 'cards');
      t.answer({ kind: 'cards', cards }).until('battle');
      return t.ids(cards);
    };
    expect(used('FL')).toEqual([CLUTCH_HOLD]);
  });

  test('a Grimoire that stands up a unit is of no use as long as none is rested', () => {
    const [FRIEREN, STATUES, SHAVED_ICE] = ['DZ-BT13/EX02', 'DZ-BT13/EX29', 'DZ-BT13/EX27'];
    const opened = (rested: ('V' | 'FL')[]): string[] => {
      const me = { V: FRIEREN, FL: G2, rested, order: [STATUES, SHAVED_ICE], energy: 1 };
      const t = scenario({ me }).act('V');
      return t.ids(habitOf(t, 'cards').cards);
    };
    expect([opened([]), opened(['FL'])]).toEqual([[SHAVED_ICE], [STATUES]]);
  });

  test('memory is for names that are not in it yet', () => {
    const [CREST, ICHIKA, YOTSUBA] = ['DZ-BT02/EX31', 'DZ-BT02/EX01', 'DZ-BT02/EX07'];
    const [INFATUATION, STEALTH] = ['DZ-BT02/EX02', 'DZ-BT02/EX13'];
    const me = { crest: [CREST], order: [INFATUATION], soul: 1, deck: [INFATUATION, STEALTH, G1] };
    const t = scenario({ me: { ...me, V: ICHIKA } }).act(CREST);
    expect(t.ids(habitOf(t, 'cards').cards)).toEqual([STEALTH]);
    // Only Yotsuba makes something of a name that is there twice.
    const gain = (V: string): number => {
      const [once, twice] = [1, 2].map((n) => {
        const order = Array<string>(n).fill(STEALTH);
        return balance(scenario({ me: { ...me, V, order } }).match.game, 0);
      });
      return twice! - once!;
    };
    expect(gain(ICHIKA)).toBe(0);
    expect(gain(YOTSUBA)).toBeGreaterThan(0);
  });

  test('a second cost is paid for what comes after standing up', () => {
    const [DAIYUSHA, GOYUSHA] = ['DZ-BT03/011', 'DZ-BT03/110'];
    const t = scenario({ me: { V: DAIYUSHA, soul: [GOYUSHA], hand: 1 }, phase: 'battle' });
    t.match.game.emit({ type: 'personaRode', uid: t.me.uid('V'), side: 0, power: 10_000 });
    t.attack('V', 'V').noGuard().until('option');
    expect(habitOf(t, 'option').picks).toEqual([0]);
    t.yes().until('option');
    expect(t.me.rested('V')).toBe(false);
    expect(habitOf(t, 'option').picks).toEqual([0]);
  });

  test('a unit that stands already is stood up all the same if it attacks at once', () => {
    const [FERN, ZOLTRAAK] = ['DZ-BT13/EX01', 'DZ-BT13/EX28'];
    const t = scenario({ me: { V: FERN, hand: [ZOLTRAAK], energy: 1, damage: 1 } }).play(ZOLTRAAK);
    expect(habitOf(t, 'option').picks).toEqual([0]);
  });

  test('of two ways to pay, the cheaper one is taken', () => {
    const [VARGA, YAMIHYOURI] = ['DZ-BT17/001', 'D-PR/1072'];
    const paysWith = (energy: number): string => {
      const t = scenario({ me: { V: VARGA, hand: [YAMIHYOURI], damage: 1, energy } });
      const d = t.call(YAMIHYOURI, 'FL').yes().asking;
      return d.kind === 'option' ? d.options[habitOf(t, 'option').picks[0]!]! : '';
    };
    expect(paysWith(3)).toBe('Energy-Blast 3');
    // With nothing to choose from, nobody is asked.
    expect(paysWith(2)).toBe('');
  });

  test('an attacker that has finished needs no more power', () => {
    const FEATHER = 'D-BT03/047';
    const me = { FL: G3, BL: FEATHER, FR: G2, rested: ['V' as const] };
    const t = scenario({ me, phase: 'battle' });
    t.attack('FL', 'V', true).noGuard().until('option');
    t.yes();
    expect(habitOf(t, 'cards').cards).toEqual([t.me.uid('FR')]);
  });

  test('a trigger goes to the unit behind an attacker if that gets twice as much from it', () => {
    const MONOYOSHI = 'D-TB01/016';
    const given = (BL: string): number => {
      const t = scenario({ me: { V: G3, FL: G2, BL, deck: [CRITICAL] }, phase: 'battle' });
      return habitOf(t.attack('V', 'V').noGuard(), 'trigger').power;
    };
    const { me } = scenario({ me: { V: G3, FL: G2, BL: G1 } });
    expect([given(MONOYOSHI), given(G1)]).toEqual([me.uid('BL'), me.uid('FL')]);
  });

  test('rear-guards that the vanguard unlocks with its attack go first', () => {
    const [OBLIVIONIS, MORTIS] = ['DZ-BT09/EX15', 'DZ-BT09/EX20'];
    const t = scenario({ me: { V: OBLIVIONIS, FL: MORTIS, FR: MORTIS, BL: G1 }, phase: 'battle' });
    t.attack('FR', 'V').until('battle');
    expect(habitOf(t, 'battle').attacker).toBe(t.me.uid('FL'));
  });
  test('a card is called when the ability draws others for it', () => {
    const ASCELAEL = 'DZ-BT10/011';
    const t = scenario({ me: { hand: [ASCELAEL, G3], damage: 1, soul: 1, FL: G3, FR: G3, BL: G3, BR: G3 } });
    t.call(ASCELAEL, 'BC').yes().until('cards');
    expect(t.ids(habitOf(t, 'cards').cards)).toEqual([G3]);
  });

  test('a card that would go to the drop zone instead of being called stays in hand', () => {
    const [SAKIKO, HARUHIKAGE] = ['DZ-BT01/EX19', 'DZ-BT01/EX39'];
    const t = scenario({ me: { hand: [SAKIKO] } });
    expect(habitOf(t, 'main')).toEqual({ kind: 'main', do: 'end' });
    // What may bring it out does so.
    const sung = scenario({ me: { FL: G2, hand: [SAKIKO, HARUHIKAGE] } });
    sung.play(HARUHIKAGE).choose('hand');
    expect(sung.ids(habitOf(sung, 'cards').cards)).toEqual([SAKIKO]);
  });

  test('a card from the deck or the drop zone is no loss, and one from the field can be worth it', () => {
    const [PHILANDER, PATH_OF_CHAIN, SERIUS, NEBULA] = [
      'D-BT13/015',
      'D-BT11/FR03',
      'DZ-BT09/012',
      'DZ-BT09/032',
    ];
    const deck = [CRITICAL, G1, CRITICAL, CRITICAL, CRITICAL, CRITICAL];
    const discarding = scenario({ me: { hand: [PHILANDER], deck } }).call(PHILANDER, 'FL');
    expect(discarding.ids(habitOf(discarding, 'cards').cards)).toEqual([G1]);
    const filling = scenario({ me: { hand: [PATH_OF_CHAIN], drop: [PATH_OF_CHAIN] } }).call(
      PATH_OF_CHAIN,
      'FL',
    );
    expect(habitOf(filling, 'cards').cards).toHaveLength(1);
    const trading = scenario({ me: { V: SERIUS, BC: G1, drop: [NEBULA, NEBULA], deck: [NEBULA] } }).act('V');
    expect(habitOf(trading, 'cards').cards).toEqual([trading.me.uid('BC')]);
  });

  test('Music is no loss once it has done its work, and one that is still waiting to do it is', () => {
    // What Daylight does, it does at once. HekitenBansou waits for the vanguard to attack.
    const [DAYLIGHT, HEKITEN_BANSOU] = ['DZ-BT01/EX36', 'DZ-BT01/EX40'];
    const calling = (music: Setup['me']): number => {
      const t = scenario({ me: { hand: [G1], ...music } });
      return new Formation(t.match.game, 0).call(t.expect('main').call[0]!, 'BC');
    };
    expect(calling({ BC: DAYLIGHT })).toBeCloseTo(calling({}), 1);
    expect(calling({ BC: HEKITEN_BANSOU })).toBeLessThan(calling({}) - 0.5);
  });

  test('a unit goes to the circle on which its ability works', () => {
    const [YUKINA, AKO, RINKO, TOMORI, ANON] = [16, 19, 20, 36, 37].map((n) => `DZ-TBP01/0${n}`);
    const placeOf = (unit = '', me: Setup['me'] = {}): string => {
      const t = scenario({ me: { hand: [unit], damage: 2, energy: 6, ...me } });
      return new Formation(t.match.game, 0).best(t.expect('main').call[0]!).circle;
    };
    const roselia = { V: YUKINA, FL: G3, FR: G3 };
    expect([placeOf(AKO, roselia), placeOf(RINKO, roselia)]).toEqual(['BR', 'BL']);
    expect(placeOf(ANON, { V: TOMORI })).toBe('FR');
  });

  test('a vanguard that wants one of each gets somebody who is not there yet', () => {
    const [KASUMI, TAE, RIMI, SAYA, ARISA] = [1, 2, 3, 4, 5].map((n) => `DZ-TBP01/00${n}`);
    const missing = (...band: [string?, string?]): string => {
      const t = scenario({ me: { V: KASUMI, FL: TAE, FR: RIMI, BL: band[0], hand: [SAYA!, ARISA!] } });
      const { game } = t.match;
      const call = new Formation(game, 0).plan(t.expect('main').call);
      return game.def(call!.uid).id;
    };
    expect([missing(SAYA), missing(ARISA)]).toEqual([ARISA, SAYA]);
  });

  test('of several Music cards in a turn, the one that keeps working is played last', () => {
    const [LAYER, CORUSCATE, INVADE_SHOW, FIGHT_ADDICT] = [31, 61, 62, 63].map((n) => `DZ-TBP01/0${n}`);
    const hand = [CORUSCATE!, INVADE_SHOW!, FIGHT_ADDICT!];
    const t = scenario({ me: { V: LAYER, FL: G2, hand }, opp: { V: G3 } });
    const played: number[] = [];
    for (let i = 0; i < 20; i++) {
      const answer = think(t.match, 0, 'habit');
      if (answer.kind === 'main' && answer.do !== 'order') break;
      if (answer.kind === 'main') played.push(answer.uid);
      t.answer(answer);
    }
    expect(t.ids(played)).toEqual([INVADE_SHOW, FIGHT_ADDICT, CORUSCATE]);
    // On the way LAYER binds the Music that has to go.
    expect(t.me.zone('bind').toSorted()).toEqual([INVADE_SHOW, FIGHT_ADDICT]);
  });

  test('a shield that a card would only have later is not counted on', () => {
    const [CROZARD, TEICHOS, BASE] = ['DZ-BT08/007', 'DZ-BT05/028', 'D-SS12/068'];
    const guardsWith = (bases: number): boolean => {
      const t = scenario({
        active: 'opp',
        phase: 'battle',
        opp: { FL: G3 },
        me: { V: CROZARD, damage: 5, hand: [TEICHOS], order: Array<string>(bases).fill(BASE) },
      });
      t.attack('FL', 'V');
      return habitOf(t, 'guard').do === 'guard';
    };
    expect(guardsWith(0)).toBe(false);
    expect(guardsWith(3)).toBe(true);
  });

  test('a unit does not boost while its power is below zero', () => {
    const t = scenario({ me: { FL: G3, BL: G1 }, phase: 'battle' });
    const boosts = (): boolean => {
      const d = t.expect('battle');
      const attackers = d.attackers.filter((a) => a.uid === t.me.uid('FL'));
      const answer = battle(t.match.game, { ...d, attackers });
      return answer.kind === 'battle' && answer.boost === true;
    };
    expect(boosts()).toBe(true);
    t.match.game.modify({ on: [t.me.uid('BL')], give: { power: -10_000 } }, 'turn', 0);
    expect(boosts()).toBe(false);
  });

  test('a spirit is called for the vanguard that puts one into the soul, unless one is there', () => {
    const [REN, BASON] = ['D-TB03/006', 'D-TB03/026'];
    const called = (V: string, BL = G1): string | null => {
      const t = scenario({ me: { V, FL: G2, FR: G2, BL, BR: G1, hand: [G1, BASON] } });
      const answer = habitOf(t, 'main');
      return answer.do === 'call' ? t.match.game.def(answer.uid).id : null;
    };
    expect([called(REN), called(REN, BASON), called(G3)]).toEqual([BASON, null, null]);
  });

  test('a unit that gets its critical as it attacks belongs in the front row', () => {
    const [HAO, SPIRIT_OF_FIRE] = ['D-TB03/018', 'D-TB03/046'];
    const t = scenario({ me: { V: HAO, FL: G2, BL: G1, BC: G1, BR: G1, hand: [G3, SPIRIT_OF_FIRE] } });
    const uid = t.expect('main').call.find((u) => t.match.game.def(u).id === SPIRIT_OF_FIRE);
    expect(habitOf(t, 'main')).toMatchObject({ do: 'call', uid, circle: 'FR' });
  });

  describe('Explosive Growth', () => {
    const [NEWBORN, BABY, ENERGETIC] = ['DZ-SS05/017', 'DZ-SS05/091', 'DZ-SS05/019'];

    test('costs neither the unit nor the card, which is why it comes before any other call', () => {
      for (const level of ['normal', 'hard'] as const) {
        const t = scenario({ me: { V: NEWBORN, FL: BABY, hand: [ENERGETIC] } });
        for (let i = 0; i < 20 && t.asking.kind !== 'battle'; i++) t.answer(decide(t.match, 0, level));
        expect([t.me.at('FL'), t.me.states('FL')]).toEqual([ENERGETIC, ['Explosive Growth']]);
      }
    });

    test('is for units that attack, so a unit to grow from is called to the front row first', () => {
      const t = scenario({ me: { V: NEWBORN, BL: BABY, hand: [ENERGETIC, BABY] } });
      for (let i = 0; i < 20 && t.asking.kind !== 'battle'; i++) t.answer(think(t.match, 0, 'habit'));
      const [front] = (['FL', 'FR'] as const).filter((circle) => t.me.at(circle));
      expect([t.me.at(front!), t.me.states(front!)]).toEqual([ENERGETIC, ['Explosive Growth']]);
      expect(t.me.at('BL')).toBe(BABY);
    });

    test('goes on with the unit that the vanguard stands up', () => {
      const stoodWith = (hand: string[]): number[] => {
        const me = { V: NEWBORN, FL: BABY, FR: G3, hand, damage: 1, rested: ['FL' as const, 'FR' as const] };
        const t = scenario({ me, phase: 'battle' }).attack('V', 'V').yes();
        return habitOf(t, 'cards').cards.map((u) => (u === t.me.uid('FL') ? 0 : 3));
      };
      expect([stoodWith([ENERGETIC]), stoodWith([G1])]).toEqual([[0], [3]]);
    });
  });

  test('a unit that takes another one along to the guardian circle guards with both shields', () => {
    const [UPPER_BODY, LOWER_BODY] = ['DZ-SS05/016', 'DZ-SS05/076'];
    const guardsWith = (behind: string): string => {
      const me = { V: G3, damage: 5, hand: 0, FL: UPPER_BODY, BL: behind };
      const t = scenario({ active: 'opp', phase: 'battle', opp: { FL: G3, BL: G1 }, me });
      return habitOf(t.attack('FL', 'V', true), 'guard').do;
    };
    expect([guardsWith(LOWER_BODY), guardsWith(G1)]).toEqual(['guard', 'done']);
  });

  test('attacks are expected of all units that may attack, and of no others', () => {
    const [CHRONO, IN_3_MINUTES] = ['DZ-SS05/005', 'DZ-SS05/039'];
    const [TWENTY_YEN, UFO] = ['DZ-SS05/030', 'DZ-SS05/029'];
    const attackers = (t: Scenario): number[] => threats(t.match.game, 0).map(({ uid }) => uid);
    const late = scenario({
      me: { V: CHRONO, hand: [G1], drop: [IN_3_MINUTES], damage: 4 },
      phase: 'battle',
    });
    late.attack('V', 'V').yes().pick(G1).choose('drop').pick(IN_3_MINUTES);
    expect(attackers(late)).toEqual([late.me.uid('BC')]);
    const early = scenario({ turn: 1, me: { V: TWENTY_YEN, FL: G1, hand: [UFO] }, opp: { V: 'BLANK/0' } });
    expect(attackers(early)).toEqual([]);
    expect(attackers(early.act('V'))).toEqual([early.me.uid('V')]);
  });

  /** The same match with only so many cards left in the deck. */
  const withDeck = ({ match: { game } }: Scenario, cards: number): Match => {
    game.move(game.s.players[0].deck.slice(cards), 'removed');
    return Match.resume({ state: cloneState(game.s), since: [] }, game.db);
  };

  test('nobody draws the last cards of the deck without need', () => {
    const ENERGY_GENERATOR = 'DZ-TD01/005';
    const t = scenario({ me: { energy: 10, hand: 0 } });
    const draws = (match: Match): boolean => {
      const answer = decide(match, 0, 'normal');
      return (
        answer.kind === 'main' && answer.do === 'act' && match.game.def(answer.uid).id === ENERGY_GENERATOR
      );
    };
    expect(draws(t.match)).toBe(true);
    expect(draws(withDeck(t, 4))).toBe(false);
  });

  test('nobody discards the last cards of the deck without need', () => {
    const t = scenario({ me: { V: 'DZ-TB03/009', damage: 1, hand: 0 } });
    expect(habitOf(t, 'main').do).toBe('act');
    expect(think(withDeck(t, 6), 0, 'habit')).toEqual({ kind: 'main', do: 'end' });
  });
});

describe('of the [Skills] of a persona', () => {
  /** What the unit in front uses when it attacks, which has 10000 power and gets 5000 from its persona. */
  const used = (persona: string, me: SideSetup, opp: SideSetup = {}): string | null => {
    const unit = { FL: G2, ...personas('FL', persona), ...me };
    const t = scenario({ me: unit, opp, phase: 'battle' }).attack('FL', 'V');
    const [pick] = habitOf(t, 'option').picks;
    return pick === undefined ? null : t.expect('option').options[pick]!.split(' - ')[0]!;
  };

  test('the one is used that adds most to the attack', () => {
    expect(used('Hermes', { energy: 2 }, { damage: 4 })).toBe('Agilao');
    expect(used('Palladion', { soul: [G1] }, { damage: 4 })).toBe('Cruel Attack');
    expect(used('Penthesilea', { energy: 2 }, { FR: G2 })).toBe('Bufula');
  });

  test('none is used that comes to less than what it takes', () => {
    // Without energy only Assault Dive is left, which costs the unit. That is worth it if the attack wins the match.
    expect(used('Hermes', { energy: 0 }, { damage: 4 })).toBeNull();
    expect(used('Hermes', { FL: 'BLANK/0', energy: 0 }, { damage: 5, hand: 0 })).toBe('Assault Dive');
    // The attack falls short all the same.
    expect(used('Orpheus (Male)', { FL: 'BLANK/0', energy: 1 }, { V: 'DZ-BT16/010' })).toBeNull();
  });

  test.each(['normal', 'hard'] as const)('on %s, the one is used that decides the match', (level) => {
    const t = scenario({
      phase: 'battle',
      me: { FL: 'BLANK/0', energy: 2, rested: ['V'], ...personas('FL', 'Hermes') },
      opp: { damage: 5, hand: 0 },
    }).attack('FL', 'V');
    t.answer(answerTo(t, 'option', level)).until('main', 'ride');
    expect(t.match.winner).toBe(0);
  });

  test('a protagonist with two Arcana gets the marker that it counts', () => {
    const t = scenario({ phase: 'ride', me: { V: P3, hand: [P3], order: [token('SEES')] } }).ride(P3);
    expect(t.expect('option').options[habitOf(t, 'option').picks[0]!]).toBe('Judgement');
  });
});

test('spending something for nothing never looks like progress', () => {
  for (const active of ['me', 'opp'] as const) {
    const worth = (me: Setup['me']): number => balance(scenario({ active, me }).match.game, 0);
    expect(worth({ energy: 5 })).toBeGreaterThan(worth({ energy: 0 }));
    expect(worth({ damage: 3 })).toBeGreaterThan(worth({ damage: 1, spent: 2 }));
  }
});

describe('on easy, the computer', () => {
  /** What it does in many slightly different situations, as its slips depend on them. */
  const often = (setup: (soul: number) => Setup): Answer[] =>
    Array.from({ length: 40 }, (_, i) => think(scenario(setup(i)).match, 0, 'beginner'));

  test('does not attack in vain with a rear-guard', () => {
    const answers = often((soul) => ({ phase: 'battle', me: { FL: G1, soul, rested: ['V'] } }));
    for (const answer of answers) expect(answer).toEqual({ kind: 'battle', attacker: null });
  });

  test('plays some turns well and others not, in every match differently', () => {
    // Drawing a card for energy is overlooked by somebody who only does the obvious.
    const draws = often((soul) => ({ me: { energy: 10, soul } })).filter(
      (a) => a.kind === 'main' && a.do === 'act',
    );
    expect(draws.length).toBeGreaterThan(2);
    expect(draws.length).toBeLessThan(20);
  });
});
