/** Whether costs can be paid, what they are in words and in numbers, and paying them. */
import type { AbilityOptions, Cost } from './abilities.ts';
import type { Ctx } from './ctx.ts';
import { inAttempts } from './midway.ts';
import { agree, type Flow, type Price } from './questions.ts';

const together = (a: Price, b: Price): Price => {
  const sum = { ...a };
  for (const key of Object.keys(b) as (keyof Price)[]) sum[key] = (sum[key] ?? 0) + (b[key] ?? 0);
  return sum;
};

/** "You cannot pay the cost of the [AUTO] abilities of a card with the same card name as this card." */
const isBarred = (c: Ctx): boolean => {
  const { noAutoCost } = c.g.rules(c.me);
  if (!noAutoCost.length || c.g.ability(c.ref)?.kind !== 'auto') return false;
  return c.g.names(c.self).some((name) => noAutoCost.includes(name));
};

/** What an ability costs right now: nothing, if its unit has lost the costs of its [AUTO] abilities. */
export const costOf = (c: Ctx, { cost = [] }: AbilityOptions): Cost[] =>
  c.g.ability(c.ref)?.kind === 'auto' && c.g.has(c.self, 'freeAuto') ? [] : cost;
/** How many cards one from hand may stand for when it is discarded: some stand for two, for any cost or the vanguard's. */
export const discardsFor = (c: Ctx, uid: number): number =>
  c.g.has(uid, 'doubleDiscard') || (c.self === c.vg && c.g.has(uid, 'doubleDiscardForVanguard')) ? 2 : 1;

/** Whether everything can be paid together: two parts may need the same few cards. */
export function payableTogether(parts: { c: Ctx; cost: Cost[] | undefined }[]): boolean {
  let need: Price = {};
  for (const { c, cost = [] } of parts)
    for (const x of cost) {
      if (!x.can(c)) return false;
      need = together(need, x.needs?.(c) ?? {});
    }
  const { c } = parts[0]!;
  const { counter = 0, fromSoul = 0, energy = 0, fromHand = 0, rears = 0, itself = 0 } = need;
  const isRear = c.rears().includes(c.self);
  /** Some rear-guards stand for two, for any cost or for the vanguard's. */
  const paysTwice = (u: number): boolean =>
    c.g.has(u, 'doubleRetire') ||
    (c.self === c.vg && (c.g.has(u, 'doubleRetireForVanguard') || c.g.has(u, 'doubleToSoulForVanguard')));
  return (
    counter <= c.damage({ up: true }).length &&
    fromSoul <= c.movable(c.soul()).length &&
    energy <= c.energy &&
    fromHand <= c.hand().reduce((n, u) => n + discardsFor(c, u), 0) &&
    rears + (isRear ? itself : 0) <= c.rears().reduce((n, u) => n + (paysTwice(u) ? 2 : 1), 0)
  );
}

export const payable = (c: Ctx, cost: Cost[] | undefined): boolean =>
  !cost?.length || (!isBarred(c) && payableTogether([{ c, cost }]));

export function* payAll(c: Ctx, cost: Cost[] | undefined): Flow {
  if (!cost?.length) return;
  const payEach = function* (): Flow {
    for (const x of cost) {
      const flow = x.pay(c);
      if (flow) yield* flow;
    }
  };
  // One cost can be a part of another.
  if (c.paying) return yield* payEach();
  c.valuesPaid = c.g.keepValues();
  c.paying = true;
  yield* inAttempts(c, payEach);
  c.paying = false;
}

/** What is to be paid right now, in words. */
export const costLabel = (c: Ctx, cost: Cost[] | undefined): string =>
  (cost ?? [])
    .map((x) => (x.describe ? x.describe(c) : x.label))
    .filter(Boolean)
    .join(', ');

/** The same in numbers, for every way to pay it. */
export const pricesOf = (c: Ctx, cost: Cost[] | undefined): Price[] =>
  (cost ?? []).reduce<Price[]>(
    (ways, x) => {
      const more = x.prices?.(c) ?? [x.needs?.(c) ?? { others: 1 }];
      return ways.flatMap((way) => more.map((price) => together(way, price)));
    },
    [{}],
  );

/** Asks whether to use an ability, or a part of one, and pay what it costs. `idle` if nothing would come of it. */
export function* agreeToUse(c: Ctx, cost: Cost[] | undefined, idle = false): Flow<boolean> {
  const label = costLabel(c, cost);
  return yield* agree(
    { side: c.me, source: c.source },
    {
      prompt: null,
      options: ['Use', 'Skip'],
      ...(label && { cost: label, prices: pricesOf(c, cost) }),
      ...(idle && { idle }),
    },
  );
}
