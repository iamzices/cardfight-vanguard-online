/**
 * Writes the card data in `src/cards/data`: every card of the Standard format, a file for each nation. The cards come
 * from the public TCGplayer catalogue mirrored at tcgcsv.com, and those of other series from the official list of
 * Bushiroad. Everything that these get wrong is put right on the way. `art.json` tells `pictures.ts` where to find the
 * picture of each card. Downloads are cached in `.cache/`, so running it again is cheap and works offline. What it
 * changes shows in `git diff`, one line for each card.
 *
 *   node tools/cards/import.ts
 */
import { writeFile } from 'node:fs/promises';
import { NATIONS } from '#engine/types.ts';
import { standardCards } from './catalogue.ts';

const DATA = new URL('../../src/cards/data/', import.meta.url);
const ART = new URL('./art.json', import.meta.url);

const { cards, problems } = await standardCards();
cards.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));

for (const nation of [...NATIONS, null]) {
  const own = cards.filter((card) => card.nation === nation);
  const lines = own.map(({ set: _, art: __, ...card }) => JSON.stringify(card));
  await writeFile(new URL(`${nation ?? 'any-nation'}.json`, DATA), `[\n${lines.join(',\n')}\n]\n`);
  console.log(`${nation ?? 'any nation'}: ${own.length} cards`);
}
const art = Object.fromEntries(cards.map((card) => [card.id, card.art]));
await writeFile(ART, `${JSON.stringify(art, null, 2)}\n`);
for (const problem of problems) console.log('  !', problem);
