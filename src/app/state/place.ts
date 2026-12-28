/** Follows the address: which screen is on show, how one gets from one to the next, and what is freed on the way. */
import { addTransitionType, startTransition, useEffect, useRef, useState } from 'react';
import { endMatch, isAtStake, quitMatch, useMatches } from './match.ts';
import { pageOf, wayTo } from './pages.ts';
import { leaveRoom, useRoom } from './room.ts';
import { follow, go, here, href, type Route } from './router.ts';

/** A screen of its own. Settings are none, because they open on top of the one that is there. */
export type Place = Exclude<Route, { screen: 'settings' }>;

export interface Whereabouts {
  /** The screen on show. */
  place: Place;
  settings: boolean;
  /** Where the player wants to go although a friend is waiting for them. They have to confirm first. */
  leaving: Place | null;
}

/** Whether a card or the settings were opened from what lies under them, and so have that to go back to. */
let opened = false;
/** Closes a card or the settings the way they were opened, so that the browser's Back button never reopens them. */
export function closeTo(under: Place): void {
  if (opened) window.history.back();
  else go(under, { replace: true });
}

/** Where an address leads from here. */
export function arrive(before: Whereabouts, next: Route): Whereabouts {
  if (next.screen === 'settings') return { ...before, settings: true, leaving: null };
  if (href(next) === href(before.place)) return { ...before, settings: false, leaving: null };
  const returning = useRoom.getState().state?.t === 'connecting';
  if (before.place.screen === 'match' && (returning || isAtStake(useMatches.getState())))
    return { ...before, settings: false, leaving: next };
  return { place: next, settings: false, leaving: null };
}

/** Whether the room shared with a friend still has a purpose, now that the player has come to another screen. */
function isRoomWanted({ screen }: Place): boolean {
  const { running } = useMatches.getState();
  switch (useRoom.getState().state?.t) {
    case 'connecting':
      return ['friend', 'join', 'match'].includes(screen);
    // The link has been sent already, and the friend may come at any moment, unless the player has found something
    // else.
    case 'waiting':
      return running === null || running.client.mode === 'friend';
    case 'ready':
      return true;
    // Whatever went wrong has been read.
    default:
      return false;
  }
}

/** Frees what belongs to screens that have been left. */
export function tidyUp(place: Place): void {
  // A match that has just been started sets the address before its screen is there.
  if (place.screen !== 'match' && here().screen !== 'match' && !isAtStake(useMatches.getState())) endMatch();
  if (useRoom.getState().state && !isRoomWanted(place)) leaveRoom();
}

/**
 * Follows the address bar. The next page loads in the background while the last one stays in view, but whatever only
 * changes within a page, or opens and closes on top of it, does so at once.
 */
export function useWhereabouts() {
  const [state, setState] = useState(() =>
    arrive({ place: { screen: 'home' }, settings: false, leaving: null }, here()),
  );
  const shown = useRef(state);

  useEffect(() => {
    const moved = (): void => {
      const next = here();
      const from = shown.current.place;
      // The next card takes the place of the last one.
      if (next.screen !== 'card' || from.screen !== 'card')
        opened = next.screen === 'settings' || (next.screen === 'card' && from.screen === 'cards');
      const move = (): void => setState((before) => arrive(before, next));
      const to = arrive(shown.current, next).place;
      if (pageOf(to) === pageOf(from)) move();
      else
        startTransition(() => {
          addTransitionType(wayTo(from, to, window.matchMedia('(max-width: 720px)').matches));
          move();
        });
    };
    return follow(moved);
  }, []);
  useEffect(() => {
    shown.current = state;
  }, [state]);
  useEffect(() => tidyUp(state.place), [state.place]);

  return {
    ...state,
    stay: () => go({ screen: 'match' }),
    leave: () => {
      quitMatch();
      startTransition(() => {
        addTransitionType('back');
        setState((before) => ({ ...before, place: before.leaving ?? before.place, leaving: null }));
      });
    },
  };
}
