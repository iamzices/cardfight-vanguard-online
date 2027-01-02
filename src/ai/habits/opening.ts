/** Opening hands and riding. */
import type { Answer, DecisionOf, Side } from '#engine';
import type { Game } from '#engine/game.ts';
import { readingOf } from '../reading.ts';
import { canLead, isPersonaCopy, isPiece, isRising, lossOf, upgradeWorth } from '../worth.ts';

/** Keeps a persona ride copy, a perfect guard and something to call each turn; sends the rest back. */
export function mulligan(g: Game, d: DecisionOf<'mulligan'>): Answer {
  const kept = { persona: 0, sentinel: 0, piece: 0, heavy: 0, order: 0 };
  const cards = d.hand.filter((u) => {
    const def = g.def(u);
    if (def.trigger) return true;
    if (isPersonaCopy(g, d.side, u)) return kept.persona++ >= 1;
    if (def.sentinel) return kept.sentinel++ >= 1;
    if (isPiece(g, u)) return kept.piece++ >= 1;
    if (def.kind !== 'unit') return kept.order++ >= 1;
    if (def.grade >= 3) return kept.heavy++ >= 1;
    return false;
  });
  return { kind: 'mulligan', cards };
}

/** What riding a card from hand is worth. */
function rideWorth(g: Game, side: Side, uid: number): number {
  if (isPersonaCopy(g, side, uid)) return 10;
  const arrival = readingOf(g.def(uid)).abilities.reduce((n, x) => n + (x.timing === 'ride' ? x.gain : 0), 0);
  const upgrade = upgradeWorth(g, side, uid);
  return upgrade > 0 ? upgrade + arrival : Number.NEGATIVE_INFINITY;
}

/** Always strides, with the unit that makes the best vanguard. */
export const stride = (g: Game, { side, units }: DecisionOf<'stride'>): Answer => ({
  kind: 'stride',
  uid: units.reduce((a, b) => (upgradeWorth(g, side, b) > upgradeWorth(g, side, a) ? b : a)),
});

/** Climbs the ride deck, unless the vanguard does that by itself, then looks for persona rides. */
export function ride(g: Game, d: DecisionOf<'ride'>): Answer {
  if (isRising(g, d.side)) return { kind: 'ride', uid: null };
  if (d.deck.length) {
    if (!d.discard.length) return { kind: 'ride', uid: d.deck[0]! };
    const discard = d.discard.reduce((a, b) => (lossOf(g, b) < lossOf(g, a) ? b : a));
    return { kind: 'ride', uid: d.deck[0]!, discard };
  }
  const [best] = d.hand
    .filter((uid) => canLead(g, d.side, uid))
    .map((uid) => ({ uid, value: rideWorth(g, d.side, uid) }))
    .sort((a, b) => b.value - a.value);
  return { kind: 'ride', uid: best && best.value > 0 ? best.uid : null };
}
