/**
 * All cards of the Standard format as the public TCGplayer catalogue has them, mirrored at tcgcsv.com, with everything
 * put right that the printed cards say otherwise. Downloads are cached in `.cache/`.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { RIDE_LINES } from '#cards/lines.ts';
import type { CardDef } from '#engine/types.ts';
import {
  canonicalName,
  type Entry,
  mendHeadings,
  nameKey,
  normalizeCard,
  numberOf,
  type RawProduct,
} from './normalize.ts';
import { OVERRIDES } from './overrides/index.ts';
import {
  belongs,
  FROZEN_ON,
  isNewVersion,
  isStandard,
  LINE_NAMES,
  NATION_OF,
  OUTDATED,
  setCode,
} from './pool.ts';
import { clanOf, iconOf, nationsOf, raceOf } from './prints.ts';

const SOURCE = 'https://tcgcsv.com/tcgplayer/16';
const CACHE = new URL('../../.cache/tcgcsv/', import.meta.url);

/** Every card by the key of its name, and a new version of a card behind the old one. */
type Catalogue = Map<string, Entry>;
const NEW = ' new';
/** All cards with a name. */
const named = (catalogue: Catalogue, name: string): Entry[] =>
  [nameKey(name), nameKey(name) + NEW].flatMap((key) => catalogue.get(key) ?? []);

const problems: string[] = [];

/** Names in quotes, without quoted ability text. */
const quotedNames = (card: CardDef): string[] =>
  [...card.text.join('\n').matchAll(/"([^"\n]{3,70})"/g)].map((m) => m[1]!).filter((s) => !s.startsWith('['));

/** The markers that a card is about. */
const markersOf = (card: CardDef): string[] =>
  [...card.text.join('\n').matchAll(/\b[A-Z]\w+ marker/g)].map(([marker]) => marker);

// ── Reading the catalogue ────────────────────────────────────────────────────────────────────────

interface Group {
  groupId: number;
  abbreviation: string | null;
  publishedOn: string;
}

async function cached<T>(path: string): Promise<T> {
  const file = new URL(`${path.replaceAll('/', '_')}.json`, CACHE);
  try {
    return JSON.parse(await readFile(file, 'utf8')) as T;
  } catch {
    const response = await fetch(`${SOURCE}/${path}`, {
      headers: { 'User-Agent': 'card-import/1.0' },
    });
    if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
    const body = await response.text();
    await mkdir(CACHE, { recursive: true });
    await writeFile(file, body);
    await new Promise((resolve) => setTimeout(resolve, 150));
    return JSON.parse(body) as T;
  }
}

/** Every card of the format once, as its earliest ordinary printing has it. */
async function loadCatalogue(): Promise<Catalogue> {
  const groups = (await cached<{ results: Group[] }>('groups')).results
    .map((g) => ({ ...g, code: setCode(g.abbreviation), date: g.publishedOn.slice(0, 10) }))
    .filter((g) => isStandard(g.code) && g.date <= FROZEN_ON)
    // Promo sets carry an early date but reprint later cards, so they are only a fallback.
    .sort(
      (a, b) => Number(/-PR$/.test(a.code)) - Number(/-PR$/.test(b.code)) || a.date.localeCompare(b.date),
    );

  const cards: Catalogue = new Map();
  const printings = new Map<string, string[]>();
  for (const group of groups) {
    const { results } = await cached<{ results: RawProduct[] }>(`${group.groupId}/products`);
    for (const product of results) {
      if (OUTDATED.test(product.name)) continue;
      const field = (name: string): string => product.extendedData?.find((e) => e.name === name)?.value ?? '';
      const nation = NATION_OF[field('Nation')] ?? null;
      const name = canonicalName(product.name);
      const key = nameKey(name) + (isNewVersion(group.code, name) ? NEW : '');
      const known = cards.get(key);
      printings.set(key, [...(printings.get(key) ?? []), numberOf(field('Number'), group.code)]);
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

/** Puts right what the printed cards say otherwise. */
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
    const mentions = (s: string): boolean => LINE_NAMES[id].some((name) => s.includes(name));
    const members = all.filter((c) =>
      [c.name, ...(c.tags ?? []), ...quotedNames(c), ...markersOf(c)].some(mentions),
    );
    if (members.length < 3) problems.push(`${nation}/${id}: only ${members.length} cards`);
    for (const card of members) add(card, id);
    // Orders and ride-deck pieces that those cards name exactly
    for (const card of members)
      for (const name of quotedNames(card)) {
        for (const card of named(catalogue, name))
          if (!nation || card.nation === nation || card.nation === null) add(card, id);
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
}

/** Every card once, and what was found to be wrong on the way. */
export async function standardCards(): Promise<{ cards: Entry[]; problems: string[] }> {
  const catalogue = await loadCatalogue();
  correct(catalogue);
  assignLines(catalogue);
  const cards = [...catalogue.values()];
  const names = new Map<string, string>();
  for (const { id, name } of cards) {
    if (names.has(id)) problems.push(`${id} is the number of "${names.get(id)}" and "${name}"`);
    names.set(id, name);
  }
  for (const { id, name, kind, trigger, power } of cards)
    if (kind === 'unit' && !trigger && power === 0) problems.push(`no power: ${id} ${name}`);
  return { cards, problems };
}
