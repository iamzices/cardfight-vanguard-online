/** Ready-made decks and the player's own, which are kept in this browser. */
import { STARTER_DECKS, type StarterDeck, starterDeck } from '#cards/decks/index.ts';
import { problemsOf } from '#cards/restrictions.ts';
import type { CardDef } from '#engine';
import { aimOf, besideRide, type DeckList } from '#engine/deck.ts';
import { NATIONS } from '#engine/types.ts';
import { createKept, type Fits, isNumber, isOneOf, isRecord, isText } from './keep.ts';
import { usePlayer } from './player.ts';
import { cardNamed, findCard } from './pool.ts';
import { toast } from './toasts.ts';

export interface OwnDeck extends DeckList {
  id: string;
  /** Only ready-made decks have one, which tells the two apart. */
  pitch?: never;
}
/** Everything that can be chosen, shown and played. */
export type Deck = StarterDeck | OwnDeck;

export const isOwn = (deck: Deck): deck is OwnDeck => !deck.pitch;

interface OwnDecks {
  decks: OwnDeck[];
  /** Adds a deck, or replaces the one with the same id. */
  save: (deck: OwnDeck) => void;
  remove: (id: string) => void;
}

let warned = false;
/** Once is enough: whoever goes on building has been told. */
function warn(): void {
  if (!warned) toast('Decks cannot be saved here. Export yours to keep them.');
  warned = true;
}
/** Says that a deck has been saved, unless it could not be, which `warn` has said instead. */
export function confirmSaved(...message: Parameters<typeof toast>): void {
  if (!warned) toast(...message);
}

const isNation = isOneOf(NATIONS);
const isCopies = (cards: unknown): boolean => isRecord(cards) && Object.values(cards).every(isNumber);
const isOwnDeck: Fits<OwnDeck> = (deck): deck is OwnDeck =>
  isRecord(deck) &&
  isText(deck.id) &&
  isText(deck.name) &&
  isNation(deck.nation) &&
  Array.isArray(deck.ride) &&
  deck.ride.every(isText) &&
  (deck.partner === undefined || isText(deck.partner)) &&
  isCopies(deck.main) &&
  (deck.stride === undefined || isCopies(deck.stride));

export const useOwnDecks = createKept<OwnDecks>(
  'vanguard.decks',
  (set) => ({
    decks: [],
    save: (deck) => set(({ decks }) => ({ decks: [deck, ...decks.filter((d) => d.id !== deck.id)] })),
    remove: (id) => set(({ decks }) => ({ decks: decks.filter((d) => d.id !== id) })),
  }),
  {
    version: 1,
    // What is no deck is left out, so that it cannot keep the others from being shown.
    read: (stored) => ({
      decks: isRecord(stored) && Array.isArray(stored.decks) ? stored.decks.filter(isOwnDeck) : [],
    }),
    onLoss: warn,
  },
);

const deckFrom = (own: OwnDeck[], id: string | null): Deck | undefined =>
  id === null ? undefined : (own.find((d) => d.id === id) ?? starterDeck(id));

export const findDeck = (id: string | null): Deck | undefined => deckFrom(useOwnDecks.getState().decks, id);
export const useDeck = (id: string | null): Deck | undefined => useOwnDecks((s) => deckFrom(s.decks, id));

/** The parts of a deck that make up its list, without anything that only matters to menus. */
export const listOf = ({ name, nation, ride, partner, main, stride }: DeckList): DeckList => ({
  name,
  nation,
  ride,
  ...(partner && { partner }),
  main,
  ...(stride && { stride }),
});

export { problemsOf };
/** Whether a deck is finished and breaks no rule. The ban list counts only in a room that asks for it. */
export const isPlayable = (deck: DeckList, banList = false): boolean => !problemsOf(deck, banList).length;
/** Whether something about a deck is wrong, and not merely missing. */
export const breaksRule = (deck: DeckList): boolean => problemsOf(deck).some(({ kind }) => kind === 'rule');
/** What can be the matter with a deck, the worst first. */
const FLAWS = [
  ['rule', 'Breaks a rule'],
  ['size', 'Not finished'],
  ['ban', 'Not tournament legal'],
] as const;
/** The worst that is the matter with a deck, in a few words. `null` if nothing is. */
export function flawOf(deck: DeckList): string | null {
  const problems = problemsOf(deck);
  return FLAWS.find(([kind]) => problems.some((problem) => problem.kind === kind))?.[1] ?? null;
}
const ifPlayable = (deck: Deck | undefined): Deck | undefined =>
  deck && isPlayable(deck) ? deck : undefined;
