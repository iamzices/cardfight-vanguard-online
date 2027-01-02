/** What a deck is made of, for lists and figures. */
import type { CardDef } from '#engine';
import { type DeckList, partnerOf } from '#engine/deck.ts';
import type { TriggerKind } from '#engine/types.ts';
import { TRIGGER_KINDS } from '../cards/names.ts';
import { findCard } from '../state/pool.ts';

/** The places in a ride deck after the four grades: for the over trigger of a seed, for a crest, and for a partner. */
export const TRIGGER_PLACE = 4;
export const CREST_PLACE = 5;
export const PARTNER_PLACE = 6;
/** Where in a ride deck a card has its place, unless it is there as the partner. */
export function placeOf({ kind, trigger, grade }: CardDef): number {
  if (kind === 'crest') return CREST_PLACE;
  return trigger ? TRIGGER_PLACE : grade;
}
/** The cards of a ride deck, without the partner. */
export const rideCards = ({ ride }: DeckList): CardDef[] => ride.flatMap((id) => findCard(id) ?? []);
/** The card in a place of the ride deck, if there is one. */
export const rideCard = (deck: DeckList, place: number): CardDef | undefined =>
  place === PARTNER_PLACE
    ? findCard(deck.partner ?? '')
    : rideCards(deck).find((card) => placeOf(card) === place);
/** What the partner of a ride deck is called, if it needs one. */
export const partnerTitle = (deck: DeckList): string | undefined =>
  partnerOf(deck.nation, rideCards(deck))?.title;

export interface DeckEntry {
  card: CardDef;
  n: number;
}

const entriesOf = (main: Record<string, number>): DeckEntry[] =>
  Object.entries(main).flatMap(([id, n]) => {
    const card = findCard(id);
    return card && n > 0 ? [{ card, n }] : [];
  });

const count = (entries: DeckEntry[]): number => entries.reduce((sum, { n }) => sum + n, 0);

export interface DeckStats {
  /** The deck in the order it is shown: G units, units from the highest grade down, orders, then triggers. */
  groups: { key: string; title: string; entries: DeckEntry[]; n: number }[];
  total: number;
  triggers: number;
  /** Everything that is not a trigger. */
  others: number;
  byTrigger: Record<TriggerKind, number>;
  /** Normal units by grade, from 0 to the highest in the deck. */
  byGrade: number[];
  orders: number;
  sentinels: number;
  /** Cards in the G deck, which count towards none of the other numbers. */
  strides: number;
}

export function statsOf(deck: DeckList): DeckStats {
  const all = entriesOf(deck.main);
  const pick = (test: (card: CardDef) => unknown): DeckEntry[] => all.filter(({ card }) => test(card));
  const unit = (grade: number): DeckEntry[] =>
    pick((c) => c.kind === 'unit' && !c.trigger && c.grade === grade).sort(
      (a, b) => b.n - a.n || a.card.name.localeCompare(b.card.name),
    );
  const orders = pick((c) => c.kind === 'order' && !c.trigger).sort((a, b) => a.card.grade - b.card.grade);
  const triggers = pick((c) => c.trigger).sort(
    (a, b) => TRIGGER_KINDS.indexOf(a.card.trigger!) - TRIGGER_KINDS.indexOf(b.card.trigger!) || b.n - a.n,
  );
  const highest = Math.max(0, ...all.map(({ card }) => card.grade));
  const byGrade = Array.from({ length: highest + 1 }, (_, grade) => unit(grade));
  const gUnits = entriesOf(deck.stride ?? {});
  const groups = [
    { key: 'stride', title: 'G deck', entries: gUnits },
    ...byGrade.map((entries, grade) => ({ key: `g${grade}`, title: `Grade ${grade}`, entries })).reverse(),
    { key: 'orders', title: 'Orders', entries: orders },
    { key: 'triggers', title: 'Triggers', entries: triggers },
  ]
    .map((group) => ({ ...group, n: count(group.entries) }))
    .filter((group) => group.n > 0);
  const total = count(all);
  return {
    groups,
    total,
    triggers: count(triggers),
    others: total - count(triggers),
    byTrigger: Object.fromEntries(
      TRIGGER_KINDS.map((kind) => [kind, count(pick((c) => c.trigger === kind))]),
    ) as Record<TriggerKind, number>,
    byGrade: byGrade.map(count),
    orders: count(orders),
    sentinels: count(pick((c) => c.sentinel)),
    strides: count(gUnits),
  };
}
