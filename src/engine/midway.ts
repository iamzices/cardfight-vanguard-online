/**
 * Questions in the middle of something that cannot wait for an answer. Whatever moves a card takes effect at once, and
 * every script relies on that, but some units may stay where they are for a price (17.16.9). So an effect or a payment
 * that comes to such a question is broken off there. Once it is answered, everything is put back to how it was at the
 * beginning, and the same is carried out again with the same answers, unseen up to where it was broken off.
 */
import type { Ctx } from './ctx.ts';
import type { Game } from './game.ts';
import type { Answer, Flow, Question } from './questions.ts';
import { cloneState } from './state.ts';

type Asking<T> = () => Flow<T>;
/** Thrown where something is broken off, with what has to be settled there. */
class Interruption {
  readonly asking: Asking<unknown>;
  constructor(asking: Asking<unknown>) {
    this.asking = asking;
  }
}

/** An effect or a payment, while it is carried out. */
export interface Attempt {
  /** For every time that it was broken off: what was answered there. */
  settled: Answer[][][];
  /** How many of those it has come past. */
  past: number;
}

/** Settles something in the middle of an effect or a payment that may have to be asked. */
export function midway<T>(g: Game, asking: Asking<T>): T {
  const { attempt } = g;
  if (!attempt) throw new Error('Nothing can be asked here, outside of an effect and a payment');
  const answers = attempt.settled[attempt.past];
  if (!answers) throw new Interruption(asking);
  attempt.past += 1;
  const flow = asking();
  let step = flow.next();
  for (const answer of answers) step = flow.next(answer);
  // Everybody has seen what happened until here.
  if (attempt.past === attempt.settled.length) g.unseen -= 1;
  return step.value as T;
}

/** Goes on with a flow until it ends, answering what it asks with what is `known`, and adding to that what is not. */
function* answered<T>(flow: Flow<T>, known: Answer[][], resume = (): void => {}): Flow<T> {
  let next = 0;
  let step = flow.next();
  while (!step.done) {
    const questions: Question[] = step.value;
    if (next === known.length) known.push(yield questions);
    resume();
    step = flow.next(known[next++]!);
  }
  return step.value;
}

/** Carries out an effect or a payment, which may be broken off. */
export function* inAttempts(c: Ctx, run: () => Flow<unknown>): Flow {
  const { g } = c;
  const before = cloneState(g.s);
  const putBack = c.remember();
  const outer = g.attempt;
  const attempt: Attempt = { settled: [], past: 0 };
  const known: Answer[][] = [];
  const begin = (): void => {
    g.attempt = attempt;
  };
  for (;;) {
    begin();
    let broken: Interruption;
    try {
      yield* answered(run(), known, begin);
      g.attempt = outer;
      return;
    } catch (thrown) {
      if (!(thrown instanceof Interruption)) throw thrown;
      broken = thrown;
    }
    const answers: Answer[][] = [];
    yield* answered(broken.asking(), answers);
    attempt.settled.push(answers);
    attempt.past = 0;
    g.unseen += 1;
    g.putBack(before);
    putBack();
  }
}
