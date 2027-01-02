/** The computer opponent. */
import type { Answer, Decision, Match, Side } from '#engine';
import { seedRng } from '#engine/rng.ts';
import { beginnerAnswer } from './beginner.ts';
import { fallback } from './fallback.ts';
import { imagine } from './imagine.ts';
import type { Level } from './level.ts';
import { mindOf } from './mind.ts';
import { type Plan, paysOffLater, plansFor } from './plans.ts';
import { type Limits, search } from './search.ts';

/** How a level thinks: like a beginner, by habit alone, or by looking ahead within limits. */
export type Style = 'beginner' | 'habit' | Limits;

const STYLES: Record<Level, Style> = {
  easy: 'beginner',
  normal: { time: 22, worlds: 4, answers: 4, doubt: 0.02 },
  hard: { time: 400, worlds: 60, answers: 16, doubt: 0.01 },
};

/**
 * Decides for one player. Fair: it only uses what that player is allowed to know. Safe: whatever goes
 * wrong while thinking, the answer is legal and the match goes on.
 */
export function decide(match: Match, side: Side, level: Level): Answer {
  let problem: unknown;
  try {
    const answer = think(match, side, STYLES[level]);
    problem = match.whyIllegal(side, answer);
    if (problem === null) return answer;
  } catch (error) {
    problem = error;
  }
  console.error('The computer had to improvise:', problem, match.decisionFor(side));
  return fallback(match, side);
}

/**
 * Luck for the guesses, drawn from nothing but the question itself and the number of cards in some zones, which both
 * players can see. Situations that look the same to the player are therefore judged the same, whatever is hidden.
 */
function seedFor({ game }: Match, d: Decision): string {
  const { turn, phase, players } = game.s;
  const sheet = players.map((p) => [p.deck, p.hand, p.damage, p.soul, p.drop].map((zone) => zone.length));
  return seedRng(JSON.stringify([turn, phase, sheet, { ...d, id: 0 }])).join();
}

/**
 * Thinks in a given style, without the safety net of `decide`. Apart from keeping in mind what the player
 * has seen and done, all this does with the real match is to make guesses about it: everything else in
 * this folder only ever looks at those guesses.
 */
export function think(match: Match, side: Side, style: Style): Answer {
  const asked = performance.now();
  const d = match.decisionFor(side);
  if (!d) throw new Error('There is nothing to decide.');
  const mind = mindOf(match, side);
  const seed = seedFor(match, d);
  const known = mind.face(match, d, seed);
  if (d.kind === 'main' && mind.isOutOfPatience) return { kind: 'main', do: 'end' };

  const guess = (n: number): Match => imagine(match, side, seedRng(`${seed}/${n}`), known);
  const world = guess(-1);
  const question = world.decisionFor(side)!;
  let answer: Answer;
  if (style === 'beginner') answer = beginnerAnswer(world, question, mind, seedRng(`${seed}/slips`));
  else if (style === 'habit') answer = mind.habits.answer(world, question);
  else {
    const [usual, ...others] = plansFor(world, side, mind.habits, style.answers) as [Plan, ...Plan[]];
    const worthwhile = others.filter((x) => !mind.isTiredOf(x.answer));
    const best = paysOffLater(world.game, side, usual.answer)
      ? usual
      : search(guess, side, [usual, ...worthwhile], style, asked);
    mind.habits = best.habits;
    answer = best.answer;
  }
  mind.note(answer);
  return answer;
}
