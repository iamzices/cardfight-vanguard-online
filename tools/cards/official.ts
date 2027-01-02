/**
 * The guests, which are the cards of other series, from Bushiroad's official list of English cards. The catalogue has
 * them as well, but lacks many of their texts. Downloads are cached in `.cache/`.
 */
import type { Nation } from '#engine/types.ts';
import { download } from './download.ts';
import { type Entry, entriesOf, marksOf, mendHeadings, nameKey, numberOf, plain } from './normalize.ts';
import { isGuest, NATION_OF, OTHER_SPELLINGS, versionOf } from './pool.ts';
import { MISTAKES, orderMarks, powerOf, raceOf, worldOf } from './prints.ts';

const SITE = 'https://en.cf-vanguard.com';
/** The site turns away whoever asks for much at once, so one download follows the other. */
const PAUSE = 2000;
let last: Promise<unknown> = Promise.resolve();
function fromSite(path: string, file: string): Promise<Buffer> {
  const next = last.then(() => download(`${SITE}/${path}`, `official/${file}`, PAUSE));
  last = next.catch(() => {});
  return next;
}

/** A picture, by where the list has it. */
export const officialPicture = (path: string): Promise<Buffer> =>
  fromSite(`wordpress/wp-content/images/cardlist/${path}`, path);

/** The products with guests, in the order of their release, and the numbers by which the list knows them. */
const PRODUCTS: Record<string, number> = {
  'D-TTD01': 177,
  'D-TB01': 178,
  'D-TTD02': 187,
  'D-TB02': 188,
  'D-TTD03': 191,
  'D-TB03': 192,
  'D-BT10': 203,
  'D-BT11': 208,
  'D-BT13': 214,
  'DZ-BT01': 220,
  'D-TB04': 221,
  'DZ-BT02': 222,
  'DZ-BT03': 227,
  'DZ-SS05': 236,
  'DZ-BT08': 237,
  'DZ-SS08': 240,
  'DZ-BT09': 242,
  'DZ-TB01': 245,
  'DZ-BT11': 246,
  'DZ-BT12': 248,
  'DZ-TB02': 249,
  'DZ-BT13': 252,
  'DZ-SS15': 256,
  'DZ-TBP01': 258,
  'DZ-BT16': 259,
  'DZ-TB03': 260,
  'DZ-TBP02': 262,
  // Promotional cards came out all along, but many of them are printed again.
  'D-PR': 0,
};
/** The most that the list puts on a page. */
const PAGE_SIZE = 60;

/** A printing as the list has it. What a card does not have is empty or a stroke. */
interface Printing {
  card_number: string;
  card_name: string;
  /** See `KINDS`. */
  card_kind: string;
  rare: string;
  tribe: string | null;
  country: string | null;
  country2: string | null;
  grade: string | null;
  power: string | null;
  shield: string | null;
  critical: string | null;
  skill_icon: string | null;
  card_trigger: string | null;
  text: string | null;
  picture: string;
}

async function printingsOf(product: string): Promise<Printing[]> {
  const page = async (n: number): Promise<{ total: number; items: Printing[] }> => {
    const query = `expansion=${PRODUCTS[product]}&regulation=D&per_page=${PAGE_SIZE}&page=${n}`;
    return JSON.parse((await fromSite(`manage/en-api/cards?${query}`, `${product}-${n}.json`)).toString());
  };
  const { total, items } = await page(1);
  for (let n = 2; n <= Math.ceil(total / PAGE_SIZE); n++) items.push(...(await page(n)).items);
  return items;
}

/** What the list knows by these numbers. Tokens and markers have another one: the game has its own list of them. */
const KINDS: Record<string, Pick<Entry, 'kind' | 'order'>> = {
  1: { kind: 'unit' },
  2: { kind: 'unit' },
  5: { kind: 'order', order: 'normal' },
  6: { kind: 'order', order: 'blitz' },
  7: { kind: 'order', order: 'set' },
  8: { kind: 'order', order: 'trigger' },
  9: { kind: 'crest' },
};

const printed = (field: string | null): string => (field && !/^-+$/.test(field.trim()) ? field.trim() : '');
function numberIn(field: string | null): number | undefined {
  const n = Number.parseInt(printed(field), 10);
  return Number.isNaN(n) ? undefined : n;
}
const nationIn = (field: string | null): Nation | undefined => NATION_OF[printed(field)];
/** Signs that only some names and texts of the list have, icons between other brackets, and remarks that no card has. */
const SIGNS: [RegExp, string][] = [
  [/[＜〈]/g, '<'],
  [/[＞〉]/g, '>'],
  [/（/g, '('],
  [/）/g, ')'],
  [/＋/g, '+'],
  [/[－‐]/g, '-'],
  [/[＊✽]/g, '*'],
  [/①/g, '(1)'],
  [/<(Call Cost|Critical|Double Attack|Soulguard)>/g, '[$1]'],
  [/<(Heal|Over) Trigger>/g, '[$1]'],
  [/\[(Explosive|Version)(Growth|Up)\]/g, '[$1 $2]'],
  [/\s+\]/g, ']'],
  [/ {2,}/g, ' '],
  // The reminder of [Soulguard], which ends with the icon of a circle and lacks the bracket behind it
  [/(\(When this unit would leave a \(RC\), [^()]+ stay on the \(RC\))(?!\))/g, '$1)'],
  [/^\s*Updated:? Text\s*$/gim, ''],
];
const clean = (html: string): string =>
  SIGNS.reduce((so, [from, to]) => so.replace(from, to), plain(html))
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .trim();

