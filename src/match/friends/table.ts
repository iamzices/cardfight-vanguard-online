import type { Answer, MatchSetup, SavedMatch, Side } from '#engine';
import { MatchHost } from '../host.ts';
import { newSecret } from '../secret.ts';
import { type FromRoom, UpdateWriter } from './wire.ts';

const SIDES = [0, 1] as const;

/** A match in a room: answers go in, numbered messages for each player come out. */
export class Table {
  /** Another one after every page reload, because the messages are counted from 1 again. */
  readonly id = newSecret().slice(0, 8);
  private readonly host: MatchHost;
  private readonly writers = [new UpdateWriter(), new UpdateWriter()] as const;
  /** Every message for each player, for whoever loses the connection and comes back. */
  private readonly sent: [string[], string[]] = [[], []];

  /** Deals a new match, or goes on with a saved one. */
  constructor(from: MatchSetup | SavedMatch) {
    this.host = new MatchHost(from, [true, true]);
    this.write();
  }

  get over(): boolean {
    return this.host.match.winner !== null;
  }
  save(): SavedMatch {
    return this.host.match.save();
  }

  /** An answer to an earlier question has simply been sent twice. */
  answer(side: Side, id: number, answer: Answer): void {
    if (this.host.match.decisionFor(side)?.id !== id) return;
    this.host.answer(side, answer);
    this.write();
  }
  concede(side: Side): void {
    this.host.concede(side);
    this.write();
  }

  /** The messages for a player after the first `n`. */
  after(side: Side, n: number): string[] {
    return this.sent[side].slice(n);
  }
  /** Where a player stands after all of them. */
  standing(side: Side): Pick<Extract<FromRoom, { t: 'match' }>, 'n' | 'view' | 'decision'> {
    const { n, view, decision } = this.writers[side];
    return { n, view, decision };
  }

  private write(): void {
    for (const side of SIDES) {
      const message = this.writers[side].write(this.host.takeUpdate(side));
      if (message) this.sent[side].push(JSON.stringify(message));
    }
  }
}
