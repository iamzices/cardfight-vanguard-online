import { type RefObject, useEffect } from 'react';
import { isCalm } from '../../ui/motion.ts';
import { CUES } from '../core/cues.ts';
import { type Layout, placeOf } from '../core/layout.ts';
import { isRide, type Moment } from '../core/pace.ts';
import { useMatchState } from '../state/context.ts';
import { time } from '../state/timing.ts';

/** How hard the table is struck, in pixels, and how long after the moment begins. */
function shockOf({ beat, feature, view, weight }: Moment): { force: number; delay: number } | null {
  switch (beat.t) {
    case 'standUp':
      return { force: 5, delay: CUES.standUp + 260 };
    case 'move':
      // The new vanguard comes down on its circle.
      return isRide(beat) && !feature.length
        ? { force: [3, 6, 11][weight - 1]!, delay: CUES.ride }
        : beat.why === 'damage'
          ? { force: 2, delay: CUES.call }
          : null;
    case 'safe':
      return { force: 3, delay: 420 };
    case 'outcome':
      return {
        force: beat.damage ? 6 + 2.5 * beat.damage : beat.hits.length ? 4 : 2,
        delay: CUES.strike,
      };
    case 'check':
      return beat.trigger === 'over'
        ? { force: 12, delay: CUES.seen }
        : beat.trigger === 'critical'
          ? { force: 6, delay: CUES.seen }
          : null;
    case 'over':
      return view.reason === 'damage' ? { force: 14, delay: 60 } : null;
    default:
      return null;
  }
}

/** What the camera moves in on, and how. */
function focusOf(moment: Moment): { uid: number; ms: number; frames: Keyframe[] } | null {
  const { beat, feature, view, hold, weight } = moment;
  // The last blow: right up to whoever has fallen, and then slowly closer still.
  if (beat.t === 'over' && beat.reason === 'damage')
    return {
      uid: view.sides[beat.winner === 0 ? 1 : 0].circles.V ?? 0,
      // No longer than the moment itself, or it would take the result with it.
      ms: hold,
      frames:
        beat.winner === view.you
          ? [
              { transform: 'scale(1)', easing: 'cubic-bezier(0.1, 0.9, 0.2, 1)' },
              { transform: 'scale(1.2)', offset: 0.1, easing: 'linear' },
              { transform: 'scale(1.32)' },
            ]
          : [
              { transform: 'scale(1)', easing: 'cubic-bezier(0.1, 0.9, 0.2, 1)' },
              { transform: 'scale(1.08)', offset: 0.1, easing: 'linear' },
              { transform: 'scale(1.12)' },
            ],
    };
  // Before a card is turned over everybody leans in, and back once they have seen it.
  const near = `scale(${1 + 0.012 * weight})`;
  if (beat.t === 'move' && beat.why === 'check')
    return { uid: beat.cards[0]!.uid, ms: hold, frames: [{ transform: 'scale(1)' }, { transform: near }] };
  if (beat.t === 'check')
    return {
      uid: beat.uid,
      ms: CUES.face + 360,
      frames: [
        { transform: near },
        { transform: near, offset: CUES.face / (CUES.face + 360), easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' },
        { transform: 'scale(1)' },
      ],
    };
  // A new vanguard: the whole table gives way under it.
  if (isRide(beat) && !feature.length)
    return {
      uid: beat.cards[0]!.uid,
      ms: 760,
      frames: [
        { transform: 'scale(1)', easing: 'cubic-bezier(0.6, 0, 0.9, 0.6)' },
        {
          transform: `scale(${1 + 0.018 * weight})`,
          offset: CUES.ride / 760,
          easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)',
        },
        { transform: 'scale(1)' },
      ],
    };
  return null;
}

/** Lets the whole screen feel the great moments: it moves in on them, and shakes. */
export function useCamera(root: RefObject<HTMLElement | null>, layout: Layout | null): void {
  const moment = useMatchState((s) => s.moment);
  // biome-ignore lint/correctness/useExhaustiveDependencies: it moves once for every moment
  useEffect(() => {
    if (!moment || !root.current || isCalm()) return;
    const focus = focusOf(moment);
    const at = focus && layout && placeOf(layout, focus.uid);
    if (at) {
      const transformOrigin = `${at.x}px ${at.y}px`;
      root.current.animate(
        focus.frames.map((frame) => ({ ...frame, transformOrigin })),
        { duration: time(focus.ms) },
      );
    }
    const shock = shockOf(moment);
    if (!shock) return;
    const { force, delay } = shock;
    const push = (x: number, y: number): Keyframe => ({
      transform: `translate(${x * force}px, ${y * force}px)`,
    });
    root.current.animate(
      [
        push(0, 0),
        push(0.3, 1),
        push(-0.5, -0.7),
        push(0.35, 0.5),
        push(-0.2, -0.3),
        push(0.1, 0.15),
        push(0, 0),
      ],
      { duration: time(340), delay: time(delay), easing: 'ease-out', composite: 'add' },
    );
  }, [moment]);
}
