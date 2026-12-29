/** How steps are put together and carried out one after the other. */
import { type Cost, later } from '#engine/abilities.ts';
import type { ChooseOptions, Ctx } from '#engine/ctx.ts';
import { payable } from '#engine/paying.ts';
import type { Flow, Intent, Verb } from '#engine/questions.ts';
import type { RuleChange } from '#engine/state.ts';
import type { Until } from '#engine/types.ts';
import { chooseAmong } from '../scripts/phrases.ts';
import { followsUp } from './conditions.ts';
import type { Text } from './phrases.ts';
import {
  type Amendment,
  type Bullet,
  beginning,
  type Count,
  type Fate,
  type Group,
  type Quantity,
  type Scene,
  type Sentence,
  type Slots,
  type Step,
  type Test,
  type Which,
} from './slots.ts';

/**
 * What becomes of chosen cards: the first thing that is done to them afterwards, or what a later sentence says happens
 * instead. That they are shown does not count if something else follows, as in "reveal it and put it into hand".
 */
function fateOf(c: Ctx, s: Scene, after: readonly Step[]): Fate {
  for (const [i, step] of after.entries()) {
    const next = after[i + 1];
    if (step.fate?.verb === 'Reveal' && next?.fate && next.them?.spokenOf) continue;
    const [other] = step.open?.includes('deed') ? amendments(c, s, after.slice(i + 1), 'deed') : [];
    const isCertain = other && !other.price.length && !other.change.question;
    if (isCertain) return fateOf(c, s, other.change.steps);
    if (step.fate) return step.fate;
    // Whether a price is paid later on is not known yet.
    if (step.cost) continue;
    const inside = step.may ? [step.may] : step.steps;
    if (inside?.some((x) => x.fate || x.may || x.steps)) return fateOf(c, s, inside);
  }
  return { mine: 'arrange', theirs: 'harm' };
}
export const fate = (mine: Intent, theirs: Intent, verb?: Verb): Fate => ({
  mine,
  theirs,
  ...(verb && { verb }),
});
/**
 * How to ask for some of these cards, going by what becomes of them afterwards. Only what a player holds or has on the
 * field is given up: from anywhere else a card just ends up somewhere new.
 */
export function askedFor(
  c: Ctx,
  s: Scene,
  from: readonly number[],
  after: readonly Step[],
  whose: Group['whose'] = 'me',
): Pick<ChooseOptions, 'intent' | 'verb'> {
  const { mine, theirs, verb } = fateOf(c, s, after);
  const intent = whose === 'me' ? mine : theirs;
  const isGivenUp = from.some((uid) => ['hand', 'circle'].includes(c.card(uid).zone));
  return { intent: intent === 'lose' && !isGivenUp ? 'arrange' : intent, ...(verb && { verb }) };
}
/** "It", "that unit": the cards spoken of last. */
export const spoken = (whose: Group['whose'] = 'me'): Group => ({
  whose,
  of: (_, s) => s.it,
  spokenOf: true,
});
/** What is done to cards comes to nothing if there are none, and what is done to this card if it has gone. */
export const idleFor = ({ of, whose, spokenOf, itself }: Group): Required<Pick<Step, 'idle'>> => ({
  idle(c, s) {
    const gone = itself && !s.begun && !c.unmoved;
    // Whoever looks ahead goes on with them as "it", just as if it had been done.
    s.it = gone ? [] : of(c, s);
    // Paying may put some where there are none yet.
    const mayCome = whose === 'me' && !spokenOf && !itself && s.payable(c).length > 0;
    return !s.it.length && !mayCome;
  },
});
/** Whether a number is nothing now and stays that: what is paid may change it. */
export const staysNothing = (count: Count, c: Ctx, s: Scene): boolean =>
  !s.payable(c).length && count(c, s) <= 0;
