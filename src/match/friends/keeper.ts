/** The room in which two friends play, and what it takes to open it again later. */
import { problemsOf } from '#cards/restrictions.ts';
import { other, type SavedMatch, type Side } from '#engine';
import { type Contestant, type PlayerInfo, version } from '../protocol.ts';
import { newSecret } from '../secret.ts';
import type { Line } from './line.ts';
import type { Friend } from './room.ts';
import { Table } from './table.ts';
import type { Farewell, FromRoom, ToRoom } from './wire.ts';

interface Seat {
  token: string;
  who: Contestant;
  /** Wants to play again. */
  again: boolean;
  /** Is not coming back. Somebody else may still take the seat. */
  hasLeft: boolean;
}

/** Plain data. */
export interface SavedRoom {
  version: string;
  /** Whoever opened the room, and whoever joined. */
  seats: Seat[];
  /** Counts the matches played here. */
  match: number;
  saved: SavedMatch | null;
}

type Hello = Extract<ToRoom, { t: 'hello' }>;
const OWNER: Side = 0;
const GUEST: Side = 1;
const SIDES = [OWNER, GUEST] as const;

/**
 * Keeps the room. It runs in the browser of whoever opened it and has the one true copy of the match. Both players talk
 * to it in the same way, its owner included.
 */
export class Keeper {
  private readonly onChange: (room: SavedRoom) => void;
  private readonly seats: Seat[];
  private match: number;
  private table: Table | null;
  /** `null` for whoever is not there right now. */
  private readonly lines: [Line | null, Line | null] = [null, null];
  /** How many of the table's messages each player has been sent. */
  private readonly told: [number, number] = [0, 0];

  constructor(onChange: (room: SavedRoom) => void, before?: SavedRoom) {
    this.onChange = onChange;
    this.seats = before?.seats ?? [];
    this.match = before?.match ?? 0;
    this.table = before?.saved ? new Table(before.saved) : null;
  }

  // ── Coming and going ─────────────────────────────────────────────────────────────────────────

  /** Somebody is at the door. Before anything else they say who they are. */
  admit(line: Line): void {
    line.onText = (text) => this.enter(line, JSON.parse(text));
  }

  private enter(line: Line, { version: theirs, token, me, seen }: Hello): void {
    if (theirs !== version()) {
      this.dismiss(line, 'outdated');
      return;
    }
    const known = this.seats.findIndex((seat) => seat.token === token);
    if (known < 0 && this.lines[GUEST]) {
      this.dismiss(line, 'full');
      return;
    }
    const side = known >= 0 ? (known as Side) : this.seats.length ? GUEST : OWNER;
    // Neither a lost connection nor a page reload has brought them here, but the link.
    const cameByLink = known < 0 || (me !== undefined && !seen);
    // A running match goes on with the decks it was begun with. Without one they may have brought another.
    const who = (!this.isPlaying && cameByLink && me) || this.seats[side]!.who;
    const problems = this.isPlaying ? [] : problemsOf(who.deck);
    if (problems.length) {
      const all = problems.map(({ message }) => message);
      this.dismiss(line, 'illegal', [`${who.deck.name} cannot be played.`, ...all].join(' '));
      return;
    }
    if (cameByLink) this.giveSeat(side, token, who);
    // They may have left in another tab.
    this.seats[side]!.hasLeft = false;
    const before = this.lines[side];
    this.lines[side] = line;
    if (before) this.dismiss(before, 'elsewhere');
    line.onText = (text) => this.act(side, JSON.parse(text));
    line.onEnd = () => {
      if (this.lines[side] === line) this.gone(side);
    };
    this.welcome(side, seen);
  }

  /**
   * Whoever has the code gets their own seat, or the free one. If somebody has had that before, it is most likely the
   * same friend with a new page, and they go on with a running match.
   */
  private giveSeat(side: Side, token: string, who: Contestant): void {
    if (!this.isPlaying) this.table = null;
    this.seats[side] = { token, who, again: false, hasLeft: false };
  }

  private welcome(side: Side, seen: Hello['seen']): void {
    this.changed();
    if (this.table) {
      this.show(side, seen);
      this.tell(other(side));
    } else if (this.lines[GUEST]) this.deal();
    else this.send(side, { t: 'room' });
  }

