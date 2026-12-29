/**
 * A match against a friend, as each of the two sees it: opening or joining a room, staying connected to it, and coming
 * back to the same point after a lost connection, a page reload, or closing the tab.
 */
import type { Answer, Side } from '#engine';
import { Feed } from '../feed.ts';
import {
  type ConnectionStatus,
  type Contestant,
  cardsOf,
  type MatchClient,
  type PlayerInfo,
  type RoomRules,
  STANDARD_RULES,
  type Update,
  version,
} from '../protocol.ts';
import { newSecret } from '../secret.ts';
import { type Door, type KeptRoom, OwnDoor } from './door.ts';
import type { Line } from './line.ts';
import { dial, type Unreachable } from './peers.ts';
import type { Failure, Friend, Look, Room, RoomState } from './room.ts';
import {
  type Farewell,
  type FromRoom,
  present,
  type ToRoom,
  type UpdateMessage,
  UpdateReader,
} from './wire.ts';

/** Opens a room in this browser and waits for somebody to join it. */
export function hostRoom(me: Contestant, rules: RoomRules): Room {
  const room = { version: version(), rules, seats: [], match: 0, saved: null };
  return new RemoteRoom(new OwnDoor(newSecret(), keepRoom, room), { me });
}

/** Looks at a friend's room without going in. Nobody in there hears of it. */
export async function lookAt(code: string): Promise<Look> {
  // Opening a room of this browser would take it from the tab that has it.
  const own = ownRoom(code);
  if (own) return { t: 'open', rules: own.room.rules };
  const line = await dial(code);
  if (typeof line === 'string') return UNREACHABLE[line];
  return new Promise((done) => {
    line.onText = (text) => {
      const answer: FromRoom = JSON.parse(text);
      line.end();
      done(answer.t === 'room' ? { t: 'open', rules: answer.rules } : OUTDATED);
    };
    line.onEnd = () => done(UNREACHABLE.offline);
    line.send(JSON.stringify({ t: 'look', version: version() } satisfies ToRoom));
  });
}

/** Joins a friend's room, or returns to one that this tab is in already, or that this browser keeps itself. */
export function joinRoom(code: string, me: Contestant): Room {
  const back = wayBack(code);
  return new RemoteRoom(back ?? doorTo(code, newSecret()), { me, isBack: back !== null });
}

/** Returns to the room this tab was in before the page was reloaded. `null` if there was none. */
export function resumeRoom(): Room | null {
  const code = seat.read()?.code;
  const back = code ? wayBack(code) : null;
  return back && new RemoteRoom(back, { isBack: true });
}

const doorTo = (code: string, token: string): Door => ({
  code,
  token,
  enter: () => dial(code),
  close: () => {},
});

/** Leads to the seat that this player has in a room already. `null` without one. */
function wayBack(code: string): Door | null {
  const before = seat.read();
  if (before?.code === code) return before.own ? reopen(code) : doorTo(code, before.token);
  // As long as the friend's seat is free, another tab may take it. That is how one tries out a room alone.
  const friend = ownRoom(code)?.room.seats[1];
  return friend && !friend.hasLeft ? reopen(code) : null;
}

/** Opens the room with this code again. `null` if this browser does not keep it. */
function reopen(code: string | null): Door | null {
  const own = ownRoom(code);
  if (!own) return null;
  const { room } = own;
  // Under other rules a match would not go on as it has begun. The two get a new one instead.
  if (room.version !== version()) Object.assign(room, { version: version(), saved: null });
  return new OwnDoor(room.seats[0]!.token, keepRoom, room, own.code);
}

// ── Remembering the seat and the rooms ───────────────────────────────────────────────────────────

/** Something to remember. If storage is switched off or full, only coming back to a match will not work. */
const stored = <T>(key: string, storage: () => Storage) => ({
  read(): T | null {
    try {
      return JSON.parse(storage().getItem(key) ?? 'null');
    } catch {
      return null;
    }
  },
  write(value: T | null): void {
    try {
      // If it does not fit in, an earlier position would pass for the present one.
      storage().removeItem(key);
      if (value) storage().setItem(key, JSON.stringify(value));
    } catch {
      // Then it stays forgotten.
    }
  },
});

