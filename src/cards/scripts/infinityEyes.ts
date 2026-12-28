/**
 * Infinity Eyes markers. They lie on either player's circles, several to a circle if need be, and belong to whoever put
 * them there.
 */
import type { Query } from '#engine/query.ts';
import { REAR_CIRCLES, type RearCircle } from '#engine/types.ts';
import { laneOf } from './phrases.ts';

export interface Eye {
  whose: 'me' | 'opp';
  circle: RearCircle;
}
export const markerName = (c: Query): string => `Infinity Eyes#${c.me}`;

/** Each of your Infinity Eyes markers. */
export const eyes = (c: Query): Eye[] =>
  (['me', 'opp'] as const).flatMap((whose) => {
    const { markers } = c.g.s.players[whose === 'me' ? c.me : c.opp];
    return REAR_CIRCLES.flatMap((circle) =>
      (markers[circle] ?? []).filter((name) => name === markerName(c)).map((): Eye => ({ whose, circle })),
    );
  });

/** Whether a unit stands on a circle with one of your markers. */
export const onEye = (c: Query, uid: number): boolean => {
  const { circle, side } = c.card(uid);
  return circle !== null && c.marked(markerName(c), side).includes(circle);
};

/** Your markers in the same column as one of your units, on either side. */
export const eyesBeside = (c: Query, uid: number): Eye[] => {
  const circle = c.g.lastCircle(uid);
  if (!circle) return [];
  return eyes(c).filter((eye) => laneOf(eye.circle, eye.whose === 'me') === laneOf(circle, true));
};
