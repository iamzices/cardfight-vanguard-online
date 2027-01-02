/**
 * What single things are worth to a player who has to decide quickly, in one currency: how much they move
 * the log-odds of winning. Whole positions are judged in `position.ts`.
 */
import { type CardDef, type Circle, isFront, other, type Price, racesOf, type Side } from '#engine';
import { armsBefore, armsOf } from '#engine/beside.ts';
import { callCostOf } from '#engine/callCost.ts';
import type { Game } from '#engine/game.ts';
import { orderPrices } from '#engine/orders.ts';
import { pricesOf } from '#engine/paying.ts';
import { couldPersonaRide, lastOfLine } from '#engine/rides.ts';
import { BUDDY_GAUGE } from '#engine/state.ts';
import { isNamedIn, risesByItself, suitedLines } from '#engine/text.ts';
import { isMusic } from '#engine/types.ts';
import { askersOf, isAskedFor, isWall, printedWorth } from '#engine/worth.ts';
import {
  type Effect,
  type Effects,
  gainOf,
  type Impression,
  orderEffects,
  readingOf,
  type Timing,
} from './reading.ts';
import { TUNING as T } from './tuning.ts';

// ── Damage ─────────────────────────────────────────────────────────────────────────────────────────

/** How bad it is to have taken this much damage, when the match is lost at `loseAt`. */
export function damageWorth(taken: number, loseAt: number): number {
  const level = Math.max(0, Math.min(5, taken + 6 - loseAt));
  let sum = 0;
  if (level >= 1) sum -= T.damage1;
  if (level >= 2) sum -= T.damage2;
  if (level >= 3) sum -= T.damage3;
  if (level >= 4) sum -= T.damage4;
  if (level >= 5) sum -= T.damage5;
  return sum;
}

// ── Abilities ──────────────────────────────────────────────────────────────────────────────────────

const LASTING: Timing[] = ['lasting', 'attack', 'boost', 'act', 'other'];
const ARRIVAL: Timing[] = ['arrival'];
/** When an order does what it does only once. */
const AT_ONCE: Timing[] = ['order', 'arrival'];

/** Counter-Blasts the vanguard's own abilities will want before the turn is over. */
function reserved(g: Game, side: Side): number {
  const vanguard = g.vanguard(side);
  if (g.s.active !== side || g.card(vanguard).rest) return 0;
  const wants = readingOf(g.def(vanguard)).abilities.map((x) =>
    x.place === 'vanguard' ? (x.price.counter ?? 0) : 0,
  );
  return Math.min(
    2,
    wants.reduce((a, b) => a + b, 0),
  );
}

/** The cards that pay for what costs gauge. */
export const gaugesOf = (g: Game, side: Side): number[] =>
  g.s.players[side].gauge.filter((u) => g.card(u).gauge?.name === BUDDY_GAUGE);

/** What paying a cost gives up, or infinity when it cannot be paid. */
export function priceWorth(g: Game, side: Side, price: Price, forVanguard = false): number {
  const { counter = 0, fromSoul = 0, fromHand = 0, energy = 0, gauge = 0 } = price;
  const { rears = 0, itself = 0, rested = 0, damage = 0 } = price;
  const p = g.s.players[side];
  if (
    fromSoul > p.soul.length ||
    energy > p.energy ||
    fromHand > p.hand.length ||
    gauge > gaugesOf(g, side).length
  )
    return Number.POSITIVE_INFINITY;
  let worth =
    counter * T.counter +
    fromSoul * T.soul +
    energy * T.energy +
    gauge * T.gauge +
    itself * T.back +
    rested * T.shieldStep;
  if (rears) {
    // Some units count as two, so there may be fewer of them than the cost says.
    const units = g.rearsOf(side).map((u) => bodyWorth(g.def(u), isFront(g.card(u).circle!), g.power(u)));
    for (const unit of units.sort((a, b) => a - b).slice(0, rears)) worth += T.giveUp * unit;
  }
  if (fromHand) {
    const cards = p.hand.map((u) => handWorth(g, side, u)).sort((a, b) => a - b);
    for (const card of cards.slice(0, fromHand)) worth += T.discard * card;
  }
  if (counter) {
    const left = p.damage.filter((u) => g.card(u).up).length - counter;
    if (left < 0) return Number.POSITIVE_INFINITY;
    if (!forVanguard && left < reserved(g, side)) worth += T.reserve;
  }
  if (damage) {
    const taken = p.damage.length;
    const { loseAt } = g.rules(side);
    if (taken + damage >= loseAt) return Number.POSITIVE_INFINITY;
    worth += damageWorth(taken, loseAt) - damageWorth(taken + damage, loseAt);
  }
  return worth;
}

