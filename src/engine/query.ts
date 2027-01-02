/** What a card can ask about a match without changing anything. */
import { besideVanguard } from './beside.ts';
import { type Filter, gradesFor } from './filter.ts';
import type { Game, PastTest } from './game.ts';
import { musicOn } from './music.ts';
import {
  type AbilityRef,
  type Battle,
  type Beside,
  BUDDY_GAUGE,
  BUDDY_SOUL,
  type CardState,
  type Counter,
  type EventOf,
  type EventType,
  isBlank,
} from './state.ts';
import { hasAbility, printedAbilities } from './text.ts';
import {
  type CardDef,
  CIRCLES,
  type Circle,
  columnOf,
  FACING,
  isFront,
  other,
  type Phase,
  REAR_CIRCLES,
  type RearCircle,
  type Side,
  type Zone,
} from './types.ts';

/** Read-only view of the match from one card's perspective. Every script context builds on this. */
export class Query {
  readonly g: Game;
  /** The card whose ability this is. */
  readonly self: number;
  readonly me: Side;

  constructor(g: Game, self: number, me: Side) {
    this.g = g;
    this.self = self;
    this.me = me;
  }

  get opp(): Side {
    return other(this.me);
  }

  // ── The match ────────────────────────────────────────────────────────────────────────────────

  get myTurn(): boolean {
    return this.g.s.active === this.me;
  }
  get wentSecond(): boolean {
    return this.g.s.first !== this.me;
  }
  get phase(): Phase {
    return this.g.s.phase;
  }
  get battle(): Battle | null {
    return this.g.s.battle;
  }
  /** Which battle of the turn this is, starting at 1. */
  get battleNumber(): number {
    return this.past('attacked', (e) => e.side === this.g.s.active).length;
  }
  get energy(): number {
    return this.g.s.players[this.me].energy;
  }
  get damageCount(): number {
    return this.g.s.players[this.me].damage.length;
  }
  get oppDamageCount(): number {
    return this.g.s.players[this.opp].damage.length;
  }
  get handSize(): number {
    return this.g.s.players[this.me].hand.length;
  }
  get deckSize(): number {
    return this.g.s.players[this.me].deck.length;
  }
  /**
   * What has happened this turn, for every "if … this turn":
   *
   *   c.past('orderPlayed', (e, { card }) => e.side === c.me && card?.order === 'normal').length > 0
   *
   * The second argument tells what was so then. Ask it and not `c.is(e.uid, …)` what the card was: once shuffled into
   * the deck, the same uid can be another card.
   */
  past<T extends EventType>(type: T, test?: PastTest<T>): EventOf<T>[] {
    return this.g.past(type, test, this.self);
  }
  /** The same for one card, but only since it came to where it is: once it has left, it comes back as another one. */
  pastOf<T extends EventType>(uid: number, type: T, test: PastTest<T> = () => true): EventOf<T>[] {
    const { life } = this.g.card(uid);
    return this.past(type, (e, then) => e.uid === uid && then.life === life && test(e, then));
  }
  /** Whether a unit was placed on its circle this turn, optionally from a particular zone. */
  placedThisTurn(uid: number, from?: Zone): boolean {
    const arrival = this.arrival(uid);
    return arrival !== null && (!from || arrival.from === from);
  }
  /** How a unit came to its circle, if that was this turn. */
  arrival(uid: number): EventOf<'placed'> | null {
    return this.g.arrival(uid);
  }
  /** How many attacks a unit has made this turn. */
  attacksBy(uid: number): number {
    return this.pastOf(uid, 'attacked').length;
  }
  /** How often you activated a persona ride this turn. */
  get personaRides(): number {
    return this.g.personaRides(this.me);
  }
  get personaRode(): boolean {
    return this.personaRides > 0;
  }
  /** Whether you rode this turn, in whatever way. */
  get rodeThisTurn(): boolean {
    return this.past('rodeUpon', (e) => e.side === this.me).length > 0;
  }
  /** Rear-guards of a player that were retired this turn. */
  retiredThisTurn(side: Side = this.me): number {
    return this.past('retired', (e) => e.side === side && e.circle !== null).length;
  }
  /** How many cards you put into your soul by [Soul-Charge] this turn. */
  get soulCharged(): number {
    return this.past('soulCharged', (e) => e.side === this.me).reduce((n, e) => n + e.cards.length, 0);
  }
  /** What an ability has counted for this turn with `c.count`, for things that are no event. */
  turn(key: Counter, side: Side = this.me): number {
    return this.g.s.players[side].turn[key] ?? 0;
  }
  /** A counter or state that lasts the whole fight. */
  fight(key: Counter, side: Side = this.me): number {
    return this.g.s.players[side].fight[key] ?? 0;
  }

