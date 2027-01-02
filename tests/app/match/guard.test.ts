import { describe, expect, test } from 'vitest';
import { Board } from '#app/match/core/board.ts';
import {
  consequence,
  type GuardDecision,
  type GuardSum,
  guardSum,
  isBearable,
  isSettled,
  odds,
  scaleFor,
  shieldNeeded,
  standing,
  suggestGuards,
} from '#app/match/core/guard.ts';
import { automatic } from '#app/match/modes/automatic.ts';
import { guard } from '#app/match/modes/battle.ts';
import { NOTHING, type Q } from '#app/match/modes/types.ts';
import type { Match } from '#engine';
import type { PlayerInfo } from '#match/protocol.ts';
import { type Scenario, type Setup, type SideSetup, scenario } from '../../support/scenario.ts';

const PLAYERS: [PlayerInfo, PlayerInfo] = [
  { name: 'Lena', nation: 'dragon-empire', deckName: '', cover: '' },
  { name: 'Kai', nation: 'keter-sanctuary', deckName: '', cover: '' },
];
const CRITICAL = 'D-SD01/011'; // 15,000 shield
const DRAW = 'D-SD01/012'; // 5,000 shield
const HALBE = 'D-SS05/Re40'; // grade 1, 5,000 shield
const OVERLORD = 'D-BT02/001'; // grade 3, no shield
const PERFECT = 'D-BT01/031';
const PAID = 'D-SD01/008'; // a perfect guard that costs a card from hand
const AQUAMARINE = 'D-BT10/011'; // after a persona ride, every trigger gives 20,000
const OVER = 'D-BT01/022';
/** Sixteen triggers in fifty cards, as at the start of a match. Anybody could take one of them for an over trigger. */
const DECK = [...Array(34).fill('BLANK/1'), ...Array(16).fill(CRITICAL)];

/** What you are asked while somebody attacks you. */
function asked(t: Scenario): { d: GuardDecision; board: Board; hand: number[] } {
  const board = new Board(t.match.view(0), PLAYERS);
  return { d: t.expect('guard', 'me'), board, hand: board.mine.hand };
}
/** Kai attacks Lena's vanguard, by default with his own: 13,000 with two drive checks. */
function attack(
  me: Setup['me'],
  { from = 'V', boost = false, ...opp }: { from?: 'V' | 'FL'; boost?: boolean } & SideSetup = {},
): Scenario {
  const t = scenario({
    active: 'opp',
    turn: 7,
    phase: 'battle',
    me: { V: 'BLANK/3', ...me },
    opp: { V: 'BLANK/3', BC: 'BLANK/1', FL: 'BLANK/2', BL: 'BLANK/1', deck: DECK, ...opp },
  });
  return t.attack(from, 'V', boost);
}
const attacked = (...how: Parameters<typeof attack>): ReturnType<typeof asked> => asked(attack(...how));

describe('shield needed', () => {
  test('has to lift the defence above the attack, because a tie hits', () => {
    expect(shieldNeeded(13_000, 13_000)).toBe(5000);
    expect(shieldNeeded(18_000, 13_000)).toBe(10_000);
    expect(shieldNeeded(21_000, 13_000)).toBe(10_000);
    expect(shieldNeeded(10_000, 13_000)).toBe(0);
  });
});

describe('the sum', () => {
  test('counts chosen cards and says what one or two triggers would do', () => {
    const { d, board, hand } = attacked({ hand: [CRITICAL, DRAW] });
    expect(guardSum(d, board, [])).toMatchObject({
      attack: 13_000,
      defence: 13_000,
      missing: 5000,
      checks: 2,
    });
    expect(guardSum(d, board, [])).toMatchObject({ brokenBy: 0 });
    const [critical, draw] = hand as [number, number];
    expect(guardSum(d, board, [draw])).toMatchObject({ total: 18_000, missing: 0, brokenBy: 1 });
    expect(guardSum(d, board, [critical])).toMatchObject({ total: 28_000, brokenBy: 2 });
    expect(guardSum(d, board, [critical, draw])).toMatchObject({ total: 33_000, brokenBy: 2 });
  });

  test('knows that a perfect guard stops everything although it has no shield', () => {
    const { d, board, hand } = attacked({ hand: [PERFECT] });
    expect(guardSum(d, board, hand)).toMatchObject({ added: 0, untouchable: true, brokenBy: null });
  });

  test('counts the boost', () => {
    const { d, board } = attacked({ hand: 1 }, { boost: true });
    expect(guardSum(d, board, []).attack).toBe(21_000);
  });
});

