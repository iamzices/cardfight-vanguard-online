/** The card pool as screens need it, with everything that can be derived from it worked out once. */
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { RIDE_DECKS, RIDE_LINES } from '#cards/lines.ts';
import { CARDS } from '#cards/pool.ts';
import type { CardDef } from '#engine';
import { NATIONS, type Nation } from '#engine/types.ts';

export { cardNamed, findCard } from '#cards/pool.ts';

/** Cards that can be put in a deck. */
export const POOL: readonly CardDef[] = CARDS;

/** A ride line: the cards made to be played with one vanguard. */
export interface Line {
  id: string;
  /** `null` if every nation can play it. */
  nation: Nation | null;
  title: string;
  /** What a new deck begins with. */
  ride: string[];
  partner?: string;
  cards: CardDef[];
}

/** The order of the nations, with whatever belongs to none of them last. */
export const shelfOf = (nation: Nation | null): number => (nation ? NATIONS.indexOf(nation) : NATIONS.length);

/** Every ride line, by nation and then by name. */
export const LINES: readonly Line[] = RIDE_LINES.map((line) => {
  const { ride, partner } = STARTER_DECKS.find((deck) => deck.line === line.id) ?? {
    ride: RIDE_DECKS[line.id] ?? [],
  };
  return { ...line, ride, partner, cards: POOL.filter((card) => card.lines.includes(line.id)) };
}).sort((a, b) => shelfOf(a.nation) - shelfOf(b.nation) || a.title.localeCompare(b.title));

/** The ride lines that a nation can play: its own, and those of all nations. */
export const linesOf = (nation: Nation): Line[] =>
  LINES.filter((line) => !line.nation || line.nation === nation);

const titles = new Map<string, string>(RIDE_LINES.map(({ id, title }) => [id, title]));
export const lineTitle = (id: string): string => titles.get(id) ?? id;