  // ── One card ─────────────────────────────────────────────────────────────────────────────────

  card(uid: number): CardState {
    return this.g.card(uid);
  }
  def(uid: number): CardDef {
    return this.g.def(uid);
  }
  name(uid: number): string {
    return this.g.def(uid).name;
  }
  grade(uid: number): number {
    return this.g.grade(uid);
  }
  /** Power right now. While a unit is boosted, that includes its boosters (10.4.1.12). */
  power(uid: number): number {
    const { battle } = this;
    return battle?.attacker === uid && !battle.attackerLeft ? this.g.attackPower() : this.g.power(uid);
  }
  /** The printed [Power], unless an effect has put another number in its place. */
  originalPower(uid: number): number {
    return this.g.values(uid).original.power ?? this.def(uid).power;
  }
  /** The same for the original [Shield]. */
  originalShield(uid: number): number {
    return this.g.values(uid).original.shield ?? this.def(uid).shield ?? 0;
  }
  critical(uid: number): number {
    return this.g.critical(uid);
  }
  originalCritical(uid: number): number {
    return this.g.values(uid).original.critical ?? this.def(uid).critical;
  }
  /** Whether you are, or a unit is, in a named state; see `enterState`. */
  inState(name: string, uid?: number): boolean {
    return uid === undefined ? this.g.isInState(this.me, name) : this.g.values(uid).states.includes(name);
  }
  hasTripleDrive(uid: number): boolean {
    return this.g.def(uid).drive === 3 || this.g.has(uid, 'tripleDrive');
  }
  /** Whether a card has an ability of that name, printed or given to it. */
  hasAbility(uid: number, name: string): boolean {
    const isGiven = this.g.values(uid).granted.some((ref) => this.g.ability(ref)?.options.name === name);
    return isGiven || hasAbility(this.def(uid), name);
  }
  drive(uid: number): number {
    return this.g.drive(uid);
  }
  /** Cards stacked beneath a unit (its originalDress). */
  under(uid: number): readonly number[] {
    return this.g.card(uid).under;
  }
  /** Still on a vanguard or rear-guard circle. */
  onField(uid: number): boolean {
    return this.g.card(uid).zone === 'circle';
  }
  is(uid: number, filter: Filter): boolean {
    return this.g.matches(uid, filter, this.self);
  }
  /** Whether an ability is printed as a skill of this name, which stands in brackets in front of it. */
  isSkill(ref: AbilityRef, name: string): boolean {
    const text = this.g.ability(ref)?.text ?? null;
    const printed = text === null ? undefined : printedAbilities(this.g.db.def(ref.def))[text - 1];
    return printed?.startsWith(`[${name}]`) ?? false;
  }

  // ── Groups of cards ──────────────────────────────────────────────────────────────────────────

  private pick(uids: number[], filter?: Filter): number[] {
    return filter ? uids.filter((u) => this.g.matches(u, filter, this.self)) : uids.slice();
  }

