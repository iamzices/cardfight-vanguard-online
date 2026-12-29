/** What becomes of a match, a friend and the settings when the player goes somewhere else. */
import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { Place, Whereabouts } from '#app/state/place.ts';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import type { RoomState } from '#match/friends/room.ts';
import { STANDARD_RULES } from '#match/protocol.ts';
import { Browser, FriendMatch, PretendWorker, type Tab } from './browser.ts';

const HOME: Place = { screen: 'home' };
const at = (place: Place): Whereabouts => ({ place, settings: false, leaving: null });

describe('moving between pages', () => {
  let tab: Tab;
  let app: Tab['app'];
  beforeEach(async () => {
    vi.stubEnv('VITE_RULES', 'today');
    PretendWorker.all = [];
    tab = await new Browser().open();
    app = tab.app;
  });
  const friend = (): void =>
    app.showMatch({ client: new FriendMatch() as never, again: () => {}, end: vi.fn() });

  test('leaves what is there under the settings', () => {
    const cards = at({ screen: 'cards' });
    const open = app.arrive(cards, { screen: 'settings' });
    expect(open).toEqual({ ...cards, settings: true });
    expect(app.arrive(open, { screen: 'cards' })).toEqual(cards);
  });

  test('asks before a friend is left alone, but not before a match that can be continued', () => {
    const table = at({ screen: 'match' });
    app.playComputer(STARTER_DECKS[0]!);
    tab.worker.moves();
    expect(app.arrive(table, HOME)).toEqual(at(HOME));
    friend();
    expect(app.arrive(table, HOME)).toEqual({ ...table, leaving: HOME });
    app.quitMatch();
    expect(app.arrive(table, HOME)).toEqual(at(HOME));
    // On the way back to a friend after a reload there is no match yet, but a seat to lose.
    app.endMatch();
    app.useRoom.setState({ state: { t: 'connecting' } });
    expect(app.arrive(table, HOME)).toEqual({ ...table, leaving: HOME });
  });

  test('ends a match once its screen is gone, and not while it is still on the way', () => {
    app.playComputer(STARTER_DECKS[0]!);
    expect(tab.address.pathname).toBe('/match');
    app.tidyUp(HOME);
    expect(app.useMatches.getState().running).not.toBeNull();
    const { worker } = tab;
    tab.address.pathname = '/';
    app.tidyUp(HOME);
    expect(app.useMatches.getState().running).toBeNull();
    expect(worker.ended).toBe(true);
  });

  /** What becomes of the room when its owner goes to another screen. */
  const roomAfter = (state: RoomState, place: Place): RoomState | null => {
    app.useRoom.setState({ state });
    app.tidyUp(place);
    return app.useRoom.getState().state;
  };

  test('keeps the room open for the friend until something else is played', () => {
    const waiting: RoomState = { t: 'waiting', code: 'K7QX2M', rules: STANDARD_RULES };
    for (const place of [HOME, { screen: 'friend' }, { screen: 'decks' }] as const)
      expect(roomAfter(waiting, place)).toEqual(waiting);
    app.playComputer(STARTER_DECKS[0]!);
    expect(roomAfter(waiting, { screen: 'match' })).toBeNull();
  });

  test('gives up looking for a room, and leaves what went wrong behind', () => {
    const connecting: RoomState = { t: 'connecting' };
    expect(roomAfter(connecting, { screen: 'join', code: 'K7QX2M' })).toEqual(connecting);
    expect(roomAfter(connecting, HOME)).toBeNull();
    // Another link says nothing about the last one.
    expect(roomAfter({ t: 'failed', reason: 'notFound' }, { screen: 'join', code: 'K7QX2N' })).toBeNull();
  });
});
