import { afterEach, describe, expect, test, vi } from 'vitest';
import { decide, think } from '#ai';
import { battle } from '#ai/habits/battle.ts';
import { guardOptions } from '#ai/habits/guard.ts';
import { LEVELS } from '#ai/level.ts';
import { balance } from '#ai/position.ts';
import { type Answer, type AnswerOf, type DecisionKind, Match } from '#engine';
import { cloneState } from '#engine/state.ts';
import { type Scenario, type Setup, scenario } from '../support/scenario.ts';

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

  test('a card is called when the ability draws others for it', () => {
    const ASCELAEL = 'DZ-BT10/011';
    const t = scenario({ me: { hand: [ASCELAEL, G3], damage: 1, soul: 1, FL: G3, FR: G3, BL: G3, BR: G3 } });
    t.call(ASCELAEL, 'BC').yes().until('cards');
    expect(t.ids(habitOf(t, 'cards').cards)).toEqual([G3]);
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

  test('nobody draws the last cards of the deck without need', () => {
    const ENERGY_GENERATOR = 'DZ-TD01/005';
    const t = scenario({ me: { energy: 10, hand: 0 } });
    const { game } = t.match;
    const draws = (match: Match): boolean => {
      const answer = decide(match, 0, 'normal');
      return answer.kind === 'main' && answer.do === 'act' && game.def(answer.uid).id === ENERGY_GENERATOR;
    };
    expect(draws(t.match)).toBe(true);
    game.move(game.s.players[0].deck.slice(4), 'removed');
    expect(draws(Match.resume({ state: cloneState(game.s), since: [] }, game.db))).toBe(false);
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