/** What this tab has to know to get back to its place after a page reload. */
interface SavedSeat {
  code: string;
  token: string;
  /** This browser keeps the room itself. */
  own: boolean;
}
const seat = stored<SavedSeat>('vanguard.seat', () => sessionStorage);
/** The rooms of this browser, the last one to change first. They outlive the tab, and all tabs share this one copy. */
const ownRooms = stored<KeptRoom[]>('vanguard.rooms', () => localStorage);
/** Of more than these, the one that has not changed for the longest is forgotten. */
const MOST_ROOMS = 5;

function ownRoom(code: string | null): KeptRoom | undefined {
  const kept = ownRooms.read()?.find((own) => own.code === code);
  // One that was opened before rooms had rules has the standard ones.
  return kept && { ...kept, room: { ...kept.room, rules: { ...STANDARD_RULES, ...kept.room.rules } } };
}
const allBut = (code: string | null) => ownRooms.read()?.filter((own) => own.code !== code) ?? [];
const keepRoom = (kept: KeptRoom): void => ownRooms.write([kept, ...allBut(kept.code)].slice(0, MOST_ROOMS));

/** Gives up the seat behind this door. A room of this browser goes with it, unless another tab has it by now. */
function forget(door: Door): void {
  if (seat.read()?.code === door.code) seat.write(null);
  if (door instanceof OwnDoor && !door.isElsewhere) ownRooms.write(allBut(door.code));
}

// ── The room ─────────────────────────────────────────────────────────────────────────────────────

const SECOND = 1000;
/** The longest pause between two attempts to return to a seat. */
const LONGEST_PAUSE = 4 * SECOND;

const failed = (reason: Failure['reason'], message?: string): Failure => ({
  t: 'failed',
  reason,
  ...(message && { message }),
});

const UNREACHABLE: Record<Unreachable, Failure> = {
  notFound: failed('notFound', 'Your friend has to have the game open.'),
  offline: failed('offline'),
  blocked: failed(
    'offline',
    'Your friend has to have the game open. If they do, try the same Wi-Fi, or another network.',
  ),
};
const OUTDATED = failed('outdated', 'Both of you have to reload.');
const BROKEN = failed('broken', 'It goes on after a reload.');
const IN_ANOTHER_TAB = 'It is open in another tab.';

class RemoteRoom implements Room {
  state: RoomState = { t: 'connecting' };
  private readonly listeners = new Set<(state: RoomState) => void>();
  private door: Door;
  private readonly me: Contestant | undefined;
  private match: RemoteMatch | null = null;
  private friend: Friend = 'here';

  private line: Line | null = null;
  private isKnocking = false;
  /** Had a seat in there before. */
  private readonly isBack: boolean;
  /** Failed attempts in a row. */
  private attempts = 0;
  private retry: ReturnType<typeof setTimeout> | undefined;
  /** Ends everything that goes on in the background. */
  private readonly over = new AbortController();

  constructor(door: Door, { me, isBack = false }: { me?: Contestant; isBack?: boolean }) {
    this.door = door;
    this.me = me;
    this.isBack = isBack;
    const { signal } = this.over;
    addEventListener('online', () => this.hurry(), { signal });
    document.addEventListener('visibilitychange', () => this.hurry(), { signal });
    void this.connect();
  }

