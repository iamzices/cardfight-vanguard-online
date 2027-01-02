import { expect, test } from 'vitest';
import { shortName } from '#app/cards/names.ts';

test('a unit is called by its own name, wherever that stands among its titles', () => {
  for (const [name, own] of [
    ['Chakrabarthi Divine Dragon, Nirvana', 'Nirvana'],
    ['Light My Fire! Antuz', 'Antuz'],
    ['"Fate-Defying" Rewinder, Chrono', 'Chrono'],
    ['"For Real!! Majime-kun!" Majime-kun', 'Majime-kun'],
    ['"Fiery Dodgeball Girl, Dodge Danko" Danko Ichigeki', 'Danko Ichigeki'],
    ['Takahashi Bebebebe, Clinging to Cristianos', 'Takahashi Bebebebe'],
    ['Base Form, Spirit of Fire', 'Spirit of Fire'],
  ] as const)
    expect(shortName({ name, kind: 'unit' })).toBe(own);
});

test('a name that has no title stays whole', () => {
  for (const name of [
    'Boulder Axe Dragon, "Fugen"',
    'Mr. Strongest',
    'No Matter How Many Times, Always...',
    '"Big" Basketball Battle!',
  ])
    expect(shortName({ name, kind: 'unit' })).toBe(name);
  expect(shortName({ name: 'Ready, Set, Go!', kind: 'order' })).toBe('Ready, Set, Go!');
});
