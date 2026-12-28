/** Lists script problems: `node tools/cards/audit.ts [--nation x] [--line x]`. */
import { parseArgs } from 'node:util';
import { CARDS, cardDb } from '#cards';
import { auditCard } from '#cards/audit.ts';
import { isSelected, SELECTION } from './select.ts';

const { values } = parseArgs({ options: SELECTION });
const cards = CARDS.filter(isSelected(values));
let clean = 0;
for (const card of cards) {
  const issues = auditCard(card, cardDb.script(card.id));
  if (!issues.length) clean += 1;
  for (const issue of issues) console.log(`${card.id} ${card.name}: ${issue}`);
}
console.log(`${clean} of ${cards.length} cards are clean`);
if (clean < cards.length) process.exitCode = 1;
