/** What may go into a deck next, in words for the person building it. The engine has the last word. */
import { RESTRICTIONS } from '#cards/restrictions.ts';
import type { CardDef } from '#engine';
import {
  COPIES,
  canFollow,
  copiesAllowed,
  type DeckList,
  type DeckProblem,
  G_DECK_SIZE,
  inRideDeck,
  isOrdinaryStep,
  MAIN_DECK_SIZE,
  namesOf,
  partnerOf,
  SENTINELS,
  seedOf,
  TRIGGER_COUNT,
  TRIGGER_LIMITS,
} from '#engine/deck.ts';
import { isAllowedBy } from '#engine/types.ts';
import { PARTNER_PLACE, partnerTitle, placeOf, rideCard, rideCards, statsOf } from '../decks/stats.ts';
import { problemsOf } from '../state/decks.ts';
import { findCard } from '../state/pool.ts';

/** Triggers for the main deck. One seed has another in its ride deck, and so has a deck whose partner is one. */
export const triggersFor = (deck: DeckList): number =>
  TRIGGER_COUNT - inRideDeck(deck).filter((id) => findCard(id)?.trigger).length;
/** Places left for units and orders once the triggers have theirs. */
export const othersFor = (deck: DeckList): number => MAIN_DECK_SIZE - triggersFor(deck);

/** The part of a deck that a card goes into: G units have one of their own. */
const partFor = (id: string): 'main' | 'stride' => (findCard(id)?.stride ? 'stride' : 'main');
/** Copies outside of the ride deck. */
export const inDeck = (deck: DeckList, id: string): number => deck[partFor(id)]?.[id] ?? 0;
const withCard = (deck: DeckList, id: string, change: number): DeckList => {
  const part = partFor(id);
  const { [id]: n = 0, ...others } = deck[part] ?? {};
  return { ...deck, [part]: n + change > 0 ? { ...others, [id]: n + change } : others };
};
export const addToMain = (deck: DeckList, id: string, n = 1): DeckList => withCard(deck, id, n);
export const takeFromMain = (deck: DeckList, id: string, n = 1): DeckList => withCard(deck, id, -n);

/** Whether a card goes into the ride deck that a seed begins. */
function isOfSeed(first: CardDef | undefined, card: CardDef): boolean {
  const seed = first && seedOf([first]);
  return !!seed && ((!!card.tags?.includes(seed.mark) && card.grade > 0) || seed.isNeeded(card));
}
/** Whether no ride deck but that of a seed has a place for a card. */
const isForSeeds = (card: CardDef): boolean =>
  !isOrdinaryStep(card) && (card.kind === 'order' || card.trigger !== undefined);
/** Whether a card has a place in this ride deck, or could take one. */
export function goesInRide(deck: DeckList, card: CardDef): boolean {
  if (isForSeeds(card)) return isOfSeed(rideCard(deck, 0), card);
  return !card.stride && !card.token && card.grade <= 3;
}

/**
 * Puts a card in its ride deck place, taking the place of the one that was there, and of all that cannot be together
 * with it. If that makes a copy too many, one moves over from the main deck.
 */
export function putInRide(deck: DeckList, id: string): DeckList {
  const card = findCard(id);
  if (!card) return deck;
  const stays = (id: string): boolean => {
    const other = findCard(id);
    return other !== undefined && goTogether(card, other);
  };
  const after = {
    ...deck,
    ride: [...deck.ride.filter(stays), id].sort((a, b) => placeOf(findCard(a)!) - placeOf(findCard(b)!)),
    ...(deck.stride && {
      stride: Object.fromEntries(Object.entries(deck.stride).filter(([other]) => stays(other))),
    }),
  };
  return withinLimits(deck, withoutStranger(after), card);
}
/** Gives a copy from the main deck for one that has joined the ride deck, if that made one too many. */
function withinLimits(before: DeckList, after: DeckList, card: CardDef): DeckList {
  if (!inDeck(before, card.id)) return after;
  const tooMany = fullName(after, card, 1) !== undefined || newBan(before, after) !== null;
  return tooMany ? takeFromMain(after, card.id) : after;
}
/**
 * Whether a card in the ride deck leaves room for another: a seed grows on orders, everything else on units, some
 * starters want those of a race, and a G deck needs units of its own.
 */
