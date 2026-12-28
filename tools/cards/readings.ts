/**
 * Shows which cards a change to the reader's phrases reads differently, meant or not. The first run writes down by which
 * phrases every text is read, and the next ones compare with that.
 *
 *   node tools/cards/readings.ts                         compares with .cache/readings.json, or writes it
 *   node tools/cards/readings.ts .cache/before.json      the same with another file
 *
 * It says nothing about a phrase that is still there and now means something else: only tests can do that.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { CARDS } from '#cards';
import { explainCard } from '#cards/reader/index.ts';

type Readings = Record<string, string[]>;

const file = process.argv[2] ?? '.cache/readings.json';
const now: Readings = Object.fromEntries(CARDS.map((card) => [card.id, explainCard(card)]));

/** The phrases that only one of two readings has. */
function difference(was: string, is: string): { gone: string[]; added: string[] } {
  const added = is.split('\n').map((line) => line.trim());
  const gone = was
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => {
      const at = added.indexOf(line);
      if (at >= 0) added.splice(at, 1);
      return at < 0;
    });
  return { gone, added };
}

/** Takes out phrases that only have other words now: each stands wherever one that is gone has been. */
function* renamed(changes: { gone: string[]; added: string[] }[]): Iterable<string> {
  const count = (lines: string[], line: string): number => lines.filter((other) => other === line).length;
  const kept = new Set(changes.flatMap(({ gone }) => gone));
  for (const phrase of new Set(changes.flatMap(({ added }) => added))) {
    const places = changes.filter(({ added }) => added.includes(phrase));
    const before = places[0]!.gone.find((line) =>
      places.every(({ gone, added }) => count(gone, line) >= count(added, phrase)),
    );
    if (!before || !kept.has(before) || places.length < 2) continue;
    for (const { gone, added } of places)
      while (added.includes(phrase)) {
        added.splice(added.indexOf(phrase), 1);
        gone.splice(gone.indexOf(before), 1);
      }
    yield `${places.length} times other words:\n- ${before}\n+ ${phrase}`;
  }
}

if (!existsSync(file)) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(now));
  console.log(`The readings of ${CARDS.length} cards are in ${file}`);
} else {
  const before = JSON.parse(readFileSync(file, 'utf8')) as Readings;
  const found = CARDS.flatMap(({ id, name }) =>
    now[id]!.flatMap((reading, i) => {
      const was = before[id]?.[i] ?? '';
      return was === reading ? [] : [{ card: `${id} ${name}`, ...difference(was, reading) }];
    }),
  );
  for (const words of renamed(found)) console.log(`\n${words}`);
  const changes = new Map<string, string[]>();
  for (const { card, gone, added } of found) {
    const change = [...gone.map((line) => `- ${line}`), ...added.map((line) => `+ ${line}`)].join('\n');
    if (change) changes.set(change, [...(changes.get(change) ?? []), card]);
  }
  for (const [change, cards] of [...changes].sort((a, b) => b[1].length - a[1].length))
    console.log(
      `\n${cards.length}: ${cards.slice(0, 6).join(', ')}${cards.length > 6 ? ', …' : ''}\n${change}`,
    );
  console.log(`\n${new Set([...changes.values()].flat()).size} cards are read differently`);
}
