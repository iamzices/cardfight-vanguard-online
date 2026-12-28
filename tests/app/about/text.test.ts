import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import * as text from '#app/about/text.ts';
import { NAME, START_TITLE } from '#app/name.ts';

const read = (file: string): string => readFileSync(new URL(`../../../${file}`, import.meta.url), 'utf8');

test('the words need no care when they are put into a file', () => {
  expect(JSON.stringify(Object.values(text))).not.toMatch(/[<>&]|\\"/);
});

test('the files that are no code call the site by its name', () => {
  expect(read('index.html')).toContain(`<title>${START_TITLE}</title>`);
  expect(read('index.html')).toContain(`<meta property="og:title" content="${NAME}" />`);
  expect(JSON.parse(read('public/manifest.webmanifest')).name).toBe(NAME);
});

test('the start page introduces the site in the words of the About page', () => {
  expect(read('index.html')).toContain(`<meta name="description" content="${text.LEAD} `);
});
