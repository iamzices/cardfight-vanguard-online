/** What the tutorial points at: where that lies, and what the player's next step towards it is. */
import type { Landmark, Task } from '#match/protocol.ts';
import type { Board } from '../core/board.ts';
import { heightOf, type Rect } from '../core/frame.ts';
import { guardSum } from '../core/guard.ts';
import { type Layout, placeOf } from '../core/layout.ts';
import { guardTarget } from '../modes/battle.ts';
import type { Q } from '../modes/types.ts';

/**
 * Where to look for this. `null` if it cannot be seen, and for the main button, which is not part of the table.
 */
export function rectOf(at: Landmark, layout: Layout, board: Board): Rect | null {
  if ('button' in at) return null;
  if ('zone' in at) return layout.zones[board.you][at.zone] ?? null;
  if ('circle' in at) {
    const { x, y, d } = layout.circles.find((c) => c.side === board.you && c.circle === at.circle)!;
    return { x: x - d / 2, y: y - d / 2, w: d, h: d };
  }
  const place = placeOf(layout, at.uid);
  const card = board.card(at.uid);
  if (!place || !card) return null;
  // On a phone some piles are only numbers, whose cards lie there without being drawn.
  if (place.role === 'hidden') return layout.zones[card.side][card.zone] ?? null;
  const onSide = Math.abs(place.r % 180) === 90;
  const [w, h] = onSide ? [heightOf(place.w), place.w] : [place.w, heightOf(place.w)];
  const x = place.x - w / 2;
  // In a crowded hand every card is covered by the next.
  const next = placeOf(layout, layout.hand[layout.hand.indexOf(at.uid) + 1]);
  const covered = place.role === 'hand' && next ? Math.max(0, x + w - (next.x - next.w / 2)) : 0;
  return { x, y: place.y - h / 2, w: w - covered, h };
}

/** The card to pick next, or `null` once it is about where to go with it. */
export function nextPick({ take = [] }: Task, { d, draft, board }: Q): number | null {
  if (draft.held !== null) return null;
  // The unit that gets the critical may get the power as well.
  if (d.kind === 'trigger') return take[draft.target === null ? 0 : 1] ?? null;
  if (d.kind === 'guard' && draft.cards.length) {
    // Another choice of cards may do as well.
    const { missing, untouchable } = guardSum(d, board, draft.cards, guardTarget({ d, draft }));
    if (untouchable || !missing) return null;
  }
  return take.find((uid) => !draft.cards.includes(uid)) ?? null;
}
