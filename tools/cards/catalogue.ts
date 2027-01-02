/**
 * All cards of the Standard format: Vanguard's own as the public TCGplayer catalogue has them, mirrored at tcgcsv.com,
 * and the guests from the official list, with everything put right that the printed cards say otherwise. Downloads are
 * cached in `.cache/`.
 */
import { isDeepStrictEqual } from 'node:util';
import { type LineId, RIDE_LINES } from '#cards/lines.ts';
import { type CardDef, isInName, racesOf } from '#engine/types.ts';
import { download } from './download.ts';
import {
  canonicalName,
  type Entry,
  mendHeadings,
  nameKey,
  normalizeCard,
  numberOf,
  type RawProduct,
} from './normalize.ts';
import { guestCards } from './official.ts';
import { OVERRIDES } from './overrides/index.ts';
import {
  belongs,
  FROZEN_ON,
  isGuest,
  isNewVersion,
  isStandard,
  LINE_NAMES,
  NATION_OF,
  NEW,
  OUTDATED,
  setCode,
} from './pool.ts';
import { clanOf, iconOf, nationsOf, raceOf } from './prints.ts';

const SOURCE = 'https://tcgcsv.com/tcgplayer/16';

/** Every card by the key of its name, and a new version of a card behind the old one. */
type Catalogue = Map<string, Entry>;
/** All cards with a name. */
const named = (catalogue: Catalogue, name: string): Entry[] =>
  [nameKey(name), nameKey(name) + NEW].flatMap((key) => catalogue.get(key) ?? []);

const problems: string[] = [];

/** Names in quotes, without quoted ability text. A name may begin with a part in quotes: ""Wooden Sword" Ryu". */
const quotedNames = (card: CardDef): string[] =>
  [...card.text.join('\n').matchAll(/"((?:"(?=\S)[^"\n]+")?[^"\n]{3,70})"/g)]
    .map((m) => m[1]!)
    .filter((s) => !s.startsWith('['));

/** The Flag that a Buddyfighter is ridden from, which has the name of their world. */
const flagOf = (card: CardDef): string[] =>
  card.race?.includes('Buddyfighter') && card.world ? [card.world] : [];

/** The markers that a card is about. */
const markersOf = (card: CardDef): string[] =>
  [...card.text.join('\n').matchAll(/\b[A-Z]\w+ marker/g)].map(([marker]) => marker);

/** The vanguards that a card asks for by their race, such as "<P3> vanguard". */
const vanguardsOf = (card: CardDef): string[] => card.text.join('\n').match(/<[^<>\n]+> vanguard\b/g) ?? [];

// ── Reading the catalogue ────────────────────────────────────────────────────────────────────────

interface Group {
  groupId: number;
  abbreviation: string | null;
  publishedOn: string;
}

async function resultsOf<T>(path: string): Promise<T[]> {
  const body = await download(`${SOURCE}/${path}`, `tcgcsv/${path.replaceAll('/', '_')}.json`);
  return (JSON.parse(body.toString()) as { results: T[] }).results;
}
const productsOf = ({ groupId }: Group): Promise<RawProduct[]> => resultsOf(`${groupId}/products`);

const fieldOf = (product: RawProduct, name: string): string =>
  product.extendedData?.find((field) => field.name === name)?.value ?? '';

/** Every card of Vanguard's own once, as its earliest ordinary printing has it. */
async function loadCatalogue(): Promise<Catalogue> {
  const groups = (await resultsOf<Group>('groups'))
    .map((g) => ({ ...g, code: setCode(g.abbreviation), date: g.publishedOn.slice(0, 10) }))
    .filter((g) => isStandard(g.code) && g.date <= FROZEN_ON)
    // Promo sets carry an early date but reprint later cards, so they are only a fallback.
    .sort(
      (a, b) => Number(/-PR$/.test(a.code)) - Number(/-PR$/.test(b.code)) || a.date.localeCompare(b.date),
    );

  const cards: Catalogue = new Map();
  const printings = new Map<string, string[]>();
  for (const group of groups) {
    for (const product of await productsOf(group)) {
      if (OUTDATED.test(product.name)) continue;
      const nation = NATION_OF[fieldOf(product, 'Nation')] ?? null;
      const name = canonicalName(product.name);
      const key = nameKey(name) + (isNewVersion(group.code, name) ? NEW : '');
      const known = cards.get(key);
      printings.set(key, [...(printings.get(key) ?? []), numberOf(fieldOf(product, 'Number'), group.code)]);
      if (known?.art && known.text.length > 0) continue;
      const card = normalizeCard(product, group.code, nation);
      if (!card || !belongs(card)) continue;
      if (!known) cards.set(key, card);
      else {
        // Trial decks print some cards with a line of flavour only. The picture comes from where the text stands.
        const saysMore = known.text.length === 0 && card.text.length > 0;
        if (saysMore) known.text = card.text;
        if (card.art && (saysMore || !known.art)) known.art = card.art;
      }
    }
  }
  for (const [key, card] of cards) {
    const icon = iconOf(printings.get(key) ?? []);
    if (icon) card.tags = [...(card.tags ?? []), icon];
  }
  return cards;
}

/** Adds the guests. Where the catalogue has a picture of one, it is larger than the official one. */
async function addGuests(catalogue: Catalogue): Promise<void> {
  const guests = await guestCards(problems);
  const sets = new Set([...guests.values()].map(({ id }) => id.split('/')[0]!));
  const pictures = new Map<string, number>();
  for (const group of await resultsOf<Group>('groups')) {
    const set = setCode(group.abbreviation);
    if (!sets.has(set)) continue;
    for (const product of await productsOf(group)) {
      const number = numberOf(fieldOf(product, 'Number'), set);
      if (product.imageCount && !pictures.has(number)) pictures.set(number, product.productId);
    }
  }
  for (const [key, guest] of guests) {
    guest.art = pictures.get(guest.id) ?? guest.art!;
    if (catalogue.has(key)) problems.push(`${guest.id} has the name of another card: ${guest.name}`);
    catalogue.set(key, guest);
  }
}

/** Puts right what the catalogue says otherwise than the printed cards. */
function correct(catalogue: Catalogue): void {
  for (const card of catalogue.values()) {
    const [nation, second] = nationsOf(card.id, card.nation);
    card.nation = nation;
    if (second) card.secondNation = second;
    card.race = raceOf(card.id, card.race);
    card.clan = clanOf(card.id);
    if (!card.race) delete card.race;
    if (!card.clan) delete card.clan;
  }
  // Some races stand in square brackets.
  const races = new Set([...catalogue.values()].flatMap(({ race }) => race?.split('/') ?? []));
  for (const card of catalogue.values())
    card.text = card.text.map((entry) =>
      mendHeadings(entry).replace(/\[([^\]\d]+)\]/g, (mark, race) => (races.has(race) ? `<${race}>` : mark)),
    );
}

