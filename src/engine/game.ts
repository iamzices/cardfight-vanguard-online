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
  type Board,
  baseValues,
  type Cont,
  computeBoard,
  emptyBoard,
  type Reroute,
  type Successor,
  type Values,
} from './board.ts';
import { Ctx } from './ctx.ts';
import { type Filter, matchesFilter } from './filter.ts';
import { nextInt } from './rng.ts';
import {
  type AbilityRef,
  addCard,
  type Battle,
  type Beside,
  type CardState,
  type Cause,
  type Counter,
  circleOf,
  type Delayed,
  type EventOf,
  type EventType,
  type Flag,
  type GameEvent,
  type GameState,
  type Gauge,
  type LossReason,
  type Modifier,
  type Past,
  type Placement,
  type SideRules,
} from './state.ts';
import {
  behind,
  type CardDef,
  type CardKind,
  CIRCLES,
  type Circle,
  columnOf,
  isDeity,
  isFront,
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
  conts: { uid: number; ability: ContAbility }[];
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
  unitAt(side: Side, circle: Circle): number | null {
    return this.isLocked(side, circle) ? null : this.s.players[side].circles[circle];
  }
  unitsOf(side: Side): number[] {
    const { circles } = this.s.players[side];
    const out: number[] = [];
    for (const c of CIRCLES) if (circles[c] !== null && !this.isLocked(side, c)) out.push(circles[c]!);
    return out;
  }
  /** Every unit of a side: also those beside the vanguard, for what is so for all of them (6.4, 6.9). */
  allUnitsOf(side: Side): number[] {
    return [...this.unitsOf(side), ...unitsBeside(this, side)];
  }
  rearsOf(side: Side): number[] {
    const { circles } = this.s.players[side];
    const out: number[] = [];
    for (const c of REAR_CIRCLES) if (circles[c] !== null && !this.isLocked(side, c)) out.push(circles[c]!);
    return out;
  }
  /** Whether a locked card is on a circle. It is no unit, and nothing can be called or moved there (6.2.3.1.1). */
  isLocked(side: Side, circle: Circle): boolean {
    const uid = this.s.players[side].circles[circle];
    return uid !== null && this.card(uid).locked !== undefined;
  }
  /** Whether a unit can be called or moved to a circle, whoever is there now. */
  mayStandOn(uid: number, side: Side, circle: RearCircle): boolean {
    const { astralPlanes } = this.rules(side);
    if (isDeity(this.def(uid)) !== astralPlanes.includes(circle)) return false;
    return !this.isLocked(side, circle) && (this.values(uid).onlyOn?.includes(circle) ?? true);
  }
  /** The circles that a card can be called to from its owner's hand. */
  callableTo(uid: number): RearCircle[] {
    if (this.has(uid, 'noNormalCall') || this.has(uid, 'cannotBeCalledToRear')) return [];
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
  /** The circle a unit is on. One that has left the field this turn keeps the one that it was on last (11.13.1). */
  lastCircle(uid: number): Circle | null {
    const { circle } = this.parting.get(uid)?.card ?? this.card(uid);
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
    const first = emptyBoard();
    this.computing = first;
    this.fill(first);
    if (first.active > 1) {
      // An ability may depend on one that comes after it (11.11.3), so all are applied once more, this time reading
      // finished values. A chain of three in the wrong order would need another round; the card pool has none.
      const second = emptyBoard();
      this.fill(second);
      this.computing = null;
      this.current = second;
      return second;
    }
    this.computing = null;
    this.current = first;
    return first;
  }
  private fill(board: Board): void {
    // Persona ride strengthens the front row for the whole turn, including units called later (7.15.1.4.2).
    for (const side of [0, 1] as const)
      for (const ride of this.past('personaRode', (e) => e.side === side))
        for (const uid of this.allUnitsOf(side))
          if (ride.forAll || isFront(circleOf(this.card(uid))!))
            this.valuesIn(board, uid).power += ride.power;
    computeBoard(this, board);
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
  /** What a card in hand would be worth on the guardian circle right now. */
  shieldIfGuarding(uid: number): number {
    return this.pretendIn(uid, 'gc', () => this.shield(uid));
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
      for (const ability of conts) index.conts.push({ uid, ability });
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

  /** Continuous abilities that are active right now, or that a player has. */
  continuous(): { uid: number; ability: ContAbility; player?: Side }[] {
    const { cards, mods } = this.s;
    const active: { uid: number; ability: ContAbility; player?: Side }[] = this.printed().conts.filter(
      ({ uid, ability }) => {
        const card = cards[uid]!;
        return card.owner === card.side && isActiveIn(card, ability.where);
      },
    );
    for (const mod of mods)
      for (const ref of mod.grant ?? []) {
        const ability = this.ability(ref);
        if (ability?.kind !== 'cont') continue;
        if (mod.side !== undefined) active.push({ uid: mod.source ?? 0, ability, player: mod.side });
        for (const uid of mod.on) if (isActiveIn(cards[uid]!, ability.where)) active.push({ uid, ability });
      }
    for (const { circles } of this.s.players)
      for (const ref of circles.V === null ? [] : this.attachedTo(circles.V)) {
        const ability = this.ability(ref);
        if (ability?.kind === 'cont' && isActiveIn(cards[circles.V!]!, ability.where))
          active.push({ uid: circles.V!, ability });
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
    // Any value may depend on what has happened this turn.
    this.touch();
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
    const replaced = event.type === 'battleEnded' && !this.tookPart(event.uid);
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
    const { cards } = this.s;
    if (event.type === 'guarded' && event.muted) return false;
    // An attack is that of both vanguards of a legion. The other events are about a single card.
    const attack = event.type === 'attacked' || event.type === 'hit' || event.type === 'battleEnded';
    const subjects = attack ? legionOf(this, event.uid) : [event.uid];
    if (event.uid > 0 && !replaced && !(event.type === 'placed' && event.muted))
      for (const uid of subjects) {
        const { def, owner, side } = cards[uid]!;
        // The abilities of an imprisoned card are not active (17.5.2.1).
        if (owner !== side) continue;
        for (const a of digest(this.db.script(def)).own[event.type] ?? [])
          consider(uid, { def, key: a.key }, a);
      }
    for (const uid of this.printed().watch[event.type] ?? []) {
      const card = cards[uid]!;
      if (
        !this.parting.has(uid) &&
        (card.zone === 'deck' || card.zone === 'removed' || card.owner !== card.side)
      )
        continue;
      for (const a of digest(this.db.script(card.def)).watch[event.type] ?? [])
        consider(uid, { def: card.def, key: a.key }, a);
    }
    const holding = (uid: number, granted: AbilityRef[]): void => {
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

  modify(effect: Omit<Modifier, 'id' | 'until' | 'by' | 'since'>, until: Until, by: Side): void {
    // "Until end of that battle" means nothing without a battle (11.3.1.2.1).
    if (until === 'battle' && !this.s.battle) return;
    this.s.mods = [...this.s.mods, { ...effect, id: ++this.s.serial, until, by, since: this.s.turn }];
    this.touch();
    if (effect.give && effect.on.length) this.beat({ t: 'boon', uids: effect.on, stats: effect.give });
    if (effect.flags?.includes('cannotBeHit') && effect.on.length) this.beat({ t: 'safe', uids: effect.on });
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
    const { marks } = this.card(uid);
    if (value) marks[name] = value;
    else delete marks[name];
    this.touch();
  }

  // ── Moving cards ─────────────────────────────────────────────────────────────────────────────

  spot(uid: number): Spot {
    const { zone, side, circle } = this.card(uid);
    return { zone, side, circle };
  }
  beat(beat: Beat): void {
    for (const listener of this.listeners) listener(beat);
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
  /** The gauges of a card. */
  gaugesOf(uid: number): number[] {
    return this.s.players[this.card(uid).side].gauge.filter((u) => this.card(u).gauge?.of === uid);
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
      /** What the cards are beside the vanguard. */
      beside?: Beside;
      /** What a vanguard was on its circle, which it has just left. */
      was?: Values;
      /** They are [Soul-Charge]d. */
      charged?: boolean;
    } = {},
  ): void {
    const { at = 'top', up = true, by = null, why = null } = options;
    // The opponent's card effects leave such a unit where it is.
    if (by && !by.cost)
      uids = uids.filter(
        (u) => this.card(u).side === by.side || this.card(u).zone !== 'circle' || !this.has(u, 'immovable'),
      );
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
      // A G unit goes nowhere but back to its zone (4.4.2).
      const target = stride ? 'gzone' : wanted === 'deck' && card.home === 'ride' ? 'ride' : wanted;
      const vanished = vanishes(this.def(uid), target);
      const zone: ListZone = vanished ? 'removed' : target;
      const side = vanished ? card.owner : (options.side ?? card.owner);
      const stack = card.under;
      const gauge = zone === 'gauge' ? options.gauge : undefined;
      const kind = gauge?.name ?? card.gauge?.name;
      const kept = staysOnField ? [] : this.gaugesOf(uid);
      // From the field to the drop zone is retiring, and from hand to it discarding, whatever a text calls it.
      const isRetired = target === 'drop' && onField;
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
        ...(zone === 'beside' && { beside: options.beside }),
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
        ...(why === 'draw' && { drawn: true as const }),
        ...(zone === 'deck' && at === 'bottom' && { bottom: true as const }),
        ...(outerRetired && { outerRetired: true as const }),
      });
      if (from.circle === 'V' && this.s.players[from.side].circles.V === null)
        for (const heart of this.s.players[from.side].heart.slice()) {
          // It is the vanguard again, in the position that the G unit was in (6.5.4.1).
          const circle: Spot = { ...from };
          moved.push({ uid: heart, from: this.spot(heart), to: circle });
          this.lift(heart);
          Object.assign(this.card(heart), { ...circle, rest });
          this.s.players[from.side].circles.V = heart;
        }
      if (staysOnField) return;
      for (const u of stack) relocate(u, change?.under?.(u) ?? wanted, up, isRetired);
      for (const u of kept) relocate(u, 'drop', true);
    };
    for (const uid of at === 'top' && to === 'deck' ? uids.toReversed() : uids) relocate(uid, to, up);
    this.touch();
    if (moved.length) this.beat({ t: 'move', why, cards: moved });
    for (const [uid, left] of leaving) this.parting.set(uid, left);
    const together = moved.map((m) => m.uid);
    for (const e of events) this.emit({ type: 'moved', ...e, by, together });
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
    Object.assign(this.s.battle!, {
      attackerLeft: true,
      targets: [],
      boosters: [],
    } satisfies Partial<Battle>);
    this.expire((m) => m.until === 'battle');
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
      later?: GameEvent[];
      /** The unit that has already made room for this one. */
      previous?: number;
    } = {},
  ): void {
    const { rest = false, by = null, onto = [], later } = options;
    const card = this.card(uid);
    const from = this.spot(uid);
    const resident = this.unitAt(side, circle);
    const riding = circle === 'V' && resident !== null;
    const successors = new Map<number, Successor>(resident === null ? [] : [[resident, { uid, by }]]);
    const previous = options.previous ?? resident;
    const was = riding ? this.values(resident) : null;
    const leaving =
      resident !== null && !riding && !onto.includes(resident)
        ? this.hold(() => this.retire([resident], null, successors))
        : [];
    this.lift(uid);
    this.forget(uid);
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
      from: from.zone,
      how,
      by,
      ...(previous !== null && { previous }),
      ...(was?.states.length && { previousStates: was.states }),
      ...(options.muted && { muted: true as const }),
    };
    if (was) {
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
    return this.turnLock(rears, 'seen', by);
  }
  /** Turns locked cards face up again. They stand, but nothing is placed by this (7.31). */
  unlock(uids: number[], by: Cause | null): number[] {
    return this.turnLock(
      uids.filter((u) => this.card(u).locked),
      undefined,
      by,
    );
  }
  /** "Put it on an open (RC) as a locked card": only its owner knows what it is, if it was hidden before. */
  placeLocked(uid: number, circle: RearCircle): void {
    const card = this.card(uid);
    const from = this.spot(uid);
    this.lift(uid);
    this.forget(uid);
    const to: Spot = { zone: 'circle', side: card.owner, circle };
    Object.assign(card, { ...to, up: false, locked: 'unseen', rest: false, marks: {}, life: card.life + 1 });
    this.s.players[card.owner].circles[circle] = uid;
    this.touch();
    this.beat({ t: 'move', why: null, cards: [{ uid, from, to }] });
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
    this.card(unit).under.push(...uids);
    this.touch();
  }

  /** Puts cards on the guardian circle at the same moment. The map says which attacked unit each of them guards. */
  guard(
    guarded: Map<number, number | undefined>,
    how: 'guard' | 'intercept' | 'effect',
    by: Cause | null,
  ): void {
    const battle = this.s.battle!;
    const cards = [...guarded.keys()];
    const from = cards.map((uid) => this.card(uid).zone);
    const circles = cards.map((uid) => this.card(uid).circle);
    this.move(cards, 'gc', { by, why: how === 'intercept' ? 'intercept' : 'guard' });
    battle.guards += cards.length;
    for (const [uid, unit] of guarded) if (unit !== undefined) battle.guarding[uid] = unit;
    for (const [i, uid] of cards.entries())
      this.emit({
        type: 'guarded',
        uid,
        side: this.card(uid).side,
        from: from[i]!,
        circle: circles[i]!,
        how,
        together: cards,
        ...(how === 'intercept' &&
          this.rules(this.card(uid).side).quietIntercepts && { muted: true as const }),
      });
  }

  /**
   * Puts units from rear-guard or guardian circles into the drop zone. Some cannot be retired by effects, but a payment
   * is not an effect (11.1.1.1.1).
   */
  retire(uids: number[], by: Cause | null, successors?: Map<number, Successor>): number[] {
    const leaving = uids.filter((u) => {
      const { zone, circle, side } = this.card(u);
      if (zone !== 'gc' && !(zone === 'circle' && circle !== 'V')) return false;
      return !by || by.cost || !this.has(u, by.side === side ? 'cannotBeRetiredByYou' : 'cannotBeRetired');
    });
    if (!leaving.length) return [];
    this.move(leaving, 'drop', { by, why: 'retire', ...(successors && { successors }) });
    return leaving;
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

  /** Replaces printed cards with a guess, for a computer that may not know them. */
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
        !(by && !rest && this.has(u, 'notStoodByCards')),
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

  /** The attacker's power with its boosters; nothing once it has left. */
  attackPower(): number {
    const { battle } = this.s;
    if (!battle || battle.attackerLeft) return 0;
    // A legion attacks together (10.4.1.12.1).
    const mate = this.card(battle.attacker).circle === 'V' ? mateOf(this, battle.side) : null;
    const both = this.power(battle.attacker) + (mate === null ? 0 : this.power(mate));
    return battle.boosters.reduce((sum, u) => sum + this.power(u), both);
  }
  defencePower(target: number): number {
    const { battle } = this.s;
    let total = this.power(target);
    if (!battle || this.has(target, 'powerIsSet')) return total;
    for (const g of this.s.players[other(battle.side)].gc)
      if ((battle.guarding[g] ?? battle.targets[0]) === target) total += this.shield(g);
    return total;
  }
  /** The standing unit that could boost a unit in front of it. */
  boosterFor(uid: number): number | null {
    if (this.has(uid, 'cannotBeBoosted')) return null;
    const { side, circle } = this.card(uid);
    const back = circle && behind(circle);
    const unit = back ? this.unitAt(side, back) : null;
    return unit !== null && !this.card(unit).rest && this.has(unit, 'boost') && !this.has(unit, 'cannotBoost')
      ? unit
      : null;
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
};
const vanishes = ({ token, kind }: CardDef, to: ListZone): boolean =>
  token === true && !TOKEN_ZONES[kind].includes(to);
