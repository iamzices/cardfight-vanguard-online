import { useSyncExternalStore } from 'react';
import { NATIONS, type Nation } from '#engine/types.ts';
import { readCode } from '#match/friends/code.ts';
import { isOneOf } from './keep.ts';
import { PORTABLE } from './portable.ts';

/**
 * Every screen has an address of its own (`/decks`, `/deck/overlord`). Links that are sent to somebody carry a code
 * instead (`/join?code=K7QX2M`), so that a static host finds a file for them, and messengers a preview. The portable
 * version is one file and has one address, so there all of this stands behind a `#`.
 */
export type Route =
  | { screen: 'home' }
  /** Choosing a deck, with one nation entered or all of them in view. */
  | { screen: 'play'; nation?: Nation }
  /** Choosing the computer opponent for a deck. */
  | { screen: 'versus'; id: string }
  | { screen: 'friend' }
  | { screen: 'join'; code: string }
  | { screen: 'match' }
  /** The tutorial. */
  | { screen: 'lesson' }
  | { screen: 'decks' }
  | { screen: 'deck'; id: string }
  /** Choosing the vanguard of a new deck, from one nation or from all of them. */
  | { screen: 'new'; nation?: Nation }
  | { screen: 'build'; id: string }
  /** A deck somebody shared as a link. */
  | { screen: 'import'; code: string }
  | { screen: 'cards' }
  | { screen: 'card'; id: string }
  | { screen: 'learn'; topic?: string }
  | { screen: 'about' }
  /** Shown on top of whatever was open before, so that nothing underneath is lost. */
  | { screen: 'settings' };

const isNation = isOneOf(NATIONS);

const decode = (text: string): string => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

/**
 * What the rest of an address says to each screen. Without what it needs, one leads to the nearest that makes sense.
 */
const READ: { [K in Route['screen']]: (rest: string) => Route } = {
  home: () => ({ screen: 'home' }),
  play: (rest) => (isNation(rest) ? { screen: 'play', nation: rest } : { screen: 'play' }),
  versus: (id) => (id ? { screen: 'versus', id } : { screen: 'play' }),
  friend: () => ({ screen: 'friend' }),
  join: (text) => {
    const code = readCode(text);
    return code ? { screen: 'join', code } : { screen: 'friend' };
  },
  match: () => ({ screen: 'match' }),
  lesson: () => ({ screen: 'lesson' }),
  decks: () => ({ screen: 'decks' }),
  deck: (id) => (id ? { screen: 'deck', id } : { screen: 'decks' }),
  new: (rest) => (isNation(rest) ? { screen: 'new', nation: rest } : { screen: 'new' }),
  build: (id) => (id ? { screen: 'build', id } : { screen: 'decks' }),
  import: (code) => (code ? { screen: 'import', code } : { screen: 'decks' }),
  cards: () => ({ screen: 'cards' }),
  card: (id) => (id ? { screen: 'card', id } : { screen: 'cards' }),
  learn: (topic) => (topic ? { screen: 'learn', topic } : { screen: 'learn' }),
  about: () => ({ screen: 'about' }),
  settings: () => ({ screen: 'settings' }),
};
const isScreen = (name: string): name is Route['screen'] => Object.hasOwn(READ, name);
/** Every screen but the first, which has no name in its address. */
export const SCREENS = Object.keys(READ).filter((name) => name !== 'home');

export function parseRoute(address: string): Route {
  const [path = '', query] = address.split('?');
  const [name = '', ...rest] = path.split('/').filter(Boolean).map(decode);
  const code = new URLSearchParams(query).get('code');
  return isScreen(name) ? READ[name](code ?? rest.join('/')) : { screen: 'home' };
}

export function pathTo(route: Route): string {
  switch (route.screen) {
    case 'home':
      return '/';
    case 'play':
    case 'new':
      return route.nation ? `/${route.screen}/${route.nation}` : `/${route.screen}`;
    case 'learn':
      return route.topic ? `/learn/${route.topic}` : '/learn';
    case 'join':
    case 'import':
      return `/${route.screen}?code=${route.code}`;
    case 'versus':
    case 'deck':
    case 'build':
    case 'card':
      return `/${route.screen}/${route.id}`;
    default:
      return `/${route.screen}`;
  }
}

/** What a link to a screen names. */
export const href = (route: Route): string => (PORTABLE ? '#' : '') + pathTo(route);
/** The full address of a screen on the website, for sharing. */
export const linkTo = (route: Route): string =>
  new URL(pathTo(route), import.meta.env.VITE_SITE_URL || window.location.href).href;

/** The other way round: the part of an address that names a screen. */
const pathIn = ({ pathname, search, hash }: Location | HTMLAnchorElement): string =>
  PORTABLE ? hash.slice(1) : pathname + search;
const address = (): string => pathIn(window.location);
/** The screen the address bar names. */
export const here = (): Route => parseRoute(address());

const followers = new Set<() => void>();
/** Calls back after every step to another address, until what it returns is called. */
export function follow(moved: () => void): () => void {
  followers.add(moved);
  return () => void followers.delete(moved);
}
/** Whoever takes a step can finish first. React also shows no transition within `popstate` itself. */
const tell = (): void =>
  void setTimeout(() => {
    for (const moved of followers) moved();
  });

export const useRoute = (): Route => parseRoute(useSyncExternalStore(follow, address));

/** What is kept with a step of the history. */
interface Step {
  /** Its number, for page/useScrollMemory.ts. */
  step?: number;
  /** Another page of the site led here. */
  led?: boolean;
  /** Where the link leads that one has followed from here, for page/useFocusMemory.ts. */
  next?: string;
}
export const thisStep = (): Step => (window.history.state as Step | null) ?? {};

/**
 * `replace` leaves no trace in the history, for steps nobody would want to go back to. `byLink` notes the link for
 * whoever comes back.
 */
export function go(route: Route, { replace = false, byLink = false } = {}): void {
  const to = href(route);
  if (to === href(here())) return;
  if (replace) window.history.replaceState({ led: thisStep().led } satisfies Step, '', to);
  else {
    window.history.replaceState({ ...thisStep(), next: byLink ? to : undefined } satisfies Step, '');
    window.history.pushState({ led: true } satisfies Step, '', to);
  }
  tell();
}
/** Back to where one came from, or to this screen for whoever has come from outside of the site. */
export function goBack(otherwise: Route): void {
  if (thisStep().led) window.history.back();
  else go(otherwise, { replace: true });
}

/** Links to other screens change the page without loading it again. All others are left to the browser. */
function press(event: MouseEvent): void {
  if (
    event.defaultPrevented ||
    event.button ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey
  )
    return;
  const link = event.target instanceof Element && event.target.closest('a');
  if (!link || link.target || link.download || link.origin !== window.location.origin) return;
  event.preventDefault();
  go(parseRoute(pathIn(link)), { byLink: true });
}

/** Follows the browser's own buttons and every link. */
export function startRouter(): void {
  window.addEventListener('popstate', tell);
  document.addEventListener('click', press);
}
