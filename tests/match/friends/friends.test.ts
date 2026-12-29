/** Two friends in two browser tabs, from opening a room to playing again, and everything that can come between them. */
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cardDb } from '#cards';
import { cardNamed, findCard } from '#cards/pool.ts';
import { type Answer, type DeckList, Match } from '#engine';
import { seedRng } from '#engine/rng.ts';
import type { SavedRoom } from '#match/friends/keeper.ts';
import type { Look, Room, RoomState } from '#match/friends/room.ts';
import { type MatchClient, type RoomRules, STANDARD_RULES, type Update } from '#match/protocol.ts';
import { contestant, someDeck } from '../../support/contestant.ts';
import { randomAnswer } from '../../support/randomPlayer.ts';
import { Net, pass, roomOf, Tab } from './tabs.ts';

let net: Net;
vi.mock('#match/friends/peers.ts', () => ({
  listen: (...args: Parameters<Net['listen']>) => net.listen(...args),
  dial: (...args: Parameters<Net['dial']>) => net.dial(...args),
}));
vi.stubGlobal('self', {});
const { hostRoom, joinRoom, lookAt, resumeRoom } = await import('#match/friends/remote.ts');
const { runRoom } = await import('#match/friends/room.worker.ts');

beforeEach(() => {
  vi.useFakeTimers();
  net = new Net();
  net.install(runRoom);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.stubGlobal('self', {});
  vi.useRealTimers();
});

type Ready = Extract<RoomState, { t: 'ready' }>;

/** Somebody at a tab, who sees every state of the room and every update of the match. */
class Player {
  readonly tab: Tab;
  readonly name: string;
  room!: Room;
  states: RoomState[] = [];
  updates: Update[] = [];
  private watched: MatchClient | null = null;

  /** With a browser of their own, or at another tab of the same one. */
  constructor(name: string, beside?: Player) {
    this.name = name;
    this.tab = new Tab(net, beside?.tab);
  }
  enter(open: () => Room | null): this {
    this.tab.run(() => {
      this.room = open()!;
      this.states = [];
      this.watched = null;
      this.room.subscribe((state) => {
        this.states.push(state);
        if (state.t !== 'ready' || state.match === this.watched) return;
        this.watched = state.match;
        this.updates = [];
        state.match.subscribe((update) => this.updates.push(update));
      });
    });
    return this;
  }
  host(rules: RoomRules = STANDARD_RULES, deck?: DeckList): this {
    return this.enter(() => hostRoom(contestant(this.name, deck), rules));
  }
  look(code: string): Promise<Look> {
    return this.tab.run(() => lookAt(code));
  }
  join(code: string, deck?: DeckList): this {
    return this.enter(() => joinRoom(code, contestant(this.name, deck)));
  }
  leave(): void {
    this.tab.run(() => this.room.leave());
  }
  reload(): this {
    this.tab.reload();
    return this.enter(() => resumeRoom());
  }
  get state(): RoomState {
    return this.states.at(-1)!;
  }
  get match(): MatchClient {
    return (this.state as Ready).match;
  }
  get now(): Update {
    return this.updates.at(-1)!;
  }
  say(answer: Answer): void {
    this.tab.run(() => this.match.answer(answer));
  }
}

/** Two who have just met. */
async function together(rules?: RoomRules): Promise<{ ann: Player; ben: Player; code: string }> {
  const ann = new Player('Ann').host(rules);
  await pass();
  const { code } = ann.state as Extract<RoomState, { t: 'waiting' }>;
  const ben = new Player('Ben').join(code);
  await pass(100);
  return { ann, ben, code };
}

const friendOf = (player: Player) => (player.state as Ready).friend;
/** The match as the room has it, played again from what the owner's browser has stored. */
const truth = (ann: Player): Match => Match.resume(roomOf(ann.tab).saved!, cardDb);
const legally = (player: Player, ann: Player, rng: ReturnType<typeof seedRng>): Answer => {
  const match = truth(ann);
  return randomAnswer(player.now.decision!, rng, (a) => match.whyIllegal(player.match.you, a) === null);
};
/** Lets whoever is asked answer at random, so many times or until the match is over. */
async function play(
  ann: Player,
  ben: Player,
  times = Number.POSITIVE_INFINITY,
  seed = 'some',
): Promise<void> {
  const rng = seedRng(seed);
  for (let n = 0; n < times && ann.now.view.winner === null; n++) {
    const next = ann.now.decision ? ann : ben;
    next.say(legally(next, ann, rng));
    await pass();
  }
}
const agree = (ann: Player, ben: Player): void => {
  const match = truth(ann);
  for (const player of [ann, ben]) {
    const { view, decision } = player.now;
    expect(view).toEqual(JSON.parse(JSON.stringify(match.view(player.match.you))));
    expect(decision?.kind).toBe(match.decisionFor(player.match.you)?.kind);
  }
};

