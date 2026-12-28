/** Quick, sensible answers to every question, without looking ahead. */
import type { Answer, Decision, Match } from '#engine';
import type { Game } from '#engine/game.ts';
import type { AttackOrder } from '../reading.ts';
import { battle, usualOrder } from './battle.ts';
import * as choices from './choices.ts';
import type { Calling } from './formation.ts';
import { guard } from './guard.ts';
import { main } from './main.ts';
import { mulligan, ride, stride } from './opening.ts';
import { trigger } from './trigger.ts';

const CALLINGS: Calling[] = ['usual', 'eager', 'careful'];
const ORDERS: AttackOrder[] = ['between', 'rears', 'vanguard'];

/** Names what an answer does in the main phase, if it is something to do only once a turn. */
export function deedOf(answer: Answer): string | null {
  if (answer.kind !== 'main') return null;
  if (answer.do === 'act') return `${answer.uid}/${answer.key}`;
  if (answer.do === 'order') return `${answer.uid}`;
  // Either unit of a column may be named, so go by the side it is on.
  return answer.do === 'move' ? `move ${answer.from[1]}` : null;
}

/** A player's habits, and what it means to do and not to do for the rest of the turn. */
export class Habits {
  private turn = 0;
  /** Who attacks first, if not the unit that usually does. */
  private order: AttackOrder | undefined;
  /** How freely to call units, once that has been thought about. */
  private calling: Calling | undefined;
  /** Abilities and orders that are done with: used already, or better left alone. */
  private done = new Set<string>();

  answer(match: Match, d: Decision): Answer {
    const g = match.game;
    this.startTurn(g.s.turn);
    switch (d.kind) {
      case 'first':
        // When both players look ahead, the first one wins 58 matches in 100. No deck clearly prefers to wait.
        return { kind: 'first', first: true };
      case 'mulligan':
        return mulligan(g, d);
      case 'ride':
        return ride(g, d);
      case 'stride':
        return stride(g, d);
      case 'main': {
        const answer = main(g, d, this.done, this.calling);
        this.leave(answer);
        return answer;
      }
      case 'battle':
        return battle(g, d, this.order);
      case 'guard':
        return guard(g, d);
      case 'cards':
        return choices.cards(g, d, (a) => match.whyIllegal(d.side, a) === null);
      case 'circle':
        return choices.circle(g, d);
      case 'option':
        return choices.option(g, d);
      case 'trigger':
        return trigger(g, d);
      case 'arrange':
        return choices.arrange(g, d);
      case 'stack':
        return { kind: 'stack', pick: 0 };
    }
  }

  private startTurn(turn: number): void {
    if (turn === this.turn) return;
    this.turn = turn;
    this.order = undefined;
    this.calling = undefined;
    this.done.clear();
  }

  copy(): Habits {
    const copy = new Habits();
    copy.turn = this.turn;
    copy.order = this.order;
    copy.calling = this.calling;
    copy.done = new Set(this.done);
    return copy;
  }
  /**
   * What the player could make up its mind about now, for the rest of the turn: how freely to call units
   * and who attacks first. The usual way comes first. Each is only worth thinking about once a turn.
   */
  intentions(g: Game, d: Decision): Habits[] {
    const variant = (change: { order?: AttackOrder; calling?: Calling }): Habits =>
      Object.assign(this.copy(), change);
    if (d.kind === 'main' && this.calling === undefined && d.call.length)
      return CALLINGS.map((calling) => variant({ calling }));
    if (d.kind === 'battle' && this.order === undefined && d.attackers.length > 1) {
      const usual = usualOrder(g, d.side);
      return [usual, ...ORDERS.filter((o) => o !== usual)].map((order) => variant({ order }));
    }
    return [this.copy()];
  }
  /** The same habits, except that this is not done (again) this turn. */
  without(answer: Answer): Habits {
    const copy = this.copy();
    copy.leave(answer);
    return copy;
  }
  private leave(answer: Answer): void {
    const deed = deedOf(answer);
    if (deed) this.done.add(deed);
  }
}
