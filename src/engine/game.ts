/**
 * The state of one match and every way it can change. Cards are moved and changed nowhere else, so the bookkeeping
 * rules (stacks move together, tokens vanish, a card that moves is a new object) hold everywhere, including for card
 * scripts. The other files only note down how far a phase or a battle has come and which abilities are waiting.
 */
import {
  type Ability,
  type AutoAbility,
  type CardScript,
  type ContAbility,
  isActiveIn,
} from './abilities.ts';
import type { Beat, MoveReason, Spot } from './beats.ts';
import { besideVanguard, changeHands, legionOf, mateOf, unitsBeside } from './beside.ts';
import {
  type Active,
  type Board,
  baseValues,
  type Cont,
  computeBoard,
  emptyBoard,
  isSettled,
  type Reroute,
  type Successor,
  type Values,
} from './board.ts';
import { Ctx } from './ctx.ts';
import { type Filter, matchesFilter } from './filter.ts';
import { type Attempt, midway } from './midway.ts';
import { clearMusic, musicOn } from './music.ts';
import { nextInt } from './rng.ts';
import {
  type AbilityRef,
  addCard,
  type Battle,
  type Beside,
  BUDDY_SOUL,
  type CardState,
  type Cause,
  type Counter,
  type Delayed,
  type EventOf,
  type EventType,
  type Flag,
  type GameEvent,
  type GameState,
  type Gauge,
  GROWTH_FACTOR,
  LINK_ATTACK,
  type LossReason,
  type Modifier,
  type OrderedAttack,
  type Past,
  type Placement,
  restoreState,
  type SideRules,
} from './state.ts';
import { hasParting, mayStay, partingOf, staysFor } from './staying.ts';
import {
  behind,
  type CardDef,
  type CardKind,
  CIRCLES,
  type Circle,
  columnOf,
  isAllowedBy,
  isDeity,
  isMusic,
  type ListZone,
  other,
  type Phase,
  REAR_CIRCLES,
  type RearCircle,
  type Side,
  type Until,
  type Zone,
} from './types.ts';

/** Printed cards and their scripts. The engine never imports card data; the caller supplies it. */
export interface CardDb {
  def(id: string): CardDef;
  script(id: string): CardScript;
  /** What a named circle marker does all the time, if anything. */
  marker?(name: string): MarkerEffect | undefined;
}

export type MarkerEffect = (c: Cont, circles: Circle[]) => void;

/** Scripts sorted by what the engine looks for, worked out once per printed card. */
interface Digest {
  conts: ContAbility[];
  /** Automatic abilities about the card itself, by event. */
  own: Partial<Record<EventType, AutoAbility[]>>;
  /** Automatic abilities that watch for things happening elsewhere, by event. */
  watch: Partial<Record<EventType, AutoAbility[]>>;
}
interface Index {
  /** How many cards there were when it was made. */
  size: number;
  /** Continuous abilities, with the cards they are printed on. */
  conts: Active[];
  /** Cards with automatic abilities that watch for things happening elsewhere, by event. */
  watch: Partial<Record<EventType, number[]>>;
}
const digests = new WeakMap<CardScript, Digest>();

function digest(script: CardScript): Digest {
  let d = digests.get(script);
  if (!d) {
    d = { conts: [], own: {}, watch: {} };
    for (const a of script.abilities) {
      if (a.kind === 'cont') d.conts.push(a);
      if (a.kind === 'auto')
        for (const type of a.when.on) {
          const table = a.when.self ? d.own : d.watch;
          table[type] = [...(table[type] ?? []), a];
        }
    }
    digests.set(script, d);
  }
  return d;
}

/** What was so at the moment of an event that is asked about later in the turn. */
export interface Then {
  phase: Phase;
  /** `life` of the event's card. */
  life: number;
  /** The printed card it was. */
  card: CardDef | null;
  /** Whether it was one of these, whatever has become of it since. */
  is(filter: Filter): boolean;
  /** The same for the card whose ability has done it. */
  isBy(filter: Filter): boolean;
}
export type PastTest<T extends EventType> = (e: EventOf<T>, then: Then) => boolean;

/** How often continuous abilities are applied at most, in case two of them undo each other again and again. */
const MAX_ROUNDS = 8;

export class Game {
  readonly s: GameState;
  readonly db: CardDb;
  /**
   * Called by the rules whenever the match is between actions, the only moments at which it can be resumed from state.
   */
  readonly onQuiet: () => void;
  private readonly listeners = new Set<(beat: Beat) => void>();

  /**
   * Cards that are leaving the field right now, as they were on it. Abilities refer to that moment
   * (11.9.6.1.2), so units that leave together still see each other go. For a vanguard that is ridden over there
   * is no `card`: it is in the soul from the moment the next one leads (6.3.3.5).
   */
  private readonly parting = new Map<number, { card?: CardState; values: Values }>();
  /** While set, events are collected here instead of being announced; see `hold`. */
  private held: GameEvent[] | null = null;
  private current: Board | null = null;
  private computing: Board | null = null;
  /** The kinds of events that continuous abilities have asked about. No other event can change the computed values. */
  private readonly asked = new Set<EventType>();
  /** The effect or the payment that is being carried out, which can be broken off to ask something. */
  attempt: Attempt | null = null;
  /** Above 0 while nobody is told what happens, because they have seen it before. */
  unseen = 0;
  /**
   * Printed abilities that act by themselves, found once instead of searching both decks on every change.
   * Which card has which only changes when a deck is shuffled.
   */
  private index: Index | null = null;

  constructor(state: GameState, db: CardDb, onQuiet = (): void => {}) {
    this.s = state;
    this.db = db;
    this.onQuiet = onQuiet;
  }