  get vg(): number {
    return this.g.vanguard(this.me);
  }
  get oppVg(): number {
    return this.g.vanguard(this.opp);
  }
  /** Your vanguard and rear-guards, one for each circle. Whoever chooses a unit chooses one of these. */
  units(filter?: Filter): number[] {
    return this.pick(this.g.unitsOf(this.me), filter);
  }
  /** "All of your units", for what they all get: also those that share the vanguard circle with the vanguard. */
  allUnits(filter?: Filter): number[] {
    return this.pick(this.g.allUnitsOf(this.me), filter);
  }
  rears(filter?: Filter): number[] {
    return this.pick(this.g.rearsOf(this.me), filter);
  }
  /** Music on your circles, which is no unit (17.4.3). */
  music(filter?: Filter): number[] {
    return this.pick(musicOn(this.g, this.me), filter);
  }
  guardians(filter?: Filter): number[] {
    return this.pick(this.g.s.players[this.me].gc, filter);
  }
  oppUnits(filter?: Filter): number[] {
    return this.pick(this.g.unitsOf(this.opp), filter);
  }
  oppRears(filter?: Filter): number[] {
    return this.pick(this.g.rearsOf(this.opp), filter);
  }
  oppGuardians(filter?: Filter): number[] {
    return this.pick(this.g.s.players[this.opp].gc, filter);
  }
  /** Cards in your hand that can be chosen. Use `handSize` to count the hand. */
  hand(filter?: Filter): number[] {
    return this.pick(this.g.handOf(this.me), filter);
  }
  /** Cards in your deck that you can look at. Use `deckSize` to count the deck. */
  deck(filter?: Filter): number[] {
    const { deck } = this.g.s.players[this.me];
    return this.pick(this.g.rules(this.me).seesOnlyTop ? deck.slice(0, 1) : deck, filter);
  }
  rideDeck(filter?: Filter): number[] {
    return this.pick(this.g.s.players[this.me].ride, filter);
  }
  soul(filter?: Filter): number[] {
    return this.pick(this.g.s.players[this.me].soul, filter);
  }
  drop(filter?: Filter): number[] {
    return this.pick(this.g.s.players[this.me].drop, filter);
  }
  damage(filter?: Filter): number[] {
    return this.pick(this.g.s.players[this.me].damage, filter);
  }
  bind(filter?: Filter): number[] {
    return this.pick(this.g.s.players[this.me].bind, filter);
  }
  /** Your order zone, including any prisoners in it. */
  orderZone(filter?: Filter): number[] {
    return this.pick(this.g.s.players[this.me].order, filter);
  }
  /** Your memory: the order zone, if that is regarded as memory as well (17.14.1). */
  memory(filter?: Filter): number[] {
    return this.g.rules(this.me).memory ? this.orderZone(filter) : [];
  }
  /** Your gauges, of one kind or all of them. */
  gauges(name?: string, filter?: Filter): number[] {
    const all = this.g.s.players[this.me].gauge;
    return this.pick(name ? all.filter((uid) => this.g.card(uid).gauge?.name === name) : all, filter);
  }
  /** What Buddyfight cards simply call your gauge (17.16.5.2). */
  gauge(filter?: Filter): number[] {
    return this.gauges(BUDDY_GAUGE, filter);
  }
  /** The gauges of a card. */
  gaugesOf(uid: number): number[] {
    return this.g.gaugesOf(uid);
  }
  /** What a unit in the Explosive Growth state was called onto. */
  growthFactorOf(uid: number): number | undefined {
    return this.g.growthFactorOf(uid);
  }
  /** The Buddy Soul of a unit or set order (17.16.7). */
  buddySoul(uid: number, filter?: Filter): number[] {
    return this.pick(
      this.g.gaugesOf(uid).filter((u) => this.g.card(u).gauge!.name === BUDDY_SOUL),
      filter,
    );
  }
  /** Arms, attached units or the mate of a legion: what is on your vanguard circle besides the vanguard. */
  beside(what: Beside, filter?: Filter): number[] {
    return this.pick(besideVanguard(this.g, this.me, what), filter);
  }
  /** Your vanguard, and the other one if it is a legion. */
  get vanguards(): number[] {
    return [this.vg, ...this.beside('mate')];
  }
  get oppVanguards(): number[] {
    return [this.oppVg, ...besideVanguard(this.g, this.opp, 'mate')];
  }
  gzone(filter?: Filter): number[] {
    return this.pick(this.g.s.players[this.me].gzone, filter);
  }
  oppGzone(filter?: Filter): number[] {
    return this.pick(this.g.s.players[this.opp].gzone, filter);
  }
  /** The vanguard that your G unit has been placed on. */
  hearts(filter?: Filter): number[] {
    return this.pick(this.g.s.players[this.me].heart, filter);
  }
  /** Your locked cards. They have no information, so nothing can be asked of them. */
  get locked(): number[] {
    return this.g.lockedOf(this.me);
  }
  get oppLocked(): number[] {
    return this.g.lockedOf(this.opp);
  }
  /** "[Generation Break N]": your face up G units on the vanguard circle and in the G zone (14.14). */
  generationBreak(n: number): boolean {
    const strode = this.g.def(this.vg).stride ? 1 : 0;
    return this.gzone({ up: true }).length + strode >= n || this.g.has(this.self, 'pastGenerations');
  }
  oppSoul(filter?: Filter): number[] {
    return this.pick(this.g.s.players[this.opp].soul, filter);
  }
  oppDrop(filter?: Filter): number[] {
    return this.pick(this.g.s.players[this.opp].drop, filter);
  }
  oppBind(filter?: Filter): number[] {
    return this.pick(this.g.s.players[this.opp].bind, filter);
  }
  oppOrderZone(filter?: Filter): number[] {
    return this.pick(this.g.s.players[this.opp].order, filter);
  }
  /** Your opponent's units in the column facing this unit. */
  oppColumn(uid: number, filter?: Filter): number[] {
    const { circle } = this.card(uid);
    if (!circle) return [];
    const facing = FACING[columnOf(circle)];
    return this.oppUnits(filter).filter((u) => columnOf(this.card(u).circle!) === facing);
  }
  /** Nothing can be imprisoned without one. */
  get hasPrison(): boolean {
    return this.orderZone({ tag: 'prison' }).length > 0;
  }
  /** Your opponent's cards held in your prison. */
  prisoners(filter?: Filter): number[] {
    return this.pick(
      this.g.s.players[this.me].order.filter((u) => this.g.card(u).owner !== this.me),
      filter,
    );
  }
  /** Units in the same column as this one, on your side, without it. */
  sameColumn(uid: number): number[] {
    return this.g.sameColumn(uid);
  }
  /** Whether a unit is in the same column as another. One that is gone counts where it was last. */
  sharesColumn(uid: number, other: number): boolean {
    const [a, b] = [this.g.lastCircle(uid), this.g.lastCircle(other)];
    if (a === null || b === null) return false;
    const isFacing = this.card(uid).side !== this.card(other).side;
    return columnOf(a) === (isFacing ? FACING[columnOf(b)] : columnOf(b));
  }
  /** Your circles with a marker of this name on them. */
  marked(name: string, side: Side = this.me): Circle[] {
    const { markers } = this.g.s.players[side];
    return CIRCLES.filter((c) => markers[c]?.includes(name));
  }
  /** Critical a unit would have without this turn's triggers. They add nothing to one that "becomes N". */
  criticalWithoutTriggers(uid: number): number {
    if (this.g.values(uid).set.critical !== undefined) return this.critical(uid);
    const fromTriggers = this.g.s.mods
      .filter((m) => m.trigger && m.on.includes(uid))
      .reduce((n, m) => n + (m.give?.critical ?? 0), 0);
    return this.critical(uid) - fromTriggers;
  }
  /** Your open rear-guard circles, on which there is no card at all. */
  open(row?: 'front' | 'back', side: Side = this.me): RearCircle[] {
    const { circles } = this.g.s.players[side];
    return REAR_CIRCLES.filter((c) => circles[c] === null && (!row || isFront(c) === (row === 'front')));
  }
  oppOpen(row?: 'front' | 'back'): RearCircle[] {
    return this.open(row, this.opp);
  }

