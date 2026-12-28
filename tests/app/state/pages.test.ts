import { expect, test } from 'vitest';
import { pageOf, partOf, wayTo } from '#app/state/pages.ts';
import type { Route } from '#app/state/router.ts';

test('the way goes on to what lies further, back to what is above, and the table opens where one is', () => {
  const deck: Route = { screen: 'deck', id: 'overlord' };
  expect(wayTo({ screen: 'home' }, { screen: 'play' })).toBe('forward');
  expect(wayTo({ screen: 'decks' }, deck)).toBe('forward');
  expect(wayTo(deck, { screen: 'build', id: 'my-1' })).toBe('forward');
  expect(wayTo(deck, { screen: 'decks' })).toBe('back');
  expect(wayTo(deck, { screen: 'cards' })).toBe('back');
  expect(wayTo({ screen: 'learn' }, deck)).toBe('forward');
  expect(wayTo(deck, { screen: 'cards' }, true)).toBe('forward');
  expect(wayTo({ screen: 'learn' }, deck, true)).toBe('back');
  expect(wayTo({ screen: 'versus', id: 'overlord' }, { screen: 'match' })).toBe('table');
  expect(wayTo({ screen: 'match' }, { screen: 'versus', id: 'overlord' })).toBe('back');
  expect(wayTo({ screen: 'match' }, { screen: 'home' })).toBe('back');
});

test('opening a card, changing the nation or entering a code is no new page', () => {
  expect(pageOf({ screen: 'card', id: 'D-BT02/001' })).toBe(pageOf({ screen: 'cards' }));
  expect(pageOf({ screen: 'join', code: 'K7QX2M' })).toBe(pageOf({ screen: 'friend' }));
  const nation: Route = { screen: 'play', nation: 'stoicheia' };
  expect(pageOf(nation)).toBe(pageOf({ screen: 'play', nation: 'dark-states' }));
  expect(pageOf(nation)).not.toBe(pageOf({ screen: 'play' }));
});

test('the navigation marks the part a page belongs to', () => {
  expect(partOf({ screen: 'join', code: 'K7QX2M' })).toBe('play');
  expect(partOf({ screen: 'build', id: 'my-1' })).toBe('decks');
  expect(partOf({ screen: 'card', id: 'D-BT02/001' })).toBe('cards');
  expect(partOf({ screen: 'settings' })).toBe('settings');
});
