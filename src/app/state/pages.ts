/** The pages of the site: which part of it each belongs to, and how one gets from one to another. */
import type { Route } from './router.ts';

/** The parts in the order of the navigation, and what they are called there. */
export const PARTS = {
  home: 'Play',
  play: 'Play',
  learn: 'Learn',
  cards: 'Cards',
  decks: 'Decks',
  about: 'About',
  settings: 'Settings',
} as const;
type Part = keyof typeof PARTS;
/** The order on phones, whose first page is Play. */
const ON_PHONES: readonly Part[] = ['home', 'play', 'decks', 'cards', 'learn', 'about', 'settings'];

/** A card opens over the list of all cards, and inviting and joining share a page, so those are no new pages. */
export function pageOf(route: Route) {
  switch (route.screen) {
    case 'card':
      return 'cards';
    case 'join':
      return 'friend';
    case 'play':
      return route.nation ? 'nation' : 'play';
    default:
      return route.screen;
  }
}

/** The table lies deeper than any page. */
const TABLE = 9;
/** The part that each page belongs to, and how deep inside of it it lies. */
const MAP: Record<ReturnType<typeof pageOf>, readonly [part: Part, depth: number]> = {
  home: ['home', 0],
  play: ['play', 0],
  friend: ['play', 0],
  nation: ['play', 1],
  versus: ['play', 2],
  match: ['play', TABLE],
  lesson: ['play', TABLE],
  decks: ['decks', 0],
  deck: ['decks', 1],
  import: ['decks', 1],
  new: ['decks', 1],
  build: ['decks', 2],
  cards: ['cards', 0],
  learn: ['learn', 0],
  about: ['about', 0],
  settings: ['settings', 0],
};

export const partOf = (route: Route): Part => MAP[pageOf(route)][0];

/** How one gets from one page to another. The table is no place among the others: it opens up where one is. */
export function wayTo(from: Route, to: Route, phone = false): 'forward' | 'back' | 'table' {
  const [part, depth] = MAP[pageOf(from)];
  const [nextPart, nextDepth] = MAP[pageOf(to)];
  if (nextDepth === TABLE) return 'table';
  const parts = phone ? ON_PHONES : Object.keys(PARTS);
  return (parts.indexOf(nextPart) - parts.indexOf(part) || nextDepth - depth) > 0 ? 'forward' : 'back';
}
