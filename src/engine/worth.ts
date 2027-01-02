/**
 * What cards are worth to whoever has to give one up, so that the one that is easiest to do without is offered first.
 * For cards in hand these are log-odds of winning, found in matches of the computer against itself. It goes by them as
 * well, together with what it reads on the cards (`src/ai/worth.ts`).
 */
import { whereOf } from './abilities.ts';
import { besideVanguard } from './beside.ts';
import type { Game } from './game.ts';
import { couldPersonaRide } from './rides.ts';
import { isNamedIn } from './text.ts';
import type { CardDef, Side } from './types.ts';

/** What makes a card worth more in hand than what is printed on it. */
export const IN_HAND = {
  persona: 1.74,
  /** Another copy for a persona ride, which can only happen a turn later. */
  secondPersona: 1.05,
  /** A card that the abilities of the vanguard, its Arms, or orders in play ask for by name. */
  asked: 0.08,
};

/** A single card that stops nearly any attack: a perfect guard, or an over trigger with a shield of 50,000. */
export const isWall = ({ sentinel, trigger, shield }: CardDef): boolean =>
  !!sentinel || (trigger === 'over' && shield !== null);

/** A card in hand, as far as its worth is printed on it. */
export function printedWorth(def: CardDef): number {
  if (isWall(def)) return 0.78;
  if (def.trigger) return (def.shield ?? 0) >= 10_000 ? 0.51 : 0.13;
  if (def.kind !== 'unit') return 0.2;
  // Without a shield it is only good for attacking, and as a grade 3 not for a while.
  return def.shield === null ? 0.069 : 0.31;
}

/** What may ask for other cards by name all match long: the vanguard, its Arms, and orders in play. */
export const askersOf = (g: Game, side: Side): number[] => [
  g.vanguard(side),
  ...besideVanguard(g, side, 'arms'),
  ...g.s.players[side].order,
];
/** One of these has abilities that ask for this very card. */
export function isAskedFor(g: Game, uid: number, askers: number[]): boolean {
  const { name } = g.def(uid);
  return askers.some((u) => isNamedIn(g.def(u), name));
}

/** Can do something as the vanguard only, so it is in the deck to be ridden. */
const isLeader = (g: Game, uid: number): boolean =>
  g.def(uid).grade >= 3 &&
  g.db.script(g.card(uid).def).abilities.some((ability) => whereOf(ability) === 'VC');

/** In hand. Whatever is above grade `reach` cannot be called for now, and what is `gone` has been given up already. */
function inHand(g: Game, uid: number, reach: number, gone: number[]): number {
  const def = g.def(uid);
  const { side } = g.card(uid);
  const isCopy = (u: number): boolean => u !== uid && !gone.includes(u) && g.def(u).name === def.name;
  const { hand, ride } = g.s.players[side];
  const copies = hand.filter(isCopy).length;
  // The next two persona rides, or another vanguard that the deck means to go on to.
  if (copies < 2 && (couldPersonaRide(g, side, uid) || isLeader(g, uid)))
    return copies ? IN_HAND.secondPersona : IN_HAND.persona;
  const worth = printedWorth(def) + (isAskedFor(g, uid, [...askersOf(g, side), ...ride]) ? IN_HAND.asked : 0);
  // One shield is as good as another, but of everything else a second one can wait.
  const isSpare = copies > 0 && !def.trigger && !isWall(def);
  return worth * (isSpare ? 0.3 : 1) * (g.grade(uid) > reach ? 0.9 : 1);
}

/** On the field, or where it is only missed if an ability takes it back. */
function elsewhere(g: Game, uid: number): number {
  const def = g.def(uid);
  const card = g.card(uid);
  let value = def.grade * 2 + (def.shield ?? 0) / 5000;
  if (def.sentinel) value += 8;
  if (def.trigger === 'over') value += 20;
  if (def.persona) value += 6;
  if (def.text.length > 0) value += 1;
  if (card.zone === 'circle') value += g.power(uid) / 5000 + (card.rest ? 0 : 3);
  if (card.zone === 'soul') value -= def.trigger ? 1 : 0;
  // Which damage is turned is for everybody to see, so this only goes by what is in play and not by the ride deck.
  if (isAskedFor(g, uid, askersOf(g, card.side))) value += 10;
  // Among cards in hand, a unit on the field would be the greater loss, and any other card the smaller one.
  return card.zone === 'circle' ? 1 + value / 100 : value / 1000;
}

/**
 * The `n` cards that are easiest to do without. `reach` is the greatest grade that can be called, if not the
 * vanguard's.
 */
export function leastValuable(g: Game, uids: number[], n: number, reach?: number): number[] {
  const gone: number[] = [];
  const worth = (uid: number): number => {
    const { zone, side } = g.card(uid);
    return zone === 'hand' ? inHand(g, uid, reach ?? g.grade(g.vanguard(side)), gone) : elsewhere(g, uid);
  };
  while (gone.length < Math.min(n, uids.length)) {
    const left = uids.filter((uid) => !gone.includes(uid)).map((uid) => ({ uid, worth: worth(uid) }));
    gone.push(left.reduce((a, b) => (b.worth < a.worth ? b : a)).uid);
  }
  return gone;
}