/** Something so many times over that is over at once: "draw a card for every two cards in soul". */
export const timesOver = (count: Count, act: (c: Ctx, n: number, s: Scene) => void): Step => ({
  idle: (c, s) => staysNothing(count, c, s),
  run: (c, s) => act(c, count(c, s), s),
});
/** Something done to cards that is over at once. They are what "it" means from then on. */
export const done = (group: Group, what: Fate, act: (c: Ctx, uids: number[], s: Scene) => void): Step => ({
  fate: what,
  them: group,
  ...idleFor(group),
  run(c, s) {
    const uids = group.of(c, s);
    act(c, uids, s);
    s.it = uids;
  },
});
export const simply = (act: Step['run']): Step => ({ run: act });
export const rule = (side: 'me' | 'opp', change: RuleChange, until: Until): Step =>
  simply((c) => c.rule(side, change, until));
/** Steps that belong together, such as several gifts for the same time. */
export const all = (steps: Step[]): Step =>
  steps.length === 1
    ? steps[0]!
    : {
        steps,
        idle: (c, s, after) => comesToNothing(c, s, steps, after),
        run: (c, s, after) => inOrder(c, s, steps, after),
        ...(steps[0]!.fate && { fate: steps[0]!.fate }),
      };
/** Does one step after another. `following` is what comes after them. */
export function* inOrder(c: Ctx, s: Scene, steps: readonly Step[], following: readonly Step[] = []): Flow {
  for (const [i, step] of steps.entries()) {
    if (s.over) return;
    const flow = step.run(c, s, [...steps.slice(i + 1), ...following]);
    if (flow) yield* flow;
  }
}
/** Whether none of these steps would do anything. */
export const comesToNothing = (
  c: Ctx,
  s: Scene,
  steps: readonly Step[],
  following: readonly Step[] = [],
): boolean => steps.every((step, i) => step.idle?.(c, s, [...steps.slice(i + 1), ...following]));
/** Steps that only happen if something is so. */
export const onlyIf = (tests: Test, steps: Step[]): Step => ({
  idle: (c, s, after) => !tests(c, s) || comesToNothing(c, s, steps, after),
  if: tests,
  steps,
  *run(c, s, after): Flow {
    if (tests(c, s)) yield* inOrder(c, s, steps, after);
  },
});
/** Steps for a price. The step before asks for that of a change. */
export const pricedAt = (cost: Cost[], steps: Step[]): Step => ({
  cost,
  steps,
  idle: (c, s, after) => comesToNothing(c, s, steps, after),
  *run(c, s, after): Flow {
    if (steps.every(({ amends }) => amends)) return;
    const idle = comesToNothing(c, s.ahead(), [...steps, ...after]);
    if (yield* c.mayPay(cost, idle)) yield* inOrder(c, s, steps, after);
  },
});
/** A sentence as steps of another one, which can see what it says. */
export const asSteps = ({ if: test, cost, steps }: Sentence): Step[] => {
  const paid = cost ? [pricedAt(cost, steps)] : steps;
  return test ? [onlyIf(test, paid)] : paid;
};
/** One sentence by itself, with its own condition and cost. */
export const perform = (c: Ctx, s: Scene, sentence: Sentence): Flow => inOrder(c, s, asSteps(sentence));
/** Whether a sentence happens on its own account, even if the condition of the first was not met (11.2.2). */
export const standsAlone = ({ if: test, follows, steps }: Sentence): boolean =>
  !!test && !follows && !followsUp.has(test) && !steps.every((step) => step.adds);
/**
 * Those of these sentences that happen, each looked at when its turn comes. As long as none has `begun`, only one that
 * stands alone can. "Then, …" does not happen if the sentence before it did not (11.2.5).
 */