  // ── Common phrases ───────────────────────────────────────────────────────────────────────────

  get vgGrade(): number {
    return this.g.grade(this.vg);
  }
  get oppVgGrade(): number {
    return this.g.grade(this.oppVg);
  }
  /** "If you have a … vanguard": `c.vgIs({ has: 'Nirvana', minGrade: 3 })`. Of a legion, either will do. */
  vgIs(filter: Filter): boolean {
    return this.vanguards.some((uid) => this.is(uid, filter));
  }
  /** Those of these cards that have a name, a grade and so on: all but the ones that lie face down. */
  known(uids: number[]): number[] {
    return uids.filter((u) => !isBlank(this.card(u)));
  }
  /** The number of different grades or card names among these cards. */
  distinct(uids: number[], by: 'name' | 'grade'): number {
    const known = this.known(uids);
    return by === 'grade'
      ? new Set(known.map((u) => this.grade(u))).size
      : unalike(known.map((u) => (this.g.has(u, 'countsAsItself') ? [`#${u}`] : this.g.names(u))));
  }
  /** How many kinds of trigger icons there are among these cards. */
  triggerIcons(uids: number[]): number {
    return new Set(this.known(uids).flatMap((u) => this.def(u).trigger ?? [])).size;
  }
  /** The grades that a card may be chosen as. */
  grades(uid: number): number[] {
    return gradesFor(this.g, uid, this.self);
  }
  /** The most of these cards that can be chosen together where their grades or names have to differ. */
  choosable(uids: number[], by?: Distinct): number {
    if (!by) return uids.length;
    if (by === 'name') return unalike(uids.map((u) => this.g.names(u)));
    return ofOwnGrade(uids.map(by === 'grade' ? (u) => this.grades(u) : by));
  }
  /** How many cards there are, where some count as two. */
  tally(uids: number[]): number {
    return uids.reduce((n, u) => n + (this.g.has(u, 'countsTwice') ? 2 : 1), 0);
  }
}

