/**
 * Current values of everything on the field: printed values, plus temporary effects, plus continuous
 * abilities. Recomputed from scratch whenever the match changes, so nothing can ever drift.
 */
import { type ContAbility, type Cost, isActiveIn, type Run } from './abilities.ts';
import { besideVanguard, mateOf } from './beside.ts';
import type { Filter } from './filter.ts';
import type { Game } from './game.ts';
import { Query } from './query.ts';
import type { Source } from './questions.ts';
import {
  type AbilityRef,
  type Cause,
  circleOf,
  type Discount,
  type EventOf,
  type Flag,
  type RuleChange,
  type SideRules,
  type Stats,
} from './state.ts';
import { CIRCLES, type Circle, isFront, type ListZone, other, type RearCircle, type Side } from './types.ts';

/** What a card is like right now. Its lists are replaced instead of changed, so cards without anything share them. */
export interface Values {
  power: number;
  critical: number;
  drive: number;
  shield: number;
  grade: number;
  discounts: readonly Discount[];
  flags: ReadonlySet<Flag>;
  /** Names the card is "also regarded as". */
  aliases: readonly string[];
  /** Marks it is "also regarded as" having, such as "product". */
  tags: readonly string[];
  /** Races it has besides the printed ones. */
  races: readonly string[];
  /** The clan it is from instead of the printed one. */
  clan?: string;
  /** Named states it is in. */
  states: readonly string[];
  /** Its Arcana, which its player can have markers of (17.19.1.3). */
  arcana: readonly string[];
  granted: readonly AbilityRef[];
  /** Other ways to pay the cost of its [ACT] abilities. */
  actsPaidWith: readonly Cost[][];
  /** Values that replace the printed ones. */
  original: Stats;
  /** Values that replace the computed ones in the end. */
  set: Stats;
  /** Cards that make a normal ride between them a persona ride. */
  personaWith: readonly Filter[];
  /** Explosive Growth: units that become its growth factor when it is called onto them (17.15.6). */
  growsFrom: readonly Filter[];
  /** The only cards whose abilities can ride it. */
  riddenBy?: Filter;
  reroutes: readonly Reroute[];
  /** What may be paid to keep it on its circle, and whose abilities say so. */
  stays: readonly Stay[];
  /** What is done when an effect would put it from the order zone into the drop zone. */
  partings: readonly Parting[];
  /** What may be paid to let it battle the whole front row when it attacks. */
  sweeps: readonly Purchase[];
  /** Units that may move to the guardian circle at the same time as it. */
  company: readonly number[];
  /** The only circles that it can be called to from hand. */
  calledOnlyOn?: Circle[];
  /** The only cards whose abilities can arm a vanguard with it. */
  armedOnlyBy?: Filter;
  /** Grades that it also has when its vanguard's abilities choose cards. */
  alsoGrade?: number;
  /** Names of abilities that it cannot [Stand] by. */
  notStoodBy: readonly string[];
  /** Names of cards that it cannot be affected by. */
  unaffectedBy: readonly string[];
  /** The only circles that it can be called or moved to. */
  onlyOn?: RearCircle[];
}

/** A card about to take another's circle, and the ability that put it there. */
export interface Successor {
  uid: number;
  by: Cause | null;
  /** It is put on top of that card, which becomes its Buddy Soul. */
  onTop?: boolean;
}
/**
 * Changes where a unit goes when it would leave the field, or a card that would be called to a circle; `null` leaves
 * things as they are. `successor` is set when it leaves because another card takes its circle.
 */
export type Reroute = (
  to: ListZone | 'circle',
  by: Cause | null,
  successor?: Successor,
) => {
  to?: ListZone;
  up?: boolean;
  /** For each originalDress. */
  under?: (uid: number) => ListZone;
} | null;

