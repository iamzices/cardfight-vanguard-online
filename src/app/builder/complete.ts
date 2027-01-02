/** "Auto-fill": adds whatever a deck still lacks, from cards that belong together. */
import { STARTER_DECKS } from '#cards/decks/index.ts';
import type { CardDef } from '#engine';
import { aimOf, belongsTo, COPIES, type DeckList, inRideDeck, SENTINELS, seedOf } from '#engine/deck.ts';
import type { Nation, TriggerKind } from '#engine/types.ts';
import {
  CREST_PLACE,
  PARTNER_PLACE,
  partnerTitle,
  placeOf,
  rideCard,
  rideCards,
  statsOf,
  TRIGGER_PLACE,
} from '../decks/stats.ts';
import { problemsOf, vanguardOf } from '../state/decks.ts';
import { cardNamed, findCard, LINES, POOL } from '../state/pool.ts';
import { affinity, isVital, rideAffinity } from './affinity.ts';
import {
  addToMain,
  copiesOf,
  goesInRide,
  isUsable,
  newBan,
  othersFor,
  putInRide,
  putPartner,
  takePartner,
  triggersFor,
  whyNotMain,
  whyNotPartner,
  whyNotRide,
} from './rules.ts';

/** A mix that suits almost any deck: hit harder, heal, and an over trigger for the big moments. */
const TRIGGER_MIX: [TriggerKind, number][] = [
  ['over', 1],
  ['heal', 4],
  ['critical', 8],
  ['front', 2],
  ['draw', 1],
];
/** Units and orders by grade for decks that no ready-made list can guide, sentinels included. */
const CURVE = [0, 13, 11, 8, 0];
const ORDERS = 2;
/** Orders for a vanguard that asks for some. */
const VITAL_ORDERS = 9;

/** The ride lines a deck is built around: its vanguard's, or else the one most of its cards belong to. */
function themesOf(deck: DeckList): readonly string[] {
  const lines = vanguardOf(deck)?.lines;
  if (lines?.length) return lines;
  const votes = new Map<string, number>();
  for (const [id, n] of Object.entries(deck.main))
    for (const l of findCard(id)?.lines ?? []) votes.set(l, (votes.get(l) ?? 0) + n);
  return [...votes]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 1)
    .map(([line]) => line);
}

/** How often the ready-made decks of a nation use each card. */
function usageIn(nation: Nation): Map<string, number> {
  const usage = new Map<string, number>();
  for (const deck of STARTER_DECKS)
    if (deck.nation === nation)
      for (const [id, n] of Object.entries(deck.main)) usage.set(id, (usage.get(id) ?? 0) + n);
  return usage;
}

/** Whether a card is for the ride deck: some units cannot be ridden, or only from others that are no part of it. */
const canBeRidden = (card: CardDef): boolean =>
  !card.trigger &&
  !card.token &&
  card.kind !== 'crest' &&
  !card.text.some((entry) => /cannot be ridden|cannot ride this card|can only be ridden from/.test(entry));

/** Whether another copy may join the main deck: by the rules, and by the ban list unless that does not count. */
const fitsMain = (deck: DeckList, card: CardDef, banList = true): boolean =>
  !whyNotMain(deck, card) && !(banList && newBan(deck, addToMain(deck, card.id)));
/** The same for the ride deck. */
const fitsRide = (deck: DeckList, card: CardDef, banList = true): boolean =>
  !whyNotRide(deck, card) && !(banList && newBan(deck, putInRide(deck, card.id)));
/** Whether all others can stay in the ride deck beside a card, and be used. */
function keepsRide(deck: DeckList, card: CardDef): boolean {
  const after = putInRide(deck, card.id);
  return inRideDeck(deck).every((id) => inRideDeck(after).includes(id) && isUsable(after, findCard(id)!));
}
/** The same for the partner in there. */
const fitsBeside = (deck: DeckList, card: CardDef, banList = true): boolean =>
  !whyNotPartner(deck, card) && !(banList && newBan(deck, putPartner(deck, card.id)));