/** The way to pay that gives up least. */
export function cheapest(g: Game, side: Side, prices: Price[]): Price {
  const worth = prices.map((price) => priceWorth(g, side, price));
  return prices[worth.indexOf(Math.min(...worth))] ?? {};
}

/** Fewer cards than this, and every card that leaves the deck brings its player closer to losing. */
const SHORT_DECK = 9;

/** What has to be paid to call a card, apart from the card itself. */
export function callWorth(g: Game, side: Side, uid: number): number {
  const price = callCostOf(g, uid, side);
  return price ? priceWorth(g, side, cheapest(g, side, pricesOf(price.c, price.cost))) : 0;
}

/** Whether an effect has anything to work on right now. */
function hasUse(g: Game, side: Side, effect: Effect): boolean {
  if (effect === 'retire') return g.rearsOf(other(side)).length > 0;
  if (effect === 'stand') return g.unitsOf(side).some((u) => g.card(u).rest);
  if (effect === 'counter') return g.s.players[side].damage.some((u) => !g.card(u).up);
  return true;
}

/** Whether none of its effects has. What it gives to a unit does its part later. */
function isIdle(g: Game, side: Side, x: Impression): boolean {
  const effects = Object.keys(x.effects) as Effect[];
  return !x.later && effects.length > 0 && !effects.some((effect) => hasUse(g, side, effect));
}
/** What these effects are worth, apart from those that have nothing to work on right now. */
export function usefulGain(g: Game, side: Side, effects: Effects): number {
  const useful = Object.entries(effects).filter(([effect]) => hasUse(g, side, effect as Effect));
  return gainOf(Object.fromEntries(useful));
}

/** What using an ability is worth. Where it works tells more than what it says, as measurements show. */
export function abilityWorth(g: Game, side: Side, ability: Impression | undefined, price: Price): number {
  // Abilities may be used even when they would change nothing, which only wastes what they cost.
  if (ability && isIdle(g, side, ability)) return -1;
  const leading = ability?.place === 'vanguard';
  const worth = T.use + (leading ? T.useVanguard : 0) + T.useText * (ability?.gain ?? 0.3);
  const missing = ability?.digs ? SHORT_DECK - (g.s.players[side].deck.length - ability.digs) : 0;
  return worth - priceWorth(g, side, price, leading) - T.shortDeck * Math.max(0, missing);
}

/** Whether a card has one of these in its name. They are in lower case, like everything that is read. */
function hasInName(g: Game, uid: number, parts: string[]): boolean {
  const names = g.names(uid).map((n) => n.toLowerCase());
  return parts.some((part) => names.some((n) => n.includes(part)));
}

/** Whether an ability works right now. */
function applies(g: Game, side: Side, x: Impression): boolean {
  const vanguard = g.vanguard(side);
  if (x.late === 'mine' && g.grade(vanguard) < 3) return false;
  if (x.late === 'theirs' && g.grade(g.vanguard(other(side))) < 3) return false;
  return !x.vanguard.length || hasInName(g, vanguard, x.vanguard);
}

/** What the abilities of a rear-guard promise right now on a circle, beyond what they cost. */
function promise(g: Game, side: Side, def: CardDef, timings: Timing[], circle: Circle | null): number {
  let sum = 0;
  for (const x of readingOf(def).abilities)
    if (
      x.place === 'rear' &&
      x.gain > 0 &&
      timings.includes(x.timing) &&
      (x.circles === null || x.circles.some((c) => c === circle)) &&
      applies(g, side, x)
    )
      sum += Math.max(0, x.gain - priceWorth(g, side, x.price));
  return Math.min(sum, 1);
}
/** What the abilities of a card promise once it is the vanguard. */
const leadWorth = (def: CardDef): number =>
  readingOf(def).abilities.reduce((n, x) => n + (x.place === 'vanguard' ? x.gain : 0), 0);
