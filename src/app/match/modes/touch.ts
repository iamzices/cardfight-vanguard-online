/** What a touch means while a question is open, whichever question it is. */
import { modeFor } from './index.ts';
import { circleOf, type Goal, type Move, type Q, type Target, targetKey } from './types.ts';

/** Where a card could be put. Without one, the places that mean something by themselves. */
export const placesFor = (q: Q, uid: number | null): Goal[] =>
  uid === null ? modeFor(q).spots() : modeFor(q).goals(uid);

function put(q: Q, uid: number | null, at: Target, tapped: boolean): Move {
  const isOffered = placesFor(q, uid).some((goal) => targetKey(goal.at) === targetKey(at));
  return isOffered ? modeFor(q).drop(uid, at, tapped) : null;
}

/** A card was dragged to a place. */
export const dropCard = (q: Q, uid: number, at: Target): Move => put(q, uid, at, false);

/** A place was tapped, which may be an empty circle. */
export const tapPlace = (q: Q, at: Target): Move => put(q, q.draft.held, at, true);

/** A card was tapped. If it lies where the one that has been picked up could go, that is what was meant. */
export function tapCard(q: Q, uid: number): Move {
  const at = q.draft.held === uid ? null : circleOf(q.board, uid);
  return (at && tapPlace(q, at)) ?? modeFor(q).tap(uid);
}