/** The same deck without whatever breaks a rule, or the ban list if that counts. Leaves all others as they are. */
function tidy(deck: DeckList, banList: boolean): DeckList {
  if (problemsOf(deck, banList).every(({ kind }) => kind === 'size')) return deck;
  let clean: DeckList = { ...takePartner(deck), ride: [], main: {}, stride: {} };
  for (const id of deck.ride) {
    const card = findCard(id);
    if (card && fitsRide(clean, card, banList)) clean = putInRide(clean, id);
  }
  const partner = rideCard(deck, PARTNER_PLACE);
  if (partner && fitsBeside(clean, partner, banList)) clean = putPartner(clean, partner.id);
  for (const [id, n] of [...Object.entries(deck.main), ...Object.entries(deck.stride ?? {})]) {
    const card = findCard(id);
    for (let i = 0; card && i < n && fitsMain(clean, card, banList); i++) clean = addToMain(clean, id);
  }
  return clean;
}

const RARITY: Record<string, number> = { RRR: 3, ORR: 3, FFR: 3, FR: 3, RR: 2, SP: 2, TD: 2, R: 1 };

/**
 * Fills up an unfinished deck, always with cards that the ban list allows. Those that are already in it stay, unless
 * they break a rule. With `banList` that counts for them as well, which makes any deck tournament legal.
 */