  subscribe(listener: (state: RoomState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }
  rematch(): void {
    this.match?.rematch();
  }
  leave(): void {
    this.send({ t: 'leave' });
    this.end(null);
  }
  send(message: ToRoom): void {
    this.line?.send(JSON.stringify(message));
  }

  // ── The connection ───────────────────────────────────────────────────────────────────────────

  private async connect(): Promise<void> {
    if (this.isKnocking || this.line) return;
    clearTimeout(this.retry);
    this.isKnocking = true;
    const line = await this.door.enter();
    this.isKnocking = false;
    if (typeof line === 'string') this.turnedAway(line);
    else if (this.over.signal.aborted) line.end();
    else this.greet(line);
  }

  private greet(line: Line): void {
    const { me, match } = this;
    const { token } = this.door;
    this.line = line;
    line.onText = (text) => this.hear(JSON.parse(text));
    line.onEnd = () => this.lost();
    const seen = match && { table: match.table, n: match.n };
    this.send({ t: 'hello', version: version(), token, ...(me && { me }), ...(seen && { seen }) });
  }

  private turnedAway(reason: Unreachable | 'broken' | 'elsewhere'): void {
    if (this.over.signal.aborted) return;
    if (reason === 'elsewhere') {
      this.dismissed(reason);
      return;
    }
    if (reason === 'broken') {
      if (this.match) this.match.farewell = 'The match was interrupted. It goes on after a reload.';
      this.end(BROKEN, true);
      return;
    }
    // Nobody gives up a match that is on show. After a page reload the friend may be reloading as well.
    if (this.match || (this.isBack && this.attempts === 0)) {
      this.match?.setStatus(reason === 'notFound' ? 'away' : 'reconnecting');
      this.tryAgain();
      return;
    }
    // If the room is this browser's own, the tab that had it open is gone.
    const own = this.isBack ? null : reopen(this.door.code);
    if (own) {
      this.door = own;
      void this.connect();
    } else this.end(UNREACHABLE[reason], this.isBack);
  }

  private lost(): void {
    this.line = null;
    if (this.over.signal.aborted) return;
    this.hearOfFriend('away', 'reconnecting');
    this.tryAgain();
  }

  /** Soon at first, and then less and less often. */
  private tryAgain(): void {
    clearTimeout(this.retry);
    const pause = Math.min(LONGEST_PAUSE, 0.5 * SECOND * 2 ** this.attempts++);
    this.retry = setTimeout(() => void this.connect(), pause);
  }
  /** The network or the player has just come back. */
  private hurry(): void {
    if (document.visibilityState !== 'hidden') void this.connect();
  }

  // ── What the room says ───────────────────────────────────────────────────────────────────────

  private hear(message: FromRoom): void {
    this.attempts = 0;
    switch (message.t) {
      case 'room':
        this.settle();
        this.become({ t: 'waiting', code: this.door.code!, rules: message.rules });
        break;
      case 'match':
        this.settle();
        this.begin(message);
        break;
      case 'update':
        this.match?.receive(message);
        break;
      case 'friend':
        this.hearOfFriend(message.friend, message.friend === 'away' ? 'away' : 'live');
        break;
      case 'bye':
        this.dismissed(message.reason, message.message);
        break;
    }
  }

  /** This player has a seat, which a page reload must not cost them. */
  private settle(): void {
    const { code, token } = this.door;
    seat.write({ code: code!, token, own: this.door instanceof OwnDoor });
  }

  private begin(message: Extract<FromRoom, { t: 'match' }>): void {
    if (this.match?.number === message.match) {
      this.match.restart(message);
      return;
    }
    this.friend = 'here';
    this.match = new RemoteMatch(this, message, this.me && cardsOf(this.me.deck));
    this.become(this.ready(this.match));
  }

  private hearOfFriend(friend: Friend, status: ConnectionStatus): void {
    const { match } = this;
    if (!match) return;
    const before = this.friend;
    this.friend = friend;
    if (before === 'away' && friend !== 'away') match.sayAgain();
    match.setStatus(status);
    if (friend !== before) this.become(this.ready(match));
  }

  private dismissed(reason: Farewell, message?: string): void {
    const { match } = this;
    if (reason === 'outdated') {
      if (match) match.farewell = 'The game was updated. A new match begins after a reload.';
      this.end(OUTDATED, true);
    } else if (reason === 'elsewhere') {
      if (match) match.farewell = IN_ANOTHER_TAB;
      this.end(match ? this.ready(match) : failed('broken', IN_ANOTHER_TAB), true);
    }
    // Whoever gets in is dealt a match at once, so this one has not been let in.
    else if (!match) this.end(failed(reason === 'illegal' ? reason : 'full', message));
    else {
      if (reason === 'closed') this.friend = 'left';
      this.end(this.ready(match));
    }
  }

  // ── Letting others know ──────────────────────────────────────────────────────────────────────

  private ready(match: RemoteMatch): RoomState {
    return { t: 'ready', match, friend: this.friend };
  }
  private become(state: RoomState): void {
    this.state = state;
    for (const listener of this.listeners) listener(state);
  }

  /** Stops for good. The seat is given up as well, unless it may still be of use later. */
  private end(state: RoomState | null, keepSeat = false): void {
    this.over.abort();
    clearTimeout(this.retry);
    this.line?.end();
    this.line = null;
    this.door.close();
    if (!keepSeat) forget(this.door);
    this.match?.setStatus('closed');
    if (state) this.become(state);
  }
}

// ── The match ────────────────────────────────────────────────────────────────────────────────────

/** Both may still be called "Player". The other one is then simply the friend. */
function toldApart([a, b]: [PlayerInfo, PlayerInfo], you: Side): [PlayerInfo, PlayerInfo] {
  if (a.name !== b.name) return [a, b];
  return you === 0 ? [a, { ...b, name: 'Friend' }] : [{ ...a, name: 'Friend' }, b];
}

class RemoteMatch extends Feed implements MatchClient {
  readonly mode = 'friend';
  readonly number: number;
  readonly you: Side;
  readonly players: [PlayerInfo, PlayerInfo];
  readonly rules: RoomRules;
  /** Only this player's own. What the friend plays is for them to show. */
  readonly cards: readonly string[] | undefined;
  readonly fresh: boolean;
  farewell: string | undefined;
  /** Where the updates come from. They are counted from 1 again at every new table. */
  table: string;

