/**
 * Current values of everything on the field: printed values, plus temporary effects, plus continuous
 * abilities. Recomputed from scratch whenever the match changes, so nothing can ever drift.
 */
import { type ContAbility, isActiveIn } from './abilities.ts';
import { besideVanguard, mateOf } from './beside.ts';
import type { Filter } from './filter.ts';
import type { Game } from './game.ts';
import { Query } from './query.ts';
import type { Source } from './questions.ts';
import type { AbilityRef, Cause, Discount, Flag, RuleChange, SideRules, Stats } from './state.ts';
import { CIRCLES, type Circle, type ListZone, other, type RearCircle, type Side } from './types.ts';

export interface Values {
  power: number;
  critical: number;
  drive: number;
  shield: number;
  grade: number;
  discounts: Discount[];
  flags: Set<Flag>;
  /** Names the card is "also regarded as". */
  aliases: string[];
  /** Marks it is "also regarded as" having, such as "product". */
  tags: string[];
  /** The clan it is from instead of the printed one. */
  clan?: string;
  /** Named states it is in. */
  states: string[];
  granted: AbilityRef[];
  /** Values that replace the printed ones. */
  original: Stats;
  /** Values that replace the computed ones in the end. */
  set: Stats;
  /** Cards that make a normal ride between them a persona ride. */
  personaWith: Filter[];
  reroutes: Reroute[];
  /** The only circles that it can be called to from hand. */
  calledOnlyOn?: Circle[];
  /** Grades that it also has when its vanguard's abilities choose cards. */
  alsoGrade?: number;
  /** The only circles that it can be called or moved to. */
  onlyOn?: RearCircle[];
}

/** A card about to take another's circle, and the ability that put it there. */
export interface Successor {
  uid: number;
  by: Cause | null;
}
/**
 * Changes where a unit goes when it would leave the field; `null` leaves things as they are. `successor` is
 * set when it leaves because another card takes its circle.
 */
export type Reroute = (
  to: ListZone,
  by: Cause | null,
  successor?: Successor,
) => {
  to?: ListZone;
  up?: boolean;
  /** For each originalDress. */
  under?: (uid: number) => ListZone;
} | null;

export interface Board {
  values: Map<number, Values>;
  rules: [SideRules, SideRules];
  /** How many continuous abilities took part. */
  active: number;
}

/** What holds for a player unless an ability changes it. */
const USUAL_RULES: SideRules = {
  loseAt: 6,
  guardAtLeast: 1,
  noGuard: [],
  noIntercept: false,
  noBlitz: false,
  noOrders: false,
  moreOrdersOf: [],
  ordersOnly: null,
  noSentinels: false,
  noSentinelOrders: false,
  guardGrades: 1,
  noPersonaRide: false,
  strides: false,
  rideOnly: [],
  ridesFree: false,
  ridesWith: null,
  quietIntercepts: false,
  noStride: false,
  rearsDrive: false,
  nullified: false,
  energyBlastOnly: [],
  ordersPerTurn: 1,
  moreOrders: 0,
  noOrderTwice: false,
  triggerBonus: 0,
  triggerBonusOf: [],
  triggersGive: {},
  triggersAlso: [],
  triggersTwice: false,
  silent: false,
  bothWings: false,
  dullsCritical: false,
  chargedAsWell: null,
  noRelease: false,
  alchemagic: [],
  maxEnergy: 999,
  moreEnergy: 0,
  passesOn: false,
  astralPlanes: [],
  movesSideways: false,
  personaForAll: false,
  personaPower: 0,
  personaDraw: 0,
  moreSoulCharge: 0,
  noAct: [],
  noAutoCost: [],
  noStandBy: [],
  noCall: [],
  staysInDrop: [],
  noBind: [],
  alsoBattles: [],
  world: null,
};

type Numeric = { [K in keyof SideRules]: SideRules[K] extends number ? K : never }[keyof SideRules];
const sum = (now: number, change: number): number => now + change;
/** What comes of a number that more than one ability changes. */
const COMBINED: Record<Numeric, (now: number, change: number) => number> = {
  loseAt: Math.max,
  guardAtLeast: Math.max,
  guardGrades: Math.max,
  ordersPerTurn: Math.max,
  moreOrders: sum,
  triggerBonus: sum,
  maxEnergy: Math.min,
  moreEnergy: sum,
  personaPower: Math.max,
  personaDraw: Math.max,
  moreSoulCharge: sum,
};