export const arrivalWorth = (g: Game, side: Side, uid: number, circle: Circle): number =>
  promise(g, side, g.def(uid), ARRIVAL, circle);
export const lastingWorth = (g: Game, uid: number): number =>
  promise(g, g.card(uid).side, g.def(uid), LASTING, g.card(uid).circle);
/** What a card does when it is discarded, or when its unit is given up. For some that is their whole point. */
export const partingWorth = (g: Game, side: Side, uid: number, how: 'discarded' | 'retired'): number =>
  g.s.active === side ? T.parting * promise(g, side, g.def(uid), [how], g.card(uid).circle) : 0;

/** The shield a card should have once it guards, counting what its text adds there. */
export function shieldWorth(g: Game, side: Side, uid: number): number {
  const { abilities } = readingOf(g.def(uid));
  const lasting = abilities.some((x) => x.shield && x.timing === 'lasting');
  const now = (): number => g.shield(uid);
  let shield = lasting && g.card(uid).zone === 'hand' ? g.asIfGuarding(uid, now) : now();
  for (const x of abilities)
    if (x.shield && x.timing === 'guard' && applies(g, side, x))
      if (Number.isFinite(priceWorth(g, side, x.price))) shield += x.shield;
  return shield;
}

// ── Cards ──────────────────────────────────────────────────────────────────────────────────────────

/** The vanguard, and those still waiting in the ride deck. */
const vanguardsOf = (g: Game, side: Side): number[] => [g.vanguard(side), ...g.s.players[side].ride];

/** Whether riding this card would be, or activate, a persona ride, now or once the ride deck has been climbed. */
export const isPersonaCopy = (g: Game, side: Side, uid: number): boolean =>
  couldPersonaRide(g, side, uid) || ridesInStyle(g, uid, lastOfLine(g, side));
/** "When this unit is placed by riding from …, activate persona ride." */
const ridesInStyle = (g: Game, uid: number, from: number): boolean =>
  g.def(uid).name !== g.def(from).name && hasInName(g, from, readingOf(g.def(uid)).personaFrom);

/** Whether the vanguard is going to rise by itself, with a card that still waits in its ride deck. */
export const isRising = (g: Game, side: Side): boolean =>
  risesByItself(
    g.def(g.vanguard(side)),
    g.s.players[side].ride.map((u) => g.def(u)),
  );

/** The vanguard at the end of the ride deck, or the present one once that has been ridden. */
const leaderOf = (g: Game, side: Side): CardDef =>
  g.s.players[side].ride.map((u) => g.def(u)).find((def) => def.kind === 'unit' && def.grade === 3) ??
  g.def(g.vanguard(side));

/**
 * What a card is good for as a scout, waiting in the order zone: the vanguard can hand over to another one
 * of grade 3, once, and some abilities only work from there.
 */
export function scoutWorth(g: Game, side: Side, uid: number): number {
  const def = g.def(uid);
  if (def.kind !== 'unit') return handWorth(g, side, uid);
  if (def.grade >= 3) {
    const waiting = g.s.players[side].order.some((u) => g.def(u).name === def.name);
    return waiting || def.name === leaderOf(g, side).name ? 0.01 : 1 + leadWorth(def);
  }
  return readingOf(def).abilities.reduce((n, x) => n + (x.place === 'elsewhere' ? x.gain : 0), 0.1);
}

/** What an order does, leaving out what would happen at once and has nothing to work on, or has happened already. */
const gainFrom = (g: Game, side: Side, order: CardDef, isThere = false): number =>
  orderEffects(order)
    .filter((x) => !AT_ONCE.includes(x.timing) || !(isThere || isIdle(g, side, x)))
    .reduce((n, x) => n + x.gain, 0);
