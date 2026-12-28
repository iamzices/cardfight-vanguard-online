/**
 * What single things are worth to a player who has to decide quickly, in one currency: how much they move
 * the log-odds of winning. Whole positions are judged in `position.ts`.
 */
import { type CardDef, isFront, other, type Price, racesOf, type Side } from '#engine';
import type { Game } from '#engine/game.ts';
import { couldPersonaRide, lastOfLine } from '#engine/rides.ts';
import { isNamedIn } from '#engine/text.ts';
import { isAskedFor, isWall, printedWorth } from '#engine/worth.ts';
import { type Effect, type Impression, readingOf, type Timing } from './reading.ts';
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

/** What paying a cost gives up, or infinity when it cannot be paid. */
export function priceWorth(g: Game, side: Side, price: Price, forVanguard = false): number {
  const { counter = 0, fromSoul = 0, fromHand = 0, energy = 0, rears = 0, itself = 0, rested = 0 } = price;
  const p = g.s.players[side];
  if (fromSoul > p.soul.length || energy > p.energy || fromHand > p.hand.length)
    return Number.POSITIVE_INFINITY;
  let worth =
    counter * T.counter + fromSoul * T.soul + energy * T.energy + itself * T.back + rested * T.shieldStep;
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
  return worth;
}

/** The way to pay that gives up least. */
export function cheapest(g: Game, side: Side, prices: Price[]): Price {
  const worth = prices.map((price) => priceWorth(g, side, price));
  return prices[worth.indexOf(Math.min(...worth))] ?? {};
}

/** Fewer cards than this, and every card that leaves the deck brings its player closer to losing. */
const SHORT_DECK = 9;

/** Whether an effect has anything to work on right now. */
function hasUse(g: Game, side: Side, effect: Effect): boolean {
  if (effect === 'retire') return g.rearsOf(other(side)).length > 0;
  if (effect === 'stand') return g.unitsOf(side).some((u) => g.card(u).rest);
  if (effect === 'counter') return g.s.players[side].damage.some((u) => !g.card(u).up);
  return true;
}

/** What using an ability is worth. Where it works tells more than what it says, as measurements show. */
export function abilityWorth(g: Game, side: Side, ability: Impression | undefined, price: Price): number {
  // Abilities may be used even when they would change nothing, which only wastes what they cost.
  const effects = Object.keys(ability?.effects ?? {}) as Effect[];
  if (effects.length && !effects.some((x) => hasUse(g, side, x))) return -1;
  const leading = ability?.place === 'vanguard';
  const worth = T.use + (leading ? T.useVanguard : 0) + T.useText * (ability?.gain ?? 0.3);
  const missing = ability?.digs ? SHORT_DECK - (g.s.players[side].deck.length - ability.digs) : 0;
  return worth - priceWorth(g, side, price, leading) - T.shortDeck * Math.max(0, missing);
}

function applies(g: Game, side: Side, x: Impression): boolean {
  const vanguard = g.vanguard(side);
  if (x.late === 'mine' && g.grade(vanguard) < 3) return false;
  if (x.late === 'theirs' && g.grade(g.vanguard(other(side))) < 3) return false;
  if (!x.vanguard.length) return true;
  const names = g.names(vanguard).map((n) => n.toLowerCase());
  return x.vanguard.some((part) => names.some((n) => n.includes(part)));
}

/** What the abilities of a rear-guard promise right now, beyond what they cost. */
function promise(g: Game, side: Side, def: CardDef, timings: Timing[]): number {
  let sum = 0;
  for (const x of readingOf(def).abilities)
    if (x.place === 'rear' && x.gain > 0 && timings.includes(x.timing) && applies(g, side, x))
      sum += Math.max(0, x.gain - priceWorth(g, side, x.price));
  return Math.min(sum, 1);
}
/** What the abilities of a card promise once it is the vanguard. */
const leadWorth = (def: CardDef): number =>
  readingOf(def).abilities.reduce((n, x) => n + (x.place === 'vanguard' ? x.gain : 0), 0);
export const arrivalWorth = (g: Game, side: Side, uid: number): number =>
  promise(g, side, g.def(uid), ARRIVAL);
export const lastingWorth = (g: Game, uid: number): number =>
  promise(g, g.card(uid).side, g.def(uid), LASTING);
/** What a card does when it is discarded, or when its unit is given up. For some that is their whole point. */
export const partingWorth = (g: Game, side: Side, uid: number, how: 'discarded' | 'retired'): number =>
  g.s.active === side ? T.parting * promise(g, side, g.def(uid), [how]) : 0;