/** Numbers are combined as it says above, lists grow, and of anything else the last word counts. */
function applyRule(rules: SideRules, { alchemagic, ...changes }: RuleChange, source: Source | null): void {
  if (alchemagic) rules.alchemagic = [...rules.alchemagic, ...alchemagic.map((from) => ({ from, source }))];
  for (const [rule, change] of Object.entries(changes)) {
    if (!change) continue;
    const now = rules[rule as keyof typeof changes];
    if (typeof change === 'number')
      Object.assign(rules, { [rule]: COMBINED[rule as Numeric](now as number, change) });
    else if (Array.isArray(change)) Object.assign(rules, { [rule]: [...(now as unknown[]), ...change] });
    else if (rule === 'triggersGive') rules.triggersGive = { ...rules.triggersGive, ...changes.triggersGive };
    else Object.assign(rules, { [rule]: change });
  }
}

function addStats(v: Values, stats: Stats): void {
  v.power += stats.power ?? 0;
  v.critical += stats.critical ?? 0;
  v.drive += stats.drive ?? 0;
  v.shield += stats.shield ?? 0;
  v.grade += stats.grade ?? 0;
}

/** What a continuous ability may do. Its effects exist only while the ability is active. */
export class Cont extends Query {
  private readonly board: Board;
  /** Which paragraph of the card is speaking. */
  private readonly text: number | null;

  constructor(g: Game, self: number, me: Side, board: Board, text: number | null = null) {
    super(g, self, me);
    this.board = board;
    this.text = text;
  }

  private each(uids: number | number[], change: (v: Values, uid: number) => void): void {
    for (const uid of Array.isArray(uids) ? uids : [uids])
      if (this.g.card(uid).side === this.me || !this.g.has(uid, 'immune'))
        change(this.g.valuesIn(this.board, uid), uid);
  }

  /** `c.give(c.self, { power: 5000 })` */
  give(uids: number | number[], stats: Stats): void {
    this.each(uids, (v) => addStats(v, stats));
  }
  /** `c.flag(c.self, 'resist', 'interceptsFromBack')` */
  flag(uids: number | number[], ...flags: Flag[]): void {
    this.each(uids, (v) => {
      for (const f of flags) v.flags.add(f);
    });
  }
  /** "Its original [Power] becomes N": further bonuses still add to it. */
  original(uids: number | number[], stats: Pick<Stats, 'power' | 'critical'>): void {
    this.each(uids, (v) => Object.assign(v.original, stats));
  }
  /** "The cost of this unit's [AUTO] abilities is reduced by [Counter-Blast 1]". */
  discount(uids: number | number[], discount: Discount): void {
    this.each(uids, (v) => v.discounts.push(discount));
  }
  /** "Becomes N", whatever else applies. */
  set(uids: number | number[], stats: Stats): void {
    this.each(uids, (v) => Object.assign(v.set, stats));
  }
  /** A normal ride between this card and a differently named card matching the filter is a persona ride. */
  personaWith(uid: number, filter: Filter): void {
    this.each(uid, (v) => v.personaWith.push(filter));
  }
  /** "If this unit would be put into …, … instead". Asked for every card about to leave the field. */
  reroute(uids: number | number[], change: Reroute): void {
    this.each(uids, (v) => v.reroutes.push(change));
  }
  /** "This unit is also regarded as …". */
  alsoNamed(uid: number, name: string): void {
    this.each(uid, (v) => v.aliases.push(name));
  }
  /** "This card is also regarded as a Product card". */
  alsoTagged(uid: number, tag: string): void {
    this.each(uid, (v) => v.tags.push(tag));
  }
  /** "This card is only from <…>". */
  onlyFrom(uid: number, clan: string): void {
    this.each(uid, (v) => {
      v.clan = clan;
    });
  }
  /** "Cannot be normal called to (RC) without …". */
  calledOnlyOn(uid: number, circles: Circle[]): void {
    this.each(uid, (v) => {
      v.calledOnlyOn = circles;
    });
  }
  /** "While choosing cards for your vanguard's ability, this card may be chosen as a grade 0." */
  alsoOfGrade(uid: number, grade: number): void {
    this.each(uid, (v) => {
      v.alsoGrade = grade;
    });
  }
  /** "Can only be called to the back row center (RC)". */
  onlyOn(uid: number, circles: RearCircle[]): void {
    this.each(uid, (v) => {
      v.onlyOn = circles;
    });
  }
  /** "This unit is in the … state". Ask for it with `inState`. */
  state(uids: number | number[], name: string): void {
    this.each(uids, (v) => v.states.push(name));
  }
  /** Gives units a named ability from this card's `grants`, or a printed ability of another card. */
  grant(uids: number | number[], ability: string | AbilityRef): void {
    const ref = typeof ability === 'string' ? { def: this.g.card(this.self).def, key: ability } : ability;
    const given = this.g.ability(ref);
    this.each(uids, (v, uid) => {
      v.granted.push(ref);
      // The [CONT] ones are being worked out at this very moment, so it joins them.
      if (given?.kind === 'cont' && isActiveIn(this.g.card(uid), given.where))
        apply(this.g, this.board, given, uid);
    });
  }
  rule(side: 'me' | 'opp', change: RuleChange): void {
    const { self, text } = this;
    const source = { uid: self, def: this.g.card(self).def, text };
    applyRule(this.board.rules[side === 'me' ? this.me : other(this.me)], change, source);
  }
}

