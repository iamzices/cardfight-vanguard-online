/** Finding cards: filters, and a search that forgives typing. */
import type { CardDef } from '#engine';
import { belongsTo } from '#engine/deck.ts';
import type { Nation, TriggerKind } from '#engine/types.ts';
import { lineTitle, POOL, shelfOf } from '../state/pool.ts';
import { begins, plain, wordsOf } from '../ui/text.ts';
import { NATION_INFO } from '../world/nations.ts';

export type CardType = 'unit' | 'trigger' | 'sentinel' | 'order';

export interface CardFilters {
  text: string;
  nation: Nation | null;
  line: string | null;
  /** Any of these; all grades when empty. */
  grades: number[];
  type: CardType | null;
  trigger: TriggerKind | null;
}
export const NO_FILTERS: CardFilters = {
  text: '',
  nation: null,
  line: null,
  grades: [],
  type: null,
  trigger: null,
};

export interface Found {
  /** Cards whose name or printed facts match, best first. */
  cards: CardDef[];
  /** Cards that only mention the words in their text. */
  mentions: CardDef[];
  /** What was searched for instead, when nothing matched what was typed. */
  instead: string | null;
}

/** Everything printed on a card that people may type, apart from its name and abilities. */
const facts = (card: CardDef): string =>
  [
    card.kind === 'order' && `order ${card.order} order`,
    card.kind === 'crest' && 'crest ride deck crest',
    card.trigger && `trigger ${card.trigger} trigger`,
    card.sentinel && 'sentinel perfect guard',
    card.persona && 'persona ride',
    card.kind === 'unit' && !card.trigger && 'normal unit',
    card.power > 0 && String(card.power),
    card.race,
    card.world,
    card.clan,
    card.nation ? NATION_INFO[card.nation].title : 'any nation',
    card.secondNation && NATION_INFO[card.secondNation].title,
    ...card.lines.flatMap((id) => [id, lineTitle(id)]),
    ...(card.tags ?? []),
    card.id,
  ]
    .filter(Boolean)
    .join(' ');

interface Entry {
  card: CardDef;
  /** The whole name, and the words it is made of. */
  whole: string;
  name: string[];
  facts: string[];
  /** All abilities as one run of words, with a space before each. */
  text: string;
}
const INDEX: Entry[] = POOL.map((card) => ({
  card,
  whole: plain(card.name),
  name: wordsOf(card.name),
  facts: plain(facts(card)).split(' '),
  text: ` ${plain(card.text.join(' '))}`,
}));

/** Nation by nation; within one, the highest grade first and triggers and orders last. */
const shelfOrder = (a: CardDef, b: CardDef): number =>
  place(a) - place(b) || b.grade - a.grade || a.name.localeCompare(b.name);
const place = (card: CardDef): number =>
  shelfOf(card.nation) * 3 + (card.trigger ? 1 : card.kind !== 'unit' ? 2 : 0);

/** How well one typed word fits a card. 0 means not at all, below 20 means only in the card's text. */
function scoreOf(entry: Entry, word: string): number {
  if (entry.name.includes(word)) return 100;
  if (entry.name.some((w) => begins(w, word))) return 80;
  if (word.length > 2 && entry.name.some((w) => w.includes(word))) return 50;
  if (entry.facts.some((w) => w.startsWith(word))) return 40;
  return says(entry, word) ? 10 : 0;
}
/** Whether a card's text says this just as it was typed. The last word may still be missing its end. */
const says = (entry: Entry, words: string): boolean => words.length > 2 && entry.text.includes(` ${words}`);

const cardType = (card: CardDef): CardType =>
  card.kind !== 'unit' ? 'order' : card.trigger ? 'trigger' : card.sentinel ? 'sentinel' : 'unit';

/** Whether a card has one of these grades, if any are asked for. A crest has none. */
const ofGrade = (card: CardDef, grades: number[]): boolean =>
  !grades.length || (card.kind !== 'crest' && grades.includes(card.grade));

/** Whether a card passes everything except the text. Cards of no nation belong to all of them. */
const passes = (card: CardDef, f: CardFilters, ride: readonly CardDef[]): boolean =>
  (!f.nation || belongsTo(card, f.nation, ride)) &&
  (!f.line || card.lines.includes(f.line)) &&
  ofGrade(card, f.grades) &&
  // An order may also be a trigger or a sentinel.
  (!f.type ||
    cardType(card) === f.type ||
    ((f.type === 'trigger' || f.type === 'sentinel') && !!card[f.type])) &&
  (!f.trigger || card.trigger === f.trigger);

/** "grade 2" and "g2" work like the filter of that name. */
function readGrades(text: string): { words: string[]; grades: number[] } {
  const grades: number[] = [];
  const rest = plain(text).replace(/\b(?:grade |g)(\d+)\b/g, (_, grade: string) => {
    grades.push(Number(grade));
    return ' ';
  });
  return { words: rest.split(' ').filter(Boolean), grades };
}