describe('an attacker whose triggers give more than usual', () => {
  /** Kai has just persona ridden, attacks with 23,000 and checks three times. */
  const struck = (hand: string[]): ReturnType<typeof attacked> => {
    const t = scenario({
      active: 'opp',
      turn: 7,
      phase: 'ride',
      me: { V: 'BLANK/3', hand },
      opp: { V: AQUAMARINE, hand: [AQUAMARINE], deck: DECK },
    });
    return asked(t.ride(AQUAMARINE).battle().attack('V', 'V'));
  };

  test('breaks a guard that would hold against others', () => {
    const { d, board, hand } = struck([CRITICAL, CRITICAL, CRITICAL]);
    const sum = guardSum(d, board, hand.slice(0, 2));
    expect(sum).toMatchObject({
      attack: 23_000,
      total: 43_000,
      checks: 3,
      triggerPower: 20_000,
      brokenBy: 1,
    });
    // Its marks stand twice as far apart.
    const { at } = scaleFor(sum);
    expect(at(43_000) - at(23_000)).toBeCloseTo(scaleFor(sum).spread);
  });

  test('is only stopped for good by what stops three such triggers', () => {
    const { d, board } = struck(Array(7).fill(CRITICAL));
    const ideas = suggestGuards(d, board);
    expect(ideas.map(({ cards, withstands }) => [cards.length, withstands])).toEqual([
      [1, 0],
      [3, 1],
      [4, 2],
      [5, 3],
    ]);
  });
});

describe('a perfect guard that costs a card from hand', () => {
  test('stops everything as long as such a card is left', () => {
    const { d, board, hand } = attacked({ hand: [PAID, CRITICAL, DRAW], damage: 5 });
    const [paid, critical, draw] = hand as [number, number, number];
    expect(guardSum(d, board, [paid])).toMatchObject({ untouchable: true });
    expect(guardSum(d, board, [paid, critical])).toMatchObject({ untouchable: true });
    expect(guardSum(d, board, [paid, critical, draw])).toMatchObject({ untouchable: false });
    expect(suggestGuards(d, board)[0]!.cards).toEqual([paid]);
  });

  test('is an ordinary card without a shield when it is the last one, and nobody suggests it', () => {
    const { d, board, hand } = attacked({ hand: [PAID], damage: 5 });
    const q = { d, board, draft: { ...NOTHING, cards: hand } };
    expect(suggestGuards(d, board)).toEqual([]);
    expect(guard.marks?.(q).get(hand[0]!)).toEqual({ look: 'chosen', weak: true });
    expect(guard.actions(q)[0]).toMatchObject({ label: 'Guard', note: { text: '+0' }, weak: true });
  });
});

describe('an attack on a vanguard whose power has been set', () => {
  const MAGNUS = 'DZ-BT10/004';
  test('counts no shields, and only a perfect guard is suggested', () => {
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      me: { V: 'BLANK/3', hand: [CRITICAL, PERFECT] },
      opp: { V: MAGNUS, soul: ['BLANK/0', 'BLANK/1', 'BLANK/2', 'BLANK/3'] },
    });
    const d = t.attack('V', 'V').yes().expect('guard', 'me');
    const board = new Board(t.match.view(0), PLAYERS);
    const [critical, perfect] = board.mine.hand as [number, number];
    const missing = Number.POSITIVE_INFINITY;
    expect(guardSum(d, board, [critical])).toMatchObject({ added: 0, total: 0, missing, brokenBy: 0 });
    expect(suggestGuards(d, board).map(({ cards }) => cards)).toEqual([[perfect]]);
    const draft = { ...NOTHING, cards: [critical], aim: 'short' };
    const note = { sign: 'shield', text: 'of no use' };
    expect(guard.actions({ d, board, draft })[0]).toMatchObject({ label: 'Guard anyway?', note });
  });
});

