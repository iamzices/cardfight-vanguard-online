import { describe, expect, test } from 'vitest';
import { href, parseRoute, type Route } from '#app/state/router.ts';

describe('addresses', () => {
  test('lead back to the screen they were made for', () => {
    // The compiler asks for an example of every screen there is.
    const routes: { [K in Route['screen']]: Extract<Route, { screen: K }>[] } = {
      home: [{ screen: 'home' }],
      play: [{ screen: 'play' }, { screen: 'play', nation: 'lyrical-monasterio' }],
      versus: [{ screen: 'versus', id: 'my-3f2a' }],
      friend: [{ screen: 'friend' }],
      join: [{ screen: 'join', code: 'K7QX2M' }],
      match: [{ screen: 'match' }],
      lesson: [{ screen: 'lesson' }],
      decks: [{ screen: 'decks' }],
      deck: [{ screen: 'deck', id: 'overlord' }],
      new: [{ screen: 'new' }, { screen: 'new', nation: 'dark-states' }],
      build: [{ screen: 'build', id: 'my-3f2a' }],
      import: [{ screen: 'import', code: 'EAUq-Zx_9-0' }],
      cards: [{ screen: 'cards' }],
      card: [{ screen: 'card', id: 'DZ-SS08/Re06' }],
      learn: [{ screen: 'learn' }, { screen: 'learn', topic: 'guard' }],
      about: [{ screen: 'about' }],
      settings: [{ screen: 'settings' }],
    };
    for (const route of Object.values(routes).flat())
      expect(parseRoute(href(route)), href(route)).toEqual(route);
  });

  test('forgive what messengers and people do to them', () => {
    for (const typed of ['k7qx2m', 'K7Q-X2M', 'k7q%20x2m'])
      expect(parseRoute(`/join?code=${typed}`)).toEqual({ screen: 'join', code: 'K7QX2M' });
    expect(parseRoute('/join?code=K7Q')).toEqual({ screen: 'friend' });
    expect(parseRoute('/join?code=K7QX2M&from=chat')).toEqual({ screen: 'join', code: 'K7QX2M' });
    expect(parseRoute('/card/D-BT02%2F001')).toEqual({ screen: 'card', id: 'D-BT02/001' });
    expect(parseRoute('/decks/')).toEqual({ screen: 'decks' });
    expect(parseRoute('/deck')).toEqual({ screen: 'decks' });
    expect(parseRoute('/play/atlantis')).toEqual({ screen: 'play' });
    for (const typed of ['/nonsense', '/toString', '/%E0%A4%A', '//'])
      expect(parseRoute(typed), typed).toEqual({ screen: 'home' });
  });
});
