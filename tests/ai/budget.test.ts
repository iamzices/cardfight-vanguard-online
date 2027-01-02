import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { decide, think } from '#ai';
import { LEVELS, type Level } from '#ai/level.ts';
import { cardDb } from '#cards';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { Match } from '#engine';
import { G1, G2, G3, scenario } from '../support/scenario.ts';

/**
 * Milliseconds that nearly every decision takes at most, and all of them, even on a slow computer. `src/ai/index.ts`
 * sets the limits.
 */
const BUDGET = { easy: [10, 100], normal: [50, 100], hard: [420, 600] } as const;

// A clock that only runs while this test is at work, so that it does not matter what else the machine is doing.
beforeEach(() => {
  vi.spyOn(performance, 'now').mockImplementation(() => {
    const { user, system } = process.cpuUsage();
    return (user + system) / 1000;
  });
});
afterEach(() => {
  vi.restoreAllMocks();
});

const quantile = (xs: number[], q: number): number =>
  xs.toSorted((a, b) => a - b)[Math.floor(q * (xs.length - 1))]!;

/** Plays a match and returns how long the decisions took. */
function timesOf(level: Level): number[] {
  const match = Match.create({ seed: 'clock', decks: [STARTER_DECKS[0]!, STARTER_DECKS.at(-1)!] }, cardDb);
  // Thinking hard about everything would take minutes; every fifth decision tells enough.
  const every = level === 'hard' ? 5 : 1;
  const times: number[] = [];
  for (let i = 0; match.winner === null; i++) {
    const { side } = match.decisions[0]!;
    const start = performance.now();
    const answer = decide(match, side, i % every === 0 ? level : 'easy');
    if (i % every === 0) times.push(performance.now() - start);
    match.answer(side, answer);
  }
  return times;
}

// Any code is slow when it runs for the first time, which says nothing about how long the computer thinks.
beforeAll(() => void timesOf('easy'));

test.each(LEVELS)(
  '%s decides in time',
  (level) => {
    const times = timesOf(level);
    const [usual, most] = BUDGET[level];
    expect(times.length).toBeGreaterThan(10);
    expect(quantile(times, 0.8)).toBeLessThan(usual);
    expect(Math.max(...times)).toBeLessThan(most);
  },
  60_000,
);

test('the computer begins no other copy of the match once its time is up', () => {
  const fork = vi.spyOn(Match.prototype, 'fork');
  const copies = (time: number): number => {
    fork.mockClear();
    const { match } = scenario({ me: { V: G3, hand: [G1, G2, G3] } });
    think(match, 0, { time, worlds: 1, answers: 3, doubt: 0 });
    return fork.mock.calls.length;
  };
  expect(copies(Number.POSITIVE_INFINITY)).toBeGreaterThan(2);
  // The one in which it looks for answers.
  expect(copies(0)).toBe(1);
});