function goTogether(card: CardDef, other: CardDef): boolean {
  if (other.stride)
    return (
      card.kind === 'crest' ||
      RESTRICTIONS.needs.some(({ cards, ride }) => cards.includes(other.name) && ride.includes(card.name))
    );
  if (placeOf(card) === placeOf(other)) return false;
  if (isOrdinaryStep(card)) return !isForSeeds(other);
  if (isForSeeds(card)) return !isOrdinaryStep(other);
  return placeOf(card) !== 0 || (isForSeeds(other) ? isOfSeed(card, other) : canFollow(other, card));
}
export const takeFromRide = (deck: DeckList, id: string): DeckList =>
  withoutStranger({ ...deck, ride: deck.ride.filter((other) => other !== id) });

/** Whether a card can be the partner in this ride deck. */
export const isPartnerFor = (deck: DeckList, card: CardDef): boolean =>
  partnerOf(deck.nation, rideCards(deck))?.isFit(card, rideCards(deck)) === true;
/** Makes a card the partner. If that makes a copy too many, one moves over from the main deck. */
export function putPartner(deck: DeckList, id: string): DeckList {
  const card = findCard(id);
  return card ? withinLimits(deck, { ...deck, partner: id }, card) : deck;
}
export const takePartner = ({ partner: _, ...deck }: DeckList): DeckList => deck;
/** The same deck, but without a partner that its ride deck has no place for. */
function withoutStranger(deck: DeckList): DeckList {
  const partner = rideCard(deck, PARTNER_PLACE);
  return partner && !isPartnerFor(deck, partner) ? takePartner(deck) : deck;
}

/** Whether the Flag that a deck begins with lets its player use a card (17.16.3). Another Flag can take its place. */
export function isUsable(deck: DeckList, card: CardDef): boolean {
  const flag = rideCard(deck, 0);
  return !flag || card.race === 'Flag' || isAllowedBy(flag, card);
}

/** Copies of a card in the whole deck. */
export const copiesOf = (deck: DeckList, card: CardDef): number =>
  inDeck(deck, card.id) + inRideDeck(deck).filter((id) => id === card.id).length;

/** Cards in the whole deck that count under a name. A few cards count under a second one besides their own. */
function countNamed(deck: DeckList, name: string): number {
  const all: [string, number][] = [
    ...Object.entries(deck.main),
    ...Object.entries(deck.stride ?? {}),
    ...inRideDeck(deck).map((id): [string, number] => [id, 1]),
  ];
  return all.reduce((sum, [id, n]) => {
    const card = findCard(id);
    return card && namesOf(card).includes(name) ? sum + n : sum;
  }, 0);
}

/** How many cards may count under a name of this one. */
const limitOf = (card: CardDef, name: string): number => (name === card.name ? copiesAllowed(card) : COPIES);
/** The first name of a card that has no copies left, or that is so many above that. */
const fullName = (deck: DeckList, card: CardDef, above = 0): string | undefined =>
  namesOf(card).find((name) => countNamed(deck, name) >= limitOf(card, name) + above);

/** The first problem of a kind that a change would bring and that was not there before. */
function newProblem(kind: DeckProblem['kind'], before: DeckList, after: DeckList): string | null {
  const among = (deck: DeckList): string[] =>
    problemsOf(deck).flatMap((problem) => (problem.kind === kind ? [problem.message] : []));
  const known = new Set(among(before));
  return among(after).find((message) => !known.has(message)) ?? null;
}
const newBreak = (before: DeckList, after: DeckList): string | null => newProblem('rule', before, after);
/** What the ban list has against a change. Nothing keeps the player from making it all the same. */
export const newBan = (before: DeckList, after: DeckList): string | null => newProblem('ban', before, after);