/**
 * What an order is good for when it is played: it does something at once, or keeps working, in the order zone or as Arms.
 * Arms cost their player what the earlier ones of that name still do, and Music what lies behind the vanguard. Music
 * keeps working there until other Music comes: what it does for that long does not count if another order can follow.
 * Of what an order costs, only damage may outweigh that.
 */
export function orderWorth(g: Game, side: Side, uid: number, last = true): number {
  const def = g.def(uid);
  const arms = armsOf(def) ? armsBefore(g, side, uid) : [];
  const resident = isMusic(def) ? g.s.players[side].circles.BC : null;
  const lost =
    arms.reduce((n, u) => n + gainFrom(g, side, g.def(u), true), 0) +
    (resident === null ? 0 : unitWorth(g, resident)) +
    (isMusic(def) && !last ? unitWorth(g, uid) : 0);
  const { damage = 0 } = cheapest(g, side, orderPrices(g, side, uid));
  const gain = gainFrom(g, side, def) + (def.order === 'set' ? T.setOrder : 0);
  return gain - lost - priceWorth(g, side, { damage });
}

/** What a card is good for in memory, where most abilities count the different names. */
export const memoryWorth = (g: Game, side: Side, uid: number): number =>
  g.s.players[side].order.some((u) => g.def(u).name === g.def(uid).name) ? 0.1 : 1;

/** The names of all cards a player brought, with their number. It does not change during a match. */
const lists = new WeakMap<Game, [Map<string, number>, Map<string, number>]>();
function copiesOf(g: Game, side: Side, name: string): number {
  let both = lists.get(g);
  if (!both) {
    both = [new Map(), new Map()];
    for (const { uid, owner } of g.s.cards.slice(1)) {
      const card = g.def(uid).name;
      both[owner].set(card, (both[owner].get(card) ?? 0) + 1);
    }
    lists.set(g, both);
  }
  return both[side].get(name) ?? 0;
}

/**
 * How much better this card would lead than the present vanguard, or than the one at the end of the ride
 * deck. The number of copies says what the deck is about.
 */
export function upgradeWorth(g: Game, side: Side, uid: number): number {
  if (g.rules(side).noRideFromHand) return 0;
  const next = g.def(uid);
  const last = leaderOf(g, side);
  if (next.kind !== 'unit' || next.grade < 3 || next.name === last.name || !leadWorth(next)) return 0;
  // Only the ability of another card can ride it.
  if (g.values(uid).riddenBy) return 0;
  return (
    T.rideHigher * Math.max(0, next.grade - last.grade) +
    T.rideMeant * (copiesOf(g, side, next.name) - copiesOf(g, side, last.name)) +
    T.rideLeader * (leadWorth(next) - leadWorth(last)) +
    // A card that names the present vanguard was made to be ridden over it.
    (isNamedIn(next, last.name) ? T.rideNamed : 0)
  );
}

/** Whether riding this card from hand can do any good. Any unit of the right grade may be ridden, triggers included. */
export function canLead(g: Game, side: Side, uid: number): boolean {
  const def = g.def(uid);
  return (
    isPersonaCopy(g, side, uid) || (def.grade >= 3 && leadWorth(def) > 0 && !readingOf(def).riddenByAbility)
  );
}

/** A card that is stacked on a unit: by overDress, or by Explosive Growth when it is called there. */
export const isPiece = (g: Game, uid: number): boolean =>
  readingOf(g.def(uid)).material !== null || g.values(uid).growsFrom.length > 0;

/** Whether `uid` may lie beneath this card, as its originalDress or its growth factor. */
export function isMaterialFor(g: Game, piece: number, uid: number): boolean {
  const { material } = readingOf(g.def(piece));
  if (!material) return g.growsFrom(piece, uid);
  const def = g.def(uid);
  return (
    material.names.includes(def.name.toLowerCase()) ||
    racesOf(def).some((race) => material.races.includes(race.toLowerCase()))
  );
}
/** Pieces waiting in hand for something to be stacked on. */
export const piecesIn = (g: Game, side: Side): number[] =>
  g.s.players[side].hand.filter((u) => isPiece(g, u));

