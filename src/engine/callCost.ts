/** What has to be paid whenever some units are called to a rear-guard circle (17.16.8). */
import type { Cost } from './abilities.ts';
import { Ctx } from './ctx.ts';
import type { Game } from './game.ts';
import { clearMusic } from './music.ts';
import { payAll, payable } from './paying.ts';
import type { Flow } from './questions.ts';
import type { Cause } from './state.ts';
import type { RearCircle, Side, Zone } from './types.ts';

export interface CallCost {
  c: Ctx;
  cost: Cost[];
  /** The units that it can be put on top of, if it goes nowhere else. */
  onto: number[] | null;
}

/** What it costs a player to call a card, if it costs anything. */
export function callCostOf(g: Game, uid: number, side: Side): CallCost | null {
  const { def } = g.card(uid);
  for (const ability of g.db.script(def).abilities) {
    if (ability.kind !== 'callCost') continue;
    const c = new Ctx(g, { def, key: ability.key, uid, side });
    return { c, cost: ability.options.cost ?? [], onto: ability.onto?.(c) ?? null };
  }
  return null;
}
export const canPayFor = ({ c, cost }: CallCost): boolean => payable(c, cost);

/**
 * Pays for a unit that is about to be called, and returns the zone that it comes from. It is out of there while that
 * goes on (17.16.8.2.1). If the effect that calls it `shuffles` the deck, that comes before the payment (17.16.8.4.1).
 */
export function* payCallCost(g: Game, { c, cost }: CallCost, by: Cause | null, shuffles = false): Flow<Zone> {
  const { zone } = g.card(c.self);
  g.move([c.self], 'play', { by });
  if (shuffles && zone === 'deck') g.shuffle(c.me);
  yield* payAll(c, cost);
  return zone;
}

/** The circles that a player can call a card from hand to on their own. */
export function normalCalls(g: Game, side: Side, uid: number): RearCircle[] {
  const circles = g.callableTo(uid);
  const price = circles.length ? callCostOf(g, uid, side) : null;
  if (!price) return circles;
  if (!canPayFor(price)) return [];
  const { onto } = price;
  return onto ? circles.filter((circle) => onto.includes(g.unitAt(side, circle) ?? 0)) : circles;
}
/** A normal call, which Music makes way for (17.4.4), unless the card says that it goes to another zone instead. */
export function* callNormally(g: Game, side: Side, uid: number, circle: RearCircle): Flow {
  const into = g.calledInto(uid, null);
  if (into) return g.move([uid], into);
  const price = callCostOf(g, uid, side);
  const paidFrom = price ? yield* payCallCost(g, price, null) : undefined;
  yield* clearMusic(g, side, [circle]);
  g.place(uid, side, circle, 'normal', { paidFrom, onTop: !!price?.onto });
}