/** Why another copy cannot join the main deck, or `null` when it can. */
export function whyNotMain(deck: DeckList, card: CardDef): string | null {
  if (card.kind === 'crest') return `${card.name} belongs in the ride deck.`;
  const allowed = copiesAllowed(card);
  if (copiesOf(deck, card) >= allowed) {
    const all = `You already have ${allowed === 1 ? 'the only copy' : `${allowed} copies`} of ${card.name}`;
    return inRideDeck(deck).includes(card.id) ? `${all}, counting the ride deck.` : `${all}.`;
  }
  const full = fullName(deck, card);
  if (full) {
    const limit = limitOf(card, full);
    return `You already have ${limit === 1 ? 'the only card that counts' : `${limit} cards that count`} as ${full}.`;
  }
  const { triggers, others, byTrigger, sentinels, strides } = statsOf(deck);
  const triggersWanted = triggersFor(deck);
  if (card.stride)
    return strides < G_DECK_SIZE
      ? newBreak(deck, addToMain(deck, card.id))
      : `A G deck has up to ${G_DECK_SIZE} cards.`;
  if (card.trigger) {
    if (triggers >= triggersWanted)
      return `This deck has exactly ${triggersWanted} triggers. Take one out first.`;
    const limit = TRIGGER_LIMITS[card.trigger];
    if (byTrigger[card.trigger] >= limit)
      return limit === 1
        ? 'A deck may only have one over trigger.'
        : `A deck may only have ${limit} ${card.trigger} triggers.`;
  } else {
    if (card.sentinel && sentinels >= SENTINELS) return `A deck may only have ${SENTINELS} sentinels.`;
    if (others >= othersFor(deck))
      return `All ${othersFor(deck)} places for units and orders are taken. The last ${triggersWanted} are for triggers.`;
  }
  return newBreak(deck, addToMain(deck, card.id));
}

/** What the ban list has against another copy of a card in this deck, or `null` if it has nothing. */
export function whyBanned(deck: DeckList, card: CardDef): string | null {
  const others = takeFromRide(takeFromMain(deck, card.id, inDeck(deck, card.id)), card.id);
  return newBan(others.partner === card.id ? takePartner(others) : others, addToMain(deck, card.id));
}

/** Why no more copies of a card can join the main deck, whatever makes room for it. `null` if room is all it needs. */
export const whyNotEver = (deck: DeckList, card: CardDef): string | null =>
  whyNotMain(
    { ...deck, main: {}, stride: {}, [partFor(card.id)]: { [card.id]: inDeck(deck, card.id) } },
    card,
  );

/** The cards of the main deck that can make room for another by giving up one copy. */
export const replaceable = (deck: DeckList, card: CardDef): string[] =>
  Object.keys(deck[partFor(card.id)] ?? {}).filter(
    (id) => id !== card.id && whyNotMain(takeFromMain(deck, id), card) === null,
  );
export const replaceInMain = (deck: DeckList, out: string, id: string): DeckList =>
  addToMain(takeFromMain(deck, out), id);

/** Why a card cannot take its place in the ride deck, or `null` when it can. */
export function whyNotRide(deck: DeckList, card: CardDef): string | null {
  if (!goesInRide(deck, card)) {
    if (card.kind === 'order') return 'Only units go in the ride deck.';
    if (card.trigger) return 'Trigger units cannot go in the ride deck.';
  }
  if (card.stride) return `${card.name} belongs in the G deck.`;
  if (card.kind === 'unit' && card.grade > 3)
    return 'The ride deck stops at grade 3. Grade 4 units are ridden from hand.';
  if (deck.ride.includes(card.id)) return `${card.name} is already in the ride deck.`;
  return newBreak(deck, putInRide(deck, card.id));
}
/** The same for the place of the partner. */
export const whyNotPartner = (deck: DeckList, card: CardDef): string | null =>
  deck.partner === card.id
    ? `${card.name} is already the ${partnerTitle(deck)}.`
    : newBreak(deck, putPartner(deck, card.id));
