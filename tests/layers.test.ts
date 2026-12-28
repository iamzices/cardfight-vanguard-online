/** Keeps the parts of the source apart: which of them may use which. */
import { globSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { expect, test } from 'vitest';

/** From the lowest to the highest. Each knows those before it, and nothing of those after it. */
const PARTS = [
  'engine',
  'cards',
  'ai',
  'match',
  'app/name.ts',
  'app/state',
  'app/ui',
  'app/world',
  'app/cards',
  'app/page',
  'app/fx',
  'app/audio',
  'app/settings',
  'app/browse',
  'app/decks',
  'app/builder',
  'app/learn',
  'app/home',
  'app/play',
  'app/about',
  'app/match/core',
  'app/match/modes',
  'app/match/state',
  'app/match/parts',
  'app/match/table',
  'app/match/input',
  'app/match/effects',
  'app/match/controls',
  'app/match/notes',
  'app/match/sheets',
  'app/match',
  'app/App.tsx',
  'app/styles',
  'app/main.tsx',
];

const files = globSync('src/**/*.{ts,tsx,css}').map((file) =>
  file.replaceAll('\\', '/').slice('src/'.length),
);
const IMPORT = /(import type[^']*?|from|import|import\(|new URL\()\s*'([^']+)'/g;

/** Everything a file names, as paths below `src`, or as the name of a package. */
const namedIn = (file: string) =>
  [...readFileSync(`src/${file}`, 'utf8').matchAll(IMPORT)].map(([, how = '', path = '']) => ({
    how,
    to: path.startsWith('.')
      ? posix.join(posix.dirname(file), path)
      : path.replace(/^#(\w+)$/, '#$1/index.ts').replace(/^#/, ''),
  }));

function heightOf(file: string): number {
  const height = PARTS.findIndex((part) => file === part || file.startsWith(`${part}/`));
  if (height < 0) throw new Error(`Belongs to no part: ${file}`);
  return height;
}

test('no part knows of one above it', () => {
  const known = new Set(files);
  const wrong = files.flatMap((file) =>
    namedIn(file)
      .filter(({ to }) => known.has(to) && heightOf(to) > heightOf(file))
      .map(({ to }) => `${file} names ${to}`),
  );
  expect(wrong).toEqual([]);
});

test('only the app is made for a screen', () => {
  const wrong = files.filter(
    (file) => !file.startsWith('app/') && namedIn(file).some(({ to }) => /^(react|zustand)\b/.test(to)),
  );
  expect(wrong).toEqual([]);
});

test('the page never loads what only the worker that runs a match needs', () => {
  const loaded = new Set<string>();
  const load = (file: string): void => {
    if (loaded.has(file) || !files.includes(file)) return;
    loaded.add(file);
    for (const { how, to } of namedIn(file))
      if (how !== 'new URL(' && !how.startsWith('import type')) load(to);
  };
  load('app/main.tsx');
  expect(loaded.size).toBeGreaterThan(200);
  expect([...loaded].filter((file) => /^(cards\/(reader|scripts)|ai(?!\/level\.ts))\//.test(file))).toEqual(
    [],
  );
});
