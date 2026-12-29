import type { Answer, Decision, DecisionOf } from '#engine';
import type { Board } from '../core/board.ts';
import { guardSum, isSettled } from '../core/guard.ts';
import { attacked } from './choices.ts';

/**
 * What you have called stops the attack for good, and there is no order that could still be meant for it. Without guard
 * help this has to be true whatever their checks bring, or it would tell which triggers are left.
 */
const isStopped = (d: DecisionOf<'guard'>, board: Board, guardHelp: boolean): boolean =>
  board.mine.gc.length > 0 &&
  !d.blitz.length &&
  d.targets.every(({ uid }) => {
    const sum = guardSum(d, board, [], uid);
    return isSettled(sum) && (guardHelp || sum.untouchable || sum.checks === 0);
  });

/** Questions that nobody has to think about, or that the player's settings already answer. */
export function automatic(
  d: Decision,
  board: Board,
  settings: { autoPay: boolean; autoOrder: boolean; guardHelp: boolean },
): Answer | null {
  if (d.kind === 'guard' && isStopped(d, board, settings.guardHelp)) return { kind: 'guard', do: 'done' };
  if (d.kind === 'cards' && d.source && board.card(d.source.uid)?.zone === 'gc') {
    // A guardian that protects somebody means whoever is attacked.
    const [aim] = attacked({ d, board });
    if (aim !== undefined) return { kind: 'cards', cards: [aim] };
  }
  if (d.kind === 'stack' && settings.autoOrder) return { kind: 'stack', pick: 0 };
  if (d.kind === 'cards' && d.paying && settings.autoPay && d.suggest.length >= Math.max(1, d.min))
    return { kind: 'cards', cards: d.suggest };
  return null;
}
