/** Wordings that several Keter Sanctuary lines share. */
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import type { EventOf } from '#engine/state.ts';
import type { Phase } from '#engine/types.ts';
import { chooseAmong } from '../phrases.ts';

type Placed = EventOf<'placed'>;

/** This turn's arrivals on (RC) "by the ability of your vanguard with … in its card name". */
export const calledByVanguard = (c: Query, vanguard: Filter, phase?: Phase): Placed[] =>
  c.past(
    'placed',
    (e, then) =>
      e.side === c.me &&
      e.circle !== 'V' &&
      !!e.byVanguard &&
      e.by !== null &&
      then.isBy(vanguard) &&
      (!phase || then.phase === phase),
  );

/** "Choose one of your opponent's rear-guards, and put it on the bottom of the deck." */
export function* sinkRear(c: Ctx, from: number[] = c.oppRears()): Flow {
  const prompt = "Choose a rear-guard to put on the bottom of its owner's deck";
  c.toBottom(yield* c.choose(from, { intent: 'harm', verb: 'To the bottom', prompt }));
}

/**
 * "Look at the top N cards of your deck, choose up to one X and put it into your hand, or choose up to one Y
 * and call it to (RC)." A card that is both can go either way.
 */
export function* takeOrCall(
  c: Ctx,
  o: { look: number; take: Filter; call: Filter; open?: boolean; others: 'shuffle' | 'bottom' },
): Flow<'taken' | 'called' | null> {
  const seen = c.top(o.look);
  const canTake = (uid: number): boolean => c.is(uid, o.take);
  const canCall = (uid: number): boolean => c.is(uid, o.call) && (!o.open || c.open().length > 0);
  const [card] = yield* chooseAmong(c, seen, { where: (uid) => canTake(uid) || canCall(uid) });
  let done: 'taken' | 'called' | null = null;
  if (card !== undefined) {
    c.reveal(card);
    done = canTake(card) ? 'taken' : 'called';
    if (canTake(card) && canCall(card)) {
      const [pick] = yield* c.option(c.name(card), ['Put it into hand', 'Call it']);
      if (pick === 1) done = 'called';
    }
    if (done === 'taken') c.toHand(card);
    else yield* c.call(card, { open: o.open ?? false });
  }
  if (o.others === 'shuffle') c.shuffle();
  else c.toBottom(seen.filter((uid) => c.card(uid).zone === 'deck'));
  return done;
}
