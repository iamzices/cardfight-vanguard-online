/** Wordings that several Brandt Gate lines share: the order zone and Prisons. */
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import type { EventOf } from '#engine/state.ts';
import type { CardDef } from '#engine/types.ts';

// ── The order zone ───────────────────────────────────────────────────────────────────────────────

export const SET_ORDER: Filter = { order: 'set' };
export const BASE: Filter = { tag: 'base' };

/** How many set orders, or Bases, your order zone has. */
export const setOrders = (c: Query): number => c.orderZone(SET_ORDER).length;
export const bases = (c: Query): number => c.orderZone(BASE).length;

/** "If … was put into your order zone this turn". */
export const enteredThisTurn = (
  c: Query,
  test: (e: EventOf<'moved'>, at: { card: CardDef | null }) => boolean,
): boolean => c.past('moved', (e, at) => e.to === 'order' && e.side === c.me && test(e, at)).length > 0;

// ── Prisons ──────────────────────────────────────────────────────────────────────────────────────

/** How many of your opponent's cards are imprisoned in your Prison. */
export const held = (c: Query): number => c.prisoners().length;

/** "Choose one of your opponent's rear-guards, and imprison it in your Prison". Nothing happens without a Prison. */
export function* arrest(c: Ctx, n = 1): Flow<number[]> {
  if (!c.hasPrison) return [];
  const chosen = yield* c.choose(c.oppRears(), {
    n,
    intent: 'harm',
    verb: 'Imprison',
    prompt: `Choose ${n === 1 ? 'a rear-guard' : `${n} rear-guards`} to imprison`,
  });
  return c.imprison(chosen);
}
