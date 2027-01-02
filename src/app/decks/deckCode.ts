/**
 * Decks as short text, for links and messages.
 *
 * The bytes are: version and nation, how many ride deck cards, their keys, then for 4, 3, 2 and 1 copies how many
 * different cards and their keys, the name in UTF-8, and a checksum. A card with more than four copies is listed
 * several times. If the number of ride deck cards has its highest bit set, one more key follows theirs: the partner's.
 * All of it is written as base64url, which survives in an address and in any messenger.
 *
 * A card's key is a hash of its id, so old codes stay valid when the pool changes. A test makes sure that no two cards
 * share one; the later one of such a pair goes into `TAKEN`.
 */
import { type DeckList, inRideDeck, LONGEST_DECK_NAME } from '#engine/deck.ts';
import { NATIONS, type Nation } from '#engine/types.ts';
import { findCard, POOL } from '../state/pool.ts';

const VERSION = 1;
/** What stands for each nation in every link that has ever been sent. The menus may list them in any other order. */
const NUMBER: Record<Nation, number> = {
  'dragon-empire': 0,
  'dark-states': 1,
  'brandt-gate': 2,
  'keter-sanctuary': 3,
  stoicheia: 4,
  'lyrical-monasterio': 5,
  'touken-ranbu': 6,
  'record-of-ragnarok': 7,
  'shaman-king': 8,
  'bang-dream': 9,
  corocoro: 10,
  buddyfight: 11,
  'persona-series': 12,
};
/** The order in which the cards are listed: first those with four copies. */
const BY_COPIES = [4, 3, 2, 1] as const;
const HAS_PARTNER = 0x80;
/** Characters that break lines or turn the text around them back to front. No honest name has them. */
const TRICKS = /[\p{Cc}\u202a-\u202e\u2066-\u2069]+/gu;

const hash = (values: Iterable<number>): number => {
  let h = 0x811c9dc5;
  for (const value of values) h = Math.imul(h ^ value, 0x01000193) >>> 0;
  return h;
};
/** Cards whose key belonged to an older one already. Theirs is that of their id with a star behind it. */
const TAKEN: ReadonlySet<string> = new Set(['DZ-BT12/EX12', 'DZ-TB01/112']);
/** 24 bits, which is four characters of the finished code. */
export const cardKey = (id: string): number => {
  const h = hash(new TextEncoder().encode(TAKEN.has(id) ? `${id}*` : id));
  return (h ^ (h >>> 24)) & 0xffffff;
};
const cardWith = new Map(POOL.map((card) => [cardKey(card.id), card.id]));

/** Ten copies are four, four and two. */
const timesListed = (id: string, copies: number, n: (typeof BY_COPIES)[number]): string[] =>
  Array<string>(n === 4 ? Math.floor(copies / 4) : Number(copies % 4 === n)).fill(id);
export function writeDeckCode(deck: DeckList): string {
  const key = (id: string): number[] => [16, 8, 0].map((shift) => (cardKey(id) >>> shift) & 0xff);
  const list = (ids: string[]): number[] => [ids.length, ...ids.flatMap(key)];
  // Whether a card belongs in the G deck can be told from the card.
  const cards = [...Object.entries(deck.main), ...Object.entries(deck.stride ?? {})];
  const bytes = [
    (VERSION << 4) | NUMBER[deck.nation],
    deck.ride.length | (deck.partner ? HAS_PARTNER : 0),
    ...inRideDeck(deck).flatMap(key),
    ...BY_COPIES.flatMap((n) => list(cards.flatMap(([id, copies]) => timesListed(id, copies, n)))),
    ...new TextEncoder().encode([...deck.name].slice(0, LONGEST_DECK_NAME).join('')),
  ];
  const check = hash(bytes);
  return btoa(String.fromCharCode(...bytes, check & 0xff, (check >>> 8) & 0xff))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

interface SharedDeck {
  ok: true;
  /** The bare code it was read from. */
  code: string;
  deck: DeckList;
  /** Cards in the code that this version does not know. */
  missing: number;
}
type Problem = 'none' | 'damaged' | 'newer';
type ReadDeck = SharedDeck | { ok: false; problem: Problem };

function decode(code: string): ReadDeck {
  let bytes: number[];
  try {
    bytes = Array.from(atob(code.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
  } catch {
    return { ok: false, problem: 'damaged' };
  }
  const body = bytes.slice(0, -2);
  const check = hash(body);
  if (bytes.length < 8 || bytes.at(-2) !== (check & 0xff) || bytes.at(-1) !== ((check >>> 8) & 0xff))
    return { ok: false, problem: 'damaged' };
  const head = body[0]!;
  if (head >>> 4 !== VERSION) return { ok: false, problem: 'newer' };
  const nation = NATIONS.find((each) => NUMBER[each] === (head & 0xf));
  if (!nation) return { ok: false, problem: 'damaged' };

  let at = 1;
  let missing = 0;
  const number = (): number => body[at++] ?? 0;
  const cards = (n: number): string[] => {
    const ids: string[] = [];
    for (let i = 0; i < n; i++) {
      const id = cardWith.get((number() << 16) | (number() << 8) | number());
      if (id) ids.push(id);
      else missing++;
    }
    return ids;
  };
  const first = number();
  const ride = cards(first & ~HAS_PARTNER);
  const [partner] = cards(first & HAS_PARTNER ? 1 : 0);
  const main: Record<string, number> = {};
  const stride: Record<string, number> = {};
  for (const n of BY_COPIES)
    for (const id of cards(number())) {
      const part = findCard(id)?.stride ? stride : main;
      part[id] = (part[id] ?? 0) + n;
    }
  const name = new TextDecoder()
    .decode(new Uint8Array(body.slice(at)))
    .replace(TRICKS, ' ')
    .trim();
  const deck: DeckList = { name: name || 'Shared deck', nation, ride, main };
  if (partner) deck.partner = partner;
  if (Object.keys(stride).length) deck.stride = stride;
  return { ok: true, code, deck, missing };
}

export interface ReadDecks {
  decks: SharedDeck[];
  /** Something looked like a deck, but could not be read, or there was nothing at all. */
  problem: Problem | null;
}

/**
 * Finds every deck in whatever somebody pasted or saved: links, messages with links in them, or a bare code. Where
 * there are links, no other word is taken for a code.
 */
export function readDeckCodes(text: string): ReadDecks {
  const decks: SharedDeck[] = [];
  let problem: Problem | null = null;
  const codes = text.match(/(?<=import\?code=)[\w-]+/g) ?? text.match(/[\w-]{24,}/g) ?? [];
  for (const code of codes) {
    const read = decode(code);
    if (read.ok) {
      if (!decks.some((deck) => deck.code === read.code)) decks.push(read);
    }
    // A long word is no damaged code. Those of this version begin with a letter from E to H.
    else if (problem !== 'newer' && (read.problem === 'newer' || /^[E-H]/.test(code))) problem = read.problem;
  }
  return { decks, problem: problem ?? (decks.length ? null : 'none') };
}

/** The first of them, for a place that has room for one. */
export function readDeckCode(text: string): ReadDeck {
  const { decks, problem } = readDeckCodes(text);
  return decks[0] ?? { ok: false, problem: problem ?? 'none' };
}

/** Several decks as text that `readDeckCodes` understands, with their names for whoever looks into it. */
export const writeDecks = (decks: readonly DeckList[]): string =>
  decks.map((deck) => `${deck.name}\n/import?code=${writeDeckCode(deck)}\n`).join('\n');