describe('an attack that has to be met with three different grades at once', () => {
  const BERSERK = 'D-BT02/028'; // grade 2, 5,000 shield
  /** Raum boosts Krysrain's attack, and Lena may guard. */
  function attackedByRaum(hand: string[]): Q<'guard'> {
    const t = scenario({
      active: 'opp',
      turn: 7,
      phase: 'battle',
      me: { V: 'BLANK/3', hand },
      opp: { V: 'DZ-BT11/016', BC: 'DZ-BT01/050', FL: 'BLANK/1', FR: 'BLANK/2', energy: 3 },
    });
    const d = t.attack('V', 'V', true).yes().expect('guard', 'me');
    match = t.match;
    return { d, board: new Board(t.match.view(0), PLAYERS), draft: NOTHING };
  }
  let match: Match;
  const chosen = (q: Q<'guard'>, cards: number[]): Q<'guard'> => ({ ...q, draft: { ...NOTHING, cards } });

  test('is not guarded before there are three, and cards of the same grade step back', () => {
    const q = attackedByRaum([CRITICAL, DRAW, HALBE, BERSERK]);
    const [critical, draw, one, two] = q.d.hand as [number, number, number, number];
    const started = chosen(q, [critical]);
    expect(guard.actions(started)[0]).toMatchObject({ off: true, note: { text: '1/3' } });
    expect(guard.marks?.(started).get(draw)).toEqual({ look: 'context', weak: true });
    expect([guard.tap?.(started, draw), guard.goals?.(started, draw)]).toEqual([null, []]);
    expect(guard.tap?.(started, one)).toEqual({ draft: { cards: [critical, one], held: null, aim: null } });
    expect(guard.actions(chosen(q, [critical, one, two]))[0]!.off).toBeFalsy();
  });

  test('is only met with suggestions that the match allows', () => {
    const q = attackedByRaum([CRITICAL, CRITICAL, DRAW, HALBE, HALBE, BERSERK, OVERLORD]);
    const ideas = suggestGuards(q.d, q.board);
    expect(ideas.length).toBeGreaterThan(0);
    for (const { cards } of ideas) {
      expect(new Set(cards.map((uid) => q.board.grade(uid))).size).toBe(cards.length);
      expect(match.whyIllegal(0, { kind: 'guard', do: 'guard', cards })).toBeNull();
    }
  });
});

describe('a unit that may come along with one that intercepts', () => {
  const [BIG_BRAVERN, DINGO, SHELLEY] = ['DZ-BT11/EX01', 'DZ-BT11/EX10', 'DZ-BT11/EX21'];
  /** Kai attacks Lena, whose Dingo can intercept and bring Shelley Rolen. Each of them has 5,000 shield. */
  function attackedBeside(boost = false): Q<'guard'> & { dingo: number; shelley: number } {
    const t = attack({ V: BIG_BRAVERN, FL: DINGO, BL: SHELLEY }, { boost });
    const board = new Board(t.match.view(0), PLAYERS);
    const at = { dingo: t.me.uid('FL'), shelley: t.me.uid('BL') };
    return { d: t.expect('guard', 'me'), board, draft: NOTHING, ...at };
  }
  const chosen = (q: Q<'guard'>, ...cards: number[]): Q<'guard'> => ({ ...q, draft: { ...NOTHING, cards } });

  test('can be chosen once the other one has been, and goes back along with it', () => {
    const q = attackedBeside();
    const { dingo, shelley } = q;
    expect([guard.marks?.(q).has(shelley), guard.tap?.(q, shelley), guard.goals?.(q, shelley)]).toEqual([
      false,
      null,
      [],
    ]);
    const first = chosen(q, dingo);
    expect(guard.marks?.(first).get(shelley)).toEqual({ look: 'ready', sign: 'intercept' });
    expect(guard.tap?.(first, shelley)).toMatchObject({ draft: { cards: [dingo, shelley] } });
    const both = chosen(q, dingo, shelley);
    expect(guard.actions(both)[0]!.say).toBe('Guard with 10,000');
    expect(guard.tap?.(both, shelley)).toMatchObject({ draft: { cards: [dingo] } });
    expect(guard.tap?.(both, dingo)).toMatchObject({ draft: { cards: [] } });
  });

  test('is only suggested where the other one is not enough', () => {
    const suggested = ({ d, board }: Q<'guard'>): number[][] =>
      suggestGuards(d, board).map(({ cards }) => cards);
    const alone = attackedBeside();
    expect(suggested(alone)).toEqual([[alone.dingo]]);
    const boosted = attackedBeside(true);
    expect(suggested(boosted)).toEqual([[boosted.dingo, boosted.shelley]]);
  });
});

