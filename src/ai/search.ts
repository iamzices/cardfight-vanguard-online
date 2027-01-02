/**
 * Thinking ahead: tries every reasonable answer in guessed copies of the match, lets the habits play
 * on from there, and prefers the answer that turns out best on average.
 */
import type { Match, Side } from '#engine';
import { Habits } from './habits/index.ts';
import type { Plan } from './plans.ts';
import { winChance } from './position.ts';

export interface Limits {
  /** Milliseconds from the moment when the player is asked. */
  time: number;
  /** Guessed copies of the match, at most. */
  worlds: number;
  /** Different answers to try, at most. */
  answers: number;
  /** How much better than the usual answer another one has to be, fading as evidence grows. */
  doubt: number;
}

interface Candidate extends Plan {
  scores: number[];
  sum: number;
}

/** Far more than a turn ever takes; stops plans that go in circles. */
const STEP_LIMIT = 300;
/** Fewer worlds than this only show who was lucky; then the usual plan is the better bet. */
const ENOUGH = 2;
/** Worlds after which `doubt` has halved. */
const CONVINCING = 8;
/** A plan that is better by less than this is not worth any more time. */
const TRIFLE = 0.003;

/** Follows a plan by habit to the end of the turn, and says how likely `side` is to win from there. */
function follow(world: Match, side: Side, plan: Plan, deadline: number): number | null {
  const players: [Habits, Habits] = [new Habits(), new Habits()];
  players[side] = plan.habits.copy();
  const { game } = world;
  const { turn } = game.s;
  try {
    world.answer(side, plan.answer);
    for (let i = 0; i < STEP_LIMIT && !game.over && game.s.turn === turn; i++) {
      if (performance.now() > deadline) return null;
      const d = world.decisions[0]!;
      world.answer(d.side, players[d.side].answer(world, d));
    }
  } catch {
    // A plan that cannot be followed says nothing good about its first move.
    return 0;
  }
  return winChance(game, side);
}

const isSame = (a: Candidate, b: Candidate): boolean => a.scores.every((score, i) => score === b.scores[i]);

/** Whether `b` may still turn out to be better than `a`, by more than a trifle, going by the same worlds. */
function isOpen(a: Candidate, b: Candidate): boolean {
  const n = a.scores.length;
  let sum = 0;
  let squares = 0;
  for (let i = 0; i < n; i++) {
    const diff = b.scores[i]! - a.scores[i]!;
    sum += diff;
    squares += diff * diff;
  }
  const mean = sum / n;
  const error = Math.sqrt(Math.max(1e-6, squares / n - mean * mean) / n);
  return mean + 2.5 * error > TRIFLE;
}

/**
 * Picks the most promising plan. The first one is what the player would usually do. `guess` provides
 * copies of the match in which hidden cards are guessed: the same copy for the same number. The player
 * was `asked` a while ago, and most of the time can have gone by already where a copy takes long.
 */
export function search(
  guess: (n: number) => Match,
  side: Side,
  plans: Plan[],
  limits: Limits,
  asked: number,
): Plan {
  const start = performance.now();
  const deadline = asked + limits.time;
  let field: Candidate[] = plans.map((plan) => ({ ...plan, scores: [], sum: 0 }));
  const first = field[0]!;
  const best = (rounds: number): Candidate => {
    const doubt = (limits.doubt * CONVINCING) / (CONVINCING + rounds);
    const score = (c: Candidate): number => c.sum / rounds - (c.handicap ?? (c === first ? 0 : doubt));
    return field.reduce((a, b) => (score(b) > score(a) ? b : a));
  };

  for (let round = 0; round < limits.worlds && field.length > 1; round++) {
    // By index, because the field may shrink on the way.
    for (let i = 0; i < field.length; i++) {
      const c = field[i]!;
      const score = performance.now() > deadline ? null : follow(guess(round), side, c, deadline);
      if (score === null) {
        // Out of time. Compare only what every remaining plan has been tried in.
        for (const x of field) if (x.scores.length > round) x.sum -= x.scores.pop()!;
        return round >= ENOUGH ? best(round) : first;
      }
      c.scores.push(score);
      c.sum += score;
      // A slow device compares fewer plans, but those properly.
      if (round === 0 && i === 0) {
        const affordable = Math.floor(limits.time / (performance.now() - start) / ENOUGH);
        field = field.slice(0, Math.max(2, affordable));
      }
    }
    // Lines that have come to the same thing every time are as good as one.
    if (round >= 2) field = field.filter((c, i) => !field.slice(0, i).some((x) => isSame(x, c)));
    // Time is better spent on the plans that are still close.
    if (round === 1 || round === 3 || round === 7) {
      const keep = Math.max(2, Math.ceil(field.length / 2));
      const ranked = field.toSorted((a, b) => b.sum - a.sum).slice(0, keep);
      if (!ranked.includes(first)) ranked.push(first);
      field = ranked;
    }
    if (round >= 5) {
      const leader = best(round + 1);
      field = field.filter((c) => c === leader || isOpen(leader, c));
    }
  }
  return best(field[0]!.scores.length || 1);
}