describe('a room', () => {
  test('goes from connecting to waiting to ready', async () => {
    const { ann, ben } = await together();
    expect(ann.states.map((s) => s.t)).toEqual(['connecting', 'waiting', 'ready']);
    expect(ben.states.map((s) => s.t)).toEqual(['connecting', 'ready']);
    expect([ann.match.you, ben.match.you].toSorted()).toEqual([0, 1]);
    expect(ann.match.players.map((p) => p.name)).toEqual(['Ann', 'Ben']);
    expect(ann.match.fresh && ben.match.fresh).toBe(true);
    agree(ann, ben);
  });

  test('tells two players apart who go by the same name', async () => {
    const ann = new Player('Player').host();
    await pass();
    const ben = new Player('Player').join((ann.state as { code: string }).code);
    await pass(100);
    expect(ann.match.players.map((p) => p.name)).toEqual(['Player', 'Friend']);
    expect(ben.match.players.map((p) => p.name)).toEqual(['Friend', 'Player']);
  });

  test('knows the cards of the own deck, and nothing of the friend’s', async () => {
    const { ann, ben } = await together();
    const [mine, theirs] = roomOf(ann.tab).seats.map(({ who }) => Object.keys(who.deck.main));
    expect(ann.match.cards).toEqual(expect.arrayContaining(mine!));
    expect(ben.match.cards).toEqual(expect.arrayContaining(theirs!));
  });

  test('takes another code if somebody has the first one', async () => {
    const random = vi.spyOn(crypto, 'getRandomValues');
    random.mockImplementationOnce((bytes) => bytes);
    random.mockImplementationOnce((numbers) => (numbers as Uint32Array).fill(0) as never);
    net.taken.add('222222');
    const ann = new Player('Ann').host();
    await pass(100);
    random.mockRestore();
    expect(ann.state.t).toBe('waiting');
    expect((ann.state as { code: string }).code).not.toBe('222222');
  });

  test('says why it cannot be reached', async () => {
    const failure = async (player: Player, ms = 100) => {
      await pass(ms);
      return player.state.t === 'failed' ? player.state.reason : player.state.t;
    };
    expect(await failure(new Player('Ben').join('K7QX2M'))).toBe('notFound');
    for (const trouble of ['offline', 'blocked'] as const) {
      net.trouble = trouble;
      expect(await failure(new Player('Ben').join('K7QX2M'))).toBe('offline');
    }
    expect(await failure(new Player('Ann').host())).toBe('offline');
    net.trouble = null;
    const { code } = await together();
    expect(await failure(new Player('Cleo').join(code))).toBe('full');
  });

  test('says so if it cannot be opened, and lets go of everything', async () => {
    const ann = new Player('Ann').host();
    net.workers.at(-1)!.onerror();
    await pass(5000);
    expect(ann.state).toMatchObject({ t: 'failed', reason: 'offline' });
    expect(net.stopped).toBe(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  test('can be waited in for ever, through page reloads', async () => {
    const ann = new Player('Ann').host();
    await pass();
    const { code } = ann.state as { code: string };
    await pass(3_600_000);
    ann.reload();
    await pass(100);
    expect(ann.state).toEqual({ t: 'waiting', code, rules: STANDARD_RULES });
    const ben = new Player('Ben').join(code);
    await pass(100);
    expect([ann.state.t, ben.state.t]).toEqual(['ready', 'ready']);
  });
});

describe('a deck that breaks a rule', () => {
  const fair = someDeck('Ben');
  /** With one copy too many of a card. */
  const unfair: DeckList = {
    ...fair,
    name: 'Five of a kind',
    main: { ...fair.main, [Object.keys(fair.main)[0]!]: 5 },
  };
  const refusal = {
    t: 'failed',
    reason: 'illegal',
    message: expect.stringMatching(
      /^Five of a kind cannot be played\. .*: 5 copies, but only \d (is|are) allowed\./,
    ),
  };

  test('does not get a friend in, who can then come with another', async () => {
    const ann = new Player('Ann').host();
    await pass();
    const { code } = ann.state as { code: string };
    const ben = new Player('Ben').join(code, unfair);
    await pass(100);
    expect(ben.state).toEqual(refusal);
    expect(ben.tab.run(resumeRoom)).toBeNull();
    expect(ann.state).toEqual({ t: 'waiting', code, rules: STANDARD_RULES });
    ben.join(code, fair);
    await pass(100);
    expect([ann.state.t, ben.state.t]).toEqual(['ready', 'ready']);
    agree(ann, ben);
  });

  test('opens no room', async () => {
    const ann = new Player('Ann');
    ann.host(STANDARD_RULES, unfair);
    await pass(5000);
    expect(ann.state).toEqual(refusal);
    expect(ann.tab.run(resumeRoom)).toBeNull();
    expect(net.stopped).toBe(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  test('starts no other match after the last one', async () => {
    const { ann, ben, code } = await together();
    const first = ann.match;
    ben.leave();
    await pass(100);
    ben.join(code, unfair);
    await pass(100);
    expect(ben.state).toEqual(refusal);
    expect(ann.match).toBe(first);
    expect(friendOf(ann)).toBe('left');
  });

  test('is only looked at when a match is about to start', async () => {
    const { ann, ben } = await together();
    await play(ann, ben, 5);
    // As if the ban list had changed since the match began.
    const change = (more: Partial<SavedRoom>): void => {
      const [kept] = JSON.parse(ann.tab.browser.storage.get('vanguard.rooms')!);
      kept.room.seats[1].who.deck = unfair;
      Object.assign(kept.room, more);
      ann.tab.browser.storage.set('vanguard.rooms', JSON.stringify([kept]));
    };
    ann.tab.reload();
    change({});
    ann.enter(() => resumeRoom());
    await pass(5000);
    ben.reload();
    await pass(5000);
    expect([ann.match.status, ben.match.status]).toEqual(['live', 'live']);
    agree(ann, ben);
    // Under another version the match does not go on, and a new one would start.
    ann.tab.reload();
    ben.tab.reload();
    change({ version: 'older' });
    ann.enter(() => resumeRoom());
    ben.enter(() => resumeRoom());
    await pass(5000);
    expect(ann.state.t).toBe('waiting');
    expect(ben.state).toEqual(refusal);
  });
});

describe('the rules of a room', () => {
  const rules: RoomRules = { guardHelp: false, banList: false };
  /** What somebody finds who looks at a room. */
  const seenBy = async (player: Player, code: string): Promise<Look> => {
    const look = player.look(code);
    await pass(100);
    return look;
  };

  test('can be seen by a friend before they join, who takes no seat with that', async () => {
    const ann = new Player('Ann').host(rules);
    await pass();
    const { code } = ann.state as { code: string };
    const ben = new Player('Ben');
    for (const player of [ben, new Player('Cleo'), ben])
      expect(await seenBy(player, code)).toEqual({ t: 'open', rules });
    expect(ann.states).toEqual([{ t: 'connecting' }, { t: 'waiting', code, rules }]);
    expect(ben.tab.run(resumeRoom)).toBeNull();
    ben.join(code);
    await pass(100);
    agree(ann, ben);
    // Nor does it disturb a match.
    expect(await seenBy(new Player('Cleo'), code)).toEqual({ t: 'open', rules });
    expect([ann.match.status, ben.match.status]).toEqual(['live', 'live']);
    expect([friendOf(ann), friendOf(ben)]).toEqual(['here', 'here']);
  });

  test('cannot be seen where the room cannot be reached', async () => {
    const ben = new Player('Ben');
    expect(await seenBy(ben, 'K7QX2M')).toMatchObject({ t: 'failed', reason: 'notFound' });
    net.trouble = 'blocked';
    expect(await seenBy(ben, 'K7QX2M')).toMatchObject({ t: 'failed', reason: 'offline' });
    net.trouble = null;
    const { code } = await together();
    net.loses = (text) => text.includes('"t":"look"');
    expect(await seenBy(ben, code)).toMatchObject({ t: 'failed', reason: 'offline' });
    net.loses = () => false;
    // This page is older than the friend's.
    vi.stubEnv('VITE_RULES', 'older');
    const look = ben.look(code);
    await pass(10);
    vi.unstubAllEnvs();
    await pass(100);
    expect(await look).toMatchObject({ t: 'failed', reason: 'outdated' });
  });

  test('can be seen by the owner in another tab, which leaves the room where it is', async () => {
    const ann = new Player('Ann').host(rules);
    await pass();
    const { code } = ann.state as { code: string };
    expect(await seenBy(new Player('Ann', ann), code)).toEqual({ t: 'open', rules });
    expect(ann.state.t).toBe('waiting');
    expect(net.workers).toHaveLength(1);
  });

  test('stay the same for both through page reloads and rematches', async () => {
    const { ann, ben } = await together(rules);
    const both = () => [ann.match.rules, ben.match.rules];
    expect(both()).toEqual([rules, rules]);
    for (const player of [ann, ben]) {
      player.reload();
      await pass(5000);
      expect(both()).toEqual([rules, rules]);
    }
    const first = ann.match;
    ben.tab.run(() => ben.match.concede());
    await pass();
    for (const { tab, room } of [ann, ben]) tab.run(() => room.rematch());
    await pass(100);
    expect(ann.match).not.toBe(first);
    expect(both()).toEqual([rules, rules]);
  });

  test('let a deck with a banned card in only where the ban list does not count', async () => {
    const fair = someDeck('Ben');
    const [some, n] = Object.entries(fair.main).find(([id, n]) => n > 1 && !findCard(id)!.trigger)!;
    const banned = cardNamed('Defensing Roar')!.id;
    const deck = { ...fair, name: 'Roar', main: { ...fair.main, [some]: n - 1, [banned]: 1 } };
    const refusal = {
      t: 'failed',
      reason: 'illegal',
      message: 'Roar cannot be played. Defensing Roar is banned.',
    };
    for (const banList of [true, false]) {
      const open = async (player: Player): Promise<string> => {
        player.host({ ...STANDARD_RULES, banList });
        await pass();
        return (player.state as { code: string }).code;
      };
      const ann = new Player('Ann');
      const ben = new Player('Ben').join(await open(ann), deck);
      await pass(100);
      if (banList) expect(ben.state).toEqual(refusal);
      else agree(ann, ben);
      // Whoever opens the room has to keep to them as well.
      const cleo = new Player('Cleo').host({ ...STANDARD_RULES, banList }, deck);
      await pass(100);
      if (banList) expect(cleo.state).toEqual(refusal);
      else expect(cleo.state.t).toBe('waiting');
    }
  });

  test('are the standard ones in a room from before there were any', async () => {
    const ann = new Player('Ann').host(rules);
    await pass();
    const { code } = ann.state as { code: string };
    const { rules: _, ...before } = roomOf(ann.tab);
    ann.tab.browser.storage.set(
      'vanguard.rooms',
      JSON.stringify([{ code, room: { ...before, version: 'older' } }]),
    );
    ann.tab.reload();
    expect(await seenBy(new Player('Ann', ann), code)).toEqual({ t: 'open', rules: STANDARD_RULES });
    ann.enter(() => resumeRoom());
    await pass(100);
    expect(ann.state).toEqual({ t: 'waiting', code, rules: STANDARD_RULES });
  });
});

describe('a match', () => {
  test('is the same for both from beginning to end', async () => {
    for (const seed of ['one', 'two']) {
      const { ann, ben } = await together();
      const steps = { ann: 0, ben: 0 };
      await play(ann, ben, Number.POSITIVE_INFINITY, seed);
      agree(ann, ben);
      expect(ann.now.view.winner).not.toBeNull();
      expect(ben.now.view.winner).toBe(ann.now.view.winner);
      for (const player of [ann, ben])
        steps[player === ann ? 'ann' : 'ben'] = player.updates.flatMap((u) => u.steps).length;
      // Both have seen everything happen, not only how it ended.
      expect(steps.ann).toBeGreaterThan(50);
      expect(Math.abs(steps.ann - steps.ben)).toBeLessThan(steps.ann / 4);
    }
  });

  test('tells a refused answer apart from everything else', async () => {
    const { ann, ben } = await together();
    const asked = ann.now.decision ? ann : ben;
    const before = asked.now;
    asked.say({ kind: 'main', do: 'end' });
    await pass();
    expect(asked.now).toMatchObject({ steps: [], decision: before.decision, refused: expect.any(String) });
  });

  test('only counts the first of two quick answers', async () => {
    const { ann, ben } = await together();
    const asked = ann.now.decision ? ann : ben;
    asked.say({ kind: 'first', first: true });
    asked.say({ kind: 'first', first: false });
    await pass();
    const starts = truth(ann).view(0).active;
    expect(starts).toBe(asked.match.you);
  });

  test('goes on after a mistake in a card as if that had never been tried', async () => {
    const { ann, ben } = await together();
    await play(ann, ben, 6);
    const asked = ann.now.decision ? ann : ben;
    const answer = vi.spyOn(Match.prototype, 'answer').mockImplementationOnce(() => {
      throw new Error('A mistake');
    });
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    asked.say(legally(asked, ann, seedRng('x')));
    await pass();
    expect(asked.now.refused).toMatch(/did not work/);
    answer.mockRestore();
    quiet.mockRestore();
    await play(ann, ben, 10);
    agree(ann, ben);
  });
});

test('a room that breaks down in the middle of a match says so, and is there again after a reload', async () => {
  const { ann, ben } = await together();
  await play(ann, ben, 4);
  const { match } = ann;
  net.workers.at(-1)!.onerror();
  await pass(5000);
  expect(ann.state).toMatchObject({ t: 'failed', reason: 'broken' });
  expect([match.status, ben.match.status]).toEqual(['closed', 'away']);
  ann.reload();
  await pass(10_000);
  expect([ann.match.status, ben.match.status]).toEqual(['live', 'live']);
  await play(ann, ben, 10);
  agree(ann, ben);
});

describe('a lost connection', () => {
  test('is shown to both, and mends itself', async () => {
    const { ann, ben } = await together();
    await play(ann, ben, 4);
    net.trouble = 'offline';
    net.cut();
    await pass(3000);
    expect([ann.match.status, ben.match.status]).toEqual(['away', 'reconnecting']);
    net.trouble = null;
    await pass(5000);
    expect([ann.match.status, ben.match.status]).toEqual(['live', 'live']);
    await play(ann, ben, 10);
    agree(ann, ben);
  });

  test('costs nobody anything they would have seen', async () => {
    const { ann, ben } = await together();
    const whole = await together();
    const rng = [seedRng('same'), seedRng('same')];
    // The same match twice, once with a line that keeps breaking.
    const { saved } = roomOf(ann.tab);
    expect(saved).not.toEqual(roomOf(whole.ann.tab).saved);
    for (let n = 0; n < 25; n++) {
      const next = ann.now.decision ? ann : ben;
      if (n % 3 === 0) net.cut();
      next.say(legally(next, ann, rng[0]!));
      await pass(1500);
      agree(ann, ben);
    }
    const beats = ben.updates.flatMap((u) => u.steps.map((s) => s.beat));
    expect(beats.length).toBeGreaterThan(10);
    // Nothing has been told twice: everybody draws their opening hand once.
    expect(beats.filter((b) => b.t === 'phase').length).toBe(
      ann.updates.flatMap((u) => u.steps).filter((s) => s.beat.t === 'phase').length,
    );
  });

  test('loses no answer, and counts none twice', async () => {
    const { ann, ben } = await together();
    await play(ann, ben, 5);
    let losses = 0;
    net.loses = (text) => text.includes('"t":"answer"') && losses++ < 1;
    while (ann.now.decision) await play(ann, ben, 1);
    const [before, answer] = [ben.now.decision!.id, legally(ben, ann, seedRng('y'))];
    ben.say(answer);
    await pass(3000);
    expect(losses).toBeGreaterThan(0);
    expect(ben.now.decision?.id).not.toBe(before);
    agree(ann, ben);
  });

  test('is told apart from a friend who is not there at all', async () => {
    const { ann, ben } = await together();
    ann.tab.reload();
    await pass(20);
    expect(ben.match.status).toBe('reconnecting');
    await pass(5000);
    expect(ben.match.status).toBe('away');
    ann.enter(() => resumeRoom());
    await pass(5000);
    expect(ben.match.status).toBe('live');
  });

  test('is mended at once when the player comes back to the page', async () => {
    const { ann, ben } = await together();
    net.trouble = 'offline';
    net.cut();
    await pass(30_000);
    net.trouble = null;
    ben.tab.run(() => ben.tab.fire('visibilitychange'));
    await pass(100);
    expect([ann.match.status, ben.match.status]).toEqual(['live', 'live']);
  });

  test('does not keep anybody from giving up', async () => {
    const { ann, ben } = await together();
    net.trouble = 'offline';
    net.cut();
    await pass();
    ben.tab.run(() => ben.match.concede());
    await pass();
    expect(ben.now.view.winner).toBeNull();
    net.trouble = null;
    await pass(5000);
    expect([ann.now.view.winner, ben.now.view.winner]).toEqual([ann.match.you, ann.match.you]);
  });
});

describe('a page reload', () => {
  test('of either player leads back into the match', async () => {
    const { ann, ben } = await together();
    await play(ann, ben, 8);
    for (const player of [ben, ann, ben, ann]) {
      player.reload();
      await pass(3000);
      expect([ann.state.t, ben.state.t]).toEqual(['ready', 'ready']);
      expect(player.match.fresh).toBe(false);
      expect([ann.match.status, ben.match.status]).toEqual(['live', 'live']);
      agree(ann, ben);
      await play(ann, ben, 5);
      agree(ann, ben);
    }
  });

  test('does not bring back a match that was given up', async () => {
    const { ann, ben } = await together();
    await play(ann, ben, 3);
    ann.tab.run(() => ann.match.concede());
    await pass();
    ann.reload();
    await pass(3000);
    expect(ann.now.view.winner).toBe(ben.match.you);
  });

  test('says so if the friend is not there any more, and still finds them later', async () => {
    const { ann, ben } = await together();
    await play(ann, ben, 4);
    ann.tab.reload();
    ben.reload();
    await pass(2000);
    expect(ben.state).toMatchObject({ t: 'failed', reason: 'notFound' });
    ann.enter(() => resumeRoom());
    ben.enter(() => resumeRoom());
    await pass(2000);
    agree(ann, ben);
    await play(ann, ben, 5);
    agree(ann, ben);
  });

  test('leads back into the room of that tab, whatever has happened in another room since', async () => {
    const { ann, ben } = await together();
    const second = new Player('Ann', ann).host();
    await pass();
    const { code } = second.state as { code: string };
    await play(ann, ben, 3);
    second.reload();
    await pass(1000);
    expect(second.state).toEqual({ t: 'waiting', code, rules: STANDARD_RULES });
  });

  test('does not lead back to an earlier position if there was no room to store the present one', async () => {
    const { ann, ben } = await together();
    await play(ann, ben, 3);
    const next = ann.now.decision ? ann : ben;
    const answer = legally(next, ann, seedRng('some'));
    ann.tab.browser.storage.set = () => {
      throw new DOMException('Full', 'QuotaExceededError');
    };
    next.say(answer);
    await pass();
    ann.tab.reload();
    expect(ann.tab.run(resumeRoom)).toBeNull();
  });

  test('leads nowhere once the player has given up looking for the friend', async () => {
    const { ann, ben } = await together();
    ann.tab.reload();
    ben.reload();
    await pass(2000);
    ben.leave();
    expect(ben.tab.run(resumeRoom)).toBeNull();
  });

  test('is no way back for somebody who has left', async () => {
    const { ann, ben } = await together();
    for (const player of [ben, ann]) player.leave();
    await pass();
    for (const { tab } of [ann, ben]) expect(tab.run(resumeRoom)).toBeNull();
  });

  test('in a second tab takes over from the first', async () => {
    const { ann, ben } = await together();
    const second = new Player('Ben');
    for (const [key, value] of ben.tab.storage) second.tab.storage.set(key, value);
    second.enter(() => resumeRoom());
    await pass(100);
    expect(second.state.t).toBe('ready');
    expect(ben.match).toMatchObject({ status: 'closed', farewell: 'It is open in another tab.' });
    await play(ann, second, 5);
    agree(ann, second);
    // Once that tab is closed, the first one can take its place again.
    second.tab.reload();
    ben.reload();
    await pass(100);
    agree(ann, ben);
  });
});

describe('the link', () => {
  test('leads a friend who has closed the tab back into the match', async () => {
    const { ann, ben, code } = await together();
    await play(ann, ben, 8);
    ben.tab.reload();
    await pass();
    expect(ann.match.status).toBe('away');
    const again = new Player('Ben').join(code, someDeck('another'));
    await pass(100);
    expect(ann.match.status).toBe('live');
    // The match goes on with the deck it was begun with.
    agree(ann, again);
    expect(again.match.players).toEqual(ben.match.players);
    await play(ann, again, 5);
    agree(ann, again);
  });

  test('starts another match for a friend who has left, with whatever deck they bring', async () => {
    const { ann, ben, code } = await together();
    const first = ann.match;
    ben.leave();
    await pass(100);
    expect(ann.now.view.winner).toBe(ann.match.you);
    const deck = someDeck('another');
    ben.join(code, deck);
    await pass(100);
    expect(ann.match).not.toBe(first);
    expect([ann.match.fresh, ben.match.fresh]).toEqual([true, true]);
    expect(roomOf(ann.tab).seats[1]!.who.deck).toEqual(deck);
    await play(ann, ben, 5);
    agree(ann, ben);
  });

  test('leads back whoever opened the room, too', async () => {
    const { ann, ben, code } = await together();
    await play(ann, ben, 5);
    ann.tab.reload();
    ann.join(code, someDeck('another'));
    await pass(5000);
    expect([ann.match.status, ben.match.status]).toEqual(['live', 'live']);
    await play(ann, ben, 5);
    agree(ann, ben);
  });

  test('leads the owner back into the match after they have closed the tab', async () => {
    const { ann, ben, code } = await together();
    await play(ann, ben, 8);
    ann.tab.reload();
    await pass(5000);
    expect(ben.match.status).toBe('away');
    const again = new Player('Ann', ann).join(code, someDeck('another'));
    await pass(5000);
    expect([again.match.status, ben.match.status]).toEqual(['live', 'live']);
    // The match goes on with the deck it was begun with.
    agree(again, ben);
    expect(again.match).toMatchObject({ fresh: false, players: ann.match.players });
    await play(again, ben, 5);
    agree(again, ben);
    again.reload();
    await pass(5000);
    await play(again, ben, 5);
    agree(again, ben);
  });

  test('opens an empty room again, with whatever deck its owner brings', async () => {
    const ann = new Player('Ann').host();
    await pass();
    const { code } = ann.state as { code: string };
    ann.tab.reload();
    const deck = someDeck('another');
    const again = new Player('Ann', ann).join(code, deck);
    await pass(100);
    expect(again.state).toEqual({ t: 'waiting', code, rules: STANDARD_RULES });
    const ben = new Player('Ben').join(code);
    await pass(100);
    expect(roomOf(again.tab).seats[0]!.who.deck).toEqual(deck);
    await play(again, ben, 5);
    agree(again, ben);
  });

  test('starts another match for an owner who comes back after the last one', async () => {
    const { ann, ben, code } = await together();
    const first = ben.match;
    ben.tab.run(() => ben.match.concede());
    await pass();
    ann.tab.reload();
    const deck = someDeck('another');
    const again = new Player('Ann', ann).join(code, deck);
    await pass(5000);
    expect(ben.match).not.toBe(first);
    expect([again.match.fresh, ben.match.fresh]).toEqual([true, true]);
    expect(roomOf(again.tab).seats[0]!.who.deck).toEqual(deck);
    agree(again, ben);
  });

  test('takes the match from another tab of the owner, which can take it back', async () => {
    const { ann, ben, code } = await together();
    await play(ann, ben, 5);
    const second = new Player('Ann', ann).join(code);
    await pass(5000);
    const inAnotherTab = { status: 'closed', farewell: 'It is open in another tab.' };
    expect(ann.match).toMatchObject(inAnotherTab);
    expect([second.match.status, ben.match.status]).toEqual(['live', 'live']);
    await play(second, ben, 5);
    agree(second, ben);
    ann.reload();
    await pass(5000);
    expect(second.match).toMatchObject(inAnotherTab);
    agree(ann, ben);
    await play(ann, ben, 5);
    agree(ann, ben);
    // Leaving the tab that has lost it changes nothing.
    second.leave();
    ann.tab.reload();
    const third = new Player('Ann', ann).join(code);
    await pass(5000);
    agree(third, ben);
  });

  test('never leads back to an earlier position, not even in a tab that was unloaded meanwhile', async () => {
    const { ann, ben, code } = await together();
    await play(ann, ben, 5);
    ann.tab.reload();
    const second = new Player('Ann', ann).join(code);
    await pass(5000);
    await play(second, ben, 5);
    const { view } = second.now;
    ann.enter(() => resumeRoom());
    await pass(5000);
    expect(ann.now.view).toEqual(view);
    agree(ann, ben);
  });

  test('opens a room again whose tab does not answer, and that tab says so when it wakes up', async () => {
    const ann = new Player('Ann').host();
    await pass();
    const { code } = ann.state as { code: string };
    net.trouble = 'blocked';
    const second = new Player('Ann', ann).join(code);
    await pass(5000);
    expect(second.state).toEqual({ t: 'waiting', code, rules: STANDARD_RULES });
    expect(ann.state).toEqual({ t: 'failed', reason: 'broken', message: 'It is open in another tab.' });
    net.trouble = null;
    await pass(5000);
    const ben = new Player('Ben').join(code);
    await pass(100);
    agree(second, ben);
  });

  test('lets a second tab of the owner join as the friend while that seat is free', async () => {
    const ann = new Player('Ann').host();
    await pass();
    const { code } = ann.state as { code: string };
    const second = new Player('Ann', ann).join(code);
    await pass(100);
    expect([ann.match.you, second.match.you]).toEqual([0, 1]);
    await play(ann, second, 5);
    agree(ann, second);
    // It stays the friend after a reload, even if there is no owner at the moment.
    ann.tab.reload();
    second.reload();
    await pass(2000);
    expect(second.state).toMatchObject({ t: 'failed', reason: 'notFound' });
    for (const player of [ann, second]) player.enter(() => resumeRoom());
    await pass(2000);
    expect([ann.match.you, second.match.you]).toEqual([0, 1]);
    agree(ann, second);
    // The friend's seat has nothing to do with the room that this browser keeps.
    second.leave();
    expect(roomOf(ann.tab).seats[1]!.hasLeft).toBe(false);
    await pass();
    second.join(code);
    await pass(100);
    expect([ann.match.you, second.match.you]).toEqual([0, 1]);
    expect(second.match.fresh).toBe(true);
  });

  test('never gives the owner the seat of a friend who is only away', async () => {
    const { ann, ben, code } = await together();
    await play(ann, ben, 5);
    ben.tab.reload();
    await pass();
    expect(ann.match.status).toBe('away');
    // Not even if another room has been opened since.
    new Player('Ann', ann).host();
    await pass();
    const second = new Player('Ann', ann).join(code);
    await pass(100);
    expect(second.match.you).toBe(ann.match.you);
    ben.enter(() => resumeRoom());
    await pass(5000);
    expect([second.match.status, ben.match.status]).toEqual(['live', 'live']);
    agree(second, ben);
  });

  test('does not bring back a match that its owner has left in another tab', async () => {
    const { ann, ben, code } = await together();
    await play(ann, ben, 3);
    const second = new Player('Ann', ann).join(code);
    await pass(5000);
    second.leave();
    await pass(5000);
    ann.tab.reload();
    expect(ann.tab.run(resumeRoom)).toBeNull();
    expect(friendOf(ben)).toBe('left');
  });

  test('to a room that is not there costs nobody the match they are in', async () => {
    const { ann, ben, code } = await together();
    await play(ann, ben, 5);
    for (const player of [ann, ben]) player.tab.reload();
    for (const player of [ann, ben]) player.join('ZZZZZZ');
    await pass(100);
    for (const player of [ann, ben]) expect(player.state).toMatchObject({ t: 'failed', reason: 'notFound' });
    for (const player of [ann, ben]) player.enter(() => resumeRoom());
    await pass(5000);
    agree(ann, ben);
    // Not even in another tab.
    ann.tab.reload();
    const second = new Player('Ann', ann).join('ZZZZZZ');
    await pass(100);
    second.join(code);
    await pass(5000);
    agree(second, ben);
  });

  test('leads nowhere once the owner has left', async () => {
    const { ann, ben, code } = await together();
    await play(ann, ben, 3);
    ann.leave();
    await pass(5000);
    const again = new Player('Ann', ann).join(code);
    await pass(100);
    expect(again.state).toMatchObject({ t: 'failed', reason: 'notFound' });
  });

  test('leads back into the last five rooms of this browser', async () => {
    const codes: string[] = [];
    const first = new Player('Ann');
    for (let n = 0; n < 6; n++) {
      const ann = new Player('Ann', first).host();
      await pass();
      codes.push((ann.state as { code: string }).code);
      ann.tab.reload();
    }
    const [forgotten, ...kept] = codes;
    for (const code of kept) {
      const back = new Player('Ann', first).join(code);
      await pass(100);
      expect(back.state).toEqual({ t: 'waiting', code, rules: STANDARD_RULES });
      back.tab.reload();
    }
    const back = new Player('Ann', first).join(forgotten!);
    await pass(100);
    expect(back.state).toMatchObject({ t: 'failed', reason: 'notFound' });
  });

  test('leads back into a room although an earlier one has been left since', async () => {
    const { ann } = await together();
    const next = new Player('Ann', ann).host();
    await pass();
    const { code } = next.state as { code: string };
    ann.leave();
    next.tab.reload();
    const back = new Player('Ann', ann).join(code);
    await pass(100);
    expect(back.state).toEqual({ t: 'waiting', code, rules: STANDARD_RULES });
  });

  test('does not let anybody take a seat from somebody who is there', async () => {
    const { ann, ben, code } = await together();
    const cleo = new Player('Cleo').join(code);
    await pass(100);
    expect(cleo.state).toMatchObject({ t: 'failed', reason: 'full' });
    await play(ann, ben, 5);
    agree(ann, ben);
  });
});

describe('afterwards', () => {
  const finish = async (ann: Player, ben: Player): Promise<void> => {
    ben.tab.run(() => ben.match.concede());
    await pass();
    expect(ann.now.view.winner).toBe(ann.match.you);
  };
  const again = (player: Player): void => player.tab.run(() => player.room.rematch());

  test('both can agree on another match', async () => {
    const { ann, ben } = await together();
    const first = ann.match;
    const setup = roomOf(ann.tab).saved;
    await finish(ann, ben);
    again(ben);
    await pass();
    expect([friendOf(ann), friendOf(ben)]).toEqual(['offered', 'asked']);
    again(ann);
    await pass(100);
    expect(ann.match).not.toBe(first);
    expect(ann.match.you).toBe(first.you);
    expect(roomOf(ann.tab).saved).not.toEqual(setup);
    expect([friendOf(ann), friendOf(ben)]).toEqual(['here', 'here']);
    await play(ann, ben, 5);
    agree(ann, ben);
  });

  test('asking too early changes nothing, and asking over a broken line is not forgotten', async () => {
    const { ann, ben } = await together();
    again(ann);
    await pass();
    expect(friendOf(ben)).toBe('here');
    await finish(ann, ben);
    net.loses = (text) => text.includes('rematch');
    again(ben);
    await pass();
    expect([friendOf(ann), friendOf(ben)]).toEqual(['away', 'away']);
    net.loses = () => false;
    await pass(5000);
    expect([friendOf(ann), friendOf(ben)]).toEqual(['offered', 'asked']);
  });

  test('a rematch is remembered through page reloads, even one that is asked for meanwhile', async () => {
    for (const asksLate of [false, true]) {
      const { ann, ben } = await together();
      await finish(ann, ben);
      if (!asksLate) again(ben);
      await pass();
      ann.tab.reload();
      if (asksLate) again(ben);
      ann.enter(() => resumeRoom());
      await pass(5000);
      expect([friendOf(ann), friendOf(ben)]).toEqual(['offered', 'asked']);
    }
  });

  test('nobody can ask somebody who is not there', async () => {
    const { ann, ben } = await together();
    await finish(ann, ben);
    ben.tab.reload();
    await pass();
    expect(friendOf(ann)).toBe('away');
    ben.enter(() => resumeRoom());
    await pass(100);
    expect(friendOf(ann)).toBe('here');
  });

  test('leaving gives up a running match and tells the friend, whoever keeps the room', async () => {
    for (const who of ['ann', 'ben'] as const) {
      const both = await together();
      const [leaving, staying] = who === 'ann' ? [both.ann, both.ben] : [both.ben, both.ann];
      await play(both.ann, both.ben, 3);
      leaving.leave();
      await pass(5000);
      expect(staying.now.view.winner).toBe(staying.match.you);
      expect(friendOf(staying)).toBe('left');
    }
  });

  test('nobody is dealt a match against a friend who has left', async () => {
    const { ann, ben, code } = await together();
    await finish(ann, ben);
    again(ben);
    await pass();
    ben.leave();
    await pass();
    // Not even if that is what the friend had asked for.
    const first = ann.match;
    again(ann);
    await pass(100);
    expect(ann.match).toBe(first);
    expect(friendOf(ann)).toBe('left');
    // Nor when the site has been updated and the match that is over cannot be shown any more.
    const older = JSON.stringify([{ code, room: { ...roomOf(ann.tab), version: 'older' } }]);
    ann.tab.browser.storage.set('vanguard.rooms', older);
    ann.reload();
    await pass(1000);
    expect(ann.state).toEqual({ t: 'waiting', code, rules: STANDARD_RULES });
    ben.join(code);
    await pass(100);
    expect([friendOf(ann), friendOf(ben)]).toEqual(['here', 'here']);
  });

  test('a friend who has left in one tab and comes back in another is there again', async () => {
    const { ann, ben } = await together();
    const second = new Player('Ben');
    for (const [key, value] of ben.tab.storage) second.tab.storage.set(key, value);
    second.enter(() => resumeRoom());
    await pass(100);
    second.leave();
    await pass(100);
    expect(friendOf(ann)).toBe('left');
    ben.reload();
    await pass(100);
    expect(friendOf(ann)).toBe('here');
    expect(roomOf(ann.tab).seats[1]!.hasLeft).toBe(false);
  });

  test('nothing goes on once both have left', async () => {
    const { ann, ben } = await together();
    ben.leave();
    await pass();
    ann.leave();
    await pass(5000);
    expect(net.stopped).toBe(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});

test('two friends can play in browsers that store nothing', async () => {
  const blocked = (): never => {
    throw new DOMException('Blocked', 'SecurityError');
  };
  for (const name of ['sessionStorage', 'localStorage'])
    vi.stubGlobal(name, { getItem: blocked, setItem: blocked, removeItem: blocked });
  vi.stubGlobal('navigator', { locks: { request: async () => blocked() } });
  const { ann, ben, code } = await together();
  await pass(5000);
  expect([ann.match.status, ben.match.status]).toEqual(['live', 'live']);
  ann.tab.reload();
  const again = new Player('Ann', ann).join(code);
  await pass(100);
  expect(again.state).toMatchObject({ t: 'failed', reason: 'notFound' });
});

test('both need the same version', async () => {
  const { ann, code } = await together();
  const { seats } = roomOf(ann.tab);
  expect(seats).toHaveLength(2);
  const cleo = new Tab(net);
  const heard: string[] = [];
  const line = await cleo.run(() => {
    const calling = net.dial(code);
    void pass();
    return calling;
  });
  if (typeof line === 'string') throw new Error(line);
  line.onText = (text) => heard.push(text);
  line.send(JSON.stringify({ t: 'hello', version: 'older', token: 'x' }));
  await pass();
  expect(heard).toEqual([JSON.stringify({ t: 'bye', reason: 'outdated' })]);
});
