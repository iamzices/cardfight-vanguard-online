/** What belongs in a deck, how many copies of it, and what is wrong with one that breaks a rule. */
import { type CardDef, isFrom, type Nation, racesOf, type TriggerKind } from './types.ts';

export interface DeckList {
  name: string;
  nation: Nation;
  /** Card ids: one card each of grades 0 to 3, perhaps a crest, and the over trigger of a seed that needs one. */
  ride: string[];
  /** One more unit of the ride deck, if `partnerOf` has a place for it. */
  partner?: string;
  /** Card id → copies. 50 cards in total. */
  main: Record<string, number>;
  /** The same for the G deck, which only a few ride decks bring along. */
  stride?: Record<string, number>;
}

/** What is official on top of the rules, by the names of cards. `limits` and `pairs` make up the ban list. */
export interface Restrictions {
  /** Copies that a deck may have: none at all of a banned card. */
  limits: Readonly<Record<string, number>>;
  /** Cards that may not be in the same deck. */
  pairs: readonly (readonly [string, string])[];
  /** Cards that can only be in a deck with all of these in its ride deck, which is a rule like any other. */
  needs: readonly { cards: readonly string[]; ride: readonly string[] }[];
}
const UNRESTRICTED: Restrictions = { limits: {}, pairs: [], needs: [] };

/** In characters. Longer names are cut short wherever a deck comes from somebody else. */
export const LONGEST_DECK_NAME = 40;

