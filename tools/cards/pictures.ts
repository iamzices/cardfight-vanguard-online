/**
 * Stores the picture of every printed card in `public/pictures`, at one size for the table and lists and one for reading.
 * The files are part of the project, so the game depends on nobody else's server.
 *
 *   node tools/cards/pictures.ts                      add what is missing, remove what is no longer needed
 *   node tools/cards/pictures.ts --all                make every one again
 *   node tools/cards/pictures.ts --from <folder>   use your own originals instead, named like D-BT05-005.png
 *
 * Originals come from the same sources as the card data and are cached in `.cache/`.
 */
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { FACES } from '#cards/pool.ts';
import type { CardDef } from '#engine/types.ts';
import known from './art.json' with { type: 'json' };
import { download } from './download.ts';
import { officialPicture } from './official.ts';

const CATALOGUE = 'https://tcgplayer-cdn.tcgplayer.com/product';
const OUTPUT = new URL('../../public/pictures/', import.meta.url);

/** Widths in pixels. A card measures 59 by 86 mm. */
const WIDTHS = [240, 500];
const HEIGHT = 729 / 500;
/** Higher adds weight, but nothing that can be seen even in the smallest print. More effort only takes longer. */
const AVIF = { quality: 50, effort: 2 };

const { values: options } = parseArgs({ options: { from: { type: 'string' }, all: { type: 'boolean' } } });

/** Cards that are numbered one after the other in their set, as in the catalogue. */
const inARow = (set: string, from: number, to: number, art: number): [string, number][] =>
  Array.from({ length: to - from + 1 }, (_, i) => [set + String(from + i).padStart(2, '0'), art + i]);

/**
 * The catalogue's number for the picture of each card, or where the official list has it. Tokens and markers are not in
 * the card data.
 */
const ART = new Map<string, number | string>([
  ...Object.entries(known),
  ['DZ-BT06/T01', 620022],
  // Crests of vanguards that can stride
  ['D-SS03/T03', 484438],
  ['D-SS04/019', 498716],
  ['D-SS09/T01', 540698],
  ['D-SS10/T01', 540739],
  ['DZ-SS02/T01', 612015],
  ['DZ-SS03/T01', 612046],
  ['DZ-SS10/T01', 652394],
  // Crests of Touken Danshi
  ['D-TB04/092', 551816],
  ['D-TB04/093', 551817],
  ['D-TB04/094', 551818],
  ['D-TB04/095', 551819],
  ['D-TB04/096', 551820],
  ['D-TB04/097', 551821],
  ['D-TB04/098', 551822],
  // Other crests, tokens, and markers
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
  ['MARKER/crimson-moon', known['DZ-BT17/066']],
  ['D-BT13/EX20', 529674],
  ['DZ-BT02/EX31', 556189],
  ['D-TB03/168', 283846],
  ['DZ-BT11/EX32', 667897],
  ['DZ-BT11/EX33', 667898],
  ['DZ-BT13/EX35', 692906],
  ['DZ-TB01/T01', 663723],
  ['DZ-TB02/T01', 683455],
  ['DZ-TB03/T01', 734883],
  ['TOKEN/zerith-fantome', known['DZ-BT14/016']],
  ['TOKEN/shadow-army', 519737],
  ['TOKEN/persona-shield', 629019],
  ['TOKEN/moon-gate', 734419],
  ['MARKER/dragontree', 489859],
  ['MARKER/infinity-eyes', 588120],
  // Arcana markers, personas, and the set orders of their teams
  ...inARow('DZ-TBP02/AR', 1, 23, 736896),
  ...inARow('DZ-TBP02/AR', 45, 47, 736940),
  ...inARow('DZ-TBP02/T', 1, 50, 737130),
  ...inARow('DZ-TBP02/T', 51, 53, 737230),
]);

/** Originals that stand on white, with a strip of eight pixels on either side. */
const ON_WHITE = new Set(['D-PR/1261', 'D-PR/1263', 'D-PR/1265', 'D-PR/1273', 'D-PR/1275', 'D-PR/1277']);

/** Originals of sideways cards that stand on end already, but upside down. */
const UPSIDE_DOWN = new Set([
  'DZ-BT01/EX36',
  'DZ-BT01/EX37',
  'DZ-BT01/EX38',
  'DZ-BT01/EX39',
  'DZ-BT01/EX40',
  'DZ-BT01/EX41',
]);

const fileName = (card: CardDef): string => card.id.replace('/', '-');

async function original(card: CardDef): Promise<Buffer> {
  if (options.from) {
    const found = (await readdir(options.from)).find((f) => f.replace(/\.\w+$/, '') === fileName(card));
    if (!found) throw new Error(`not in ${options.from}`);
    return readFile(`${options.from}/${found}`);
  }
  const art = ART.get(card.id);
  if (!art) throw new Error('not in the sources');
  return typeof art === 'string'
    ? officialPicture(art)
    : download(`${CATALOGUE}/${art}_in_1000x1000.jpg`, `pictures/${art}.jpg`);
}

/** The cards that have to do without a picture, and why. */
const missing: string[] = [];
let made = 0;

for (const width of WIDTHS) await mkdir(new URL(`${width}/`, OUTPUT), { recursive: true });

async function store(card: CardDef): Promise<void> {
  const target = (width: number): string => fileURLToPath(new URL(`${width}/${fileName(card)}.avif`, OUTPUT));
  if (!options.all && !options.from && WIDTHS.every((width) => existsSync(target(width)))) return;
  let picture: Buffer;
  try {
    picture = await original(card);
  } catch (error) {
    missing.push(`${card.id} ${card.name}: ${(error as Error).message}`);
    return;
  }
  const { width = 0, height = 0 } = await sharp(picture).metadata();
  // Some cards are printed sideways. They lie in their piles like every other.
  const isSideways = width > height;
  const [across, down] = isSideways ? [height, width] : [width, height];
  const strip = !options.from && ON_WHITE.has(card.id) ? 8 : 0;
  for (const wide of WIDTHS)
    await sharp(picture)
      .rotate(isSideways ? 270 : UPSIDE_DOWN.has(card.id) ? 180 : 0)
      .extract({ left: strip, top: 0, width: across - 2 * strip, height: down })
      // A few originals are slightly squashed; every card has the same proportions.
      .resize(wide, Math.round(wide * HEIGHT), { fit: 'fill' })
      .avif(AVIF)
      .toFile(target(wide));
  made += 1;
}

// A few at a time: gentle on the source, and it keeps every processor busy.
const all = new Set(FACES.filter(({ printed }) => !printed));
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