/** Something that a [CONT] ability lets its player pay for the moment it matters: "When …, you may …. If you do, …" */
export interface Purchase {
  by: AbilityRef & { uid: number; side: Side };
  cost: Cost[];
}
/** "When this unit would leave (RC), you may …. If you do, this unit stays on the (RC)." */
export interface Stay extends Purchase {
  /** "When this unit would be retired": only then, but for a cost as well. */
  ifRetired?: true;
}
interface Parting {
  by: Purchase['by'];
  run: Run;
}

export interface Board {
  values: Map<number, Values>;
  rules: [SideRules, SideRules];
  /** All that continuous abilities have done, one after the other: to which card or player, and what. */
  done: unknown[];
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
  setOrdersBy: null,
  noSentinels: false,
  noSentinelOrders: false,
  guardGrades: 1,
  noPersonaRide: false,
  strides: false,
  rideOnly: [],
  noRideFromHand: false,
  ridesFree: false,
  ridesWith: null,
  quietIntercepts: false,
  noStride: false,
  rearsDrive: false,
  nullified: false,
  energyBlastOnly: [],
  ordersPerTurn: 1,
  moreOrders: 0,
  discounts: [],
  noOrderTwice: null,
  lessDamage: 0,
  triggerBonus: 0,
  triggerBonusOf: [],
  triggersGive: {},
  triggersAlso: [],
  triggersChanged: [],
  meetsTriggers: [],
  triggersTwice: false,
  keepsOver: false,
  silent: false,
  bothWings: false,
  dullsCritical: false,
  chargedAsWell: null,
  noRelease: false,
  noOrderZone: [],
  memory: false,
  memoryOnly: null,
  noVanguardHeal: false,
  alchemagic: [],
  maxEnergy: 999,
  moreEnergy: 0,
  maxArcana: 999,
  noArcana: [],
  passesOn: false,
  astralPlanes: [],
  closed: [],
  bindsMusic: [],
  movesSideways: false,
  personaForAll: false,
  personaPower: 0,
  personaDraw: 0,
  moreSoulCharge: 0,
  seesOnlyTop: false,
  noAct: [],
  noActInHand: [],
  noAutoCost: [],
  noStandBy: [],
  noHealBy: [],
  noCall: [],
  neverCalled: [],
  noCallFromDrop: [],
  noRearCalls: [],
  notPlayedInMain: [],
  staysInDrop: [],
  noBind: [],
  bindResists: false,
  staysLocked: false,
  alsoBattles: [],
  world: null,
  raised: [],
  buddies: [],
  hasGauge: false,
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
  lessDamage: sum,
  triggerBonus: sum,
  maxEnergy: Math.min,
  moreEnergy: sum,
  maxArcana: Math.min,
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

/** The lists that abilities add to. */
type Listed = { [K in keyof Values]-?: Values[K] extends readonly unknown[] ? K : never }[keyof Values];
function addTo<K extends Listed>(v: Values, list: K, more: readonly Values[K][number][]): void {
  v[list] = [...v[list], ...more] as unknown as Values[K];
}
function addFlags(v: Values, flags: readonly Flag[]): void {
  v.flags = new Set([...v.flags, ...flags]);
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
  /** Which ability of the card is speaking. */
  private readonly ability: ContAbility | null;

  constructor(g: Game, self: number, me: Side, board: Board, ability: ContAbility | null = null) {
    super(g, self, me);
    this.board = board;
    this.ability = ability;
  }

  /** Changes cards, and notes what has been done to them. */
  private each(
    uids: number | number[],
    done: readonly unknown[],
    change: (v: Values, uid: number) => void,
  ): void {
    for (const uid of Array.isArray(uids) ? uids : [uids]) {
      if (!this.g.isOpenTo(uid, this.self, this.me)) continue;
      this.board.done.push(uid, ...done);
      change(this.g.valuesIn(this.board, uid), uid);
    }
  }
  private add<K extends Listed>(uids: number | number[], list: K, ...more: Values[K][number][]): void {
    this.each(uids, [list, ...more], (v) => addTo(v, list, more));
  }
  /** For what a card has only one of. */
  private put<K extends keyof Values>(uid: number, what: K, value: Values[K]): void {
    this.each(uid, [what, value], (v) => {
      v[what] = value;
    });
  }
  private replace(uids: number | number[], what: 'original' | 'set', stats: Stats): void {
    this.each(uids, [what, stats], (v) => {
      v[what] = { ...v[what], ...stats };
    });
  }

  /** `c.give(c.self, { power: 5000 })` */
  give(uids: number | number[], stats: Stats): void {
    this.each(uids, ['give', stats], (v) => addStats(v, stats));
  }
  /** `c.flag(c.self, 'resist', 'interceptsFromBack')` */
  flag(uids: number | number[], ...flags: Flag[]): void {
    this.each(uids, ['flag', ...flags], (v) => addFlags(v, flags));
  }
  /** "Its original [Power] becomes N": further bonuses still add to it. */
  original(uids: number | number[], stats: Stats): void {
    this.replace(uids, 'original', stats);
  }
  /** "The cost of this unit's [AUTO] abilities is reduced by [Counter-Blast 1]", for cards or for all of a kind. */
  discount(whose: number | number[] | Filter, discount: Discount): void {
    if (typeof whose === 'number' || Array.isArray(whose)) this.add(whose, 'discounts', discount);
    else this.rule('me', { discounts: [{ ...discount, of: whose }] });
  }
  /** "The cost of this unit's [ACT] abilities can be paid with …". */
  payActsWith(uids: number | number[], cost: Cost[]): void {
    this.add(uids, 'actsPaidWith', cost);
  }
  /** "Becomes N", whatever else applies. */
  set(uids: number | number[], stats: Stats): void {
    this.replace(uids, 'set', stats);
  }
  /** A normal ride between this card and a differently named card matching the filter is a persona ride. */
  personaWith(uid: number, filter: Filter): void {
    this.add(uid, 'personaWith', filter);
  }
  /** "[Explosive Growth] - …": units matching the filter are not retired when this card is called onto them. */
  growsFrom(uid: number, filter: Filter): void {
    this.add(uid, 'growsFrom', filter);
  }
  /** "This card cannot be ridden other than by the ability of …". */
  riddenOnlyBy(uid: number, filter: Filter): void {
    this.put(uid, 'riddenBy', filter);
  }
  /** "If this unit would be put into …, … instead". Asked for every card about to leave the field or to be called. */
  reroute(uids: number | number[], change: Reroute): void {
    this.add(uids, 'reroutes', change);
  }
  /**
   * "When this unit would leave (RC), you may …. If you do, this unit stays on the (RC)." It is only asked when an effect
   * or an attack would remove the unit, and not for a cost (17.16.9.1).
   */
  mayStay(uids: number | number[], cost: Cost[], when: Pick<Stay, 'ifRetired'> = {}): void {
    this.add(uids, 'stays', { by: this.source, cost, ...when });
  }
  /** "When this card would be put into drop from the order zone, …". */
  beforeDrop(run: Run): void {
    this.add(this.self, 'partings', { by: this.source, run });
  }
  /** "When this unit would attack, you may …. If you do, it battles all of your opponent's front row units." */
  mayAttackAllFront(uids: number | number[], cost: Cost[]): void {
    this.add(uids, 'sweeps', { by: this.source, cost });
  }
  private get source(): Purchase['by'] {
    const { self: uid, me: side, ability } = this;
    return { def: this.g.card(uid).def, key: ability?.key ?? '', uid, side };
  }
  /** "When this unit would move to (GC), you may move … to (GC) at the same time." */
  guardsWith(uid: number, others: number[]): void {
    this.add(uid, 'company', ...others);
  }
  /** "This unit is also regarded as …". */
  alsoNamed(uid: number, name: string): void {
    this.add(uid, 'aliases', name);
  }
  /** "This card is also regarded as a Product card". */
  alsoTagged(uid: number, tag: string): void {
    this.add(uid, 'tags', tag);
  }
  /** "This card has <…> as an additional race". */
  alsoOfRace(uid: number, race: string): void {
    this.add(uid, 'races', race);
  }
  /** "This card is only from <…>". */
  onlyFrom(uid: number, clan: string): void {
    this.put(uid, 'clan', clan);
  }
  /** "Cannot be normal called to (RC) without …". */
  calledOnlyOn(uid: number, circles: Circle[]): void {
    this.put(uid, 'calledOnlyOn', circles);
  }
  /** "It cannot be armed other than by the ability of …". */
  armedOnlyBy(uid: number, card: Filter): void {
    this.put(uid, 'armedOnlyBy', card);
  }
  /** "While choosing cards for your vanguard's ability, this card may be chosen as a grade 0." */
  alsoOfGrade(uid: number, grade: number): void {
    this.put(uid, 'alsoGrade', grade);
  }
  /** "Can only be called to the back row center (RC)". */
  onlyOn(uid: number, circles: RearCircle[]): void {
    this.put(uid, 'onlyOn', circles);
  }
  /** "… cannot [Stand] by the [Double Attack] ability". */
  notStoodBy(uids: number | number[], ability: string): void {
    this.add(uids, 'notStoodBy', ability);
  }
  /** "This unit cannot be affected by "…"". */
  unaffectedBy(uids: number | number[], name: string): void {
    this.add(uids, 'unaffectedBy', name);
  }
  /** "This unit is in the … state". Ask for it with `inState`. */
  state(uids: number | number[], name: string): void {
    this.add(uids, 'states', name);
  }
  /** "Arcana: Chariot". */
  arcana(uids: number | number[], names: string[]): void {
    this.add(uids, 'arcana', ...names);
  }
  /** Gives units a named ability from this card's `grants`, or a printed ability of another card. */
  grant(uids: number | number[], ability: string | AbilityRef): void {
    const ref = typeof ability === 'string' ? { def: this.g.card(this.self).def, key: ability } : ability;
    const given = this.g.ability(ref);
    this.each(uids, ['grant', ref], (v, uid) => {
      addTo(v, 'granted', [ref]);
      // The [CONT] ones are being worked out at this very moment, so it joins them.
      if (given?.kind === 'cont' && isActiveIn(this.g.card(uid), given.where))
        apply(this.g, this.board, { ability: given, uid });
    });
  }
  rule(whose: 'me' | 'opp', change: RuleChange): void {
    const { self, ability } = this;
    const source = { uid: self, def: this.g.card(self).def, text: ability?.text ?? null };
    const side = whose === 'me' ? this.me : other(this.me);
    applyRule(this.board.rules[side], change, source);
    this.board.done.push(side, change);
  }
}

/** A card on which nothing is printed, and to which nothing has been added. */
const PLAIN: Values = {
  power: 0,
  critical: 0,
  drive: 0,
  shield: 0,
  grade: 0,
  discounts: [],
  flags: new Set(),
  aliases: [],
  tags: [],
  races: [],
  states: [],
  arcana: [],
  granted: [],
  actsPaidWith: [],
  original: {},
  set: {},
  personaWith: [],
  growsFrom: [],
  reroutes: [],
  stays: [],
  partings: [],
  sweeps: [],
  company: [],
  notStoodBy: [],
  unaffectedBy: [],
};
/** What a unit can do by its skill icon. */
const BOOST = new Set<Flag>(['boost']);
const INTERCEPT = new Set<Flag>(['intercept']);
const BOTH = new Set<Flag>(['boost', 'intercept']);

export function baseValues(g: Game, uid: number): Values {
  const { power, critical, drive, shield, grade, boost, intercept } = g.def(uid);
  const flags = boost ? (intercept ? BOTH : BOOST) : intercept ? INTERCEPT : PLAIN.flags;
  return { ...PLAIN, power, critical, drive, shield: shield ?? 0, grade, flags };
}

/** What persona rides give for the whole turn, also to units that are called later (7.15.1.4.2). */
function addPersonaPower(g: Game, board: Board, ride: EventOf<'personaRode'>, row: 'front' | 'back'): void {
  for (const uid of g.allUnitsOf(ride.side))
    if (isFront(circleOf(g.card(uid))!) === (row === 'front')) g.valuesIn(board, uid).power += ride.power;
}

/** A continuous ability where it is active, and the card or the player that has it. */
export interface Active {
  ability: ContAbility;
  uid: number;
  player?: Side;
  /** Whether it is printed on the card, and not given to it. */
  isPrinted?: true;
}
/** Whether nothing keeps a card or a player from having an ability. */
function isInForce(g: Game, { uid, player, isPrinted }: Active): boolean {
  if (player !== undefined) return !g.rules(player).nullified;
  const { flags } = g.values(uid);
  return !flags.has('noCont') && !(isPrinted && (flags.has('noOriginal') || flags.has('noOriginalCont')));
}
function apply(g: Game, board: Board, active: Active): void {
  // Asked of the finished values of the round before, so that it does not matter which ability comes first.
  if (!isInForce(g, active)) return;
  const { ability, uid, player = g.card(uid).side } = active;
  ability.apply(new Cont(g, uid, player, board, ability));
}

/** Works out a board with these continuous abilities. */
export function computeBoard(g: Game, board: Board, abilities: readonly Active[]): void {
  const personaRides = g.past('personaRode');
  for (const ride of personaRides) addPersonaPower(g, board, ride, 'front');
  for (const mod of g.s.mods) {
    if (mod.side !== undefined && mod.rule)
      applyRule(board.rules[mod.side], mod.rule, mod.from ? { uid: mod.source ?? 0, ...mod.from } : null);
    for (const uid of mod.on) {
      const v = g.valuesIn(board, uid);
      if (mod.give) addStats(v, mod.give);
      if (mod.original) v.original = { ...v.original, ...mod.original };
      if (mod.set) v.set = { ...v.set, ...mod.set };
      if (mod.flags) addFlags(v, mod.flags);
      if (mod.grant) addTo(v, 'granted', mod.grant);
      if (mod.state) addTo(v, 'states', [mod.state]);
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
  for (const active of abilities) apply(g, board, active);
  for (const ride of personaRides)
    if (board.rules[ride.side].personaForAll) addPersonaPower(g, board, ride, 'back');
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
  const [hasLostDrive, hasTripleDrive] = [v.flags.has('noOriginalCont'), v.flags.has('tripleDrive')];
  if (v.original !== PLAIN.original || hasLostDrive || hasTripleDrive) {
    const def = g.def(uid);
    const original = { ...v.original };
    // "Twin Drive" is a [CONT] ability as well (14.3.1).
    if (hasLostDrive) original.drive = 1;
    if (hasTripleDrive) original.drive = Math.max(3, original.drive ?? def.drive);
    for (const stat of ['power', 'critical', 'drive', 'grade', 'shield'] as const) {
      const value = original[stat];
      if (value !== undefined) v[stat] += value - (def[stat] ?? 0);
    }
  }
  if (v.set.power !== undefined) addFlags(v, ['powerIsSet']);
  Object.assign(v, v.set);
}

/** Whether two things say the same. Functions always do: they come from the same abilities if everything else does. */
function isSame(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b)
    return typeof a === 'function' && typeof b === 'function';
  if (Array.isArray(a) && Array.isArray(b)) return areSame(a, b);
  return areSame(Object.keys(a), Object.keys(b)) && areSame(Object.values(a), Object.values(b));
}
const areSame = (a: readonly unknown[], b: readonly unknown[]): boolean =>
  a.length === b.length && a.every((x, i) => isSame(x, b[i]));
/** Whether continuous abilities have done the same twice, so that nothing would change any more. */
export const isSettled = (a: Board, b: Board): boolean => areSame(a.done, b.done);

export const emptyBoard = (): Board => ({
  values: new Map(),
  rules: [{ ...USUAL_RULES }, { ...USUAL_RULES }],
  done: [],
});