export const MAIN_DECK_SIZE = 50;
/** Exactly this many of them are triggers. */
export const TRIGGER_COUNT = 16;
/** How likely the top card of a deck is a trigger. */
export const TRIGGER_RATE = TRIGGER_COUNT / MAIN_DECK_SIZE;
/** Triggers of each kind, at most. */
export const TRIGGER_LIMITS: Readonly<Record<TriggerKind, number>> = {
  critical: 8,
  draw: 8,
  front: 8,
  heal: 4,
  over: 1,
};
/** Cards of one name, at most, with the ride deck counted in, unless the card itself says otherwise. */
export const COPIES = 4;
const OWN_LIMIT =
  /^\[CONT\]: ?You may (?:only )?have (?:up to )?(one|two|eight|nine|sixteen) (?:"|of this card )/i;
const LIMITS: Record<string, number> = { one: 1, two: 2, eight: 8, nine: 9, sixteen: 16 };
/** Copies of a card that a deck may have by the rules. */
export function copiesAllowed(card: CardDef): number {
  const [printed] = card.text.flatMap((entry) => entry.match(OWN_LIMIT)?.[1]?.toLowerCase() ?? []);
  return printed ? LIMITS[printed]! : COPIES;
}
/** Cards in a G deck, at most. They are counted apart from all others. */
export const G_DECK_SIZE = 16;
/** Sentinels of any name, at most, with the ride deck counted in (8.1.7). */
export const SENTINELS = 4;

/** "This card is also regarded as …" without a zone counts everywhere, also while building a deck (2.1.2). */
const ALSO_NAMED = /^\[CONT\]: ?This (?:card|unit) is (?:also )?regarded as "(.+)"(?:\.?(?:\n|$)|, )/;
/** "You may have up to four … and … in total in a deck." The card that says so counts as the other one too. */
const COUNTED_WITH = /^\[CONT\]: ?You may have up to four ".+" and "(.+)" in total in a deck\.$/;

/** Every name under which a card counts towards the limit of copies (8.1.5.2). DressUp only counts in a match. */
export const namesOf = (card: CardDef): string[] => [
  card.name,
  ...card.text.flatMap((entry) => (entry.match(ALSO_NAMED) ?? entry.match(COUNTED_WITH))?.[1] ?? []),
];

/** What the rules say about a main deck beside a ride deck with all of these cards. No card says so itself. */
interface Company {
  ride: readonly string[];
  /** Cards that can be in it, whatever their nation. */
  guests: (card: CardDef) => boolean;
  /** Whether they lose their text and icons there, those of the deck's own nation as well. */
  textless?: true;
  /** Cards that can be in no other main deck. */
  only?: readonly string[];
}
const COMPANIES: readonly Company[] = [
  {
    ride: [
      'Torrent of Great Sin, Seza',
      'Hidden Intent, Seza',
      'Strike of Resolve, Seza',
      'Great Sin Misfit, Seza',
    ],
    guests: ({ tags }) => tags?.includes('prisoner') === true,
  },
  {
    ride: [
      'Great Magick Caster of the Crimson Moon, Zerith "Mirazh"',
      'Peerless Magick Caster, Zerith',
      'Apprentice Magick Caster, Zerith',
      'Future Magick Caster, Zerith',
    ],
    guests: (card) => card.grade === 3 && card.name.includes('Fantôme') && racesOf(card).includes('Fantôme'),
    textless: true,
    only: ['Crimson Moon Mirage Gran Magick, Leyndart Galvatn'],
  },
];
const companyOf = (ride: readonly CardDef[]): Company | undefined =>
  COMPANIES.find((company) => company.ride.every((name) => ride.some((card) => card.name === name)));

/**
 * Whether a card can be in a deck of this nation: one of its own, any if it has none, one it is "also from", or one that
 * the ride deck brings along.
 */
export const belongsTo = (card: CardDef, nation: Nation, ride: readonly CardDef[] = []): boolean =>
  !card.nation || isFrom(card, nation) || companyOf(ride)?.guests(card) === true;

/** Whether there is a ride deck beside which a card has no text and icons. */
export const canLoseText = (card: CardDef): boolean =>
  COMPANIES.some(({ guests, textless }) => textless && guests(card));
/** A card without them, which is one of its own as far as a match goes. */
export function withoutText({ text: _, persona, boost, intercept, ...card }: CardDef): CardDef {
  return { ...card, id: `${card.id}/textless`, printed: card.id, drive: 1, text: [] };
}
/** What a card of the main deck is beside this ride deck. */
export function besideRide(card: CardDef, ride: readonly CardDef[]): CardDef {
  const company = companyOf(ride);
  return company?.textless && company.guests(card) ? withoutText(card) : card;
}

/** The unit that a ride deck begins with. */
export const isStarter = (card: CardDef): boolean =>
  card.kind === 'unit' && card.grade === 0 && !card.trigger;

/** An order in the place of the grade 3 unit. A unit trains beside it, until its Kiwame form can be ridden. */
const isTrainingEquipment = ({ name }: CardDef): boolean => name === 'Training Equipment';
/** Whether a card has a place above the starter in ordinary ride decks, which are all but those of a seed. */
export const isOrdinaryStep = (card: CardDef): boolean =>
  (card.kind === 'unit' && card.grade > 0) || isTrainingEquipment(card);

/** Two starters are seeds: in their ride deck, orders take the places of the units of grades 1 to 3. */
interface Seed {
  /** What kind of order. */
  mark: string;
  /** What its ride deck cannot do without, and what that is called. */
  isNeeded: (card: CardDef) => boolean;
  needed: string;
  /** What it grows into, a unit of the main deck. */
  vanguard: string;
}
const SEEDS: Record<string, Seed> = {
  Griphosid: {
    mark: 'calamity',
    isNeeded: ({ trigger }) => trigger === 'over',
    needed: 'over trigger',
    vanguard: 'Dragontree of Ecliptic Decimation, Griphogila',
  },
  Sephirosid: {
    mark: 'blessing',
    isNeeded: ({ kind }) => kind === 'crest',
    needed: 'Energy Generator',
    vanguard: 'Dragontree of Advent, Sephirogila',
  },
};
export const seedOf = (ride: readonly CardDef[]): Seed | undefined =>
  ride.some(isOrdinaryStep)
    ? undefined
    : ride.flatMap((card) => (isStarter(card) ? (SEEDS[card.name] ?? []) : []))[0];

/** A unit that some ride decks have besides their cards of grades 0 to 3. */
interface Partner {
  title: string;
  isFit: (card: CardDef, ride: readonly CardDef[]) => boolean;
}
const isUnitCard = ({ kind, token, stride }: CardDef): boolean => kind === 'unit' && !token && !stride;
const BUDDY_MONSTER: Partner = { title: 'Buddy Monster', isFit: isUnitCard };
const TRAINING_UNIT: Partner = {
  title: 'Training unit',
  isFit: (card, ride) =>
    isUnitCard(card) && !card.name.includes('Kiwame') && !ride.some(({ name }) => name === card.name),
};
/** The kind of partner that a ride deck with these cards needs, if it is one of those. No other can have one. */
export function partnerOf(nation: Nation, ride: readonly CardDef[]): Partner | undefined {
  if (nation === 'buddyfight') return BUDDY_MONSTER;
  return ride.some(isTrainingEquipment) ? TRAINING_UNIT : undefined;
}
/** Every card of a ride deck, the partner last. */
export const inRideDeck = ({ ride, partner }: Pick<DeckList, 'ride' | 'partner'>): string[] =>
  partner ? [...ride, partner] : ride;

/** The name of the vanguard that a ride deck leads to without having it: what a seed grows into, or a unit trains for. */
export const aimOf = (ride: readonly CardDef[], partner?: CardDef): string | undefined =>
  partner && ride.some(isTrainingEquipment) ? `${partner.name} Kiwame` : seedOf(ride)?.vanguard;

/** Starters whose ride deck may only have units of one race. No card says so itself. */
const KINDRED: Record<string, string> = { 'The Dragon of Dojima, Kazuma Kiryu': 'Yakuza' };
/** Whether a card can be in the ride deck that a starter begins, as far as that depends on races. */
export function canFollow(card: CardDef, { name }: CardDef): boolean {
  const race = KINDRED[name];
  return !race || card.kind !== 'unit' || racesOf(card).includes(race);
}

/** What is wrong with a ride deck: it has one card of each grade, and a crest if the player likes. */
function checkRide(ride: CardDef[], rule: (message: string) => void, size: (message: string) => void): void {
  const seed = seedOf(ride);
  const kind = seed ? ` ${seed.mark[0]!.toUpperCase()}${seed.mark.slice(1)} card` : '';
  const isStep = (card: CardDef): boolean =>
    isStarter(card) ||
    (seed ? card.tags?.includes(seed.mark) === true : card.kind === 'unit' || isTrainingEquipment(card));
  for (const grade of [0, 1, 2, 3]) {
    const n = ride.filter((card) => isStep(card) && card.grade === grade).length;
    const step = `grade ${grade}${grade ? kind : ''}`;
    if (n === 0) size(`The ride deck needs a ${step}.`);
    if (n > 1) rule(`The ride deck may only have one ${step}.`);
  }
  if (ride.filter((c) => c.kind === 'crest').length > 1) rule('Only one ride deck crest is allowed.');
  if (seed) {
    if (!ride.some(seed.isNeeded)) size(`The ride deck needs an ${seed.needed}.`);
    for (const card of ride)
      if (!isStep(card) && !seed.isNeeded(card) && card.kind !== 'crest')
        rule(`${card.name} cannot be in this ride deck.`);
    return;
  }
  if (ride.some((c) => c.kind === 'unit' && (c.grade > 3 || c.trigger || c.token)))
    rule('The ride deck may only have normal units of grade 0 to 3.');
  if (ride.some((c) => c.kind === 'order' && !isStep(c))) rule('Orders cannot be in the ride deck.');
  for (const starter of ride.filter(isStarter))
    if (!ride.every((card) => canFollow(card, starter)))
      rule(`The ride deck of ${starter.name} may only have ${KINDRED[starter.name]} units.`);
}

export interface DeckProblem {
  /**
   * `size` means that the deck is unfinished, `rule` that it breaks a rule. `ban` means that only the ban list is
   * against it: such a deck can be played wherever that list does not count.
   */
  kind: 'size' | 'rule' | 'ban';
  message: string;
}

export function checkDeck(
  deck: DeckList,
  find: (id: string) => CardDef | undefined,
  restrictions: Restrictions = UNRESTRICTED,
): DeckProblem[] {
  const problems: DeckProblem[] = [];
  const rule = (message: string): void => void problems.push({ kind: 'rule', message });
  const size = (message: string): void => void problems.push({ kind: 'size', message });
  const ban = (message: string): void => void problems.push({ kind: 'ban', message });

  /** A deck is made of printed cards. What becomes of them in a match is not its business. */
  const printed = (id: string): CardDef | undefined => {
    const card = find(id);
    return card?.printed ? undefined : card;
  };
  const known = (cards: Record<string, number>): { card: CardDef; n: number }[] =>
    Object.entries(cards).flatMap(([id, n]) => {
      const card = printed(id);
      if (!card) rule(`Unknown card ${id}.`);
      else if (!Number.isInteger(n)) rule(`${card.name}: ${n} copies are not a whole number.`);
      return card && n > 0 ? { card, n } : [];
    });
  const main = known(deck.main);
  const gDeck = known(deck.stride ?? {});
  if (inRideDeck(deck).some((id) => !printed(id))) rule('The ride deck contains an unknown card.');
  const cards = deck.ride.flatMap((id) => printed(id) ?? []);
  checkRide(cards, rule, size);
  const partner = deck.partner ? printed(deck.partner) : undefined;
  const needed = partnerOf(deck.nation, cards);
  if (needed && !deck.partner) size(`The ride deck needs a ${needed.title}.`);
  if (partner && !needed?.isFit(partner, cards))
    rule(`${partner.name} cannot be ${needed ? `the ${needed.title} of` : 'in'} this ride deck.`);

  const total = main.reduce((sum, { n }) => sum + n, 0);
  if (total !== MAIN_DECK_SIZE) size(`The main deck has ${total} of ${MAIN_DECK_SIZE} cards.`);

  const inGDeck = gDeck.reduce((sum, { n }) => sum + n, 0);
  if (inGDeck > G_DECK_SIZE) rule(`The G deck has ${inGDeck} cards, but only ${G_DECK_SIZE} are allowed.`);

  const mainAndRide = [...main, ...[...cards, partner].flatMap((card) => (card ? { card, n: 1 } : []))];
  for (const { card } of [...mainAndRide, ...gDeck]) {
    if (!belongsTo(card, deck.nation, cards)) rule(`${card.name} belongs to another nation.`);
  }
  for (const cards of [mainAndRide, gDeck]) {
    const copies = new Map<string, number>();
    const limits = new Map(cards.map(({ card }) => [card.name, copiesAllowed(card)]));
    for (const { card, n } of cards)
      for (const name of namesOf(card)) copies.set(name, (copies.get(name) ?? 0) + n);
    for (const [name, n] of copies) {
      const limit = limits.get(name) ?? COPIES;
      if (n > limit) rule(`${name}: ${n} copies, but only ${limit} ${limit === 1 ? 'is' : 'are'} allowed.`);
      const listed = restrictions.limits[name];
      if (listed === 0) ban(`${name} is banned.`);
      else if (listed && n > listed) ban(`${name}: ${n} copies, but the ban list only allows ${listed}.`);
    }
    for (const [one, other] of restrictions.pairs)
      if (copies.has(one) && copies.has(other))
        ban(`The ban list does not allow ${one} and ${other} in the same deck.`);
  }
  for (const { card } of gDeck) if (!card.stride) rule(`${card.name} cannot be in the G deck.`);
  const needs = [...COMPANIES.map(({ only = [], ride }) => ({ cards: only, ride })), ...restrictions.needs];
  for (const { cards: guests, ride: needed } of needs) {
    const guest = [...main, ...gDeck].find(({ card }) => guests.includes(card.name));
    if (!guest) continue;
    // Without room for what the ride deck lacks, it is not merely unfinished.
    const isTaken = cards.some((card) => card.kind !== 'crest' && !needed.includes(card.name));
    for (const name of needed)
      if (!cards.some((card) => card.name === name))
        (isTaken ? rule : size)(`${guest.card.name} needs ${name} in the ride deck.`);
  }
  for (const { card } of main) {
    if (card.stride) rule(`${card.name} can only be in the G deck.`);
    if (card.kind === 'crest' || card.token) rule(`${card.name} cannot be in the main deck.`);
  }

  const amount = (test: (c: CardDef) => unknown): number =>
    mainAndRide.reduce((sum, { card, n }) => sum + (test(card) ? n : 0), 0);
  const triggers = amount((c) => c.trigger);
  if (triggers !== TRIGGER_COUNT)
    (triggers > TRIGGER_COUNT ? rule : size)(`The main deck has ${triggers} of ${TRIGGER_COUNT} triggers.`);
  for (const [kind, limit] of Object.entries(TRIGGER_LIMITS)) {
    const n = amount((c) => c.trigger === kind);
    if (n > limit)
      rule(`At most ${limit} ${kind} trigger${limit === 1 ? ' is' : 's are'} allowed; there are ${n}.`);
  }
  const sentinels = amount((c) => c.sentinel);
  if (sentinels > SENTINELS) rule(`At most ${SENTINELS} sentinels are allowed; there are ${sentinels}.`);
  for (const mark of ['Regalis Piece', 'Ace Unit', 'Flag']) {
    const n = amount((c) => c.race === mark || c.tags?.includes(mark.toLowerCase()));
    if (n > 1) rule(`Only one ${mark} is allowed; there are ${n}.`);
  }
  return problems;
}