/** The World of a card in front of its text. */
const WORLD = /^<([^<>\n]+)>\s*\n/;
/** The shield of an order that can guard "as a trigger unit", which only its text has. */
const GUARDIAN = /can be called to \(GC\) as a trigger unit, .*?\bGrade 0 ?\/ ?\[Shield\](\d+) guardian/;

function entryOf(printing: Printing, set: string, problems: string[]): Entry {
  const id = numberOf(printing.card_number, set);
  const mistake = MISTAKES[id];
  const { kind, order } = { ...KINDS[printing.card_kind]!, ...mistake };
  const said = clean(printing.text ?? '');
  const text = entriesOf(said.replace(WORLD, '')).map(mendHeadings);
  const card: Entry = {
    id,
    name: clean(printing.card_name),
    nation: mistake?.nation === undefined ? (nationIn(printing.country) ?? null) : mistake.nation,
    kind,
    grade: mistake?.grade ?? numberIn(printing.grade) ?? 0,
    power: 0,
    shield: null,
    critical: 0,
    drive: 1,
    text,
    set,
    rarity: printed(printing.rare),
    lines: [],
    art: printing.picture,
  };
  const second = nationIn(printing.country2);
  if (second) card.secondNation = second;
  const marks = marksOf(text);
  if (kind === 'order') {
    card.order = order!;
    card.shield = numberIn(GUARDIAN.exec(text.join('\n'))?.[1] ?? null) ?? null;
    marks.unshift(...orderMarks(id));
  }
  if (marks.length) card.tags = marks;
  // The list also files what is printed below the kind of an order under its races.
  const races = (raceOf(id, clean(printed(printing.tribe))) ?? '')
    .split('/')
    .map((race) => race.trim())
    .filter((race) => race && !marks.includes(race.toLowerCase()));
  if (races.length) card.race = races.join('/');
  const world = WORLD.exec(said)?.[1] ?? worldOf(id);
  if (world) card.world = world;
  const trigger = /critical|draw|front|heal|over/i.exec(printing.card_trigger ?? '')?.[0];
  if (trigger) card.trigger = trigger.toLowerCase() as Entry['trigger'] & string;
  const isSentinel = text.some((entry) => entry.startsWith('[CONT]:Sentinel'));
  if (kind !== 'unit') return isSentinel ? { ...card, sentinel: true } : card;

  const power = powerOf(id) ?? numberIn(printing.power);
  if (power === undefined) problems.push(`no power: ${id} ${card.name}`);
  else card.power = power;
  card.shield = mistake?.shield === undefined ? (numberIn(printing.shield) ?? null) : mistake.shield;
  card.critical = numberIn(printing.critical) ?? 1;
  const icons = printing.skill_icon ?? '';
  if (icons.includes('Boost')) card.boost = true;
  if (icons.includes('Intercept')) card.intercept = true;
  if (icons.includes('Twin Drive')) card.drive = 2;
  if (icons.includes('Triple Drive')) card.drive = 3;
  if (mistake?.persona ?? icons.includes('Persona Ride')) card.persona = true;
  if (isSentinel) card.sentinel = true;
  return card;
}

/** Plain numbers come first, then the EX ones of a set that guests share, and special printings last. */
const rank = ({ id }: Entry): number => (/\/\d+[A-E]?$/.test(id) ? 0 : /\/EX\d+$/.test(id) ? 1 : 2);

/**
 * Every guest once, as its earliest ordinary printing has it, by the key of its name. What the list lacks is added to
 * the problems.
 */
export async function guestCards(problems: string[]): Promise<Map<string, Entry>> {
  const cards = new Map<string, Entry>();
  for (const set of Object.keys(PRODUCTS)) {
    const entries = (await printingsOf(set))
      .filter(({ card_kind, card_number }) => KINDS[card_kind] && isGuest(numberOf(card_number, set)))
      .map((printing) => entryOf(printing, set, problems))
      .filter(({ name }) => !OTHER_SPELLINGS.includes(name))
      .sort((a, b) => rank(a) - rank(b) || a.id.localeCompare(b.id, 'en', { numeric: true }));
    for (const entry of entries) {
      const key = nameKey(entry.name) + versionOf(entry.id);
      if (!cards.has(key)) cards.set(key, entry);
    }
  }
  return cards;
}