export function* happening(
  c: Ctx,
  s: Scene,
  sentences: readonly Sentence[],
  begun = true,
): Generator<[sentence: Sentence, following: readonly Sentence[]]> {
  let last = begun;
  for (const [i, sentence] of sentences.entries()) {
    const { if: test, follows } = sentence;
    const comes = begun ? last || !follows : standsAlone(sentence);
    last = comes && (!test || test(c, s));
    if (!last) continue;
    begun = true;
    yield [sentence, sentences.slice(i + 1)];
  }
}
/** One sentence after another. Whoever does not want to pay for one of them does without the rest. */
export function* inSentences(c: Ctx, s: Scene, sentences: readonly Sentence[], begun = true): Flow {
  for (const [{ cost, steps }, following] of happening(c, s, sentences, begun)) {
    if (s.over) return;
    const after = following.flatMap(asSteps);
    // The step before asks for the price of a change.
    if (cost && steps.every(({ amends }) => amends)) continue;
    if (cost && !(yield* c.mayPay(cost, comesToNothing(c, s.ahead(), [...steps, ...after])))) return;
    yield* inOrder(c, s, steps, after);
  }
}
/** "Perform one of the following." What cannot be done, or would come to nothing, is not offered. */
export function performing(n: number, bullets: readonly Bullet[], min = n): Step | undefined {
  if (bullets.length < 2) return undefined;
  const useful = (c: Ctx, s: Scene): Bullet[] =>
    bullets.filter(({ body }) => {
      const scene = s.ahead();
      const possible = (!body.if || body.if(c, scene)) && (!body.cost || payable(c, body.cost));
      return possible && !comesToNothing(c, scene, body.steps);
    });
  return {
    idle: (c, s) => !useful(c, s).length,
    *run(c, s): Flow {
      const open = useful(c, s);
      if (!open.length) return;
      const more = c.turn(`own performs one more: ${c.name(c.self)}`) ? 1 : 0;
      const picks = yield* c.option(
        null,
        open.map((bullet) => bullet.label),
        { min: Math.min(min + more, open.length), max: Math.min(n + more, open.length) },
      );
      for (const pick of picks) yield* perform(c, s, open[pick]!.body);
    },
  };
}
/** "Perform all of the following according to the number of …" */
export const performingUpTo = (levels: Slots['levels'], count: Count): Step => ({
  steps: levels.flatMap(({ body }) => body.steps),
  idle(c, s) {
    // What is paid may change the number.
    if (s.payable(c).length) return false;
    const n = count(c, s);
    return levels.every(({ from, body }) => n < from || comesToNothing(c, s, asSteps(body)));
  },
  *run(c, s): Flow {
    const n = count(c, s);
    for (const { from, body } of levels) if (n >= from) yield* perform(c, s, body);
  },
});
/** Which of the lines counts depends on where the unit is. */
export function simplyOne(bullets: readonly Bullet[]): Step {
  const here = (c: Ctx): Bullet[] => {
    const { zone, circle } = c.card(c.self);
    const place = zone === 'gc' ? 'GC' : circle === 'V' ? 'VC' : 'RC';
    return bullets.filter(({ at }) => at?.split('/').includes(place));
  };
  return {
    idle: (c, s) => here(c).every(({ body }) => comesToNothing(c, s, asSteps(body))),
    *run(c, s): Flow {
      for (const { body } of here(c)) yield* perform(c, s, body);
    },
  };
}
/** One of two things, in a few words each. */
export const oneOf = (...ways: [string, (c: Ctx, s: Scene) => void][]): Step => ({
  *run(c, s): Flow {
    const [pick] = yield* c.option(
      null,
      ways.map(([words]) => words),
    );
    ways[pick ?? 0]![1](c, s);
  },
});
/** Sets up what happens "at the end of that turn", along with the sentences that go on about it. */
export function atTheEnd(
  at: 'battleEnd' | 'turnEnd',
  steps: Step[],
  text: Text,
  others: readonly Sentence[] = [],
): Step {
  // It is over with the cards that the text spoke of only if it does nothing but something to them.
  const regardless = others.length > 0 || !steps.every(({ them }) => them?.spokenOf);
  const name = text.grant(
    later((c) => {
      const scene = beginning(c, c.data.spoken ? c.targets : [c.self]);
      scene.hasSpoken = !!c.data.spoken;
      return inSentences(c, scene, [{ steps }, ...others]);
    }, regardless),
  );
  const spoken = [...unfolded(steps)].find(([{ them }]) => them?.spokenOf)?.[0].them;
  return {
    waits: { at, steps },
    run: (c, s) => {
      // "That called unit" is looked up now, because nothing will tell it then.
      const uids = spoken ? spoken.of(c, s) : s.it;
      // It may still be about this unit, but not about one that was never chosen or has left.
      const hasSpoken = uids.length > 0 || s.hasSpoken;
      c.later(at, name, hasSpoken ? uids : undefined, { ...c.data, spoken: hasSpoken ? 1 : 0 });
    },
  };
}
/** How many cards that is right now. */
export const sized = (
  { n, times, ...rest }: Quantity,
  c: Ctx,
  s: Scene,
): Pick<ChooseOptions, 'n' | 'upTo' | 'any'> => ({
  ...rest,
  ...(n !== undefined && { n: times ? n * times(c, s) : n }),
});
/** Changes a step before it: "choose two cards instead of one". */
export const amending = (amends: Amendment): Step => ({
  amends,
  adds: true,
  idle: () => true,
  run: () => {},
});
/** These steps one after the other, and those inside others, each with the ones that it depends on. */
export function* unfolded(
  steps: readonly Step[],
  within: readonly Step[] = [],
): Generator<[step: Step, within: readonly Step[]]> {
  for (const step of steps) {
    yield [step, within];
    const inside = step.steps ?? step.may?.steps;
    if (inside) yield* unfolded(inside, [...within, step]);
  }
}
/** What later sentences whose condition is met change about a step, and what that costs. */
function* amendments<What extends keyof Amendment>(
  c: Ctx,
  s: Scene,
  after: readonly Step[],
  what: What,
): Generator<{ change: NonNullable<Amendment[What]>; price: Cost[] }> {
  for (const [step, within] of unfolded(after)) {
    // It is about the nearest step before it.
    if (step.open?.includes(what)) return;
    const change = step.amends?.[what];
    if (change === undefined || within.some(({ if: test }) => test && !test(c, s))) continue;
    yield { change, price: within.flatMap(({ cost = [] }) => cost) };
  }
}
/** What a later sentence changes about a step, if its condition is met and its price paid. */
export function* amendment<What extends keyof Amendment>(
  c: Ctx,
  s: Scene,
  after: readonly Step[],
  what: What,
): Flow<Amendment[What]> {
  for (const { change, price } of amendments(c, s, after, what))
    if (!price.length || (yield* c.mayPay(price))) return change;
  return undefined;
}
/** What is done to a card, unless a later sentence says what happens to it instead. So it goes one way only. */
export const unlessAmended = (step: Step): Step => ({
  ...step,
  open: [...(step.open ?? []), 'deed'],
  *run(c, s, after): Flow {
    const other = yield* amendment(c, s, after, 'deed');
    const instead = other && (!other.question || (yield* c.confirm(other.question)));
    const flow = instead ? inOrder(c, s, other.steps, after) : step.run(c, s, after);
    if (flow) yield* flow;
  },
});
/** How many cards that is right now, or what a later sentence makes of it. */
export function* sizedBy(
  after: readonly Step[],
  quantity: Quantity,
  c: Ctx,
  s: Scene,
): Flow<ReturnType<typeof sized>> {
  return sized({ ...quantity, ...(yield* amendment(c, s, after, 'quantity')) }, c, s);
}
/** "Up to one … and up to one … from among them": one question after the other. */
export function* askInTurn(
  c: Ctx,
  s: Scene,
  seen: number[],
  wanted: [Quantity, Which][],
  options: Partial<ChooseOptions>,
): Flow<number[]> {
  const found: number[] = [];
  for (const [quantity, which] of wanted) {
    const left = seen.filter((uid) => !found.includes(uid));
    if (left.some((uid) => c.is(uid, which(c, s))))
      found.push(...(yield* chooseAmong(c, left, which(c, s), { ...sized(quantity, c, s), ...options })));
  }
  if (!found.length && !wanted.some(([, which]) => seen.some((uid) => c.is(uid, which(c, s)))))
    yield* c.show(seen, 'Nothing here can be chosen.');
  return found;
}
export const searchingDeck = (quantity: Quantity, card: Which, distinct?: 'name'): Step => ({
  open: ['quantity'],
  *run(c, s, after): Flow {
    const size = yield* sizedBy(after, quantity, c, s);
    s.seen = c.look(c.deck().length);
    s.searched = true;
    const found = yield* chooseAmong(c, s.seen, card(c, s), {
      ...size,
      ...askedFor(c, s, s.seen, after),
      ...(distinct && { distinct }),
    });
    took(c, s, found);
  },
});
/** Remembers a choice, and where the cards were. */
export function took(c: Ctx, s: Scene, cards: number[]): void {
  s.it = cards;
  s.chosen = cards;
  for (const uid of cards) s.from.set(uid, c.card(uid).zone);
  s.take(cards);
}