/** The shield a card should have once it guards, counting what its text adds there. */
export function shieldWorth(g: Game, side: Side, uid: number): number {
  const { abilities } = readingOf(g.def(uid));
  const lasting = abilities.some((x) => x.shield && x.timing === 'lasting');
  let shield = lasting && g.card(uid).zone === 'hand' ? g.shieldIfGuarding(uid) : g.shield(uid);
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
  g.def(uid).name !== g.def(from).name &&
  readingOf(g.def(uid)).personaFrom.some((part) => g.names(from).some((n) => n.toLowerCase().includes(part)));

/** The vanguard at the end of the ride deck, or the present one once that has been ridden. */
const leaderOf = (g: Game, side: Side): CardDef =>
  g.s.players[side].ride.map((u) => g.def(u)).find((def) => def.grade === 3) ?? g.def(g.vanguard(side));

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
  const next = g.def(uid);
  const last = leaderOf(g, side);
  if (next.kind !== 'unit' || next.grade < 3 || next.name === last.name || !leadWorth(next)) return 0;
  return (
    T.rideHigher * Math.max(0, next.grade - last.grade) +
    T.rideMeant * (copiesOf(g, side, next.name) - copiesOf(g, side, last.name)) +
    T.rideLeader * (leadWorth(next) - leadWorth(last)) +
    // A card that names the present vanguard was made to be ridden over it.
    (isNamedIn(next, last.name) ? T.rideNamed : 0)
  );
}

/** Whether riding this card from hand can do any good. Any unit of the right grade may be ridden, triggers included. */
export const canLead = (g: Game, side: Side, uid: number): boolean =>
  isPersonaCopy(g, side, uid) || (g.def(uid).grade >= 3 && leadWorth(g.def(uid)) > 0);

/** Whether `uid` may lie beneath this card as its originalDress. */
export function isMaterialFor(g: Game, piece: number, uid: number): boolean {
  const { material } = readingOf(g.def(piece));
  if (!material) return false;
  const def = g.def(uid);
  return (
    material.names.includes(def.name.toLowerCase()) ||
    racesOf(def).some((race) => material.races.includes(race.toLowerCase()))
  );
}
/** Pieces waiting in hand for something to be stacked on. */
export const piecesIn = (g: Game, side: Side): number[] =>
  g.s.players[side].hand.filter((u) => readingOf(g.def(u)).material);

function hasMaterial(g: Game, side: Side, piece: number): boolean {
  const { hand, drop } = g.s.players[side];
  return [...g.rearsOf(side), ...hand, ...drop].some((u) => u !== piece && isMaterialFor(g, piece, u));
}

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
  // Decks with set orders need the first one badly.
  if (def.order === 'set' && !g.s.players[side].order.some((u) => g.def(u).order === 'set'))
    worth += T.firstSet;
  if (readingOf(def).material && hasMaterial(g, side, uid)) worth = Math.max(worth, T.piece);
  if (isAskedFor(g, uid, vanguardsOf(g, side))) worth += T.asked;
  return worth;
}

/** What it costs a player to give up a card, wherever it is. */
export function lossOf(g: Game, uid: number): number {
  const { zone, side } = g.card(uid);
  if (zone === 'hand') return handWorth(g, side, uid) - partingWorth(g, side, uid, 'discarded');
  if (zone === 'circle') return unitWorth(g, uid) - partingWorth(g, side, uid, 'retired');
  // Elsewhere a card is only missed if something still asks for it.
  return isAskedFor(g, uid, vanguardsOf(g, side)) ? T.asked : 0.01 * handWorth(g, side, uid);
}

/** A unit of this power on a circle, leaving its abilities aside. */
function bodyWorth(def: CardDef, front: boolean, power: number): number {
  if (!front) return T.back + (T.backPower * power) / 5000;
  return def.trigger || def.sentinel ? T.stopgap : T.front + (T.frontPower * power) / 5000;
}

/** The same with its abilities, to its owner. */
export const placeWorth = (g: Game, side: Side, uid: number, front: boolean, power: number): number =>
  bodyWorth(g.def(uid), front, power) + T.lasting * promise(g, side, g.def(uid), LASTING);

/** A unit on the field, to its owner. */
export function unitWorth(g: Game, uid: number): number {
  const { circle, side } = g.card(uid);
  return placeWorth(g, side, uid, circle !== null && isFront(circle), g.power(uid));
}
