/**
 * Judging a whole position between two turns: how likely is each player to win from here? The weights are
 * a logistic regression over 100,000 positions from 11,000 matches of the habits against themselves, with
 * the ready-made decks of that time. It made allowance for the strength of the decks, and is right about the
 * winner of two matches in three. Set by hand: `upgrade`, `arms`, `gauge`, `keepers`, and that face-up damage and
 * energy are never a burden, or the computer would pay for abilities that do nothing just to be rid of them.
 */
import { other, type Side } from '#engine';
import { besideVanguard } from '#engine/beside.ts';
import type { Game } from '#engine/game.ts';
import { BUDDY_SOUL } from '#engine/state.ts';
import { keepersOf } from '#engine/staying.ts';
import { isWall } from '#engine/worth.ts';
import { readingOf } from './reading.ts';
import { attacksFrom, gaugesOf, isPersonaCopy, lastingWorth, upgradeWorth } from './worth.ts';

/**
 * What counts, in log-odds for its owner. The first number applies to the player whose turn is about to
 * begin, the second to the player who has just finished.
 */
const FEATURES = {
  tempo: [-0.28, 0.0],
  damage1: [-0.13, -0.23],
  damage2: [-0.26, -0.32],
  damage3: [-0.31, -0.42],
  damage4: [-0.48, -0.62],
  damage5: [-0.54, -1.07],
  counter: [0.02, 0.01],
  unit: [0.28, 0.26],
  bigShield: [0.18, 0.23],
  smallShield: [0.23, 0.23],
  sentinel: [0.26, 0.31],
  persona: [0.52, 0.43],
  secondPersona: [0.31, 0.24],
  upgrade: [0.36, 0.34],
  heavy: [0.29, 0.22],
  order: [0.26, 0.24],
  /** Every card beyond the sixth. */
  fullHand: [-0.11, -0.08],
  front: [0.01, 0.07],
  back: [-0.01, -0.01],
  frontPower: [0.09, 0.05],
  backPower: [0.12, 0.07],
  lasting: [0.12, 0.05],
  soul: [0.02, 0.02],
  energy: [0.03, 0.01],
  gauge: [0.05, 0.04],
  /** In the order zone: set orders, own cards waiting there, and prisoners. */
  setOrders: [0.11, 0.07],
  waiting: [0.23, 0.25],
  prisoners: [0.21, 0.02],
  /** What the vanguard is armed with, which is worth a little more than the same card in hand. */
  arms: [0.35, 0.35],
  bound: [0.04, 0.03],
  /** Markers it has put on circles, and cards stacked beneath its units. */
  markers: [0.03, 0.09],
  stacked: [0.04, 0.05],
  /** Cards that can keep a rear-guard from leaving. */
  keepers: [0.3, 0.3],
  /** A Divine Skill that has not been used yet. */
  divine: [0.33, 0.29],
  /** Persona rides still in the deck. */
  heirs: [0.06, 0.03],
  grade: [0.51, 0.35],
  thinDeck: [-0.49, -0.36],
};

type Feature = keyof typeof FEATURES;
const NAMES = Object.keys(FEATURES) as Feature[];
const INDEX = Object.fromEntries(NAMES.map((n, i) => [n, i])) as Record<Feature, number>;

const hasDivineSkill = (g: Game, side: Side): boolean =>
  [g.vanguard(side), ...g.s.players[side].ride].some((u) => readingOf(g.def(u)).divine);

/** A marker belongs to whoever put it there. If its name does not say who, that is the owner of the circle. */
const ownerOf = (marker: string, where: Side): Side => {
  const owner = marker.split('#')[1];
  return owner === undefined ? where : (Number(owner) as Side);
};

/** How much of each feature a player has. */
function measure(g: Game, side: Side): Float64Array {
  const x = new Float64Array(NAMES.length);
  const add = (name: Feature, n = 1): void => {
    x[INDEX[name]]! += n;
  };
  const p = g.s.players[side];
  if (g.s.active === side) add('tempo');
  const level = p.damage.length + 6 - g.rules(side).loseAt;
  if (level >= 1) add('damage1');
  if (level >= 2) add('damage2');
  if (level >= 3) add('damage3');
  if (level >= 4) add('damage4');
  if (level >= 5) add('damage5');
  for (const u of p.damage) if (g.card(u).up) add('counter');
  let copies = 0;
  for (const u of p.hand) {
    const def = g.def(u);
    if (isWall(def)) add('sentinel');
    else if (def.trigger) add((def.shield ?? 0) >= 10_000 ? 'bigShield' : 'smallShield');
    else if (def.kind !== 'unit') add('order');
    else if (isPersonaCopy(g, side, u)) add(copies++ ? 'secondPersona' : 'persona');
    else if (upgradeWorth(g, side, u) > 0) add('upgrade');
    else add(def.shield === null ? 'heavy' : 'unit');
  }
  add('fullHand', Math.max(0, p.hand.length - 6));
  for (const u of g.rearsOf(side)) {
    const power = g.power(u) / 5000;
    if (attacksFrom(g, side, u, g.card(u).circle!)) {
      add('front');
      add('frontPower', power);
    } else if (g.has(u, 'boost')) {
      add('back');
      add('backPower', power);
    }
    add('lasting', lastingWorth(g, u));
    add('stacked', g.card(u).under.length);
  }
  add('keepers', keepersOf(g, side).length);
  add('soul', Math.min(10, p.soul.length));
  add('energy', Math.min(10, p.energy));
  add('gauge', Math.min(10, gaugesOf(g, side).length));
  for (const u of p.gauge) if (g.card(u).gauge?.name === BUDDY_SOUL) add('stacked');
  // Most vanguards only count the different names in memory.
  const again = !g.rules(side).memory ? 1 : readingOf(g.def(g.vanguard(side))).hoards ? 0.5 : 0;
  const names = new Set<string>();
  for (const u of p.order) {
    const { name, order } = g.def(u);
    if (g.card(u).owner !== side) add('prisoners');
    else if (order === 'set') add('setOrders');
    else add('waiting', names.has(name) ? again : 1);
    names.add(name);
  }
  add('arms', besideVanguard(g, side, 'arms').length);
  add('bound', Math.min(10, p.bind.length));
  for (const where of [0, 1] as const)
    for (const name of Object.values(g.s.players[where].markers).flat())
      if (ownerOf(name, where) === side) add('markers');
  if (!p.fight.divine && hasDivineSkill(g, side)) add('divine');
  for (const u of p.deck) if (g.def(u).persona && isPersonaCopy(g, side, u)) add('heirs');
  add('grade', Math.min(3, g.grade(g.vanguard(side))));
  add('thinDeck', Math.max(0, 10 - p.deck.length));
  return x;
}

const WEIGHTS = [0, 1].map((column) => Float64Array.from(NAMES, (n) => FEATURES[n][column]!));

function total(x: Float64Array, weights: Float64Array): number {
  let sum = 0;
  for (let i = 0; i < x.length; i++) sum += x[i]! * weights[i]!;
  return sum;
}

/** Log-odds that `side` wins from here. */
export function balance(g: Game, side: Side): number {
  const [moving, waiting] = WEIGHTS as [Float64Array, Float64Array];
  const mine = g.s.active === side;
  return (
    total(measure(g, side), mine ? moving : waiting) - total(measure(g, other(side)), mine ? waiting : moving)
  );
}

export const chance = (logOdds: number): number => 1 / (1 + Math.exp(-logOdds));

/** How likely `side` is to win from here. */
export function winChance(g: Game, side: Side): number {
  if (g.over) return g.s.winner === side ? 1 : 0;
  return chance(balance(g, side));
}