export function baseValues(g: Game, uid: number): Values {
  const def = g.def(uid);
  const flags = new Set<Flag>();
  if (def.boost) flags.add('boost');
  if (def.intercept) flags.add('intercept');
  return {
    power: def.power,
    critical: def.critical,
    drive: def.drive,
    shield: def.shield ?? 0,
    grade: def.grade,
    discounts: [],
    flags,
    aliases: [],
    tags: [],
    states: [],
    granted: [],
    original: {},
    set: {},
    personaWith: [],
    reroutes: [],
  };
}

/** Applies a continuous ability of a unit, or one that a player has. */
function apply(g: Game, board: Board, ability: ContAbility, uid: number, player?: Side): void {
  // Asked of the finished values of the first round, so that it does not matter which ability comes first.
  if (player === undefined ? g.has(uid, 'noCont') : g.rules(player).nullified) return;
  board.active += 1;
  ability.apply(new Cont(g, uid, player ?? g.card(uid).side, board, ability.text));
}

export function computeBoard(g: Game, board: Board): void {
  for (const mod of g.s.mods) {
    if (mod.side !== undefined && mod.rule)
      applyRule(board.rules[mod.side], mod.rule, mod.from ? { uid: mod.source ?? 0, ...mod.from } : null);
    for (const uid of mod.on) {
      const v = g.valuesIn(board, uid);
      if (mod.give) addStats(v, mod.give);
      if (mod.original) Object.assign(v.original, mod.original);
      if (mod.set) Object.assign(v.set, mod.set);
      if (mod.flags) for (const f of mod.flags) v.flags.add(f);
      if (mod.grant) v.granted.push(...mod.grant);
      if (mod.state) v.states.push(mod.state);
    }
  }
  for (const side of [0, 1] as const) {
    const { markers } = g.s.players[side];
    const names = new Set(Object.values(markers).flat());
    for (const name of names)
      g.db.marker?.(name)?.(
        new Cont(g, 0, side, board),
        CIRCLES.filter((c) => markers[c]?.includes(name)),
      );
  }
  for (const { uid, ability, player } of g.continuous()) apply(g, board, ability, uid, player);
  // A G unit adds the [Power] of its heart, on which no effects apply but those that say so (6.5.1.3, 6.5.2.2.2.1).
  for (const { circles, heart } of g.s.players)
    for (const uid of heart)
      g.valuesIn(board, circles.V!).power += board.values.get(uid)?.original.power ?? g.def(uid).power;
  const vanguards = g.s.players.map(({ circles }) => circles.V);
  for (const [uid, v] of board.values) if (!vanguards.includes(uid)) settle(g, uid, v);
  for (const side of [0, 1] as const) {
    const vanguard = g.vanguard(side);
    // A vanguard has the [Power] of what is attached to it as well (6.9.3.5).
    for (const uid of besideVanguard(g, side, 'attached'))
      g.valuesIn(board, vanguard).power += g.valuesIn(board, uid).power;
    // A legion makes its drive checks together, so what changes the drive of either changes it.
    const mate = mateOf(g, side);
    if (mate !== null) g.valuesIn(board, vanguard).drive += g.valuesIn(board, mate).drive - g.def(mate).drive;
  }
  for (const [uid, v] of board.values) if (vanguards.includes(uid)) settle(g, uid, v);
}
/** Replaces the printed values, and in the end the computed ones. */
function settle(g: Game, uid: number, v: Values): void {
  const { power, critical } = v.original;
  if (power !== undefined) v.power += power - g.def(uid).power;
  if (critical !== undefined) v.critical += critical - g.def(uid).critical;
  if (v.flags.has('tripleDrive')) v.drive += Math.max(0, 3 - g.def(uid).drive);
  if (v.set.power !== undefined) v.flags.add('powerIsSet');
  Object.assign(v, v.set);
}

export const emptyBoard = (): Board => ({
  values: new Map(),
  rules: [{ ...USUAL_RULES }, { ...USUAL_RULES }],
  active: 0,
});