  private gone(side: Side): void {
    this.lines[side] = null;
    this.tell(other(side));
  }

  /** Somebody leaves on purpose, which gives a running match up. Without its owner there is no room. */
  private leave(side: Side): void {
    this.giveUp(side);
    Object.assign(this.seats[side]!, { again: false, hasLeft: true });
    this.changed();
    this.gone(side);
    const guest = this.lines[GUEST];
    if (side === OWNER && guest) this.dismiss(guest, 'closed');
  }

  private dismiss(line: Line, reason: Farewell, message?: string): void {
    line.send(JSON.stringify({ t: 'bye', reason, message } satisfies FromRoom));
    line.end();
  }

  // ── Playing ──────────────────────────────────────────────────────────────────────────────────

  private get isPlaying(): boolean {
    return this.table !== null && !this.table.over;
  }

  /** Starts a match. Everybody keeps their side; the shuffles and who goes first are left to chance. */
  private deal(): void {
    this.match += 1;
    for (const seat of this.seats) seat.again = false;
    const [mine, theirs] = this.seats as [Seat, Seat];
    this.table = new Table({ seed: newSecret(), decks: [mine.who.deck, theirs.who.deck] });
    this.changed();
    for (const side of SIDES) this.show(side, 'dealt');
  }

  /**
   * Shows somebody the match: from its beginning if it has just been dealt, from where they were if they still know,
   * and otherwise as it stands.
   */
  private show(side: Side, seen?: Hello['seen'] | 'dealt'): void {
    const table = this.table!;
    if (typeof seen === 'object' && seen.table === table.id) this.told[side] = seen.n;
    else {
      const standing = seen === 'dealt' ? { n: 0, view: null, decision: null } : table.standing(side);
      const [mine, theirs] = this.seats as [Seat, Seat];
      const players: [PlayerInfo, PlayerInfo] = [mine.who.info, theirs.who.info];
      this.send(side, { t: 'match', match: this.match, table: table.id, you: side, players, ...standing });
      this.told[side] = standing.n;
    }
    this.report(side);
    this.tell(side);
  }

  /** Passes on what is new at the table. */
  private report(side: Side): void {
    const news = this.table!.after(side, this.told[side]);
    for (const text of news) this.lines[side]?.send(text);
    this.told[side] += news.length;
  }

  private act(side: Side, message: ToRoom): void {
    switch (message.t) {
      case 'answer':
        this.table?.answer(side, message.id, message.answer);
        this.spread();
        break;
      case 'concede':
        this.giveUp(side);
        break;
      case 'rematch':
        this.wantRematch(side);
        break;
      case 'leave':
        this.leave(side);
        break;
    }
  }

  private giveUp(side: Side): void {
    if (!this.isPlaying) return;
    this.table!.concede(side);
    this.spread();
  }

  /** Tells both players what came of something at the table. */
  private spread(): void {
    if (!this.table) return;
    this.changed();
    for (const side of SIDES) this.report(side);
  }

  private wantRematch(side: Side): void {
    if (!this.table?.over) return;
    this.seats[side]!.again = true;
    if (this.seats.every((seat) => seat.again)) {
      this.deal();
      return;
    }
    this.changed();
    for (const each of SIDES) this.tell(each);
  }

  // ── Letting others know ──────────────────────────────────────────────────────────────────────

  private send(side: Side, message: FromRoom): void {
    this.lines[side]?.send(JSON.stringify(message));
  }

  /** Tells somebody how things stand with the other player. */
  private tell(side: Side): void {
    if (this.table) this.send(side, { t: 'friend', friend: this.friendOf(side) });
  }
  private friendOf(side: Side): Friend {
    const [seat, theirs] = [this.seats[side]!, this.seats[other(side)]!];
    if (theirs.hasLeft) return 'left';
    if (!this.lines[other(side)]) return 'away';
    return seat.again ? 'asked' : theirs.again ? 'offered' : 'here';
  }

  /** Has everything saved, before anybody is told what it has led to. */
  private changed(): void {
    const { seats, match, table } = this;
    this.onChange({ version: version(), seats, match, saved: table?.save() ?? null });
  }
}