  /** Describes everything visible that happens from now on. Returns a function that ends it. */
  watch(listener: (beat: Beat) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  // ── Looking things up ────────────────────────────────────────────────────────────────────────

  get over(): boolean {
    return this.s.winner !== null;
  }
  card(uid: number): CardState {
    return this.s.cards[uid]!;
  }
  def(uid: number): CardDef {
    return this.db.def(this.s.cards[uid]!.def);
  }
  vanguard(side: Side): number {
    return this.s.players[side].circles.V!;
  }
  /** Whether a card on a circle is a unit. A locked card is none (7.30.5), and neither is Music (17.4.3). */
  isUnit(uid: number): boolean {
    return !this.card(uid).locked && !isMusic(this.def(uid));
  }
  unitAt(side: Side, circle: Circle): number | null {
    const uid = this.s.players[side].circles[circle];
    return uid !== null && this.isUnit(uid) ? uid : null;
  }
  unitsOf(side: Side): number[] {
    const { circles } = this.s.players[side];
    const out: number[] = [];
    for (const c of CIRCLES) if (circles[c] !== null && this.isUnit(circles[c])) out.push(circles[c]);
    return out;
  }
  /** Every unit of a side: also those beside the vanguard, for what is so for all of them (6.4, 6.9). */
  allUnitsOf(side: Side): number[] {
    return [...this.unitsOf(side), ...unitsBeside(this, side)];
  }
  rearsOf(side: Side): number[] {
    const { circles } = this.s.players[side];
    const out: number[] = [];
    for (const c of REAR_CIRCLES) if (circles[c] !== null && this.isUnit(circles[c])) out.push(circles[c]);
    return out;
  }
  /** Whether a locked card is on a circle. It is no unit, and nothing can be called or moved there (6.2.3.1.1). */
  isLocked(side: Side, circle: Circle): boolean {
    const uid = this.s.players[side].circles[circle];
    return uid !== null && this.card(uid).locked !== undefined;
  }
  /** Whether a unit can be called or moved to a circle, whoever is there now. */
  mayStandOn(uid: number, side: Side, circle: RearCircle): boolean {
    const { astralPlanes, closed } = this.rules(side);
    if (closed.includes(circle) || isDeity(this.def(uid)) !== astralPlanes.includes(circle)) return false;
    return !this.isLocked(side, circle) && (this.values(uid).onlyOn?.includes(circle) ?? true);
  }
  /** Whether its player can call a card at all, to a rear-guard circle as well as to the guardian circle. */
  mayCall(uid: number): boolean {
    const { neverCalled } = this.rules(this.card(uid).side);
    return (
      this.isAllowed(uid) &&
      !this.has(uid, 'cannotBeCalled') &&
      !neverCalled.some((kind) => this.matches(uid, kind))
    );
  }
  /** Whether the player whose card it is may call it to a rear-guard circle at all. */
  mayCallToRear(uid: number): boolean {
    const { noRearCalls } = this.rules(this.card(uid).owner);
    return !noRearCalls.some((filter) => this.matches(uid, filter));
  }
  /** The circles that a card can be called to from its owner's hand. */
  callableTo(uid: number): RearCircle[] {
    const isBarred = this.has(uid, 'noNormalCall') || this.has(uid, 'cannotBeCalledToRear');
    if (isBarred || !this.mayCall(uid) || !this.mayCallToRear(uid)) return [];
    const { side } = this.card(uid);
    const { calledOnlyOn = REAR_CIRCLES } = this.values(uid);
    return REAR_CIRCLES.filter((c) => this.mayStandOn(uid, side, c) && calledOnlyOn.includes(c));
  }
  lockedOf(side: Side): number[] {
    const { circles } = this.s.players[side];
    return REAR_CIRCLES.filter((c) => this.isLocked(side, c)).map((c) => circles[c]!);
  }
  /** A player's hand without cards that currently cannot be discarded or chosen. */
  handOf(side: Side): number[] {
    return this.s.players[side].hand.filter((u) => !this.has(u, 'staysInHand'));
  }
  /** Orders in other places than the hand that say that they can be played from there. */
  fromPiles(side: Side): number[] {
    const { drop, soul } = this.s.players[side];
    return [...drop, ...soul].filter((u) => this.def(u).kind === 'order' && this.has(u, 'playableFromPile'));
  }
  sameColumn(uid: number): number[] {
    const circle = this.lastCircle(uid);
    if (!circle) return [];
    return this.unitsOf(this.card(uid).side).filter(
      (u) => u !== uid && columnOf(this.card(u).circle!) === columnOf(circle),
    );
  }
  /** A card, or while it is leaving the field what it was there (11.9.6.1.2). */
  asItLeft(uid: number): CardState {
    return this.parting.get(uid)?.card ?? this.card(uid);
  }
  /** The circle a unit is on. One that has left the field this turn keeps the one that it was on last (11.13.1). */
  lastCircle(uid: number): Circle | null {
    const { circle } = this.asItLeft(uid);
    return circle ?? this.past('moved', (e) => e.uid === uid && e.circle !== null).at(-1)?.circle ?? null;
  }
  matches(uid: number, filter: Filter, self = 0): boolean {
    return matchesFilter(this, uid, filter, self);
  }

  // ── Current values ───────────────────────────────────────────────────────────────────────────

  /** Forget computed values; called by every change. */
  touch(): void {
    this.current = null;
  }
  private board(): Board {
    if (this.current) return this.current;
    // A continuous ability asking about values sees what has been worked out so far.
    if (this.computing) return this.computing;
    this.asked.clear();
    const abilities = this.continuous();
    let board = emptyBoard();
    this.computing = board;
    computeBoard(this, board, abilities);
    // An ability may depend on one that comes after it (11.11.3). So all are applied again, this time reading the
    // finished values, until that changes nothing any more.
    for (let round = 2; round <= MAX_ROUNDS; round++) {
      const last = board;
      board = emptyBoard();
      computeBoard(this, board, abilities);
      this.computing = board;
      if (isSettled(last, board)) break;
    }
    this.computing = null;
    this.current = board;
    return board;
  }
  valuesIn(board: Board, uid: number): Values {
    let v = board.values.get(uid);
    if (!v) {
      v = baseValues(this, uid);
      board.values.set(uid, v);
    }
    return v;
  }
  values(uid: number): Values {
    // An ability that reacts sees a unit that is leaving as it was; continuous ones see everything where it is now.
    const left = this.computing ? undefined : this.parting.get(uid);
    return left?.values ?? this.valuesIn(this.board(), uid);
  }
  /** Looks up later what cards are like right now. */
  keepValues(): (uid: number) => Values {
    const board = this.board();
    return (uid) => this.valuesIn(board, uid);
  }
  rules(side: Side): SideRules {
    return this.board().rules[side];
  }
  /** Whether a player is in a named state; see `Ctx.enterState`. */
  isInState(side: Side, name: string): boolean {
    return this.s.mods.some((m) => m.state === name && m.side === side);
  }
  /** None of these numbers stops at zero (11.11.1.7); drive and critical of 0 or less simply do nothing. */
  power(uid: number): number {
    return this.values(uid).power;
  }
  critical(uid: number): number {
    return this.values(uid).critical;
  }
  shield(uid: number): number {
    return this.values(uid).shield;
  }
  /** Reads something with a card pretending to be somewhere else. */
  private pretend<T>(uid: number, place: Pick<CardState, 'zone' | 'circle'>, read: () => T): T {
    const card = this.card(uid);
    const { zone, circle } = card;
    Object.assign(card, place);
    this.touch();
    const result = read();
    Object.assign(card, { zone, circle });
    this.touch();
    return result;
  }
  /** Reads something as if a card already lay on the vanguard circle, on top of the present vanguard (6.3.3.4). */
  asIfRidden<T>(uid: number, read: () => T): T {
    return this.pretend(uid, { zone: 'circle', circle: 'V' }, read);
  }
  /** The same with a card out of the hand or a pile in another zone of its player. */
  private pretendIn<T>(uid: number, zone: 'gc' | 'play', read: () => T): T {
    const card = this.card(uid);
    const player = this.s.players[card.side];
    const from = player[card.zone as ListZone];
    const at = from.indexOf(uid);
    from.splice(at, 1);
    player[zone].push(uid);
    const result = this.pretend(uid, { zone, circle: null }, read);
    player[zone].pop();
    from.splice(at, 0, uid);
    return result;
  }
  /** Reads something as if a card in hand already lay on the guardian circle, where an order is a unit (17.16.13). */
  asIfGuarding<T>(uid: number, read: () => T): T {
    return this.pretendIn(uid, 'gc', read);
  }
  /** Reads something as if an order was being played already, and no longer where it comes from (11.8.2). */
  asIfPlayed<T>(uid: number, read: () => T): T {
    return this.pretendIn(uid, 'play', read);
  }
  grade(uid: number): number {
    return this.values(uid).grade;
  }
  /** Number of drive checks a unit performs when it attacks. */
  drive(uid: number): number {
    const card = this.card(uid);
    const performs = card.circle === 'V' || this.has(uid, 'drives') || this.rules(card.side).rearsDrive;
    return performs ? this.values(uid).drive : 0;
  }
  has(uid: number, flag: Flag): boolean {
    return this.values(uid).flags.has(flag);
  }
  /** Whether an ability can make a unit [Stand]. Nothing limits what the rules of the game do. */
  mayStand(uid: number, by: Cause | null): boolean {
    if (!by) return true;
    const name = this.ability(by)?.options.name;
    return !this.has(uid, 'notStoodByCards') && !(name && this.values(uid).notStoodBy.includes(name));
  }
  /** Whether an ability of this card and player has any effect on another card (12.5.1). */
  isOpenTo(uid: number, source: number, side: Side): boolean {
    if (uid === source) return true;
    const { flags, unaffectedBy } = this.values(uid);
    if (flags.has('unaffected')) return false;
    // An ability that belongs to a player has no card.
    if (source && unaffectedBy.length && this.matches(source, { name: [...unaffectedBy] })) return false;
    return this.card(uid).side === side || !flags.has('immune');
  }
  /** Whether a card's player can ride it, call it, and use its abilities, which a Flag may limit (17.16.3). */
  isAllowed(uid: number): boolean {
    const { raised } = this.rules(this.card(uid).side);
    // An ability that belongs to a player has no card.
    return !raised.length || uid === 0 || raised.every((flag) => isAllowedBy(flag, this.def(uid)));
  }
  /** Whether a player's order zone can take a card in, of some of which it holds only one. */
  hasRoomFor(uid: number, side: Side): boolean {
    const isAnother = (u: number): boolean => u !== uid && this.def(u).name === this.def(uid).name;
    return !this.has(uid, 'onlyOneInOrderZone') || !this.s.players[side].order.some(isAnother);
  }
  /** Whether the other player's card effects cannot choose a card where it is now. */
  resists(uid: number): boolean {
    const { zone, side } = this.card(uid);
    return zone === 'bind' ? this.rules(side).bindResists : zone === 'circle' && this.has(uid, 'resist');
  }
  clan(uid: number): string | undefined {
    return this.values(uid).clan ?? this.def(uid).clan;
  }
  names(uid: number): string[] {
    const { aliases } = this.values(uid);
    const { name, stride } = this.def(uid);
    const { circle, side } = this.card(uid);
    // A G unit has the name of its heart as well (6.5.1.3).
    const hearts = stride && circle === 'V' ? this.s.players[side].heart : [];
    return [name, ...aliases, ...hearts.flatMap((u) => this.names(u))];
  }

  // ── This turn ────────────────────────────────────────────────────────────────────────────────

  /** What has happened this turn, oldest first; see `Query.past`. */
  past<T extends EventType>(type: T, test?: PastTest<T>, self = 0): EventOf<T>[] {
    if (this.computing) this.asked.add(type);
    const fits = ({ event, phase, life, def, aliases }: Past): boolean => {
      if (event.type !== type) return false;
      if (!test) return true;
      const by = ('by' in event && typeof event.by === 'object' && event.by) || null;
      return test(event as EventOf<T>, {
        phase,
        life,
        card: def ? this.db.def(def) : null,
        is: (filter) => def !== '' && this.matchedAs(def, event.uid, filter, self, aliases),
        isBy: (filter) => by !== null && by.uid > 0 && this.matchedAs(by.def, by.uid, filter, self),
      });
    };
    return this.s.history.filter(fits).map(({ event }) => event as EventOf<T>);
  }
  /**
   * Whether a card matched when it was a certain printed one, with the names that it had then. After a shuffle its uid
   * can stand for another, which then has to stay out of the answer, and so does everything already worked out about it.
   */
  private matchedAs(def: string, uid: number, filter: Filter, self: number, aliases: string[] = []): boolean {
    const card = this.card(uid);
    if (card.def === def && !aliases.length) return this.matches(uid, filter, self);
    const board = this.board();
    const { values } = board;
    const [now, known] = [card.def, values.get(uid)];
    card.def = def;
    if (now !== def) values.delete(uid);
    const then = this.valuesIn(board, uid);
    values.set(uid, { ...then, aliases: [...then.aliases, ...aliases] });
    const matched = this.matches(uid, filter, self);
    card.def = now;
    if (known) values.set(uid, known);
    else values.delete(uid);
    return matched;
  }
  /** How a unit came to its circle, if that was this turn. */
  arrival(uid: number): EventOf<'placed'> | null {
    const { life } = this.card(uid);
    return this.past('placed', (e, at) => e.uid === uid && at.life === life).at(-1) ?? null;
  }
  /** How often a player has activated a persona ride. */
  personaRides(side: Side): number {
    return this.past('personaRode', (e) => e.side === side).length;
  }

  // ── Abilities ────────────────────────────────────────────────────────────────────────────────

  ability(ref: AbilityRef): Ability | undefined {
    const script = this.db.script(ref.def);
    return script.grants[ref.key] ?? script.abilities.find((a) => a.key === ref.key);
  }
  /** Every ability a card has right now, printed or granted. */
  *abilitiesOf(uid: number): Generator<{ ref: AbilityRef; ability: Ability }> {
    const { def, zone } = this.card(uid);
    if (!this.has(uid, 'noOriginal'))
      for (const ability of this.db.script(def).abilities) yield { ref: { def, key: ability.key }, ability };
    if (zone !== 'circle' && zone !== 'gc' && zone !== 'beside') return;
    for (const ref of [...this.values(uid).granted, ...this.attachedTo(uid)]) {
      const ability = this.ability(ref);
      if (ability) yield { ref, ability };
    }
  }
  /** The abilities that a vanguard has from the units attached to it (6.9.3.4). */
  private attachedTo(uid: number): AbilityRef[] {
    const { side, circle } = this.card(uid);
    if (circle !== 'V') return [];
    return besideVanguard(this, side, 'attached').flatMap((unit) => {
      const { def } = this.card(unit);
      return this.db.script(def).abilities.map(({ key }) => ({ def, key }));
    });
  }

  private printed(): Index {
    const { cards } = this.s;
    // Tokens may have been added since.
    if (this.index?.size === cards.length) return this.index;
    const index: Index = { size: cards.length, conts: [], watch: {} };
    for (let uid = 1; uid < cards.length; uid++) {
      const { conts, watch } = digest(this.db.script(cards[uid]!.def));
      for (const ability of conts) index.conts.push({ ability, uid, isPrinted: true });
      for (const type of Object.keys(watch) as EventType[]) {
        index.watch[type] ??= [];
        index.watch[type].push(uid);
      }
    }
    this.index = index;
    return index;
  }

  /** To be called when printed cards have changed places. */
  private reindex(): void {
    this.index = null;
    this.touch();
  }

  /** The continuous abilities of every card that is where they are active, and those that a player has. */
  private continuous(): Active[] {
    const { cards, mods } = this.s;
    const active = this.printed().conts.filter(({ uid, ability }) => {
      const card = cards[uid]!;
      return card.owner === card.side && isActiveIn(card, ability.where);
    });
    for (const mod of mods)
      for (const ref of mod.grant ?? []) {
        const ability = this.ability(ref);
        if (ability?.kind !== 'cont') continue;
        if (mod.side !== undefined) active.push({ ability, uid: mod.source ?? 0, player: mod.side });
        for (const uid of mod.on) if (isActiveIn(cards[uid]!, ability.where)) active.push({ ability, uid });
      }
    for (const { circles } of this.s.players)
      for (const ref of circles.V === null ? [] : this.attachedTo(circles.V)) {
        const ability = this.ability(ref);
        if (ability?.kind === 'cont' && isActiveIn(cards[circles.V!]!, ability.where))
          active.push({ ability, uid: circles.V! });
      }
    return active;
  }

  /** Announces that something happened, putting every ability that waits for it on stand-by. */
  emit(event: GameEvent, done?: Map<string, number>): void {
    if (this.held) {
      this.held.push(event);
      return;
    }
    const { life, def } = this.card(event.uid);
    const past: Past = { event, phase: this.s.phase, life, def };
    this.s.history.push(past);
    if (this.asked.has(event.type)) this.touch();
    const [, ...aliases] = def ? this.names(event.uid) : [];
    if (aliases.length) past.aliases = aliases;
    this.standBy(event, done);
  }
  /**
   * Puts every ability that waits for this event on stand-by, and returns whether there were any. `done` counts
   * them, and leaves out as many as it already knows, so that one can ask again a little later.
   */
  standBy(event: GameEvent, done?: Map<string, number>): boolean {
    // An attacker that has left and come back is a new unit, which has not attacked.
    const replaced = ['missed', 'battleEnded'].includes(event.type) && !this.tookPart(event.uid);
    const eventLife = this.card(event.uid).life;
    const now = new Map<string, number>();
    const waiting = this.s.pending.length;
    /** `player` is set for abilities that a player has, wherever the card they came from is by now. */
    const consider = (uid: number, ref: AbilityRef, ability: AutoAbility, player?: Side): void => {
      const card = this.card(uid);
      const left = this.parting.get(uid);
      const { when } = ability;
      let { life } = card;
      if (player === undefined) {
        if (when.where) {
          const seen = left?.card ?? card;
          if (!isActiveIn(seen, when.where)) return;
          life = seen.life;
        }
        if (this.rules(card.side).silent || this.has(uid, 'noAuto')) return;
        if (event.type === 'placed' && event.mutedFor === card.side) return;
      } else if (this.rules(player).nullified) return;
      // For a card that just left the field, the controller is its owner again.
      const side = player ?? card.side;
      if (when.test && !when.test(event, new Ctx(this, { ...ref, uid, side, life }, event))) return;
      if (done) {
        // A unit can have the same ability several times, and each of them counts.
        const key = `${uid}.${life}.${ref.def}.${ref.key}.${player}`;
        const n = (now.get(key) ?? 0) + 1;
        now.set(key, n);
        if (n <= (done.get(key) ?? 0)) return;
        done.set(key, n);
      }
      this.s.pending.push({ ...ref, id: ++this.s.serial, uid, life, side, event, eventLife });
    };
    const considerPrinted = (uid: number, def: string, abilities: AutoAbility[] = []): void => {
      if (abilities.length && !this.has(uid, 'noOriginal'))
        for (const a of abilities) consider(uid, { def, key: a.key }, a);
    };
    const { cards } = this.s;
    if (event.type === 'guarded' && event.muted) return false;
    // An attack is that of both vanguards of a legion. The other events are about a single card.
    const attack = ['attacked', 'hit', 'missed', 'battleEnded'].includes(event.type);
    const subjects = attack ? legionOf(this, event.uid) : [event.uid];
    if (event.uid > 0 && !replaced && !(event.type === 'placed' && event.muted))
      for (const uid of subjects) {
        const { def, owner, side } = cards[uid]!;
        // The abilities of an imprisoned card are not active (17.5.2.1).
        if (owner !== side) continue;
        considerPrinted(uid, def, digest(this.db.script(def)).own[event.type]);
      }
    for (const uid of this.printed().watch[event.type] ?? []) {
      const card = cards[uid]!;
      if (
        !this.parting.has(uid) &&
        (card.zone === 'deck' || card.zone === 'removed' || card.owner !== card.side)
      )
        continue;
      considerPrinted(uid, card.def, digest(this.db.script(card.def)).watch[event.type]);
    }
    const holding = (uid: number, granted: readonly AbilityRef[]): void => {
      for (const ref of granted) {
        const a = this.ability(ref);
        if (a?.kind !== 'auto' || !a.when.on.includes(event.type)) continue;
        if (!a.when.self || (subjects.includes(uid) && !replaced)) consider(uid, ref, a);
      }
    };
    for (const [uid, left] of this.parting) holding(uid, left.values.granted);
    for (const side of [0, 1] as const)
      for (const uid of [...this.allUnitsOf(side), ...this.s.players[side].gc])
        if (!this.parting.has(uid) && cards[uid]!.owner === side)
          holding(uid, [...this.values(uid).granted, ...this.attachedTo(uid)]);
    for (const mod of this.s.mods) {
      if (mod.side === undefined || !mod.grant) continue;
      for (const ref of mod.grant) {
        const a = this.ability(ref);
        if (a?.kind === 'auto' && a.when.on.includes(event.type)) consider(mod.source ?? 0, ref, a, mod.side);
      }
    }
    return this.s.pending.length > waiting;
  }

  /** Puts the printed [AUTO] abilities of a card on stand-by, as if what they wait for had happened (7.15.1.3). */
  activateAutos(uid: number): void {
    const { def, side, life } = this.card(uid);
    if (this.rules(side).silent || this.has(uid, 'noAuto')) return;
    const event: GameEvent = { type: 'custom', name: 'activated', uid, side };
    for (const { kind, key } of this.db.script(def).abilities)
      if (kind === 'auto')
        this.s.pending.push({ def, key, id: ++this.s.serial, uid, life, side, event, eventLife: life });
  }

  // ── The course of the match ──────────────────────────────────────────────────────────────────

  enter(phase: Phase): void {
    if (this.over) return;
    const order: Phase[] = ['stand', 'draw', 'ride', 'main', 'battle', 'end'];
    this.s.phase = order.find((p, i) => i >= order.indexOf(phase) && !this.s.skips.includes(p)) ?? phase;
    this.s.begun = false;
    this.touch();
  }
  /** Settles who goes first. */
  goFirst(side: Side): void {
    Object.assign(this.s, { first: side, active: side } satisfies Partial<GameState>);
    delete this.s.undecided;
    this.touch();
  }
  /** The next turn: the other player's, unless somebody has been given one in between. */
  endTurn(): void {
    const [extra, ...extraTurns] = this.s.extraTurns;
    this.s.extraTurns = extraTurns;
    this.startTurn(extra?.side ?? other(this.s.active), this.s.turn + 1, extra?.skips);
  }
  /** Begins a turn. What is only remembered for a turn starts afresh. */
  startTurn(side: Side, turn: number, skips: Phase[] = []): void {
    Object.assign(this.s, {
      turn,
      active: side,
      skips,
      used: {},
      history: [],
    } satisfies Partial<GameState>);
    for (const player of this.s.players) player.turn = {};
    this.count(side, 'startGrade', this.grade(this.vanguard(side)));
    this.enter('stand');
    this.beat({ t: 'turn', side, turn });
  }

  // ── Temporary effects ────────────────────────────────────────────────────────────────────────

  /** Adds an effect that lasts for a while. `cause` is the ability that it comes from, if that is not a trigger's. */
  modify(
    effect: Omit<Modifier, 'id' | 'until' | 'attacker' | 'by' | 'since'>,
    until: Until,
    by: Side,
    cause: Cause | null = null,
  ): void {
    // "Until end of that battle" means nothing without a battle (11.3.1.2.1), be it one that is yet to come.
    if (until === 'battle' && !this.s.battle && !this.s.ordered.length) return;
    const { on, give, original, set } = effect;
    // A [Power] that is replaced by a higher one has been increased as well, and by a lower one reduced (1.3.6).
    const isReplaced = original?.power !== undefined || set?.power !== undefined;
    const before = new Map(isReplaced ? on.map((uid) => [uid, this.power(uid)]) : []);
    const attacker = until === 'battle' ? this.orderedAttacker(on) : undefined;
    this.s.mods = [
      ...this.s.mods,
      { ...effect, id: ++this.s.serial, until, ...(attacker && { attacker }), by, since: this.s.turn },
    ];
    this.touch();
    if (give && on.length) this.beat({ t: 'boon', uids: on, stats: give });
    if (effect.flags?.includes('cannotBeHit') && on.length) this.beat({ t: 'safe', uids: on });
    for (const uid of on) {
      const power = isReplaced ? this.power(uid) - before.get(uid)! : (give?.power ?? 0);
      if (power === 0) continue;
      const type = power > 0 ? 'strengthened' : 'weakened';
      this.emit({ type, uid, side: this.card(uid).side, power: Math.abs(power), by: cause });
    }
  }
  /** The one of these units whose attack has been ordered: "that battle" is the one that it begins. */
  orderedAttacker(uids: number[]): OrderedAttack['attacker'] | undefined {
    return this.s.ordered.find(({ attacker }) => uids.includes(attacker.uid))?.attacker;
  }
  expire(gone: (mod: Modifier) => boolean): void {
    this.s.mods = this.s.mods.filter((m) => !gone(m));
    this.touch();
  }
  /** Effects on a card end when it becomes a new object. */
  private forget(uid: number): void {
    if (!this.s.mods.some((m) => m.on.includes(uid))) return;
    this.s.mods = this.s.mods
      .map((m) => (m.on.includes(uid) ? { ...m, on: m.on.filter((u) => u !== uid) } : m))
      .filter((m) => m.on.length > 0 || m.side !== undefined);
  }
  delay(effect: Omit<Delayed, 'id'>): void {
    this.s.delayed = [...this.s.delayed, { ...effect, id: ++this.s.serial }];
  }
  count(side: Side, key: Counter, by = 1, span: 'turn' | 'fight' = 'turn'): void {
    const counters = this.s.players[side][span];
    counters[key] = (counters[key] ?? 0) + by;
    this.touch();
  }
  setMarkers(side: Side, circle: Circle, markers: string[]): void {
    this.s.players[side].markers[circle] = markers;
    this.touch();
  }
  setMark(uid: number, name: string, value: number): void {
    const card = this.card(uid);
    const { [name]: _, ...others } = card.marks;
    card.marks = value ? { ...others, [name]: value } : others;
    this.touch();
  }

  // ── Moving cards ─────────────────────────────────────────────────────────────────────────────

  spot(uid: number): Spot {
    const { zone, side, circle } = this.card(uid);
    return { zone, side, circle };
  }
  beat(beat: Beat): void {
    if (!this.unseen) for (const listener of this.listeners) listener(beat);
  }
  /** Goes back to an earlier moment in the middle of an effect. */
  putBack(before: GameState): void {
    restoreState(this.s, before);
    this.parting.clear();
    this.held = null;
    this.reindex();
  }
  /**
   * Those of these cards that an effect takes along. Some units stay, for a price that is asked for right away, and some
   * orders do something first.
   */
  private leavers(uids: number[], to: ListZone, by: Cause | null, gauge?: Gauge): number[] {
    const moves = to !== 'gc' && to !== 'play' && gauge?.name !== BUDDY_SOUL;
    if (!by || !moves) return uids;
    if (to === 'drop' && !by.cost)
      for (const uid of uids) if (hasParting(this, uid)) midway(this, () => partingOf(this, uid));
    const leaving = { retired: to === 'drop', paid: !!by.cost };
    const lives = uids.map((uid) => this.card(uid).life);
    const gone = uids.filter(
      (uid) => !(mayStay(this, uid, leaving) && midway(this, () => staysFor(this, uid, leaving))),
    );
    // Whoever was given up for another has left already.
    return gone.filter((uid) => this.card(uid).life === lives[uids.indexOf(uid)]);
  }

  /** Takes a card out of wherever it is, leaving it in no zone. */
  private lift(uid: number): void {
    const card = this.card(uid);
    const player = this.s.players[card.side];
    delete card.gauge;
    delete card.beside;
    if (card.zone === 'circle') player.circles[card.circle!] = null;
    else if (card.zone === 'under') {
      for (const c of this.s.cards) if (c.under.includes(uid)) c.under = c.under.filter((u) => u !== uid);
    } else {
      const zone = player[card.zone];
      const at = zone.indexOf(uid);
      if (at >= 0) zone.splice(at, 1);
      if (player.openTop === uid) player.openTop = null;
    }
  }

  /** What applies to a card that is not on the field. Most have nothing to say there, and need no reckoning. */
  private elsewhere(uid: number): Pick<Values, 'reroutes'> {
    const speaks = this.db.script(this.card(uid).def).abilities.some(({ kind }) => kind === 'cont');
    return speaks ? this.values(uid) : { reroutes: [] };
  }
  /** The zone that a card goes to when it would be called to a rear-guard circle, if something says so. */
  calledInto(uid: number, by: Cause | null): ListZone | null {
    for (const ask of this.elsewhere(uid).reroutes) {
      const to = ask('circle', by)?.to;
      if (to) return to;
    }
    return null;
  }
  /** Whether a card can be put into a player's order zone. */
  private fitsOrderZone(uid: number, side: Side): boolean {
    return !this.rules(side).noOrderZone.some((kind) => this.matches(uid, kind));
  }
  /** Where a card ends up that would go to a zone of a player. */
  private zoneFor(uid: number, to: ListZone, side: Side): ListZone {
    // A G unit goes nowhere but back to its zone (4.4.2).
    if (this.def(uid).stride) return 'gzone';
    if (to === 'deck' && this.card(uid).home === 'ride') return 'ride';
    if (to !== 'order') return to;
    const { memory, memoryOnly } = this.rules(side);
    return memory && memoryOnly && !this.matches(uid, memoryOnly) ? 'drop' : to;
  }
  /** The gauges of a card. */
  gaugesOf(uid: number): number[] {
    return this.s.players[this.card(uid).side].gauge.filter((u) => this.card(u).gauge?.of === uid);
  }
  private isBuddySoul(uid: number): boolean {
    return this.card(uid).gauge?.name === BUDDY_SOUL;
  }
  /** The cards whose Buddy Soul these are. */
  private hostsOf(uids: number[]): number[] {
    const souls = uids.filter((u) => this.isBuddySoul(u));
    return [...new Set(souls.flatMap((u) => this.card(u).gauge?.of ?? []))];
  }
  /** Announces which of these cards have no Buddy Soul any more, apart from those that have left themselves. */
  private tellEmptied(hosts: number[]): void {
    for (const uid of hosts) {
      const { side, zone } = this.card(uid);
      const isThere = zone === 'circle' || zone === 'gc' || zone === 'order';
      if (isThere && !this.gaugesOf(uid).some((u) => this.isBuddySoul(u)))
        this.emit({ type: 'emptied', uid, side });
    }
  }
  /** What a unit in the Explosive Growth state stands on. It goes wherever the unit goes (17.15.6.4). */
  growthFactorOf(uid: number): number | undefined {
    return this.gaugesOf(uid).find((u) => this.card(u).gauge?.name === GROWTH_FACTOR);
  }
  /** Whether a unit becomes the growth factor of this card, if it is called onto it. */
  growsFrom(uid: number, unit: number): boolean {
    return this.values(uid).growsFrom.some((f) => this.matches(unit, f, uid));
  }
  /** A vanguard's personas belong to whoever is the vanguard after it (17.19.2.4). */
  private passPersonas(from: number, to: number): void {
    for (const card of this.gaugesOf(from).map((u) => this.card(u)))
      if (this.db.def(card.def).kind === 'gauge') card.gauge = { ...card.gauge!, of: to };
  }
  /** Whether the opponent's card effects leave a card where it is: a unit, or the Buddy Soul of one. What does so only once is used up by that. */
  private staysPut(uid: number): boolean {
    if (this.card(uid).zone !== 'circle')
      return this.hostsOf([uid]).some((host) => this.has(host, 'keepsBuddySoul'));
    if (this.has(uid, 'immovable')) return true;
    const once = this.s.mods.find((m) => m.on.includes(uid) && m.flags?.includes('immovableOnce'));
    if (!once) return false;
    this.s.mods = this.s.mods.map((m) => (m === once ? { ...m, on: m.on.filter((u) => u !== uid) } : m));
    this.touch();
    return true;
  }

  /**
   * Moves cards to a zone other than a circle. A unit's originalDress goes with it, and tokens cease to
   * exist. Cards return to their owner unless `side` says otherwise.
   */
  move(
    uids: number[],
    to: ListZone,
    options: {
      side?: Side;
      at?: 'top' | 'bottom';
      up?: boolean;
      by?: Cause | null;
      why?: MoveReason | null;
      /** Where the cards visibly come from, when that is not where they are. */
      from?: Spot;
      /** The cards are discarded to ride from the ride deck. */
      forRide?: boolean;
      /** For cards that leave because another takes their circle: that other card. */
      successors?: Map<number, Successor>;
      /** What kind of gauge the cards become. */
      gauge?: Gauge;
      /** What the cards are beside the vanguard, or will be. */
      beside?: Beside;
      /** What a vanguard was on its circle, which it has just left. */
      was?: Values;
      /** They are [Soul-Charge]d. */
      charged?: boolean;
      /** Its growth factor stays on the circle, in this position, as the unit that it was (17.15.6.7). */
      leaves?: { rest: boolean };
    } = {},
  ): void {
    const { at = 'top', up = true, by = null, why = null } = options;
    if (by && !by.cost) uids = uids.filter((u) => this.card(u).side === by.side || !this.staysPut(u));
    uids = this.leavers(uids, to, by, options.gauge);
    if (to === 'order') uids = uids.filter((u) => this.fitsOrderZone(u, options.side ?? this.card(u).owner));
    const hosts = this.hostsOf(uids);
    const moved: { uid: number; from: Spot; to: Spot }[] = [];
    const events: Omit<Extract<GameEvent, { type: 'moved' }>, 'type' | 'by' | 'together'>[] = [];
    const retired: { uid: number; side: Side; circle: Circle | null }[] = [];
    const discarded: number[] = [];
    const leaving: [number, { card?: CardState; values: Values }][] = [];
    const relocate = (uid: number, to: ListZone, up: boolean, outerRetired = false): void => {
      const card = this.card(uid);
      const from = options.from ?? this.spot(uid);
      const { stride } = this.def(uid);
      const onField = card.zone === 'circle' || card.zone === 'gc';
      const values = options.was ?? (onField ? this.values(uid) : null);
      // Whoever goes to the guardian circle, or is attached, does not leave the field: the originalDress stays beneath.
      const staysOnField = to === 'gc' || options.beside === 'attached';
      const change = (staysOnField ? [] : (values ?? this.elsewhere(uid)).reroutes).reduce<
        ReturnType<Reroute>
      >((found, ask) => found ?? ask(to, by, options.successors?.get(uid)), null);
      const wanted = change?.to ?? to;
      const whose = options.side ?? card.owner;
      const target = this.zoneFor(uid, wanted, whose);
      const vanished = vanishes(this.def(uid), target);
      const zone: ListZone = vanished ? 'removed' : target;
      const side = vanished || target !== wanted ? card.owner : whose;
      const stack = card.under;
      const gauge = zone === 'gauge' ? options.gauge : undefined;
      const kind = gauge?.name ?? card.gauge?.name;
      const [heart] = card.circle === 'V' ? this.s.players[card.side].heart : [];
      if (heart !== undefined) this.passPersonas(uid, heart);
      const gauges = this.gaugesOf(uid);
      const kept = staysOnField ? [] : gauges;
      const buddySoul = gauges.filter((u) => this.isBuddySoul(u));
      const factor = this.growthFactorOf(uid);
      // A unit that goes from the field to the drop zone is retired, and a card from hand discarded, whatever a text
      // calls it (7.18.2).
      const isRetired = target === 'drop' && onField && this.isUnit(uid);
      if (isRetired) retired.push({ uid, side: card.side, circle: card.circle });
      if (target === 'drop' && card.zone === 'hand') discarded.push(uid);
      // From one circle to another it stays the same card, and all that applies to it goes on (4.1.8).
      const same = staysOnField && card.zone === 'circle';
      const { rest } = card;
      if (values && !staysOnField) leaving.push([uid, { ...(onField && { card: { ...card } }), values }]);
      if (onField) this.leaveBattle(uid);
      this.lift(uid);
      if (!same) this.forget(uid);
      Object.assign(card, {
        zone,
        side,
        circle: null,
        rest: to === 'gc',
        up: stride || (change?.up ?? up),
        ...(gauge && { gauge }),
        ...(options.beside && { beside: options.beside }),
        ...(!same && { marks: {}, life: card.life + 1 }),
      });
      card.under = staysOnField ? stack : [];
      delete card.locked;
      const list = this.s.players[side][zone];
      // Index 0 is the top of the deck; in every other zone the newest card is last.
      if (zone === 'deck' && at === 'top') list.unshift(uid);
      else list.push(uid);
      moved.push({ uid, from, to: { zone, side, circle: null } });
      events.push({
        uid,
        side,
        from: from.zone,
        to: zone,
        circle: from.circle,
        ...(kind && { gauge: kind }),
        ...(buddySoul.length && { buddySoul }),
        ...(why === 'draw' && { drawn: true as const }),
        ...(zone === 'deck' && at === 'bottom' && { bottom: true as const }),
        ...(outerRetired && { outerRetired: true as const }),
      });
      /** What lay beneath it is the unit on its circle again. */
      const surface = (uid: number, rest: boolean): void => {
        const circle: Spot = { ...from };
        moved.push({ uid, from: this.spot(uid), to: circle });
        this.lift(uid);
        Object.assign(this.card(uid), { ...circle, rest });
        this.s.players[from.side].circles[from.circle!] = uid;
      };
      if (from.circle === 'V' && this.s.players[from.side].circles.V === null)
        // It is the vanguard again, in the position that the G unit was in (6.5.4.1).
        for (const heart of this.s.players[from.side].heart.slice()) surface(heart, rest);
      if (staysOnField) return;
      for (const u of stack) relocate(u, change?.under?.(u) ?? wanted, up, isRetired);
      for (const u of kept)
        if (u !== factor) relocate(u, 'drop', true);
        else if (options.leaves) surface(u, options.leaves.rest);
        else relocate(u, wanted, up);
    };
    for (const uid of at === 'top' && to === 'deck' ? uids.toReversed() : uids) relocate(uid, to, up);
    this.touch();
    if (moved.length) this.beat({ t: 'move', why, cards: moved });
    for (const [uid, left] of leaving) this.parting.set(uid, left);
    const together = moved.map((m) => m.uid);
    for (const e of events) this.emit({ type: 'moved', ...e, by, together });
    this.tellEmptied(hosts);
    for (const { uid, side, circle } of retired) {
      this.emit({ type: 'retired', uid, side, circle, by, together: retired.map((r) => r.uid) });
    }
    for (const uid of discarded)
      this.emit({
        type: 'discarded',
        uid,
        side: this.card(uid).owner,
        by,
        forRide: options.forRide ?? false,
      });
    const { charged = false } = options;
    if (by && to === 'soul') {
      const { chargedAsWell } = this.rules(by.side);
      const cards = together.filter(
        (u) => charged || (chargedAsWell !== null && this.matches(u, chargedAsWell)),
      );
      if (cards.length) this.emit({ type: 'soulCharged', uid: by.uid, side: by.side, cards, by });
    }
    if (!this.held) this.parting.clear();
  }

  /**
   * Units that are called are placed first, and only then do the ones on their circles leave (6.2.3.3, 6.2.3.4).
   * Here they leave first, so that no circle ever holds two; `hold` keeps back what that announces until
   * `release`, and until then they count as still being there.
   */
  hold(leave: () => void): GameEvent[] {
    this.held = [];
    leave();
    const { held } = this;
    this.held = null;
    return held;
  }
  release(events: GameEvent[]): void {
    for (const event of events) this.emit(event);
    this.parting.clear();
  }
  /**
   * Clears circles for the units that are called there. Whoever is on them retires, or becomes the Buddy Soul of the unit
   * put on top of it, together with its own (17.16.8.5.1).
   */
  makeWay(successors: Map<number, Successor>): GameEvent[] {
    return this.hold(() => {
      const retiring: number[] = [];
      for (const [unit, { uid, by, onTop }] of successors) {
        if (!onTop) {
          retiring.push(unit);
          continue;
        }
        const gauge: Gauge = { name: BUDDY_SOUL, of: uid };
        for (const u of this.gaugesOf(unit)) if (this.isBuddySoul(u)) this.card(u).gauge = gauge;
        this.move([unit], 'gauge', { by, gauge });
      }
      this.retire(retiring, null, successors);
    });
  }

  /** Whether a card is still the same unit that attacked, boosted or was attacked in this battle. */
  tookPart(uid: number): boolean {
    return this.s.battle?.lives[uid] === this.card(uid).life;
  }
  /** Adds units to the battle in one of its roles. */
  joinBattle(role: 'targets' | 'boosters', uids: number[]): void {
    const battle = this.s.battle!;
    const ever = role === 'targets' ? 'attacked' : 'boosted';
    battle[role] = [...battle[role], ...uids];
    battle[ever] = [...battle[ever], ...uids];
    for (const uid of uids) battle.lives[uid] = this.card(uid).life;
    this.touch();
  }
  /**
   * Whether no effect keeps a unit from attacking another one (10.2.3). How far it reaches is for whoever declares an
   * attack.
   */
  mayAttack(uid: number, target: number): boolean {
    const isVanguard = target === this.vanguard(this.card(target).side);
    return (
      !this.has(target, 'cannotBeAttacked') &&
      !(isVanguard && this.has(uid, 'cannotAttackVanguards')) &&
      (this.card(uid).circle === 'V' || !this.has(target, 'safeFromRears'))
    );
  }
  /**
   * Changes whom the attack is made on (7.38), or makes it on more units `besides` (10.4.1.8). It counts as an attack
   * on them from the start (10.1.5).
   */
  aimAt(uids: number[], besides: boolean): void {
    const battle = this.s.battle!;
    if (!besides) Object.assign(battle, { targets: [], attacked: [] } satisfies Partial<Battle>);
    this.joinBattle(
      'targets',
      uids.filter((uid) => !battle.targets.includes(uid)),
    );
    const { history } = this.s;
    const start = history.findLastIndex(({ event }) => event.type === 'attacked');
    const past = history[start];
    if (past?.event.type === 'attacked')
      history[start] = { ...past, event: { ...past.event, targets: battle.attacked } };
    const { side, attacker, targets, boosters } = battle;
    this.beat({ t: 'attack', side, attacker, targets, boosters });
  }
  /** Whoever leaves their circle no longer attacks, boosts or is attacked. */
  private leaveBattle(uid: number): void {
    const { battle } = this.s;
    if (!battle) return;
    if (battle.attacker === uid) battle.attackerLeft = true;
    battle.targets = battle.targets.filter((u) => u !== uid);
    battle.boosters = battle.boosters.filter((u) => u !== uid);
  }
  /** The attack is over: nobody attacks, boosts or is attacked any more, and what lasted until now ends (10.8.1.2). */
  endAttack(): void {
    const { attacker: uid, lives } = this.s.battle!;
    Object.assign(this.s.battle!, {
      attackerLeft: true,
      targets: [],
      boosters: [],
    } satisfies Partial<Battle>);
    this.endWithAttack({ uid, life: lives[uid]! });
  }
  /** Ends what lasts until the end of an attack, but nothing that waits for another one. */
  endWithAttack({ uid, life }: OrderedAttack['attacker']): void {
    this.expire(
      ({ until, attacker }) =>
        until === 'battle' && (!attacker || (attacker.uid === uid && attacker.life === life)),
    );
  }
  setBattle(battle: Battle | null): void {
    this.s.battle = battle;
    this.touch();
  }

  /**
   * Puts a unit on a circle, retiring or riding over whatever is there. Pass `later` to announce the
   * placement yourself, once every unit that is placed at the same time is there.
   */
  place(
    uid: number,
    side: Side,
    circle: Circle,
    how: Placement,
    options: {
      rest?: boolean;
      by?: Cause | null;
      onto?: number[];
      muted?: boolean;
      mutedFor?: Side;
      later?: GameEvent[];
      /** The unit that has already made room for this one. */
      previous?: number;
      /** It is put on top of the unit that is there. */
      onTop?: boolean;
      /** Its call cost was paid, for which it has come here from this zone (17.16.6). */
      paidFrom?: Zone;
      together?: number[];
    } = {},
  ): void {
    const { rest = false, by = null, onto = [], later, onTop = false, paidFrom } = options;
    const card = this.card(uid);
    const from = this.spot(uid);
    const resident = this.unitAt(side, circle);
    const riding = circle === 'V' && resident !== null;
    const successors = new Map<number, Successor>(resident === null ? [] : [[resident, { uid, by, onTop }]]);
    const previous = options.previous ?? resident;
    const was = riding ? this.values(resident) : null;
    const rear = resident === null || riding || onto.includes(resident) ? null : resident;
    const factor = rear !== null && this.growsFrom(uid, rear) ? rear : null;
    const isReplaced = rear !== null && factor === null;
    const leaving = isReplaced ? this.makeWay(successors) : this.hold(() => this.sweep(side, circle));
    this.lift(uid);
    this.forget(uid);
    if (factor !== null) {
      // It stays the same card, and what applies to it waits until it is a unit again (17.15.6.2.1).
      this.leaveBattle(factor);
      this.lift(factor);
      const gauge: Gauge = { name: GROWTH_FACTOR, of: uid };
      Object.assign(this.card(factor), { zone: 'gauge', circle: null, gauge });
      this.s.players[side].gauge.push(factor);
    }
    const stack: number[] = [];
    for (const u of onto) {
      const below = this.card(u);
      stack.push(u, ...below.under);
      this.leaveBattle(u);
      this.lift(u);
      this.forget(u);
      Object.assign(below, { zone: 'under', circle: null, under: [], marks: {}, life: below.life + 1 });
    }
    if (riding) {
      // The new vanguard takes over in one step, so no ability ever sees an empty vanguard circle.
      this.leaveBattle(resident);
      this.lift(resident);
      Object.assign(this.card(resident), { zone: 'play', circle: null });
      this.s.players[side].play.push(resident);
    }
    Object.assign(card, {
      zone: 'circle',
      side,
      circle,
      rest,
      up: true,
      under: stack,
      marks: {},
      life: card.life + 1,
    });
    this.s.players[side].circles[circle] = uid;
    this.touch();
    this.beat({ t: 'move', why: how, cards: [{ uid, from, to: { zone: 'circle', side, circle } }] });
    const placed: GameEvent = {
      type: 'placed',
      uid,
      side,
      circle,
      from: paidFrom ?? from.zone,
      how,
      by,
      ...(previous !== null && { previous }),
      ...(was?.states.length && { previousStates: was.states }),
      ...(options.together && { together: options.together }),
      ...(options.muted && { muted: true as const }),
      ...(paidFrom && { paid: true as const }),
      ...(options.mutedFor !== undefined && { mutedFor: options.mutedFor }),
    };
    if (was) {
      this.passPersonas(resident!, uid);
      const spot: Spot = { zone: 'circle', side, circle };
      const left = this.hold(() =>
        // With a G unit goes its heart, and only that into the soul (6.5.3).
        this.move([resident!, ...this.s.players[side].heart, ...besideVanguard(this, side, 'mate')], 'soul', {
          side,
          by,
          why: 'rideOver',
          from: spot,
          was,
          successors,
        }),
      );
      changeHands(this, side);
      this.release([...left, { type: 'rodeUpon', uid: resident!, side, by: uid }, placed]);
    } else if (later) later.push(placed);
    else this.release([placed, ...leaving]);
  }

  /** Places a G unit on the vanguard, which becomes its heart (6.5.1). Its abilities still see that happen. */
  stride(uid: number): void {
    const { side } = this.card(uid);
    const player = this.s.players[side];
    const heart = this.vanguard(side);
    const card = { ...this.card(heart) };
    const from = this.spot(uid);
    this.parting.set(heart, { card, values: this.values(heart) });
    this.leaveBattle(heart);
    this.lift(heart);
    Object.assign(this.card(heart), { zone: 'heart', circle: null });
    player.heart.push(heart);
    this.lift(uid);
    const to: Spot = { zone: 'circle', side, circle: 'V' };
    Object.assign(this.card(uid), { ...to, rest: card.rest, up: true });
    player.circles.V = uid;
    this.passPersonas(heart, uid);
    this.touch();
    this.beat({ t: 'move', why: 'stride', cards: [{ uid, from, to }] });
    this.emit({
      type: 'placed',
      uid,
      side,
      circle: 'V',
      from: 'gzone',
      how: 'stride',
      by: null,
      previous: heart,
    });
    this.parting.clear();
  }

  /**
   * Moves an attached unit to a rear-guard circle. It is not placed there, and stays the same card. Whatever was there
   * retires.
   */
  detach(uid: number, circle: RearCircle, options: { rest: boolean }): void {
    const { side } = this.card(uid);
    const from = this.spot(uid);
    const resident = this.unitAt(side, circle);
    if (resident !== null) this.retire([resident], null);
    this.sweep(side, circle);
    this.lift(uid);
    const to: Spot = { zone: 'circle', side, circle };
    Object.assign(this.card(uid), { ...to, rest: options.rest });
    this.s.players[side].circles[circle] = uid;
    this.touch();
    this.beat({ t: 'move', why: null, cards: [{ uid, from, to }] });
  }
  /** Turns rear-guards face down: they are locked cards from now on, and no longer the same cards (7.30.1). */
  lock(uids: number[], by: Cause | null): number[] {
    const rears = uids.filter((u) => {
      const { zone, circle, locked } = this.card(u);
      return zone === 'circle' && circle !== 'V' && !locked;
    });
    const locked = this.turnLock(rears, 'seen', by);
    // A token does not stay there as a locked card (15.4.3.3).
    this.move(
      locked.filter((u) => this.def(u).token),
      'removed',
    );
    return locked;
  }
  /** Turns locked cards face up again. They stand, but nothing is placed by this (7.31). */
  unlock(uids: number[], by: Cause | null): number[] {
    const stays = (side: Side): boolean => this.s.phase === 'end' && this.rules(side).staysLocked;
    return this.turnLock(
      uids.filter((u) => this.card(u).locked && !stays(this.card(u).side)),
      undefined,
      by,
    );
  }
  /** "Put it on an open (RC) as a locked card": only its owner knows what it is, if it was hidden before. */
  placeLocked(uid: number, circle: RearCircle): void {
    this.lay(uid, this.card(uid).owner, circle, { up: false, locked: 'unseen' });
  }
  /** Puts a card on a circle where it is no unit, so that nothing is placed. */
  lay(
    uid: number,
    side: Side,
    circle: RearCircle,
    as: Pick<CardState, 'up' | 'locked'> = { up: true },
  ): void {
    const card = this.card(uid);
    const from = this.spot(uid);
    this.lift(uid);
    this.forget(uid);
    const to: Spot = { zone: 'circle', side, circle };
    Object.assign(card, { ...to, ...as, rest: false, marks: {}, life: card.life + 1 });
    this.s.players[side].circles[circle] = uid;
    this.touch();
    this.beat({ t: 'move', why: null, cards: [{ uid, from, to }] });
  }
  /** Music makes way as soon as an effect puts a unit on its circle (17.4.4). */
  private sweep(side: Side, ...circles: Circle[]): void {
    if (musicOn(this, side, circles).length) midway(this, () => clearMusic(this, side, circles));
  }
  private turnLock(uids: number[], locked: CardState['locked'], by: Cause | null): number[] {
    if (!uids.length) return [];
    for (const uid of uids) {
      const card = this.card(uid);
      if (locked) {
        this.parting.set(uid, { card: { ...card }, values: this.values(uid) });
        this.leaveBattle(uid);
        card.locked = locked;
      } else delete card.locked;
      this.forget(uid);
      Object.assign(card, { up: !locked, rest: false, marks: {}, life: card.life + 1 });
    }
    this.touch();
    this.beat({ t: 'lock', uids, locked: !!locked });
    for (const uid of uids) {
      const { side, circle } = this.card(uid);
      this.emit({ type: locked ? 'locked' : 'unlocked', uid, side, circle: circle!, by });
    }
    this.parting.clear();
    return uids;
  }

  /**
   * Moves units between circles without them becoming new objects; swaps if both are occupied. Whoever enters or
   * leaves the vanguard circle arrives standing (4.9.2.3.1, 4.9.2.5.1).
   */
  swap(side: Side, a: Circle, b: Circle): void {
    this.sweep(side, a, b);
    const { circles } = this.s.players[side];
    const [x, y] = [circles[a], circles[b]];
    const cards: { uid: number; from: Spot; to: Spot }[] = [];
    for (const [uid, to] of [
      [x, b],
      [y, a],
    ] as const) {
      if (uid === null) continue;
      cards.push({ uid, from: this.spot(uid), to: { zone: 'circle', side, circle: to } });
      this.leaveBattle(uid);
      this.card(uid).circle = to;
      if (a === 'V' || b === 'V') this.card(uid).rest = false;
    }
    circles[a] = y;
    circles[b] = x;
    if (a === 'V') this.passPersonas(x!, y!);
    if (b === 'V') this.passPersonas(y!, x!);
    this.touch();
    if (a !== 'V' && b !== 'V')
      for (const { uid } of cards) this.emit({ type: 'custom', name: 'moved', uid, side });
    this.beat({ t: 'move', why: 'shift', cards });
  }

  /** Slides cards beneath a unit as its originalDress. */
  putUnder(uids: number[], unit: number, by: Cause | null): void {
    this.move(uids, 'play', { by });
    for (const uid of uids) {
      this.lift(uid);
      this.card(uid).zone = 'under';
    }
    const card = this.card(unit);
    card.under = [...card.under, ...uids];
    this.touch();
  }

  /** The unit of its column that moves to the guardian circle whenever this one does. */
  companionOf(uid: number): number | undefined {
    if (!this.has(uid, 'guardsTogether')) return undefined;
    return this.sameColumn(uid).find(
      (u) => this.has(u, 'guardsTogether') && !this.has(u, 'cannotMoveToGuard'),
    );
  }
  /** Units that may move to the guardian circle at the same time as this one. */
  companyOf(uid: number): number[] {
    return this.values(uid).company.filter((u) => !this.has(u, 'cannotMoveToGuard'));
  }

  /**
   * Puts cards on the guardian circle at the same moment. The map says which attacked unit each of them guards. Those
   * that only come along with one that intercepts do not intercept themselves.
   */
  guard(
    chosen: Map<number, number | undefined>,
    how: 'guard' | 'intercept' | 'effect',
    by: Cause | null,
    along: number[] = [],
  ): void {
    const battle = this.s.battle!;
    const guarded = new Map(chosen);
    for (const [uid, unit] of chosen) {
      const companion = this.companionOf(uid);
      if (companion !== undefined && !guarded.has(companion)) guarded.set(companion, unit);
    }
    const cards = [...guarded.keys()];
    const from = cards.map((uid) => this.card(uid).zone);
    const circles = cards.map((uid) => this.card(uid).circle);
    this.move(cards, 'gc', { by, why: how === 'intercept' ? 'intercept' : 'guard' });
    battle.guards += cards.length;
    for (const [uid, unit] of guarded) if (unit !== undefined) battle.guarding[uid] = unit;
    for (const [i, uid] of cards.entries()) {
      const { side } = this.card(uid);
      const way = chosen.has(uid) && !along.includes(uid) ? how : 'effect';
      this.emit({
        type: 'guarded',
        uid,
        side,
        from: from[i]!,
        circle: circles[i]!,
        how: way,
        together: cards,
        ...(way === 'intercept' && this.rules(side).quietIntercepts && { muted: true as const }),
      });
    }
  }

  /**
   * Puts units from rear-guard or guardian circles into the drop zone. Some cannot be retired by effects, but a payment
   * is not an effect (11.1.1.1.1). Returns those that are gone.
   */
  retire(uids: number[], by: Cause | null, successors?: Map<number, Successor>): number[] {
    const isHere = (u: number): boolean => {
      const { zone, circle } = this.card(u);
      return zone === 'gc' || (zone === 'circle' && circle !== 'V');
    };
    const leaving = uids.filter((u) => {
      if (!isHere(u)) return false;
      const isOwn = by?.side === this.card(u).side;
      return !by || by.cost || !this.has(u, isOwn ? 'cannotBeRetiredByYou' : 'cannotBeRetired');
    });
    if (!leaving.length) return [];
    this.move(leaving, 'drop', { by, why: 'retire', ...(successors && { successors }) });
    return leaving.filter((u) => !isHere(u));
  }

  discard(uids: number[], by: Cause | null, forRide = false): void {
    if (uids.length) this.move(uids, 'drop', { by, why: 'discard', forRide });
  }

  /** Puts cards into the drop zone, wherever they are. A unit that cannot be retired stays (7.18.2). */
  drop(uids: number[], by: Cause | null): void {
    const zoneOf = (u: number): Zone => this.card(u).zone;
    const units = uids.filter((u) => zoneOf(u) === 'circle' || zoneOf(u) === 'gc');
    const held = uids.filter((u) => zoneOf(u) === 'hand');
    const others = uids.filter((u) => !units.includes(u) && !held.includes(u));
    this.retire(units, by);
    this.discard(held, by);
    if (others.length) this.move(others, 'drop', { by });
  }

  draw(side: Side, amount: number, by: Cause | null = null): number[] {
    const cards = this.s.players[side].deck.slice(0, Math.max(0, amount));
    if (!cards.length) return [];
    this.move(cards, 'hand', { by, why: 'draw' });
    return cards;
  }

  /**
   * Shuffles a deck, or some of its cards, by dealing the printed cards out again among the same positions. No uid
   * therefore says anything about what a card is or where it was, even to someone reading the network traffic.
   */
  shuffle(side: Side, cards: number[] = this.s.players[side].deck): void {
    for (let i = cards.length - 1; i > 0; i--) {
      const a = this.card(cards[i]!);
      const b = this.card(cards[nextInt(this.s.rng, i + 1)]!);
      [a.def, b.def] = [b.def, a.def];
    }
    this.s.players[side].openTop = null;
    this.reindex();
    this.beat({ t: 'shuffle', side });
  }

  /** Puts particular cards on top of a deck, first one topmost. For tests and tutorials. */
  stackDeck(side: Side, defs: string[]): void {
    const { deck } = this.s.players[side];
    defs.forEach((def, i) => {
      const found = deck.findIndex((u, j) => j >= i && this.card(u).def === def);
      if (found < 0) return;
      const [a, b] = [this.card(deck[i]!), this.card(deck[found]!)];
      [a.def, b.def] = [b.def, a.def];
    });
    this.reindex();
  }

  /** Replaces printed cards: with what has become of them, or with a guess for a computer that may not know them. */
  deal(uids: number[], defs: string[]): void {
    uids.forEach((uid, i) => {
      this.card(uid).def = defs[i]!;
    });
    this.reindex();
  }

  setRest(uids: number[], rest: boolean, by: Cause | null = null): number[] {
    // Cards in the order zone can be rested too, to pay for their own abilities.
    const changed = [...new Set(uids.flatMap((u) => legionOf(this, u)))].filter(
      (u) =>
        (['circle', 'order'].includes(this.card(u).zone) || this.card(u).beside === 'mate') &&
        this.card(u).rest !== rest &&
        (rest || this.mayStand(u, by)),
    );
    if (!changed.length) return [];
    for (const u of changed) this.card(u).rest = rest;
    this.touch();
    this.beat({ t: 'pose', uids: changed, rest });
    if (rest)
      for (const uid of changed.filter((u) => this.card(u).zone === 'order'))
        this.emit({ type: 'custom', name: 'rested', uid, side: this.card(uid).side });
    if (!rest && by)
      for (const uid of changed) this.emit({ type: 'stood', uid, side: this.card(uid).side, by });
    return changed;
  }
  /** Leaves the top card of a deck lying face up there. */
  leaveOpen(uid: number): void {
    this.s.players[this.card(uid).side].openTop = uid;
  }
  /** Turns cards face up or down where they lie. */
  turnFace(uids: number[], up: boolean): void {
    for (const uid of uids) this.card(uid).up = up;
    this.touch();
    if (uids.length) this.beat({ t: 'flip', side: this.card(uids[0]!).side, uids, up });
  }

  addEnergy(side: Side, delta: number): void {
    const player = this.s.players[side];
    const { maxEnergy, moreEnergy } = this.rules(side);
    // What there is already stays, even if a card that allowed more of it is gone.
    const most = Math.max(maxEnergy + moreEnergy, player.energy);
    const next = Math.min(most, Math.max(0, player.energy + delta));
    const change = next - player.energy;
    if (!change) return;
    player.energy = next;
    this.touch();
    this.beat({ t: 'energy', side, delta: change });
  }
  /** Creates a token on nobody's circle; the caller places it. */
  createToken(def: string, owner: Side): number {
    const uid = addCard(this.s, def, owner, 'play');
    this.s.players[owner].play.push(uid);
    return uid;
  }

  // ── Battle arithmetic ────────────────────────────────────────────────────────────────────────

  /** The attacker's power with its boosters and its Link Attack; nothing once it has left. */
  attackPower(): number {
    const { battle } = this.s;
    if (!battle || battle.attackerLeft) return 0;
    // A legion attacks together (10.4.1.12.1).
    const mate = this.card(battle.attacker).circle === 'V' ? mateOf(this, battle.side) : null;
    const both = this.power(battle.attacker) + (mate === null ? 0 : this.power(mate));
    const linked = this.unitsOf(battle.side).filter(
      (u) => u !== battle.attacker && this.values(u).states.includes(LINK_ATTACK),
    );
    return [...battle.boosters, ...linked].reduce((sum, u) => sum + this.power(u), both);
  }
  defencePower(target: number): number {
    const { battle } = this.s;
    let total = this.power(target);
    if (!battle || this.has(target, 'powerIsSet')) return total;
    for (const g of this.s.players[other(battle.side)].gc)
      if ((battle.guarding[g] ?? battle.targets[0]) === target) total += this.shield(g);
    return total;
  }
  /** The standing units of which one could boost this one: whoever is behind it, and then those from other columns. */
  boostersFor(uid: number): number[] {
    if (this.has(uid, 'cannotBeBoosted')) return [];
    const { side, circle } = this.card(uid);
    const back = circle && behind(circle);
    const own = back ? this.unitAt(side, back) : null;
    const others = this.rearsOf(side).filter(
      (u) => u !== uid && this.has(u, 'boostsOtherColumns') && !this.sameColumn(uid).includes(u),
    );
    return [own ?? [], others]
      .flat()
      .filter((u) => !this.card(u).rest && this.has(u, 'boost') && !this.has(u, 'cannotBoost'));
  }
  /** The first of them, if there is any. */
  boosterFor(uid: number): number | null {
    return this.boostersFor(uid)[0] ?? null;
  }

  // ── The end ──────────────────────────────────────────────────────────────────────────────────

  finish(winner: Side, reason: LossReason): void {
    if (this.over) return;
    this.s.winner = winner;
    this.s.reason = reason;
    this.s.phase = 'over';
    this.s.battle = null;
    this.s.pending = [];
    this.beat({ t: 'over', winner, reason });
  }
}

/** Where a token can be, apart from a circle. Anywhere else it ceases to exist. */
const TOKEN_ZONES: Record<CardKind, ListZone[]> = {
  unit: ['gc', 'play', 'gauge'],
  order: ['hand', 'play', 'order'],
  crest: ['crest'],
  marker: ['order'],
  gauge: ['gauge'],
};
const vanishes = ({ token, kind }: CardDef, to: ListZone): boolean =>
  token === true && !TOKEN_ZONES[kind].includes(to);