/** Puts right what is wrong in both sources. */
function override(catalogue: Catalogue): void {
  for (const [name, patch] of Object.entries(OVERRIDES)) {
    const card = catalogue.get(nameKey(name));
    if (!card) {
      problems.push(`correction of an unknown card: ${name}`);
      continue;
    }
    for (const [field, right] of Object.entries(patch))
      if (isDeepStrictEqual(card[field as keyof Entry], right))
        problems.push(`needless correction: ${name}, ${field}`);
    Object.assign(card, patch);
  }
}

/** Finds the cards of each ride line, by what they are called and what their texts name. */
function assignLines(catalogue: Catalogue): void {
  const add = (card: Entry, line: string): boolean => {
    if (card.lines.includes(line)) return false;
    card.lines.push(line);
    return true;
  };
  for (const { id, nation } of RIDE_LINES) {
    const all = [...catalogue.values()].filter(
      (c) => !nation || c.nation === nation || c.secondNation === nation,
    );
    const mentions = (s: string): boolean => LINE_NAMES[id].some((name) => isInName(name, s));
    const members = all.filter((c) =>
      [c.name, ...(c.tags ?? []), ...racesOf(c), ...quotedNames(c), ...markersOf(c), ...vanguardsOf(c)].some(
        mentions,
      ),
    );
    if (members.length < 3) problems.push(`${nation}/${id}: only ${members.length} cards`);
    for (const card of members) add(card, id);
    // Orders and ride-deck pieces that those cards name exactly, and Flags, but neither a card that one of them is regarded
    // as, nor the crests, which suit every line.
    for (const card of members)
      for (const name of [...quotedNames(card), ...flagOf(card)]) {
        if (card.text.some((entry) => entry.includes(`regarded as "${name}"`))) continue;
        for (const card of named(catalogue, name))
          if (card.kind !== 'crest' && (!nation || card.nation === nation || card.nation === null))
            add(card, id);
      }
    // Lower grades of a ride line often name only the next card of it: "When this unit is rode upon by "…"".
    for (let more = true; more; ) {
      more = false;
      for (const card of all)
        for (const [, name] of card.text
          .join('\n')
          .matchAll(/rode upon by "((?:[^"]|"[^"]*"(?=[^,]*"))+)"/g)) {
          const next = catalogue.get(nameKey(name!));
          if (next?.persona && next.lines.includes(id)) more = add(card, id) || more;
          else if (next && next.grade < 3 && next.lines.includes(id)) more = add(card, id) || more;
        }
    }
  }
  // A guest is played in the line it is called after, whatever else it names.
  for (const { id, name, lines } of catalogue.values()) {
    const isOwn = (line: string): boolean => LINE_NAMES[line as LineId].some((part) => isInName(part, name));
    if (isGuest(id)) lines.sort((a, b) => Number(isOwn(b)) - Number(isOwn(a)));
  }
}

/** Every card once, and what was found to be wrong on the way. */
export async function standardCards(): Promise<{ cards: Entry[]; problems: string[] }> {
  const catalogue = await loadCatalogue();
  correct(catalogue);
  await addGuests(catalogue);
  override(catalogue);
  assignLines(catalogue);
  const cards = [...catalogue.values()];
  const names = new Map<string, string>();
  for (const { id, name } of cards) {
    if (names.has(id)) problems.push(`${id} is the number of "${names.get(id)}" and "${name}"`);
    names.set(id, name);
  }
  // Some guests have a [Power] of 0. Those that lack one are among the problems already.
  for (const { id, name, kind, trigger, power } of cards)
    if (kind === 'unit' && !trigger && power === 0 && !isGuest(id)) problems.push(`no power: ${id} ${name}`);
  return { cards, problems };
}
