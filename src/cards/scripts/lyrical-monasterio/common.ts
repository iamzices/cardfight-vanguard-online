/** Wordings that several Lyrical Monasterio lines share. */
import { auto, type When, when } from '#engine/abilities.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import type { EventOf } from '#engine/state.ts';
import type { Circle } from '#engine/types.ts';
import { fromRear, ownColumn } from '../phrases.ts';

/** "When your other rear-guard is returned to hand", from the circle in `e.circle`. */
export const otherReturned = (test: (e: EventOf<'moved'>, c: Ctx) => boolean): When =>
  when.event(
    'moved',
    'RC',
    (e, c) => e.side === c.me && e.uid !== c.self && fromRear(e) && e.to === 'hand' && test(e, c),
  );

/** Whether a circle is in the same column as this unit. */
export const inMyColumn = (c: Query, circle: Circle | null): boolean =>
  ownColumn(c).some((mine) => mine === circle);

/** "[AUTO](RC): At the end of your turn, you may return this unit to hand." */
export const mayGoHome = () => auto(when.turnEnds('RC'), { may: true }, (c) => c.toHand(c.self));

const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five'];
/** "Choose up to N of your rear-guards, and return them to hand." With `exactly`, one has to be chosen. */
export function* takeBack(c: Ctx, from: number[], n = 1, exactly = false): Flow {
  const many = exactly ? 'a rear-guard' : `up to ${NUMBERS[n]} rear-guard${n === 1 ? '' : 's'}`;
  const prompt = `Choose ${many} to return to your hand`;
  c.toHand(yield* c.choose(from, { n, upTo: !exactly, intent: 'gain', verb: 'Return', prompt }));
}
