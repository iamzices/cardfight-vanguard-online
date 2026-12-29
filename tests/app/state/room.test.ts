/** The room shared with a friend, as the screens see it. */
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import type { Friend, Look, Room, RoomState } from '#match/friends/room.ts';
import { STANDARD_RULES } from '#match/protocol.ts';
import { Browser, FriendMatch, type Tab } from './browser.ts';

/** A room whose state the test decides. */
class PretendRoom implements Room {
  state: RoomState = { t: 'connecting' };
  private listener: (state: RoomState) => void = () => {};
  rematch = vi.fn();
  leave = vi.fn();
  subscribe(listener: (state: RoomState) => void): () => void {
    this.listener = listener;
    listener(this.state);
    return () => {};
  }
  becomes(state: RoomState): void {
    this.state = state;
    this.listener(state);
  }
}
const remote = vi.hoisted(() => ({
  hostRoom: vi.fn(),
  joinRoom: vi.fn(),
  lookAt: vi.fn(),
  resumeRoom: vi.fn(),
}));
vi.mock('#match/friends/remote.ts', () => remote);

const deck = STARTER_DECKS[0]!;
const ready = (match: FriendMatch, friend: Friend = 'here'): RoomState => ({
  t: 'ready',
  match: match as never,
  friend,
});

describe('a room for two friends', () => {
  let tab: Tab;
  let room: PretendRoom;
  beforeEach(async () => {
    tab = await new Browser().open('/friend');
    room = new PretendRoom();
    remote.hostRoom.mockReturnValue(room);
  });

  test('remembers the deck that was brought, and opens the table when the match begins', () => {
    const { app, address } = tab;
    app.usePlayer.getState().set({ friendDeck: deck.id });
    app.invite(deck);
    expect(app.usePlayer.getState()).toMatchObject({ lastDeck: deck.id, friendDeck: null, matches: 0 });
    expect(app.useRoom.getState()).toMatchObject({ state: { t: 'connecting' }, deck: { id: deck.id } });
    room.becomes({ t: 'waiting', code: 'K7QX2M', rules: STANDARD_RULES });
    expect(address.pathname).toBe('/friend');
    const match = new FriendMatch();
    room.becomes(ready(match));
    expect(address.pathname).toBe('/match');
    expect(app.useMatches.getState().running).toMatchObject({ client: match, over: false });
    expect(app.usePlayer.getState().matches).toBe(1);
    expect(app.isAtStake(app.useMatches.getState())).toBe(true);
  });

  test('is opened with the rules the player has set, which are there again the next time', async () => {
    const roomRules = { guardHelp: false, banList: false };
    const browser = new Browser();
    const { app } = await browser.open('/friend');
    app.useSettings.getState().set({ roomRules });
    const later = await browser.open('/friend');
    later.app.invite(deck);
    expect(remote.hostRoom).toHaveBeenLastCalledWith(expect.anything(), roomRules);
  });

  test('is waited in where a reload opens it again, even by an owner who has come back through the link', () => {
    const { app, address } = tab;
    remote.joinRoom.mockReturnValue(room);
    Object.assign(address, { pathname: '/join', search: '?code=K7QX2M' });
    app.join('K7QX2M', deck);
    room.becomes({ t: 'waiting', code: 'K7QX2M', rules: STANDARD_RULES });
    expect(address).toMatchObject({ pathname: '/friend', search: '' });
    // An invitation to another room stays open.
    Object.assign(address, { pathname: '/join', search: '?code=ZZZZZZ' });
    room.becomes({ t: 'waiting', code: 'K7QX2M', rules: STANDARD_RULES });
    expect(address).toMatchObject({ pathname: '/join', search: '?code=ZZZZZZ' });
  });

  test('has nothing to lose once it is closed for this page, such as by another tab', () => {
    const { app } = tab;
    app.invite(deck);
    const match = new FriendMatch();
    room.becomes(ready(match));
    match.setStatus('reconnecting');
    expect(app.isAtStake(app.useMatches.getState())).toBe(true);
    match.setStatus('closed');
    expect(app.isAtStake(app.useMatches.getState())).toBe(false);
  });

  test('keeps the screen when a rematch is offered, and brings a new one with the next match', () => {
    const { app } = tab;
    app.invite(deck);
    const first = new FriendMatch();
    room.becomes(ready(first));
    const { id } = app.useMatches.getState().running!;
    app.finishMatch(true);
    room.becomes(ready(first, 'offered'));
    expect(app.useMatches.getState().running).toMatchObject({ id, over: true, friend: 'offered' });
    app.useMatches.getState().running!.again();
    expect(room.rematch).toHaveBeenCalledOnce();
    room.becomes(ready(new FriendMatch()));
    const { running } = app.useMatches.getState();
    expect(running).toMatchObject({ over: false, friend: 'here' });
    expect(running!.id).not.toBe(id);
  });

  test('is left for good, whatever it still says', () => {
    const { app } = tab;
    app.invite(deck);
    app.leaveRoom();
    expect(room.leave).toHaveBeenCalledOnce();
    room.becomes(ready(new FriendMatch()));
    expect(app.useRoom.getState()).toEqual({ state: null, deck: null });
    expect(app.useMatches.getState().running).toBeNull();
  });

  test('is found again after a reload, if this tab has a seat', () => {
    const { app } = tab;
    remote.resumeRoom.mockReturnValueOnce(null);
    expect(app.resume()).toBe(false);
    remote.resumeRoom.mockReturnValueOnce(room);
    expect(app.resume()).toBe(true);
    expect(app.useRoom.getState().state).toEqual({ t: 'connecting' });
    // Coming back is no new match.
    room.becomes(ready(new FriendMatch(false)));
    expect(app.usePlayer.getState().matches).toBe(0);
  });

  test('can be looked for again and again without losing the seat in it', () => {
    const { app } = tab;
    const missing: RoomState = { t: 'failed', reason: 'notFound' };
    for (let time = 0; time < 3; time++) {
      const next = new PretendRoom();
      remote.resumeRoom.mockReturnValueOnce(next);
      expect(app.resume()).toBe(true);
      next.becomes(missing);
      room = next;
    }
    // Only leaving gives the seat up.
    expect(room.leave).not.toHaveBeenCalled();
    app.leaveRoom();
    expect(room.leave).toHaveBeenCalledOnce();
  });
});

describe('an invitation', () => {
  const open: Look = { t: 'open', rules: STANDARD_RULES };

  test('says what counts in the room, and leaves the one that is open here alone', async () => {
    const { app } = await new Browser().open('/friend');
    const room = new PretendRoom();
    remote.hostRoom.mockReturnValue(room);
    app.invite(deck);
    remote.lookAt.mockResolvedValue(open);
    const considered = app.consider('K7QX2M');
    expect(app.useInvitation.getState()).toEqual({ code: 'K7QX2M', look: null });
    await considered;
    expect(app.useInvitation.getState()).toEqual({ code: 'K7QX2M', look: open });
    expect(room.leave).not.toHaveBeenCalled();
  });

  test('is forgotten for a later one, even if its room answers last', async () => {
    const { app } = await new Browser().open('/friend');
    let answer: (look: Look) => void = () => {};
    remote.lookAt.mockReturnValueOnce(new Promise((done) => (answer = done)));
    const first = app.consider('K7QX2M');
    remote.lookAt.mockResolvedValueOnce(open);
    await app.consider('ZZZZZZ');
    answer({ t: 'failed', reason: 'notFound' });
    await first;
    expect(app.useInvitation.getState()).toEqual({ code: 'ZZZZZZ', look: open });
  });
});
