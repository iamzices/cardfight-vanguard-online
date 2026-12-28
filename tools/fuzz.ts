/**
 * Plays random matches and stops at the first inconsistency.
 *
 *   node tools/fuzz.ts                         all nations, 40 seconds
 *   node tools/fuzz.ts --nation stoicheia      ready-made and random decks of one nation
 *   node tools/fuzz.ts --line varga --seconds 20
 *   node tools/fuzz.ts --touch                 only by tapping, dragging and pressing what the table offers, and
 *                                              attacks have to end as the guard meter says
 *   node tools/fuzz.ts --seed "…"              replay one reported match
 */
import { parseArgs } from 'node:util';
import { CARDS } from '#cards';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { problemsOf } from '#cards/restrictions.ts';
import { type DeckList, NATIONS, type Nation } from '#engine';
import { nextInt, seedRng } from '#engine/rng.ts';
import { playRandomMatch } from '../tests/support/play.ts';
import { randomDeck } from '../tests/support/randomDeck.ts';
import { playByTouch } from '../tests/support/touches.ts';
import { isSelected, SELECTION } from './cards/select.ts';

const { values } = parseArgs({
  options: {
    ...SELECTION,
    seconds: { type: 'string', default: '40' },
    seed: { type: 'string' },
    touch: { type: 'boolean', default: false },
  },
});
const { line, seed: only } = values;
const playMatch = values.touch ? playByTouch : playRandomMatch;
const chosen = CARDS.filter(isSelected(values));
const nation = values.nation ?? (line && chosen.find((c) => c.nation)?.nation);
const nations: readonly Nation[] = nation ? NATIONS.filter((n) => n === nation) : NATIONS;
const ready = STARTER_DECKS.filter((d) => nations.includes(d.nation) && (!line || d.line === line));
for (const deck of ready) for (const p of problemsOf(deck)) console.log(`deck ${deck.id}: ${p.message}`);

function play(seed: string): void {
  const rng = seedRng(seed);
  const pick = (): DeckList => {
    const n = nations[nextInt(rng, nations.length)]!;
    const decks = ready.filter((d) => d.nation === n);
    return decks.length && nextInt(rng, 2) ? decks[nextInt(rng, decks.length)]! : randomDeck(n, rng, line);
  };
  const decks: [DeckList, DeckList] = [pick(), pick()];
  try {
    playMatch(decks, seed);
  } catch (error) {
    console.log(`FAILED --seed "${seed}": ${decks[0].name} against ${decks[1].name}`);
    console.log((error as Error).stack?.split('\n').slice(0, 12).join('\n'));
    process.exit(1);
  }
}

if (only) play(only);
else {
  const start = performance.now();
  let n = 0;
  // A fresh starting point every time, so that repeated runs keep covering new ground.
  const salt = Date.now().toString(36);
  while (performance.now() - start < Number(values.seconds) * 1000) play(`${salt}-${n++}`);
  console.log(`${n} matches without a problem`);
}