describe('not guarding', () => {
  test('costs damage, and the match at the sixth', () => {
    const early = attacked({ hand: 1, damage: 3 });
    expect(consequence(early.board, early.d.targets[0]!.uid)).toMatchObject({
      damage: 1,
      after: 4,
      loses: false,
    });
    const late = attacked({ hand: 1, damage: 5 });
    expect(consequence(late.board, late.d.targets[0]!.uid)).toMatchObject({ after: 6, loses: true });
  });
});

describe('a battle that has lost its attacker or its target', () => {
  test('has nothing to add up, and lights up nobody who has left', () => {
    const { d, board } = attacked({ hand: [CRITICAL] });
    const { battle } = board.view;
    board.view.cards[battle!.attacker]!.zone = 'drop';
    const left: GuardDecision = { ...d, targets: [] };
    expect(guardSum(left, board, [])).toMatchObject({ untouchable: true, brokenBy: null });
    expect(suggestGuards(left, board)).toEqual([]);
    const q = { d: left, board, draft: NOTHING };
    expect(guard.marks!(q).has(battle!.attacker)).toBe(false);
    expect(guard.actions(q)[0]).toMatchObject({ label: 'No guard', warn: false });
  });
});

describe('suggestions', () => {
  const names = (board: Board, cards: number[]): (string | undefined)[] =>
    cards.map((uid) => board.def(uid)?.id).toSorted();

  test('go from just enough to entirely safe', () => {
    const { d, board } = attacked({ hand: [HALBE, DRAW, CRITICAL, CRITICAL, PERFECT] });
    const ideas = suggestGuards(d, board);
    expect(ideas.map((idea) => idea.withstands)).toEqual([0, 1, 2, Number.POSITIVE_INFINITY]);
    expect(ideas[0]!.cards).toHaveLength(1);
    expect(names(board, ideas[1]!.cards)).toEqual([CRITICAL]);
    expect(names(board, ideas.at(-1)!.cards)).toEqual([PERFECT]);
    for (const { cards, withstands } of ideas.slice(0, 3)) {
      const { brokenBy, checks } = guardSum(d, board, cards);
      expect(brokenBy ?? checks + 1).toBeGreaterThan(withstands);
    }
  });

  test('start with the safest when a hit would lose the match', () => {
    const { d, board } = attacked({ hand: [CRITICAL, PERFECT], damage: 5 });
    expect(names(board, suggestGuards(d, board)[0]!.cards)).toEqual([PERFECT]);
  });

  test('leave alone what falls short anyway, and spare a perfect guard where one card is enough', () => {
    const { d, board } = attacked({ hand: [CRITICAL, PERFECT] }, { from: 'FL' });
    expect(suggestGuards(d, board)).toEqual([]);
    const boosted = attacked({ hand: [CRITICAL, PERFECT] }, { from: 'FL', boost: true });
    const ideas = suggestGuards(boosted.d, boosted.board);
    expect(ideas.map((idea) => names(boosted.board, idea.cards))).toEqual([[CRITICAL]]);
  });

  test('never spend a card that adds nothing', () => {
    const { d, board } = attacked({ hand: [OVERLORD, OVERLORD, DRAW] });
    const used = suggestGuards(d, board).flatMap((idea) => names(board, idea.cards));
    expect(used).not.toContain(OVERLORD);
    expect(used).toContain(DRAW);
  });

  test('are empty when the attack cannot be stopped', () => {
    const { d, board } = attacked({ hand: [OVERLORD] });
    expect(suggestGuards(d, board)).toEqual([]);
  });
});

