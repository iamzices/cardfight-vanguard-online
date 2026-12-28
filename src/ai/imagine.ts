/**
 * Fair copies of a match. The computer never thinks about the real match, only about copies in which
 * everything its player may not know has been dealt out again at random. Whatever the rest of this
 * folder reads, it therefore cannot cheat.
 */
import { type Decision, type Match, other, type Side } from '#engine';
import type { Game } from '#engine/game.ts';
import { nextInt, type RngState, shuffle } from '#engine/rng.ts';
import { sees } from '#engine/view.ts';

/** Cards from hidden places that a question shows to the player who has to answer it. */
export function shownBy(decision: Decision | null): number[] {
  if (decision?.kind === 'cards') return [...decision.from, ...decision.among];
  if (decision?.kind === 'arrange') return decision.cards;
  if (decision?.kind === 'circle' && decision.card !== null) return [decision.card];
  return [];
}

/**
 * Every card that `side` cannot see, wherever it lies: both decks and whatever the opponent has face down. What is in
 * the deck lists is taken as known, and with it the ride deck and the G zone.
 */
export const hiddenFrom = (g: Game, side: Side): number[] =>
  g.s.cards
    .filter(({ uid, zone }) => uid > 0 && zone !== 'ride' && zone !== 'gzone' && !sees(g, side, uid))
    .map(({ uid }) => uid);

/** Deals the printed cards among these positions out again. Sorting first erases who had what. */
function redeal(g: Game, uids: number[], rng: RngState): void {
  g.deal(uids, shuffle(rng, uids.map((u) => g.card(u).def).sort()));
}

/**
 * An independent copy at the same decision, in which the cards that are hidden from `side` are a guess, except those
 * it has `seen` before, and the order of its own deck. The same `rng` always produces the same guess.
 */
export function imagine(match: Match, side: Side, rng: RngState, seen: Iterable<number> = []): Match {
  const world = match.fork();
  const g = world.game;
  const mine = g.s.players[side];
  const known = new Set([...seen, ...shownBy(world.decisionFor(side))]);
  // Searching a deck shows what is in it, but not in which order.
  if (mine.deck.every((u) => known.has(u)))
    mine.deck = shuffle(
      rng,
      mine.deck.toSorted((a, b) => a - b),
    );
  const hidden = hiddenFrom(g, side).filter((u) => !known.has(u));
  // Each deck list says what its owner's cards can be.
  const from = (owner: Side): number[] => hidden.filter((u) => g.card(u).owner === owner);
  redeal(g, from(side), rng);
  redeal(g, from(other(side)), rng);
  g.s.rng = [nextInt(rng, 2 ** 32), nextInt(rng, 2 ** 32), nextInt(rng, 2 ** 32), 0];
  return world;
}
