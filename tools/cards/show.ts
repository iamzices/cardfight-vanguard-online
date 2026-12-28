/**
 * Prints cards for reading.
 *
 *   node tools/cards/show.ts D-BT02/001 Trickstar       by id, or by part of the name
 *   node tools/cards/show.ts --line varga
 *   node tools/cards/show.ts --nation stoicheia --staples
 *   node tools/cards/show.ts --missing                   cards that are not understood, and where the reader got stuck
 *   node tools/cards/show.ts --read D-BT02/001          by which phrases the reader has understood a text
 */
import { parseArgs } from 'node:util';
import { CARDS, isUnderstood } from '#cards';
import { explainCard, isRead, readCard } from '#cards/reader/index.ts';
import type { CardDef } from '#engine';
import { isSelected, SELECTION } from './select.ts';

const { values, positionals: words } = parseArgs({
  allowPositionals: true,
  options: {
    ...SELECTION,
    staples: { type: 'boolean' },
    missing: { type: 'boolean' },
    read: { type: 'boolean' },
  },
});

const kindOf = (c: CardDef): string => {
  if (c.kind === 'order') return `${c.order} order`;
  if (c.trigger) return `${c.trigger} trigger`;
  return c.token ? 'token' : c.kind;
};

/** Everything but the text, in one line. */
function headline(c: CardDef): string {
  const facts = [c.id, `"${c.name}"`, `G${c.grade}`, kindOf(c)];
  if (c.kind === 'unit') {
    facts.push(`${c.power}/${c.shield ?? '-'}`);
    if (c.critical !== 1) facts.push(`C${c.critical}`);
    if (c.drive > 1) facts.push(`D${c.drive}`);
    for (const skill of ['persona', 'boost', 'intercept'] as const) if (c[skill]) facts.push(skill);
  }
  if (c.race) facts.push(`<${c.race}>`);
  for (const tag of c.tags ?? []) facts.push(`#${tag}`);
  if (c.lines.length) facts.push(`[${c.lines}]`);
  return facts.join(' ');
}

const wanted = (c: CardDef): boolean =>
  !(values.staples && c.lines.length) &&
  !(values.missing && isUnderstood(c)) &&
  (!words.length || words.some((w) => c.id === w || c.name.includes(w)));

for (const card of CARDS.filter(isSelected(values)).filter(wanted)) {
  console.log(`\n${headline(card)}`);
  if (values.read) console.log(explainCard(card).join('\n'));
  else for (const text of card.text) console.log(`  ${text.replaceAll('\n', '\n    ')}`);
  const read = isUnderstood(card) || readCard(card);
  if (read !== true && !isRead(read)) console.log(`  → ${read.words.slice(read.at, read.at + 80)}`);
}
