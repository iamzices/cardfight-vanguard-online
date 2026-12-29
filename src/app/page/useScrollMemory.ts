import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { attempt } from '../state/keep.ts';
import type { Place } from '../state/place.ts';
import { thisStep } from '../state/router.ts';

const KEY = 'vanguard.scrolled';
/** How far each step of the history was scrolled, by the number kept with that step. */
const positions: Map<number, number> =
  attempt(() => new Map(JSON.parse(sessionStorage.getItem(KEY) ?? '[]'))) ?? new Map();
/** Counts on from the clock, because the history outlives a reload and must not meet the same number twice. */
let latest = Date.now();

/** The number of the step the history is at. A new one gets it now. */
function step(): number {
  const now = thisStep();
  if (now.step) return now.step;
  window.history.replaceState({ ...now, step: ++latest }, '');
  return latest;
}

/** A card opens over the list it was found in, which stays where it is. */
const isList = ({ screen }: Place): boolean => screen === 'cards' || screen === 'card';

/** New screens start at the top. Going back, or loading the page again, returns to where it was left. */
export function useScrollMemory(place: Place): void {
  const last = useRef(place);
  /** The step of the page on show. The history is ahead of it while the next page is on its way. */
  const shown = useRef(0);
  /** The place whose page has its full height. */
  const [settled, setSettled] = useState<Place | null>(null);
  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    const remember = (): void => void positions.set(shown.current, window.scrollY);
    // Phones throw pages away that are in the background, and load them again.
    const keep = (): void => {
      if (!document.hidden) return;
      // The page may go before it has heard of the last scroll.
      remember();
      attempt(() => sessionStorage.setItem(KEY, JSON.stringify([...positions])));
    };
    window.addEventListener('scroll', remember, { passive: true });
    document.addEventListener('visibilitychange', keep);
    return () => {
      window.removeEventListener('scroll', remember);
      document.removeEventListener('visibilitychange', keep);
    };
  }, []);

  useLayoutEffect(() => {
    const stays = place !== last.current && isList(place) && isList(last.current);
    last.current = place;
    shown.current = step();
    if (stays) {
      positions.set(shown.current, window.scrollY);
      return;
    }
    const top = positions.get(shown.current) ?? 0;
    // A grid of cards has no height before it has measured its width, so the page is held open until then.
    document.documentElement.style.minHeight = `${top + window.innerHeight}px`;
    window.scrollTo({ top, behavior: 'instant' });
    // Comes with the same update as the height of the grid.
    setSettled(place);
  }, [place]);

  useLayoutEffect(() => {
    if (settled === place) document.documentElement.style.removeProperty('min-height');
  }, [settled, place]);
}
