/** Plays whole matches with random decisions while checking that the state always makes sense. */
import { cardDb } from '#cards';
import { type DeckList, LIST_ZONES, Match, type Side } from '#engine';
import { seedRng } from '#engine/rng.ts';
import type { GameState } from '#engine/state.ts';
import { randomAnswer } from './randomPlayer.ts';

/** Every card is in exactly one place, and says so itself. */
function assertConsistent(s: GameState): void {
  const seen = new Map<number, string>();
  const visit = (uid: number, where: string, zone: string, side: Side): void => {
    if (seen.has(uid)) throw new Error(`card ${uid} is in ${seen.get(uid)} and ${where}`);
    seen.set(uid, where);
    const c = s.cards[uid]!;
    if (c.zone !== zone || c.side !== side)
      throw new Error(`card ${uid} (${c.def}) thinks it is in ${c.side}:${c.zone} but is in ${where}`);
  };
  for (const side of [0, 1] as const) {
    const p = s.players[side];
    for (const zone of LIST_ZONES) for (const uid of p[zone]) visit(uid, `${side}:${zone}`, zone, side);
    for (const uid of p.gc)
      for (const u of s.cards[uid]!.under) visit(u, `${side}:under a guardian`, 'under', side);
    for (const [circle, uid] of Object.entries(p.circles)) {
      if (uid === null) continue;
      visit(uid, `${side}:${circle}`, 'circle', side);
      if (s.cards[uid]!.circle !== circle) throw new Error(`card ${uid} has the wrong circle`);
      for (const u of s.cards[uid]!.under) visit(u, `${side}:under ${circle}`, 'under', side);
    }
    if (p.energy < 0) throw new Error('negative energy');
  }
  if (seen.size !== s.cards.length - 1)
    throw new Error(`${s.cards.length - 1 - seen.size} cards are nowhere`);
}

interface Played {
  winner: Side | null;
  reason: string | null;
  turns: number;
  decisions: number;
}

export function playRandomMatch(decks: [DeckList, DeckList], seed: string, limit = 4000): Played {
  const match = Match.create({ seed, decks }, cardDb);
  const rng = seedRng(`${seed}/choices`);
  let decisions = 0;
  while (match.winner === null) {
    if (++decisions > limit)
      throw new Error(`no winner after ${limit} decisions (turn ${match.game.s.turn})`);
    const d = match.decisions[0];
    if (!d) throw new Error('nobody is being asked anything, yet nobody has won');
    match.answer(
      d.side,
      randomAnswer(d, rng, (a) => match.whyIllegal(d.side, a) === null),
    );
    assertConsistent(match.game.s);
  }
  return { winner: match.winner, reason: match.game.s.reason, turns: match.game.s.turn, decisions };
}