/** The same as the two above, but nothing for a deck that is not finished, or breaks a rule. */
export const findPlayable = (id: string | null): Deck | undefined => ifPlayable(findDeck(id));
export const usePlayable = (id: string | null): Deck | undefined => ifPlayable(useDeck(id));

/** A card as it is in the main deck of this deck, where the ride deck may take its text away. */
export const cardIn = ({ ride }: DeckList, card: CardDef): CardDef =>
  besideRide(
    card,
    ride.flatMap((id) => findCard(id) ?? []),
  );

/**
 * The deck's vanguard, which gives it its face and its line: the unit that its ride deck leads to, or the highest one
 * that is in there.
 */
export function vanguardOf({ ride: ids, partner }: Pick<DeckList, 'ride' | 'partner'>): CardDef | undefined {
  const ride = ids.flatMap((id) => findCard(id) ?? []);
  const aim = cardNamed(aimOf(ride, findCard(partner ?? '')) ?? '');
  if (aim) return aim;
  const units = ride.filter((card) => card.kind === 'unit');
  return units.reduce<CardDef | undefined>(
    (best, card) => (!best || card.grade > best.grade ? card : best),
    undefined,
  );
}
/** The card shown as a deck's picture. */
export const coverOf = (deck: DeckList | StarterDeck): string | undefined =>
  'cover' in deck ? deck.cover : vanguardOf(deck)?.id;

/** What somebody without a favourite starts with: the deck of the tutorial, ready to be played on with. */
export const beginnerDeck = (): StarterDeck => starterDeck('blaster-blade')!;

/** What to recommend for a first match: the beginner's deck, and two more easy ones that play differently. */
export function easyDecks(): StarterDeck[] {
  const easy = [beginnerDeck(), ...STARTER_DECKS.filter((d) => d.difficulty === 1)];
  return easy.filter((d, i) => easy.findIndex(({ style }) => style === d.style) === i).slice(0, 3);
}

/** The deck to offer right now: the one played last, as long as it can still be played. */
export const useFavourite = (): Deck => usePlayable(usePlayer((s) => s.lastDeck)) ?? beginnerDeck();

/** An id nobody has used yet. Ready-made decks never start with `my-`. */
export const newDeckId = (): string => `my-${Math.random().toString(36).slice(2, 10)}`;

/** A deck's name, and the number that tells it from others of that name. "Dragons 2024" is a name of its own. */
function numbered(name: string): { base: string; n: number } {
  const [, base = name, n = 1] = /^(.+) (\d{1,2})$/.exec(name) ?? [];
  return { base, n: Number(n) };
}
/** "Overlord", or "Overlord 2" when there is already a deck with that name, and then "Overlord 3". */
export function freshName(wanted: string): string {
  const taken = new Set([...useOwnDecks.getState().decks, ...STARTER_DECKS].map((d) => d.name));
  if (!taken.has(wanted)) return wanted;
  let { base, n } = numbered(wanted);
  do n++;
  while (taken.has(`${base} ${n}`));
  return `${base} ${n}`;
}

const cardsOf = ({ ride, partner = '', main, stride }: DeckList): string =>
  [...ride, `+${partner}`, ...Object.entries({ ...main, ...stride }).map(([id, copies]) => `${copies} ${id}`)]
    .toSorted()
    .join();
/** Keeps a deck that came from somebody else, unless it is here already, perhaps with another number. */
export function keepDeck(deck: DeckList): Deck {
  const { base } = numbered(deck.name);
  const cards = cardsOf(deck);
  const decks = [...useOwnDecks.getState().decks, ...STARTER_DECKS];
  return decks.find((d) => numbered(d.name).base === base && cardsOf(d) === cards) ?? copyDeck(deck);
}

/** The same for several, which stay in their order. Returns those that were not here yet. */
export function keepDecks(decks: readonly DeckList[]): OwnDeck[] {
  const before = new Set(useOwnDecks.getState().decks);
  // The one that is kept last comes first.
  for (const deck of decks.toReversed()) keepDeck(deck);
  return useOwnDecks.getState().decks.filter((deck) => !before.has(deck));
}

/** Saves a copy of any deck as the player's own and returns it. */
export function copyDeck(deck: DeckList): OwnDeck {
  const copy: OwnDeck = { ...listOf(deck), name: freshName(deck.name), id: newDeckId() };
  useOwnDecks.getState().save(copy);
  return copy;
}