  private readonly room: RemoteRoom;
  private reader: UpdateReader;
  /** What this player has said last, until something has come of it. It may have got lost on the way. */
  private said: Exclude<ToRoom, { t: 'look' | 'hello' | 'leave' }> | null = null;

  constructor(room: RemoteRoom, message: Extract<FromRoom, { t: 'match' }>, cards?: readonly string[]) {
    super();
    this.room = room;
    this.cards = cards;
    this.number = message.match;
    this.you = message.you;
    this.players = toldApart(message.players, message.you);
    this.rules = message.rules;
    this.fresh = !message.view;
    this.table = message.table;
    this.reader = new UpdateReader(message.n, message.view);
    this.restart(message);
  }

  /** The number of the last update that arrived. */
  get n(): number {
    return this.reader.n;
  }
  private get over(): boolean {
    return !!this.latest && this.latest.view.winner !== null;
  }

  answer(answer: Answer): void {
    const id = this.latest?.decision?.id;
    // The decision has been answered already, or somebody clicked twice.
    if (id === undefined || this.hasAnswered(id)) return;
    this.say({ t: 'answer', id, answer });
  }
  concede(): void {
    if (!this.over) this.say({ t: 'concede' });
  }

  private say(message: NonNullable<RemoteMatch['said']>): void {
    this.said = message;
    this.room.send(message);
  }
  private hasAnswered(id: number): boolean {
    return this.said?.t === 'answer' && this.said.id === id;
  }

  // ── Called by the room ───────────────────────────────────────────────────────────────────────

  rematch(): void {
    if (this.over) this.say({ t: 'rematch' });
  }
  /** Back in contact, and up to date. */
  sayAgain(): void {
    if (this.said) this.room.send(this.said);
  }

  /** Starts from a view received whole, or from nothing at the beginning of a match. */
  restart({ table, n, view, decision }: Extract<FromRoom, { t: 'match' }>): void {
    // Questions are numbered anew at every table, so an answer to an earlier one could be taken for another.
    if (table !== this.table && this.said?.t === 'answer') this.said = null;
    this.table = table;
    this.reader = new UpdateReader(n, view);
    if (view) this.deliver({ steps: [], ...present(view, decision) });
  }
  receive(message: UpdateMessage): void {
    this.deliver(this.reader.read(message));
  }

  private deliver(update: Update): void {
    const { said } = this;
    if (said?.t === 'answer' && (update.refused || update.decision?.id !== said.id)) this.said = null;
    if (said?.t === 'concede' && update.view.winner !== null) this.said = null;
    this.publish(update);
  }
}