/**
 * "with different grades", "with different card names". Where cards may count as another grade while they are chosen, it
 * says for each of them which ones.
 */
export type Distinct = 'grade' | 'name' | ((uid: number) => number[]);

/** How many cards can each have a grade of their own, out of those that each of them may count as. */
function ofOwnGrade(cards: number[][]): number {
  /** Which card a grade has gone to. */
  const taken = new Map<number, number[]>();
  /** Finds a grade for a card, and another one for the card that has it so far. */
  const place = (grades: number[], tried: Set<number>): boolean =>
    grades.some((grade) => {
      if (tried.has(grade)) return false;
      tried.add(grade);
      const before = taken.get(grade);
      if (before && !place(before, tried)) return false;
      taken.set(grade, grades);
      return true;
    });
  return cards.filter((grades) => place(grades, new Set())).length;
}

/** The largest number of cards without a common name, where a card may have several (12.6.2.2.1). */
function unalike(cards: string[][]): number {
  const single = new Set(cards.filter((names) => names.length === 1).map(([name]) => name!));
  // Of cards with the very same names only one can count.
  const several = [
    ...new Map(cards.filter((names) => names.length > 1).map((names) => [names.join('/'), names])).values(),
  ];
  /** Tries each card with several names, together with every name that is still free. */
  const most = (next: number, taken: string[]): number => {
    const names = several[next];
    if (!names) return [...single].filter((name) => !taken.includes(name)).length;
    const without = most(next + 1, taken);
    return names.some((name) => taken.includes(name))
      ? without
      : Math.max(without, 1 + most(next + 1, [...taken, ...names]));
  };
  return most(0, []);
}
