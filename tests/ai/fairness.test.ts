import { describe, expect, test } from 'vitest';
import { think } from '#ai';
import { cardDb } from '#cards';
import { STARTER_DECKS, starterDeck } from '#cards/decks/index.ts';
import { type Answer, type DeckList, Match, type Side } from '#engine';
import { nextInt, type RngState, seedRng, shuffle } from '#engine/rng.ts';
import { cloneState, type GameState } from '#engine/state.ts';

/** The last quiet moment of a match and what has been answered since. */
interface Past {
  state: GameState;
  answers: [Side, Answer][];
}

/** Decks that also put cards face down where only their owner knows them: into a gauge. */
const SECRETIVE = ['shinemon', 'undercover'].map((id) => starterDeck(id)!);

/**
 * The cards that `side` cannot know, by whose they are: whatever its view of the match keeps back, apart from the ride
 * deck and the G zone, which the deck lists tell.
 */
function hiddenFrom(match: Match, side: Side): number[][] {
  const { cards } = match.view(side);
  const hidden = match.game.s.cards.filter(
    ({ uid, zone }) => uid > 0 && !cards[uid]?.def && zone !== 'ride' && zone !== 'gzone',
  );
  return [0, 1].map((owner) => hidden.filter((c) => c.owner === owner).map((c) => c.uid));
}

function replay({ state, answers }: Past, prepare?: (s: GameState) => void): Match | null {
  const copy = cloneState(state);
  prepare?.(copy);
  const match = Match.resume({ state: copy, since: [] }, cardDb);
  for (const [side, answer] of answers) {
    if (match.whyIllegal(side, answer)) return null;
    match.answer(side, answer);
  }
  return match;
}

/** The same moment with all hidden cards somewhere else. `null` if that would have changed what was seen. */
function dealtDifferently(past: Past, now: Match, side: Side, rng: RngState): Match | null {
  let moved = 0;
  const before = new Set(hiddenFrom(replay({ state: past.state, answers: [] })!, side).flat());
  const twin = replay(past, (s) => {
    s.rng = [1, 2, 3, 4].map(() => nextInt(rng, 2 ** 31)) as RngState;
    for (const pool of hiddenFrom(now, side)) {
      // Cards that were already hidden, and the same card, at the last quiet moment.
      const same = pool.filter((u) => before.has(u) && s.cards[u]!.def === now.game.s.cards[u]!.def);
      const defs = shuffle(
        rng,
        same.map((u) => s.cards[u]!.def),
      );
      same.forEach((u, i) => {
        if (s.cards[u]!.def !== defs[i]) moved++;
        s.cards[u]!.def = defs[i]!;
      });
    }
  });
  if (!twin || moved < 10) return null;
  // Cards that have been drawn or shuffled since then can look different now, and the question with them.
  const seenBy = (match: Match): string =>
    JSON.stringify([match.view(side), { ...match.decisionFor(side), id: 0 }]);
  return seenBy(twin) === seenBy(now) ? twin : null;
}

/** Counts instead of a clock, so that a slow machine thinks the same thoughts. */
const thorough = { time: Number.POSITIVE_INFINITY, worlds: 2, answers: 5, doubt: 0.01 };
const QUIET = ['ride', 'main', 'battle', 'guard'];

describe.each(SECRETIVE.map((deck) => [deck.name, deck] as const))(
  'moving hidden cards changes no decision about %s',
  (_, secretive) => {
    test.each([
      ['by habit', 'habit', 350],
      ['of a beginner', 'beginner', 150],
      ['looking ahead', thorough, 45],
    ] as const)(
      '%s',
      (_, style, wanted) => {
        const kinds = new Set<string>();
        const faceDown = new Set<string>();
        let compared = 0;
        for (let i = 0; compared < wanted; i++) {
          const seed = `${secretive.id} ${i}`;
          const rng = seedRng(seed);
          const decks: [DeckList, DeckList] = [secretive, STARTER_DECKS[nextInt(rng, STARTER_DECKS.length)]!];
          const match = Match.create({ seed, decks }, cardDb);
          let past: Past | null = null;
          while (match.winner === null && compared < wanted) {
            const d = match.decisions[0]!;
            if (QUIET.includes(d.kind)) past = { state: cloneState(match.game.s), answers: [] };
            const answer = think(match, d.side, 'habit');
            if (past && (typeof style === 'string' || nextInt(rng, 6) === 0)) {
              const twin = dealtDifferently(past, match, d.side, rng);
              // Both start without memories of this turn.
              const original = twin && replay(past);
              if (twin && original) {
                expect(think(twin, d.side, style), `${d.kind} in ${seed}`).toEqual(
                  think(original, d.side, style),
                );
                compared++;
                for (const u of hiddenFrom(match, d.side).flat()) faceDown.add(match.game.card(u).zone);
                kinds.add(d.kind);
              }
            }
            match.answer(d.side, answer);
            past?.answers.push([d.side, answer]);
          }
        }
        // Every important kind of decision took part.
        expect([...kinds]).toEqual(expect.arrayContaining(['ride', 'main', 'battle', 'guard', 'cards']));
        expect([...faceDown]).toEqual(expect.arrayContaining(['hand', 'deck', 'gauge']));
      },
      60_000,
    );
  },
);
