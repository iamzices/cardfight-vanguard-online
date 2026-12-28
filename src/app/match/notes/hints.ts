/**
 * Four things the tutorial leaves out. One is about a choice that may take many matches to come up, and is said then.
 * The others are said when somebody's first real match gets there.
 */
import type { Note } from '#match/protocol.ts';
import { needsHints, type Player } from '../../state/player.ts';
import type { Q } from '../modes/types.ts';

export function hintFor({ d, board }: Pick<Q, 'd' | 'board'>, player: Player): Note | undefined {
  if (d.kind === 'stack' && !player.orderHinted)
    return {
      id: 'abilityOrder',
      title: 'Which ability first?',
      text: 'These abilities trigger together, and you choose which one comes first. The settings can put them in order automatically.',
      task: {},
    };
  if (!needsHints(player)) return undefined;
  if (d.kind === 'first')
    return {
      id: 'first',
      title: 'First or second?',
      text: 'Going first, you ride first but cannot attack that turn. Going second, you draw one card more.',
      task: {},
    };
  if (d.kind === 'mulligan')
    return {
      id: 'openingHand',
      title: 'Opening hand',
      text: 'Pick the cards you would rather redraw. Grades 1 and 2 help at once, grade 3 has to wait.',
      task: {},
    };
  if (d.kind === 'main' && board.view.turn === 1)
    return {
      id: 'noBattle',
      title: 'No attack yet',
      text: 'The first turn of a match has no battle. Call a unit if you like, then end your turn.',
      task: {},
    };
  return undefined;
}