describe('the scale', () => {
  const scale = (attack: number, total: number, checks: number, over = 0) =>
    scaleFor({ attack, total, checks, triggerPower: 10_000, over } as GuardSum);
  test('starts close below the smaller number, but not below nothing', () => {
    expect(scale(128_000, 113_000, 2).at(105_500)).toBe(0);
    expect(scale(128_000, 113_000, 2).at(106_000)).toBeGreaterThan(0);
    expect(scale(13_000, 5000, 2).at(0)).toBe(0);
    expect(scale(13_000, 5000, 2).at(500)).toBeGreaterThan(0);
  });
  test('holds everything the attack can reach, with the marks well apart', () => {
    for (const [attack, total] of [
      [13_000, 13_000],
      [43_000, 13_000],
      [128_000, 113_000],
    ] as const) {
      const { at, spread } = scale(attack, total, 2);
      expect(at(attack + 20_000)).toBeLessThan(1);
      expect(spread).toBeGreaterThan(0.16);
    }
    // Next to a hundred million, ten thousand is nothing.
    expect(scale(100_023_000, 13_000, 2).spread).toBeLessThan(0.01);
  });
  test('leaves its end to an over trigger, as long as there could be one', () => {
    for (const total of [13_000, 63_000]) {
      const { at, spread } = scale(13_000, total, 2, 4);
      expect(at(Math.max(33_000, total))).toBeLessThan(1 - spread);
    }
  });
  test('never lets a defence look higher than the attack while that still hits', () => {
    // From far below an attack of 28,000, five thousand at a time, and from below zero.
    for (const [attack, defence] of [
      [28_000, 8000],
      [13_000, -2000],
    ] as const)
      for (let total = defence; total <= attack + 10_000; total += 5000) {
        const { at } = scale(attack, total, 2);
        expect(at(total) > at(attack), `${total} against ${attack}`).toBe(total > attack);
      }
  });
});

describe('odds', () => {
  test('follow from 16 triggers in 50 cards at first', () => {
    const fresh = { cards: 50, triggers: 16 };
    expect(odds(fresh, 1, 1)).toBe(32);
    expect(odds(fresh, 2, 1)).toBe(54);
    expect(odds(fresh, 2, 2)).toBe(10);
  });

  test('follow what is left of them later on', () => {
    expect(odds({ cards: 10, triggers: 1 }, 2, 1)).toBe(20);
    expect(odds({ cards: 10, triggers: 8 }, 2, 1)).toBe(98);
    expect(odds({ cards: 10, triggers: 8 }, 2, 2)).toBe(62);
  });

  test('are 0 or 100 for nothing but what is certain', () => {
    expect(odds({ cards: 10, triggers: 1 }, 2, 2)).toBe(0);
    expect(odds({ cards: 10, triggers: 9 }, 2, 1)).toBe(100);
    expect(odds({ cards: 49, triggers: 2 }, 2, 2)).toBe(1);
    expect(odds({ cards: 49, triggers: 47 }, 2, 1)).toBe(99);
  });
});