export function completeDeck(unfinished: DeckList, banList = false): DeckList {
  const start = tidy(unfinished, banList);
  const themes = themesOf(start);
  const models = STARTER_DECKS.filter((d) => d.nation === start.nation);
  const model =
    models.find((d) => vanguardOf(d) === vanguardOf(start)) ?? models.find((d) => d.line === themes[0]);
  const rideDeck = model?.ride ?? LINES.find((line) => line.id === themes[0])?.ride ?? [];
  const usage = usageIn(start.nation);
  const all = POOL.filter((card) => belongsTo(card, start.nation));
  const pool = all.filter((card) => !card.stride);
  let deck = start;
  const ride = (): CardDef[] => rideCards(deck);
  /** How well a card suits this deck when there is no model to follow. */
  const worth = (card: CardDef): number =>
    (card.lines.some((line) => themes.includes(line)) ? 60 : card.lines.length ? -30 : 0) +
    (RARITY[card.rarity] ?? 0) * 5 +
    (card.text.length ? 0 : -10);
  const by = (points: (card: CardDef) => number, cards: CardDef[]): CardDef[] => {
    const known = new Map(cards.map((card) => [card, worth(card) + points(card)]));
    return cards.toSorted((a, b) => known.get(b)! - known.get(a)!);
  };
  const best = (cards: CardDef[]): CardDef[] => {
    const above = ride();
    const ace = vanguardOf(deck);
    return by((card) => affinity(card, ace, above) + Math.min(40, (usage.get(card.id) ?? 0) * 4), cards);
  };
  const add = (id: string, wanted: number): void => {
    const card = findCard(id);
    if (!card || !isUsable(deck, card)) return;
    for (let n = 0; n < wanted && fitsMain(deck, card); n++) deck = addToMain(deck, id);
  };
  /** Adds the cards of the model that are asked for, the ones it plays most of first. */
  const follow = (isAskedFor: (card: CardDef) => boolean): void => {
    for (const [id, n] of Object.entries(model?.main ?? {}).sort((a, b) => b[1] - a[1]))
      if (isAskedFor(findCard(id)!)) add(id, n - (deck.main[id] ?? 0));
  };

  /** Whether a card has its place in the ride deck. A seed grows on orders only where no other units are. */
  const suitsRide = (card: CardDef): boolean =>
    goesInRide(deck, card) && (card.kind === 'crest' || seedOf(ride()) !== undefined);
  // The ride deck comes first, from the vanguard down, because everything else follows from it.
  for (const grade of [3, 2, 1, 0]) {
    if (rideCard(deck, grade)) continue;
    const inPlace = pool.filter((c) => c.grade === grade && canBeRidden(c));
    const candidates = [
      ...inPlace.filter((c) => rideDeck.includes(c.id)),
      ...inPlace.filter((c) => c.kind === 'order' && suitsRide(c)),
      ...by(
        (card) => rideAffinity(card, vanguardOf(deck), ride()),
        inPlace.filter((c) => c.kind === 'unit'),
      ),
    ];
    const pick = candidates.find((card) => fitsRide(deck, card) && keepsRide(deck, card));
    if (pick) deck = putInRide(deck, pick.id);
  }
  for (const place of [TRIGGER_PLACE, CREST_PLACE]) {
    if (rideCard(deck, place)) continue;
    const suiting = best(pool.filter((card) => placeOf(card) === place && suitsRide(card)));
    const pick = suiting.find((card) => rideDeck.includes(card.id)) ?? suiting[0];
    if (pick) deck = putInRide(deck, pick.id);
  }
  if (partnerTitle(deck) && !deck.partner) {
    const suiting = best(pool.filter((card) => isUsable(deck, card) && fitsBeside(deck, card)));
    // Whoever trains should have a Kiwame form to become, and one that is already in the deck wants its unit.
    const formOf = (card: CardDef): CardDef | undefined => cardNamed(aimOf(ride(), card) ?? '');
    const pick =
      suiting.find((card) => deck.main[formOf(card)?.id ?? '']) ??
      suiting.find((card) => card.id === model?.partner) ??
      suiting.find(formOf) ??
      suiting[0];
    if (pick) deck = putPartner(deck, pick.id);
  }

  // G units: the model's own, or else those with the name of the vanguard first, then any that go with the ride deck.
  const own = Object.entries(model?.stride ?? {});
  for (const [id, n] of own) add(id, n - (deck.stride?.[id] ?? 0));
  if (!own.length) for (const card of best(all.filter((c) => c.stride))) add(card.id, COPIES);

  // Triggers: the model's own, then the usual mix.
  follow((card) => card.trigger !== undefined);
  for (const [kind, wanted] of TRIGGER_MIX)
    for (const card of best(pool.filter((c) => c.trigger === kind))) {
      const missing = Math.min(
        wanted - statsOf(deck).byTrigger[kind],
        triggersFor(deck) - statsOf(deck).triggers,
      );
      if (missing <= 0) break;
      add(card.id, missing);
    }
  for (const card of best(pool.filter((c) => c.trigger && c.trigger !== 'over'))) {
    if (statsOf(deck).triggers >= triggersFor(deck)) break;
    add(card.id, triggersFor(deck) - statsOf(deck).triggers);
  }

  // Copies of the vanguard make persona rides possible, and riding it at all if the ride deck only leads to it. A model
  // with the same one knows how many it needs, unless it rides from the ride deck what this one has to find first.
  const vanguard = vanguardOf(deck);
  const isAhead = vanguard && !deck.ride.includes(vanguard.id);
  const isKnown = model && vanguardOf(model) === vanguard && !(isAhead && model.ride.includes(vanguard.id));
  if (vanguard && (vanguard.persona || isAhead) && !isKnown)
    add(vanguard.id, COPIES - copiesOf(deck, vanguard));

  // The rest of the model, beginning with what matters most.
  follow((card) => card === vanguard);
  follow((card) => card.sentinel === true);
  follow((card) => !card.trigger);

  for (const card of best(pool.filter((c) => c.sentinel && c.kind === 'unit'))) {
    const missing = SENTINELS - statsOf(deck).sentinels;
    if (missing <= 0) break;
    add(card.id, missing);
  }

  // Whatever is left follows a sensible curve, and in the end anything that fits.
  const rest = best(
    pool.filter((c) => !c.trigger && !c.sentinel && !(c.kind === 'order' && goesInRide(deck, c))),
  );
  const ace = vanguardOf(deck);
  // Orders that the vanguard cannot do without find their place before the units take it all.
  const vital = rest.filter((card) => card.kind === 'order' && ace && isVital(card, ace));
  for (const card of vital) add(card.id, VITAL_ORDERS - statsOf(deck).orders);
  for (const card of rest) {
    const { byGrade, orders, others } = statsOf(deck);
    if (others >= othersFor(deck)) break;
    const wanted =
      card.kind === 'order' ? ORDERS - orders : (CURVE[card.grade] ?? 0) - (byGrade[card.grade] ?? 0);
    add(card.id, Math.min(wanted, COPIES - copiesOf(deck, card)));
  }
  for (const card of rest) {
    if (statsOf(deck).others >= othersFor(deck)) break;
    if (card.kind === 'unit' && card.grade > 0 && card.grade < 4) add(card.id, COPIES);
  }
  return deck;
}
