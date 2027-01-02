/**
 * What [CONT] abilities let a player do at the moment it matters: pay for a unit that would leave its circle, so that it
 * stays there (17.16.9), or for a unit that attacks, so that it battles the whole front row, or something else before a
 * card leaves the order zone.
 */
import type { Purchase, Stay } from './board.ts';
import { Ctx } from './ctx.ts';
import type { Game } from './game.ts';
import { costLabel, payAll, payable, pricesOf } from './paying.ts';
import { agree, type Flow } from './questions.ts';
import type { Side } from './types.ts';

/** How a unit would leave: whether it would be retired, and whether that is for a cost. */
export interface Leaving {
  retired: boolean;
  paid: boolean;
}

const isHere = (g: Game, uid: number): boolean => {
  const { zone, circle } = g.card(uid);
  return zone === 'gc' || (zone === 'circle' && circle !== 'V');
};
const offers = (g: Game, uid: number, { retired, paid }: Leaving): Stay[] =>
  isHere(g, uid) ? g.values(uid).stays.filter(({ ifRetired }) => (ifRetired ? retired : !paid)) : [];
/** Whether anything could keep a unit from leaving its circle. */
export const mayStay = (g: Game, uid: number, leaving: Leaving): boolean =>
  offers(g, uid, leaving).length > 0;
/** Whether a card in the order zone has something to do before it goes to the drop zone. */
export const hasParting = (g: Game, uid: number): boolean =>
  g.card(uid).zone === 'order' && g.values(uid).partings.length > 0;

/** The cards with which a player could keep a rear-guard now, each counted once. */
export function keepersOf(g: Game, side: Side): number[] {
  const offered = g.rearsOf(side).flatMap((uid) => g.values(uid).stays);
  const open = offered.filter(({ by, cost }) => payable(new Ctx(g, by), cost));
  return [...new Set(open.map(({ by }) => by.uid))];
}

/** Asks for each offer that can be paid whether to take it, until one is taken, and pays for that. */
export function* takesAny(
  g: Game,
  offers: readonly Purchase[],
  words: { prompt: string; unit: number; options: [yes: string, no: string] },
): Flow<boolean> {
  for (const { by, cost } of offers) {
    const c = new Ctx(g, by);
    if (!payable(c, cost)) continue;
    const taken = yield* agree(
      { side: c.me, source: c.source },
      { ...words, cost: costLabel(c, cost), prices: pricesOf(c, cost) },
    );
    if (!taken) continue;
    yield* payAll(c, cost);
    return true;
  }
  return false;
}
/** Asks whether to keep a unit that would leave. */
export function* staysFor(g: Game, uid: number, leaving: Leaving): Flow<boolean> {
  const prompt = `Keep ${g.def(uid).name} on the field?`;
  return yield* takesAny(g, offers(g, uid, leaving), { prompt, unit: uid, options: ['Keep', 'Skip'] });
}
/** Does what a card in the order zone says of the moment when it would be put into the drop zone. */
export function* partingOf(g: Game, uid: number): Flow {
  for (const { by, run } of g.values(uid).partings) {
    const flow = run(new Ctx(g, by));
    if (flow) yield* flow;
  }
}