function hasMaterial(g: Game, side: Side, piece: number): boolean {
  const { hand, drop } = g.s.players[side];
  // Nothing can grow from a card in the drop zone.
  const near = readingOf(g.def(piece)).material ? [...hand, ...drop] : hand;
  return [...g.rearsOf(side), ...near].some((u) => u !== piece && isMaterialFor(g, piece, u));
}

/** Whether these Arms are still to come, for the vanguard or for one that it rides on the way. */
function isForArming(g: Game, side: Side, uid: number): boolean {
  const arms = armsOf(g.def(uid));
  return (
    arms !== null &&
    vanguardsOf(g, side).some((u) => g.matches(u, arms.holder)) &&
    !armsBefore(g, side, uid).length
  );
}
/** Whether something in play, or a vanguard still to come, asks for this card by name. */
const isWanted = (g: Game, side: Side, uid: number): boolean =>
  isAskedFor(g, uid, [...askersOf(g, side), ...g.s.players[side].ride]);

/** A card in hand, judged on its own. */
export function handWorth(g: Game, side: Side, uid: number): number {
  const def = g.def(uid);
  if (isWall(def) || def.trigger) return printedWorth(def);
  if (isPersonaCopy(g, side, uid)) {
    // Giving up one of two only costs the spare one, and hardly any match is long enough for a third.
    const others = g.s.players[side].hand.filter((u) => u !== uid && isPersonaCopy(g, side, u)).length;
    if (others < 2) return others ? T.secondPersona : T.persona;
  }
  if (upgradeWorth(g, side, uid) > 0) return T.upgrade;
  let worth = printedWorth(def);
  if (def.order === 'set') {
    // Decks with set orders need the first one badly.
    if (!g.s.players[side].order.some((u) => g.def(u).order === 'set')) worth += T.firstSet;
    worth += T.suited * vanguardsOf(g, side).reduce((n, u) => n + suitedLines(g.def(u), def), 0);
  }
  if (isMusic(def) && vanguardsOf(g, side).some((u) => readingOf(g.def(u)).manyOrders)) worth += T.music;
  if (isPiece(g, uid) && hasMaterial(g, side, uid)) worth = Math.max(worth, T.piece);
  if (isForArming(g, side, uid)) worth += T.arms;
  if (isWanted(g, side, uid)) worth += T.asked;
  return worth;
}

/** What it costs a player to give up a card, wherever it is. */
export function lossOf(g: Game, uid: number): number {
  const { zone, side } = g.card(uid);
  if (zone === 'hand') return handWorth(g, side, uid) - partingWorth(g, side, uid, 'discarded');
  if (zone === 'circle') return unitWorth(g, uid) - partingWorth(g, side, uid, 'retired');
  // Elsewhere a card is only missed if something still asks for it.
  return isWanted(g, side, uid) ? T.asked : 0.01 * handWorth(g, side, uid);
}

/** A unit of this power on a circle, leaving its abilities aside. */
function bodyWorth(def: CardDef, front: boolean, power: number): number {
  if (!front) return T.back + (T.backPower * power) / 5000;
  return def.trigger || def.sentinel ? T.stopgap : T.front + (T.frontPower * power) / 5000;
}

/** Whether a unit attacks from there: from the front row, and with some vanguards from the back row center. */
export const attacksFrom = (g: Game, side: Side, uid: number, circle: Circle): boolean =>
  isFront(circle) || (circle === 'BC' && hasInName(g, uid, readingOf(g.def(g.vanguard(side))).centers));

/** The same with its abilities, to its owner. */
export function placeWorth(g: Game, side: Side, uid: number, circle: Circle | null, power: number): number {
  const front = circle !== null && attacksFrom(g, side, uid, circle);
  const body = bodyWorth(g.def(uid), front, power) + (front && circle === 'BC' ? T.center : 0);
  return body + T.lasting * promise(g, side, g.def(uid), LASTING, circle);
}

/** A unit on the field, to its owner, or Music there, which is only worth what it still does. */
export function unitWorth(g: Game, uid: number): number {
  const { circle, side } = g.card(uid);
  if (isMusic(g.def(uid))) return T.lasting * lastingWorth(g, uid);
  return placeWorth(g, side, uid, circle, g.power(uid));
}