describe('what could still break a guard', () => {
  const settings = { autoPay: false, autoOrder: false, guardHelp: true };
  /** Whether the guard step ends by itself once these cards have been called. */
  const endsWith = (t: Scenario, ...cards: string[]): boolean => {
    const { d, board } = asked(t.guard(...cards));
    return automatic(d, board, settings) !== null;
  };
  /** The same for somebody who plays without guard help. */
  const endsUnaided = (t: Scenario, ...cards: string[]): boolean => {
    const { d, board } = asked(t.guard(...cards));
    return automatic(d, board, { ...settings, guardHelp: false }) !== null;
  };
  const SAFE = [CRITICAL, CRITICAL]; // 43,000 against 13,000 with two checks
  /** More than one trigger can add, but not more than two. */
  const NEARLY = [CRITICAL];

  test('are as many triggers as it takes, or an over trigger', () => {
    const { d, board, hand } = attacked({ hand: SAFE });
    const sum = guardSum(d, board, hand);
    expect(sum).toMatchObject({ brokenBy: null, unseen: { cards: 50, triggers: 16 }, over: 4 });
    expect(isSettled(sum)).toBe(false);
    expect(endsWith(attack({ hand: [...SAFE, DRAW] }), ...SAFE)).toBe(false);
  });

  test('is nothing once the over trigger has been seen, and the guard step ends by itself', () => {
    const seen = { drop: [OVER] };
    expect(endsWith(attack({ hand: [...SAFE, DRAW] }, seen), ...SAFE)).toBe(true);
    expect(endsWith(attack({ hand: [...NEARLY, DRAW] }, seen), ...NEARLY)).toBe(false);
  });

  test('is nothing if there are not as many triggers left', () => {
    const last = { drop: [OVER], deck: ['BLANK/1', CRITICAL] };
    const { d, board, hand } = attacked({ hand: NEARLY }, last);
    expect(guardSum(d, board, [])).toMatchObject({ brokenBy: 0 });
    expect(guardSum(d, board, hand)).toMatchObject({ checks: 2, brokenBy: null, over: 0 });
    expect(endsWith(attack({ hand: [...NEARLY, DRAW] }, last), ...NEARLY)).toBe(true);
  });

  test('is nothing at all behind a perfect guard', () => {
    const { d, board, hand } = attacked({ hand: [PERFECT] });
    expect(guardSum(d, board, hand)).toMatchObject({ brokenBy: null, over: 0 });
    expect(endsWith(attack({ hand: [PERFECT, DRAW] }), PERFECT)).toBe(true);
  });

  test('is nothing if the attacker performs no drive check', () => {
    const boosted = attack({ hand: [DRAW, CRITICAL, HALBE] }, { from: 'FL', boost: true });
    expect(endsWith(boosted, CRITICAL)).toBe(true);
  });

  test('is given away to nobody who plays without guard help', () => {
    const seen = { drop: [OVER] };
    expect(endsUnaided(attack({ hand: [...SAFE, DRAW] }, seen), ...SAFE)).toBe(false);
    const last = { ...seen, deck: ['BLANK/1', CRITICAL] };
    expect(endsUnaided(attack({ hand: [...NEARLY, DRAW] }, last), ...NEARLY)).toBe(false);
    // No trigger has a say in these.
    expect(endsUnaided(attack({ hand: [PERFECT, DRAW] }), PERFECT)).toBe(true);
    const unchecked = attack({ hand: [DRAW, CRITICAL, HALBE] }, { from: 'FL', boost: true });
    expect(endsUnaided(unchecked, CRITICAL)).toBe(true);
  });

  test('matters for every unit that is attacked', () => {
    const t = attack({ FL: 'BLANK/2', hand: [...SAFE, DRAW] }, { drop: [OVER] });
    const { d, board } = asked(t.guard(...SAFE));
    const other = { uid: t.me.uid('FL'), attack: 13_000, defence: 10_000 };
    const withOther = (cannotBeHit: boolean): GuardDecision => ({
      ...d,
      targets: [...d.targets, { ...other, cannotBeHit }],
    });
    expect(automatic(withOther(false), board, settings)).toBeNull();
    expect(automatic(withOther(true), board, settings)).toEqual({ kind: 'guard', do: 'done' });
  });
});

describe('watching an attack', () => {
  test('shows the sum as it stands, without what may still come', () => {
    const { board } = attacked({ hand: [CRITICAL] });
    expect(standing(board)).toMatchObject({ attack: 13_000, defence: 13_000, missing: 5000, checks: 0 });
  });

  test('is nothing when nobody attacks you', () => {
    expect(standing(new Board(scenario().match.view(0), PLAYERS))).toBeNull();
    const t = scenario({ phase: 'battle', turn: 7, me: { V: 'BLANK/3' }, opp: { V: 'BLANK/3', hand: 2 } });
    t.attack('V', 'V', false);
    expect(standing(new Board(t.match.view(0), PLAYERS))).toBeNull();
  });
});

describe('a hit', () => {
  test('can be borne up to half of what loses the match, but only by the vanguard', () => {
    const vanguard = (damage: number): boolean => {
      const { board } = attacked({ hand: [CRITICAL], damage });
      return isBearable(board, board.vanguard(0)!);
    };
    expect([0, 2, 3].map(vanguard)).toEqual([true, true, false]);
  });
});
