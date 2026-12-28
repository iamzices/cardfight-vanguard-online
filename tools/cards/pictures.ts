/**
 * Stores the picture of every printed card in `public/pictures`, at one size for the table and lists and one for reading.
 * The files are part of the project, so the game depends on nobody else's server.
 *
 *   node tools/cards/pictures.ts                      add what is missing, remove what is no longer needed
 *   node tools/cards/pictures.ts --all                make every one again
 *   node tools/cards/pictures.ts --from <folder>   use your own originals instead, named like D-BT05-005.png
 *
 * Originals come from the same public catalogue as the card data and are cached in `.cache/`.
 */
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { FACES } from '#cards/pool.ts';
import type { CardDef } from '#engine/types.ts';
import catalogued from './art.json' with { type: 'json' };

const SOURCE = 'https://tcgplayer-cdn.tcgplayer.com/product';
const CACHE = new URL('../../.cache/pictures/', import.meta.url);
const OUTPUT = new URL('../../public/pictures/', import.meta.url);

/** Widths in pixels. A card measures 59 by 86 mm. */
const WIDTHS = [240, 500];
const HEIGHT = 729 / 500;
/** Higher adds weight, but nothing that can be seen even in the smallest print. More effort only takes longer. */
const AVIF = { quality: 50, effort: 2 };

const { values: options } = parseArgs({ options: { from: { type: 'string' }, all: { type: 'boolean' } } });

/** The catalogue's number for the picture of each card. Tokens and markers are not in the card data. */
const ART = new Map<string, number>([
  ...Object.entries(catalogued),
  ['DZ-BT06/T01', 620022],
  // Crests of vanguards that can stride
  ['D-SS03/T03', 484438],
  ['D-SS04/019', 498716],
  ['D-SS09/T01', 540698],
  ['D-SS10/T01', 540739],
  ['DZ-SS02/T01', 612015],
  ['DZ-SS03/T01', 612046],
  ['DZ-SS10/T01', 652394],
  // Other tokens
  ['D-BT05/T01', 273933],
  ['D-BT09/T01', 489862],
  ['D-BT13/T01', 529683],
  ['DZ-BT10/T01', 658739],
  ['DZ-BT12/T01', 680224],
  ['DZ-BT13/T02', 692870],
  ['DZ-BT13/T03', 692871],
  ['DZ-BT14/T03', 702165],
  ['DZ-BT16/T01', 727509],
  ['DZ-BT16/T02', 727510],
  ['DZ-BT05/T02', 604406],
  ['DZ-BT14/T02', 702164],
  ['MARKER/x-ceed-net', 702166],
  ['DZ-BT17/T02', 734418],
  ['MARKER/infinity-lens', 734420],
  ['MARKER/crimson-moon', catalogued['DZ-BT17/066']],
  ['TOKEN/zerith-fantome', catalogued['DZ-BT14/016']],
  ['TOKEN/shadow-army', 519737],
  ['TOKEN/persona-shield', 629019],
  ['TOKEN/moon-gate', 734419],
  ['MARKER/dragontree', 489859],
  ['MARKER/infinity-eyes', 588120],
]);

/** Originals that stand on white, with a strip of eight pixels on either side. */
const ON_WHITE = new Set(['D-PR/1261', 'D-PR/1263', 'D-PR/1265', 'D-PR/1273', 'D-PR/1275', 'D-PR/1277']);

const fileName = (card: CardDef): string => card.id.replace('/', '-');

async function original(card: CardDef): Promise<Buffer | null> {
  if (options.from) {
    const found = (await readdir(options.from)).find((f) => f.replace(/\.\w+$/, '') === fileName(card));
    return found ? readFile(`${options.from}/${found}`) : null;
  }
  const art = ART.get(card.id);
  if (!art) return null;
  const file = new URL(`${art}.jpg`, CACHE);
  if (existsSync(file) && (await stat(file)).size > 5000) return readFile(file);
  const response = await fetch(`${SOURCE}/${art}_in_1000x1000.jpg`, {
    headers: { 'User-Agent': 'card-import/1.0' },
  });
  if (!response.ok) return null;
  const picture = Buffer.from(await response.arrayBuffer());
  await mkdir(CACHE, { recursive: true });
  await writeFile(file, picture);
  await new Promise((resolve) => setTimeout(resolve, 150));
  return picture;
}

const missing: string[] = [];
let made = 0;

for (const width of WIDTHS) await mkdir(new URL(`${width}/`, OUTPUT), { recursive: true });

async function store(card: CardDef): Promise<void> {
  const target = (width: number): string => fileURLToPath(new URL(`${width}/${fileName(card)}.avif`, OUTPUT));
  if (!options.all && !options.from && WIDTHS.every((width) => existsSync(target(width)))) return;
  const picture = await original(card);
  if (!picture) {
    missing.push(`${card.id} ${card.name}`);
    return;
  }
  const { width: across = 0, height: down = 0 } = await sharp(picture).metadata();
  const strip = !options.from && ON_WHITE.has(card.id) ? 8 : 0;
  for (const width of WIDTHS)
    await sharp(picture)
      .extract({ left: strip, top: 0, width: across - 2 * strip, height: down })
      // One card is printed sideways. It lies in its pile like every other.
      .rotate(across > down ? 270 : 0)
      // A few originals are slightly squashed; every card has the same proportions.
      .resize(width, Math.round(width * HEIGHT), { fit: 'fill' })
      .avif(AVIF)
      .toFile(target(width));
  made += 1;
}

// A few at a time: gentle on the source, and it keeps every processor busy.
const all = new Set(FACES);
const waiting = [...all];
await Promise.all(
  Array.from({ length: 3 }, async () => {
    for (let card = waiting.shift(); card; card = waiting.shift()) await store(card);
  }),
);

const wanted = new Set([...all].map((card) => `${fileName(card)}.avif`));
let bytes = 0;
for (const width of WIDTHS) {
  const folder = new URL(`${width}/`, OUTPUT);
  for (const file of await readdir(folder)) {
    if (wanted.has(file)) bytes += (await stat(new URL(file, folder))).size;
    else await rm(new URL(file, folder));
  }
}

console.log(`${made} pictures made; ${all.size} faces, ${(bytes / 1e6).toFixed(1)} MB in all`);
for (const card of missing) console.log(`  no picture: ${card}`);
