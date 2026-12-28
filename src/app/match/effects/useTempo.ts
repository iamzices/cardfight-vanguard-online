import { type RefObject, useEffect } from 'react';
import { useMatchState } from '../state/context.ts';

/** Some motion only begins when another one is over, so it is looked for again after this many milliseconds. */
const AGAIN = 60;

/**
 * Lets everything that moves on the table run as fast as the match is shown: styles and cards alike. Somebody who has
 * seen enough sees the rest of it pass quickly, instead of a cut. Light keeps the same time by itself.
 */
export function useTempo(root: RefObject<HTMLElement | null>): void {
  const haste = useMatchState((s) => s.haste);
  const tick = useMatchState((s) => s.tick);
  // biome-ignore lint/correctness/useExhaustiveDependencies: every moment brings new motion
  useEffect(() => {
    if (haste === 1) return;
    const hurry = (): void => {
      // What goes on for ever belongs to the table and not to what is happening on it.
      for (const animation of root.current?.getAnimations({ subtree: true }) ?? [])
        if (animation.effect?.getComputedTiming().iterations !== Number.POSITIVE_INFINITY)
          animation.updatePlaybackRate(haste);
    };
    hurry();
    const timer = setInterval(hurry, AGAIN);
    return () => clearInterval(timer);
  }, [root, haste, tick]);
}
