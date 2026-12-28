import { describe, expect, test } from 'vitest';
import { type Style, think } from '#ai';
import { cardDb } from '#cards';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { type DeckList, Match, type Side } from '#engine';
import { nextInt, type RngState, seedRng } from '#engine/rng.ts';
import { cloneState, type GameState, type Modifier } from '#engine/state.ts';
import { G1, G2, G3, scenario } from '../support/scenario.ts';

/** Plays a match to its end; any illegal answer throws. Returns the number of turns. */
function finish(match: Match, style: Style, meanwhile?: () => void): number {
  for (let i = 0; match.winner === null; i++) {
    if (i > 2000) throw new Error(`no winner after ${i} decisions`);
    const { side } = match.decisions[0]!;
    match.answer(side, think(match, side, style));
    meanwhile?.();
  }
  return match.game.s.turn;
}
const play = (decks: [DeckList, DeckList], seed: string, style: Style): number =>
  finish(Match.create({ seed, decks }, cardDb), style);
/** The highest grades that two players with the same deck reach in a match. A card can put a vanguard back again. */
function ridden(deck: DeckList): number[] {
  for (let i = 0; ; i++) {
    const match = Match.create({ seed: `ride ${i}`, decks: [deck, deck] }, cardDb);
    const highest = [0, 0];
    const turns = finish(match, 'habit', () => {
      for (const side of [0, 1] as const)
        highest[side] = Math.max(highest[side]!, match.game.grade(match.game.vanguard(side)));
    });
    // Sometimes a match is over before anybody could have got there.
    if (turns >= 7) return highest;
  }
}

/** A little looking ahead, counted instead of timed so that every machine plays the same matches. */
const brief: Style = { time: Number.POSITIVE_INFINITY, worlds: 1, answers: 3, doubt: 0 };
/** Two decks and the title of their match. */
type Pairing = [title: string, decks: [DeckList, DeckList]];
/** Each deck against the next one, in a different order for every style. */
const pairings = (step: number): Pairing[] =>
  STARTER_DECKS.map((_, i) => STARTER_DECKS[(i * step) % STARTER_DECKS.length]!)
    .map((deck, i, all): [DeckList, DeckList] => [deck, all[(i + 1) % all.length]!])
    .filter((_, i) => i % 2 === 0)
    .map((decks) => [decks.map(({ name }) => name).join(' against '), decks]);

describe('no answer is illegal', () => {
  test.each(pairings(5))('of a beginner: %s', (_, decks) => {
    expect(play(decks, decks[0].name, 'beginner')).toBeGreaterThan(3);
  });
  test.each(pairings(7))('by habit: %s', (_, decks) => {
    expect(play(decks, decks[0].name, 'habit')).toBeGreaterThan(3);
  });
  // Each of these takes seconds, so a part of them has to do.
  test.each(pairings(11).filter((_, i) => i % 4 === 0))(
    'looking ahead: %s',
    (_, decks) => {
      expect(play(decks, decks[0].name, brief)).toBeGreaterThan(3);
    },
    60_000,
  );
});

test.each(STARTER_DECKS.map((deck) => [deck.name, deck] as const))('%s rides all the way up', (_, deck) => {
  expect(Math.min(...ridden(deck))).toBeGreaterThanOrEqual(3);
});

/** Moves cards from the top of a deck somewhere else until only so many are left. */
function empty(s: GameState, side: Side, to: 'hand' | 'soul' | 'drop' | 'damage', left: number): void {
  const player = s.players[side];
  for (const uid of player.deck.splice(0, Math.max(0, player.deck.length - left))) {
    player[to].push(uid);
    Object.assign(s.cards[uid]!, { zone: to, up: true });
  }
}
/** What hardly ever happens in a match, or only with cards from different decks. */
const ODDITIES: Record<string, (s: GameState, side: Side) => void> = {
  'one card in the deck': (s, side) => empty(s, side, 'drop', 1),
  'a hand of thirty cards': (s, side) => empty(s, side, 'hand', 5),
  'a soul of thirty cards': (s, side) => empty(s, side, 'soul', 5),
  'six damage, and the match goes on': (s, side) => {
    empty(s, side, 'damage', s.players[side].deck.length - 6 + s.players[side].damage.length);
    change(s, side, { side, rule: { loseAt: 7 } });
  },
  'units far below zero': (s, side) => change(s, side, { give: { power: -40_000, critical: -2, drive: -3 } }),
  'units beyond all bounds': (s, side) => change(s, side, { give: { power: 1e8, critical: 5, drive: 2 } }),
  'three cards at once to guard': (s, side) =>
    change(s, side, { side, rule: { guardAtLeast: 3, guardGrades: 2, noIntercept: true } }),
};
function change(s: GameState, side: Side, what: Partial<Modifier>): void {
  const units = Object.values(s.players[side].circles).filter((u) => u !== null);
  const lasting = { until: 'opponentTurn', by: side, since: s.turn } as const;
  s.mods.push({ id: ++s.serial, on: what.give ? units : [], ...lasting, ...what });
}

test('a perfect guard brings along whatever else has to be called with it', () => {
  const PERFECT_GUARD = 'D-BT01/031';
  const t = scenario({
    active: 'opp',
    phase: 'battle',
    me: { damage: 5, hand: [PERFECT_GUARD, G1, G1, G2, G3] },
  });
  t.match.game.modify({ on: [t.opp.uid('V')], give: { power: 100_000 } }, 'turn', 1);
  t.match.game.modify({ on: [], side: 0, rule: { guardAtLeast: 2, guardGrades: 2 } }, 'turn', 1);
  t.attack('V', 'V');
  const answer = think(t.match, 0, 'habit');
  expect(t.match.whyIllegal(0, answer)).toBeNull();
  expect(answer.kind === 'guard' && answer.do === 'guard' && t.ids(answer.cards)).toContain(PERFECT_GUARD);
});

test.each(Object.entries(ODDITIES))(
  'the computer copes with %s',
  (_, odd) => {
    for (let i = 0; i < 12; i++) {
      const rng: RngState = seedRng(`odd-${i}`);
      const deck = (): DeckList => STARTER_DECKS[nextInt(rng, STARTER_DECKS.length)]!;
      const match = Match.create({ seed: `odd-${i}`, decks: [deck(), deck()] }, cardDb);
      const from = 30 + nextInt(rng, 60);
      const isQuiet = (): boolean => ['main', 'battle', 'guard'].includes(match.decisions[0]?.kind ?? '');
      for (let k = 0; match.winner === null && (k < from || !isQuiet()); k++) {
        const { side } = match.decisions[0]!;
        match.answer(side, think(match, side, 'habit'));
      }
      if (match.winner !== null) continue;
      const state = cloneState(match.game.s);
      odd(state, (i % 2) as Side);
      finish(Match.resume({ state, since: [] }, cardDb), i === 0 ? brief : i % 2 ? 'habit' : 'beginner');
    }
  },
  60_000,
);