/** What players write for the costs on a card, and for its perfect guards. */
const SHORT: Record<string, string> = {
  cb: 'counter blast',
  cc: 'counter charge',
  sb: 'soul blast',
  sc: 'soul charge',
  eb: 'energy blast',
  ec: 'energy charge',
  pg: 'perfect guard',
};
/** "cc1", "countercharge" and "counter-charge 1" all mean what is printed as "Counter-Charge 1". */
const spellOut = (typed: string): string =>
  typed
    .replace(/\b(?:cb|cc|sb|sc|eb|ec|pg)(?=\d*\b)/g, (short) => SHORT[short] ?? short)
    .replace(/\b(counter|soul|energy|perfect)(?=[bcg])/g, '$1 ')
    .replace(/(blast|charge)(?=\d)/g, '$1 ');

/** The cards that pass the filters. A ride deck may bring some of other nations along. */
export function searchCards(filters: CardFilters, ride: readonly CardDef[] = []): Found {
  const { words, grades } = readGrades(filters.text);
  const entries = INDEX.filter(({ card }) => passes(card, filters, ride) && ofGrade(card, grades));
  if (!words.length)
    return { cards: entries.map((e) => e.card).sort(shelfOrder), mentions: [], instead: null };

  const find = (wanted: string[]): Omit<Found, 'instead'> => {
    const phrase = wanted.join(' ');
    const found: { card: CardDef; score: number; as: 'named' | 'quoted' | 'scattered' }[] = [];
    for (const entry of entries) {
      const fits = wanted.map((word) => scoreOf(entry, word));
      const quoted = says(entry, phrase);
      if (fits.includes(0) && !quoted) continue;
      // Names that begin with exactly what was typed come first, then those that contain it as it stands.
      const together = entry.whole.startsWith(phrase) ? 2 : entry.whole.includes(phrase) ? 1 : 0;
      found.push({
        card: entry.card,
        score: fits.reduce((a, b) => a + b, 100 * together),
        as: Math.min(...fits) >= 20 ? 'named' : quoted ? 'quoted' : 'scattered',
      });
    }
    found.sort((a, b) => b.score - a.score || shelfOrder(a.card, b.card));
    const all = (as: string): CardDef[] => found.filter((f) => f.as === as).map((f) => f.card);
    // Words that stand together somewhere are meant that way: "counter charge" is not a Counter-Blast with a
    // Soul-Charge.
    const quoted = all('quoted');
    return { cards: all('named'), mentions: quoted.length ? quoted : all('scattered') };
  };

  // As it was typed, and as it may have been meant.
  const typed = words.join(' ');
  const readings = [...new Set([typed, spellOut(typed)])].map((reading) => find(reading.split(' ')));
  const cards = [...new Set(readings.flatMap((reading) => reading.cards))];
  const mentions = [...new Set(readings.flatMap((reading) => reading.mentions))];
  if (cards.length || mentions.length)
    return { cards, mentions: mentions.filter((card) => !cards.includes(card)), instead: null };
  const guess = words.map((word) =>
    entries.some((e) => scoreOf(e, word)) ? word : (closestWord(word) ?? word),
  );
  if (guess.join() === words.join()) return { cards: [], mentions: [], instead: null };
  const close = find(guess);
  return { ...close, instead: close.cards.length || close.mentions.length ? guess.join(' ') : null };
}

// ── Typing mistakes ────────────────────────────────────────────────────────────────────────────────

const NAME_WORDS = [...new Set(INDEX.flatMap((e) => e.whole.split(' ')))].filter((word) => word.length > 3);

/** The name word nearest to what was typed so far, if it is near enough to be a slip. */
function closestWord(typed: string): string | null {
  const allowed = typed.length < 4 ? 0 : typed.length < 7 ? 1 : 2;
  let best: string | null = null;
  let least = allowed + 1;
  for (const word of NAME_WORDS) {
    const slips = slipsTo(typed, word, least);
    if (slips < least) {
      least = slips;
      best = word;
    }
  }
  return best;
}

/** Fewest slips (a wrong, missing, extra or swapped letter) from what was typed to the start of a word. */
function slipsTo(typed: string, word: string, limit: number): number {
  let before: number[] = [];
  let row = Array.from({ length: word.length + 1 }, (_, i) => i);
  for (let i = 1; i <= typed.length; i++) {
    const next = [i];
    for (let j = 1; j <= word.length; j++) {
      const same = typed[i - 1] === word[j - 1];
      next[j] = Math.min(row[j - 1]! + (same ? 0 : 1), row[j]! + 1, next[j - 1]! + 1);
      if (i > 1 && j > 1 && typed[i - 1] === word[j - 2] && typed[i - 2] === word[j - 1])
        next[j] = Math.min(next[j]!, before[j - 2]! + 1);
    }
    if (Math.min(...next) >= limit) return limit;
    before = row;
    row = next;
  }
  // The rest of the word may simply not have been typed yet.
  return Math.min(...row);
}
