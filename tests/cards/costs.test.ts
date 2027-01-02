import { expect, test } from 'vitest';
import { cardDb } from '#cards';
import { FACES } from '#cards/pool.ts';

/** What the main button says about each cost, over all cards and all that they give to others. */
const LABELS = FACES.flatMap(({ id }) => {
  const { abilities, grants } = cardDb.script(id);
  return [...abilities, ...Object.values(grants)].flatMap(({ options }) =>
    (options.cost ?? []).flatMap(({ label }) => label.split(', ').map((part) => ({ id, part }))),
  );
});
const sayings = (is: (part: string) => boolean): string[] => [
  ...new Set(LABELS.flatMap(({ id, part }) => (is(part) ? `${id} ${part}` : []))),
];

test('What a cost says fits on two lines of its button, and a choice hardly needs more', () => {
  const room = (part: string): number => (/ or /.test(part) ? 50 : 44);
  expect(sayings((part) => part.length > room(part))).toEqual([
    'D-PR/1028 Counter-Blast 1 or put 2 cards on the bottom of the deck',
    'DZ-BT09/EX05 Bind this card or put a card from the bind zone into drop',
    'DZ-TB01/003 Put the top card or a card from drop into its Buddy Soul',
    'DZ-TB01/023 Put the top card or a card from drop into its Buddy Soul',
    'DZ-TB01/047 Put the top card or a card from drop into its Buddy Soul',
    'DZ-TB01/049 Put the top card or a card from drop into its Buddy Soul',
  ]);
});

test('It is a short sentence of its own: no marks of the card text, figures from two on, a small verb after "or"', () => {
  expect(sayings((part) => !/^[A-Z]/.test(part))).toEqual([]);
  expect(sayings((part) => /[[\]()<>&]/.test(part))).toEqual([]);
  expect(sayings((part) => /\b(two|three|four|five|six|seven|eight|nine|ten)\b/i.test(part))).toEqual([]);
  expect(sayings((part) => / or [A-Z](?![a-z]+-)/.test(part))).toEqual([]);
});
