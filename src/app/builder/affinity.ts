/** How well cards go together, as far as their texts tell. */
import type { CardDef } from '#engine';
import { isInName } from '#engine/types.ts';

/** What the text of a card asks others to be called, to be, or to carry. */
interface Wishes {
  names: string[];
  races: string[];
  marks: string[];
  /** Kinds of orders. */
  orders: string[];
  /** Parts of names that the vanguard has to have, one entry for each sentence that asks. */
  vanguards: string[][];
}

/**
 * A name in quotation marks. It may hold commas, and a name of its own: "Chakrabarthi Phoenix Dragon, Nirvana "Jheva"".
 */
const QUOTED = '"[^"[\\n]{3,}(?:"[^"\\n]+")?"';
const NAME = new RegExp(QUOTED, 'g');
const quoted = (text: string): string[] => [...text.matchAll(NAME)].map(([name]) => name.slice(1, -1));
/** From these words to the end of the sentence, or of the part of it that they stand in. */
const from = (words: string): RegExp => new RegExp(`${words}(?:${QUOTED}|[^,."])*`, 'g');
/** What is said about the vanguard. */
const ABOUT_VANGUARD = from('\\bvanguards?\\b');

const known = new WeakMap<CardDef, Wishes>();
function wishesOf(card: CardDef): Wishes {
  const saved = known.get(card);
  if (saved) return saved;
  const text = card.text.join('\n');
  const wishes: Wishes = {
    names: quoted(text),
    races: [...text.matchAll(/<([^>\n]+)>/g)].map(([, race]) => race!),
    // In brackets, or as words of their own: "three or more Arenas".
    marks: [...text.matchAll(/\b[A-Z][a-z]+(?: [A-Z][a-z]+)*/g)].map(([mark]) =>
      mark.toLowerCase().replace(/s$/, ''),
    ),
    orders: [...text.matchAll(/\b(normal|blitz|set) orders?\b/g)].map(([, kind]) => kind!),
    vanguards: [...text.matchAll(ABOUT_VANGUARD)]
      .map(([part]) => quoted(part))
      .filter((names) => names.length),
  };
  known.set(card, wishes);
  return wishes;
}

const isCalled = (card: CardDef, names: readonly string[]): boolean =>
  names.some((name) => isInName(name, card.name));

/** Whether a card is one of those that another one asks for. */
const isWanted = (card: CardDef, { names, races, marks, orders }: Wishes): boolean =>
  isCalled(card, names) ||
  (card.race !== undefined && races.includes(card.race)) ||
  (card.tags ?? []).some((tag) => marks.includes(tag)) ||
  (card.order !== undefined && orders.includes(card.order));

/** Whether a vanguard cannot do without an order: one of them asks for the other, and the order for nobody else. */
export function isVital(order: CardDef, ace: CardDef): boolean {
  const { vanguards } = wishesOf(order);
  if (vanguards.some((names) => !isCalled(ace, names))) return false;
  return vanguards.some((names) => names.includes(ace.name)) || isWanted(order, wishesOf(ace));
}

/** The set a card was printed in. Vanguards appear together with what is made for them. */
const setOf = (card: CardDef): string => card.id.split('/')[0]!;

/** How well a card goes with a vanguard and its ride deck, in points. */
function harmony(card: CardDef, ace: CardDef | undefined, ride: readonly CardDef[]): number {
  if (!ace || ace.grade < 3) return 0;
  let points = 0;
  if ([ace, ...ride].some((other) => isWanted(card, wishesOf(other)))) points += 30;
  for (const names of wishesOf(card).vanguards) points += isCalled(ace, names) ? 25 : -60;
  if (setOf(card) === setOf(ace)) points += 20;
  return points;
}

/** The same for the main deck, where the vanguard finds what it calls for by name and cannot do without. */
export const affinity = (card: CardDef, ace: CardDef | undefined, ride: readonly CardDef[]): number =>
  harmony(card, ace, ride) + (ace && card.name !== ace.name && isCalled(card, wishesOf(ace).names) ? 40 : 0);

/** What a unit wants to be ridden from: "When this unit is placed by riding from "Neon Messiah"". */
const RIDING_FROM = from('riding (?:on|from) ');
const RODE_UPON = from('rode upon by ');
const NO_OTHER_CREST = /can only be ridden if your crest zone has no cards/;

/** How good a lower grade of the ride a unit is, in points, given the grades above it. */
export function rideAffinity(card: CardDef, ace: CardDef | undefined, ride: readonly CardDef[]): number {
  const text = card.text.join('\n');
  const next = ride.find(({ grade, kind }) => kind === 'unit' && grade === card.grade + 1);
  let points = harmony(card, ace, ride);
  // Of two that do the same, the one the vanguard needs in its soul.
  if (ace && wishesOf(ace).names.includes(card.name)) points += 10;
  const leads = [...text.matchAll(RODE_UPON)].map(([part]) => quoted(part));
  for (const names of leads) if (names.length) points += next && isCalled(next, names) ? 80 : -40;
  const wanted = [...(next?.text.join('\n') ?? '').matchAll(RIDING_FROM)].flatMap(([part]) => quoted(part));
  if (isCalled(card, wanted)) points += 80;
  // The crest that lets its vanguard stride keeps every other vanguard from being ridden.
  const [, crest] = text.match(/you get an? "([^"]+)" crest/) ?? [];
  if (crest) points += ace?.name === crest && !NO_OTHER_CREST.test(ace.text.join('\n')) ? 60 : -200;
  // Whatever else it does as the vanguard or when it is rode upon, such as the card for whoever goes second.
  if (/\(VC\)|by riding|rode upon,/.test(text)) points += 40;
  return points;
}
