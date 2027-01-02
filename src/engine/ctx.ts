/** What the effect of a card can do: ask its players, move cards, change numbers. */
import type { Cost } from './abilities.ts';
import { changeCards } from './become.ts';
import { arm, attach, dLegion } from './beside.ts';
import type { Successor, Values } from './board.ts';
import { type CallCost, callCostOf, canPayFor, payCallCost } from './callCost.ts';
import { applyTrigger, checkDamage, giveByTrigger, heal } from './checks.ts';
import type { Filter } from './filter.ts';
import type { Game } from './game.ts';
import { chooseCompany, chooseGuarded } from './guarding.ts';
import { clearMusic } from './music.ts';
import { canPlayOrder, playOrder } from './orders.ts';
import { agreeToUse, costLabel, payAll, payable, pricesOf } from './paying.ts';
import { type Distinct, Query } from './query.ts';
import { agree, ask, type DecisionOf, type Flow, type Intent, type Source, type Verb } from './questions.ts';
import { personaRide, rideCard } from './rides.ts';
import { nextInt } from './rng.ts';
import {
  type AbilityRef,
  BUDDY_GAUGE,
  BUDDY_SOUL,
  type CardState,
  type Cause,
  type Counter,
  type Discount,
  type EventOf,
  type EventType,
  type Flag,
  type GameEvent,
  type OrderedAttack,
  type RuleChange,
  type Saving,
  type Stats,
} from './state.ts';
import { printedAbilities } from './text.ts';
import {
  type Circle,
  canGuard,
  isFront,
  other,
  type Phase,
  REAR_CIRCLES,
  type RearCircle,
  type Side,
  type Until,
  type Zone,
} from './types.ts';
import { leastValuable } from './worth.ts';

export interface ChooseOptions {
  /** Exactly this many, or as many as there are. Defaults to 1. */
  n?: number;
  /** "up to N": may choose fewer, including none. */
  upTo?: boolean;
  /** "any number of". */
  any?: boolean;
  /** What will happen to the chosen cards. Drives the interface's hints and the computer's choices. */
  intent: Intent;
  /** The same in one word, for the button, where the intent does not say enough. */
  verb?: Verb;
  /** "… for each": the effect grows with every card chosen. */
  each?: true;
  /** The question, or how to put it about "a card" or "up to 2 cards". */
  prompt?: string | ((cards: string) => string);
  distinct?: Distinct;
  /**
   * Whether two cards suit each other, where the text says more than what each has to be. Two are the most, then, unless
   * there may be up to `n`.
   */
  together?: (a: number, b: number) => boolean;
  /**
   * What a card counts for, and what the chosen ones have to come to: "with the sum of their grades being 3 or
   * greater", "it may be regarded as retiring two rear-guards".
   */
  worth?: { of: (uid: number) => number; need: number; more?: true };
  /** Fewest cards that must be chosen, overriding what `n` and `upTo` imply. */
  min?: number;
  /** Who chooses. Defaults to you. */
  by?: 'me' | 'opp';
  /** More cards to show alongside, such as the others looked at. */
  among?: number[];
  /** A sensible choice to offer up front, where the rules know better than the intent. */
  suggest?: number[];
}

export interface CallOptions {
  to?: 'front' | 'back' | RearCircle[];
  /** Only circles without a unit. */
  open?: boolean;
  /** "… to (RC) in the same column", for several cards. */
  sameColumn?: boolean;
  /** "… to (RC) in different rows". */
  differentRows?: boolean;
  rest?: boolean;
  /** "… that unit's [AUTO] abilities do not activate from that call". */
  quiet?: boolean;
  /** "Your opponent's cards' [AUTO] abilities do not activate from this call", or those of none of your cards. */
  quietFor?: 'me' | 'opp';
  /** Bonus the called units get, with its duration. */
  give?: Stats;
  until?: Until;
  /** "Call this card as a … unit", for an order that can fight. */
  asUnit?: boolean;
  /** For a card that can only be called by its own ability. */
  anyway?: boolean;
  /** What the units have from the moment that they are placed. */
  flags?: Flag[];
  /** "… without paying its [Call Cost]". */
  costless?: boolean;
  /** "… on top of this unit": that unit becomes its Buddy Soul. */
  onTopOf?: number;
}

type Destination = 'hand' | 'call' | 'ride' | 'soul' | 'drop';

interface SearchOptions extends CallOptions {
  filter?: Filter;
  /** "up to N"; defaults to 1. */
  n?: number;
  /** Where the chosen cards go. */
  into: Destination;
  distinct?: Distinct;
  prompt?: string;
  /** These two only where they differ from what the destination suggests. */
  intent?: Intent;
  verb?: Verb;
}

export interface DigOptions extends SearchOptions {
  /** "Look at the top N cards of your deck". */
  look: number;
  /** Where the cards that were not chosen go. */
  others: 'shuffle' | 'bottom' | 'bottomShuffled' | 'drop' | 'soul' | 'top';
}

export type PaidKind = 'discard' | 'soul' | 'retire' | 'rest' | 'bind' | 'toSoul' | 'reveal' | 'other';

/**
 * What a card's ability can do. Methods that may ask a question are generators and must be called with
 * `yield*`; everything else takes effect immediately.
 */
export class Ctx extends Query {
  readonly ref: AbilityRef;
  readonly event: GameEvent | null;
  /** `life` of this card when the ability triggered or was used. */
  readonly life: number;
  /** The player whose ability this is, even while the other one carries it out (3.2.2.5). */
  private readonly master: Side;
  /** Whether it is an ability of that player's vanguard, which may ride another card in the middle of it. */
  private readonly ofVanguard: boolean;
  /** This card or the one its event was about, if it has become something else since then (4.1.8, 6.3.5.1). */
  private lost: number[];
  /** The cards a delayed ability was set up for. */
  readonly targets: number[];
  /** What a card was like before the cost was paid, all of which is paid at once (11.7.1). */
  valuesPaid = (uid: number): Values => this.g.values(uid);
  /** How much less this costs, once that has been settled for two orders together. */
  savings: Partial<Record<Saving, number>> | null = null;
  /** Whether a cost is being paid right now. What is chosen for that is not chosen by the effect. */
  paying = false;
  /** Whether the effect shuffles the deck, if only once it has done everything else. */
  shuffles = false;
  /** Cards used to pay the cost, for effects that refer to them. */
  readonly paid: Record<PaidKind, number[]> = {
    discard: [],
    soul: [],
    retire: [],
    rest: [],
    bind: [],
    toSoul: [],
    reveal: [],
    other: [],
  };
  /** Flows that have been asked for, but not begun. */
  private readonly unstarted = new Set<() => Flow<unknown>>();

  constructor(
    g: Game,
    who: AbilityRef & { uid: number; side: Side; life?: number; eventLife?: number },
    event: GameEvent | null = null,
    targets: number[] = [],
    master: Side = who.side,
    ofVanguard: boolean = g.vanguard(master) === who.uid,
  ) {
    super(g, who.uid, who.side);
    this.master = master;
    this.ofVanguard = ofVanguard;
    this.ref = { def: who.def, key: who.key, ...(who.data && { data: who.data }) };
    this.event = event;
    this.life = who.life ?? g.card(who.uid).life;
    this.lost = [];
    if (g.card(who.uid).life !== this.life) this.lost.push(who.uid);
    if (event && who.eventLife !== undefined && g.card(event.uid).life !== who.eventLife)
      this.lost.push(event.uid);
    this.targets = targets;
  }

  /** The same ability seen from the other side, for "your opponent may [COST]…". */
  asOpponent(): Ctx {
    const { ref, self: uid, opp: side, life, master, ofVanguard } = this;
    return new Ctx(this.g, { ...ref, uid, side, life }, this.event, this.targets, master, ofVanguard);
  }
  /** The event that triggered this ability, when its type is known. */
  on<T extends EventType>(type: T): EventOf<T> {
    if (this.event?.type !== type)
      throw new Error(`${this.ref.def}#${this.ref.key}: expected a ${type} event`);
    return this.event as EventOf<T>;
  }
  /** This card has not changed zones since the ability triggered. */
  get unmoved(): boolean {
    return this.g.card(this.self).life === this.life;
  }
  private isStuck(uid: number): boolean {
    const { zone, side } = this.g.card(uid);
    if (zone === 'soul') return this.g.has(uid, 'staysInSoul');
    if (zone !== 'bind') return false;
    return this.g.has(uid, 'staysBound') || (side !== this.master && this.g.has(uid, 'safeInBind'));
  }
  /** Those of these cards that can leave the place where they are, for costs that take some from there. */
  movable(uids: number[]): number[] {
    return uids.filter((u) => !this.isStuck(u));
  }
  /** The cards an effect acts on, without those that are no longer what the ability spoke of. */
  private within(uids: number | number[]): number[] {
    const cards = Array.isArray(uids) ? uids : [uids];
    return cards.filter(
      (u) =>
        !this.lost.includes(u) &&
        // An ability that belongs to a player has no card, which makes its own number 0.
        (u === 0 || this.g.isOpenTo(u, this.self, this.master)) &&
        !this.isStuck(u),
    );
  }
  /** Values captured when this ability was granted. */
  get data(): Record<string, number> {
    return this.ref.data ?? {};
  }
  /** Whose ability does what is done now, and whether that is for the cost. */
  get cause(): Cause {
    return {
      ...this.ref,
      uid: this.self,
      side: this.master,
      ...(this.ofVanguard && { vanguard: true }),
      ...(this.paying && { cost: true }),
    };
  }
  get source(): Source {
    return { uid: this.self, def: this.ref.def, text: this.g.ability(this.ref)?.text ?? null };
  }
  /** Whether the ability at work is printed as a [Fantôme Skill]. */
  get isFantomeSkill(): boolean {
    return this.isSkill(this.ref, 'Fantôme Skill');
  }
  /** Whether the ability at work is printed on an Impact order of Buddyfight. */
  get isOfImpact(): boolean {
    return this.g.db.def(this.ref.def).tags?.includes('impact') ?? false;
  }

  /** Remembers a flow until it is started, so that a missing `yield*` is caught. */
  private track<T>(flow: (this: Ctx) => Flow<T>): Flow<T> {
    const { unstarted } = this;
    const run = (): Flow<T> => flow.call(this);
    unstarted.add(run);
    return (function* (): Flow<T> {
      unstarted.delete(run);
      return yield* run();
    })();
  }
  /** Notes what may change here while an effect is carried out, for one that is carried out again. */
  remember(): () => void {
    const { lost, paying, savings, valuesPaid } = this;
    const paid = structuredClone(this.paid);
    return () => {
      Object.assign(this, { lost, paying, savings, valuesPaid });
      Object.assign(this.paid, structuredClone(paid));
      this.unstarted.clear();
    };
  }
  /** Called by the engine once the ability has finished. */
  assertFinished(): void {
    if (this.unstarted.size)
      throw new Error(`${this.ref.def}#${this.ref.key}: a choice was created but never awaited; add yield*`);
  }

  // ── Choices ──────────────────────────────────────────────────────────────────────────────────

  /** Choose cards. Returns the chosen ones, or an empty list when there is nothing to choose. */
  choose(from: number[], options: ChooseOptions): Flow<number[]> {
    return this.track(() => this.chooseFlow(from, options));
  }
  private *chooseFlow(from: number[], o: ChooseOptions): Flow<number[]> {
    const side = o.by === 'opp' ? this.opp : this.me;
    const open = [...new Set(from)].filter(
      (u) => !this.isStuck(u) && !(this.g.card(u).side !== this.me && this.g.resists(u)),
    );
    const { pool, apart, limit } = this.combinable(open, o);
    const max = o.any ? limit : Math.min(o.n ?? 1, limit);
    const { worth } = o;
    /** Set only where the cards do not all count for one. */
    const uneven = worth && pool.some((u) => worth.of(u) !== 1) ? worth : undefined;
    const sum = (cards: number[]): number => cards.reduce((n, u) => n + (worth?.of(u) ?? 1), 0);
    const need = uneven ? Math.min(uneven.need, sum(pool)) : max;
    /** How many there have to be, if there are enough. An effect takes what there is, but no cost is paid in part. */
    const asked = o.min ?? (o.any || o.upTo ? 0 : (o.n ?? 1));
    if (this.paying && (uneven ? need < uneven.need : max < asked))
      throw new Error(`${this.ref.def}#${this.ref.key}: there is not enough to pay the cost with`);
    /** The first cards of a row that are enough. */
    const enough = (cards: number[]): number[] =>
      cards.slice(0, cards.findIndex((_, i) => sum(cards.slice(0, i + 1)) >= need) + 1);
    const fewest = uneven ? enough(pool.toSorted((a, b) => uneven.of(b) - uneven.of(a))).length : max;
    const min = Math.min(max, o.min ?? (o.any || o.upTo ? 0 : fewest));
    const suggest = (): number[] => {
      if (o.intent !== 'lose' || o.distinct || apart.length) return [];
      if (!uneven) return min === max ? leastValuable(this.g, pool, max) : [];
      const cards = enough(leastValuable(this.g, pool, pool.length));
      // What came first may no longer be needed next to what came last.
      return cards.reduce((kept, u) => {
        const others = kept.filter((k) => k !== u);
        return sum(others) >= need ? others : kept;
      }, cards);
    };
    if (max === 0) return [];
    // Only units become stronger. What helps other cards is on the button.
    const isStronger = o.intent !== 'help' || pool.some((u) => this.card(u).zone === 'circle');
    const { prompt = DEFAULT_PROMPT[isStronger ? o.intent : 'arrange'] } = o;
    let picked = pool;
    if (min < max || max < pool.length) {
      const answer = yield* ask<'cards'>({
        side,
        source: this.source,
        body: {
          kind: 'cards',
          prompt: typeof prompt === 'string' ? prompt : prompt(range(max, min), o.verb),
          intent: o.intent,
          verb: o.verb ?? DEFAULT_VERB[o.intent],
          from: pool,
          among: o.among?.filter((u) => !pool.includes(u)) ?? [],
          min,
          max,
          suggest: o.suggest ?? suggest(),
          ...(max > 1 && apart.length > 0 && { apart }),
          ...(uneven && {
            worth: { ...uneven, of: Object.fromEntries(pool.map((u) => [u, uneven.of(u)])), need },
          }),
          ...(o.each && { each: true }),
          ...(this.paying && { paying: true }),
        },
        check: ({ cards }) => {
          if (new Set(cards).size !== cards.length || cards.some((u) => !pool.includes(u)))
            return 'That card cannot be chosen.';
          if (cards.length < min || cards.length > max)
            return min === max ? `Choose exactly ${max}.` : `Choose ${min} to ${max}.`;
          if (
            apart.some((pair) => pair.every((u) => cards.includes(u))) ||
            this.choosable(cards, o.distinct) < cards.length
          )
            return 'These do not go together.';
          if (uneven && sum(cards) < need) return 'That is not enough yet.';
          return null;
        },
      });
      picked = answer.cards;
    }
    // Whatever the ability spoke of before, it speaks of the cards that its effect chooses from now on.
    if (!this.paying) this.lost = this.lost.filter((u) => !picked.includes(u));
    for (const uid of picked)
      if (!['deck', 'hand'].includes(this.g.card(uid).zone))
        this.g.emit({ type: 'chosen', uid, side: this.g.card(uid).side, by: this.cause });
    return picked;
  }

  /**
   * What there is to choose from, the pairs of it that cannot be chosen together, and how much can be chosen at most.
   */
  private combinable(
    open: number[],
    { together, distinct, upTo, n = 2 }: ChooseOptions,
  ): { pool: number[]; apart: [number, number][]; limit: number } {
    if (!together && !distinct) return { pool: open, apart: [], limit: open.length };
    const suited = new Set<number>();
    const apart: [number, number][] = [];
    for (const [i, a] of open.entries())
      for (const b of open.slice(i + 1))
        if (this.choosable([a, b], distinct) === 2 && (!together || together(a, b))) suited.add(a).add(b);
        else apart.push([a, b]);
    // Names and grades may have to differ among any number of cards. Everything else is about two.
    if (!together) return { pool: open, apart, limit: this.choosable(open, distinct) };
    // A card that suits no other is only of use on its own.
    const pool = upTo ? open : open.filter((u) => suited.has(u));
    return {
      pool,
      apart: apart.filter((pair) => pair.every((u) => pool.includes(u))),
      limit: Math.min(pool.length, suited.size ? Math.max(2, upTo ? n : 2) : 1),
    };
  }

  /** Choose one card; `null` when there was none or the player declined. */
  chooseOne(from: number[], options: Omit<ChooseOptions, 'n' | 'any'>): Flow<number | null> {
    return this.track(function* (): Flow<number | null> {
      return (yield* this.chooseFlow(from, options))[0] ?? null;
    });
  }

  /** "You may …": yes or no. */
  confirm(prompt: string, by: 'me' | 'opp' = 'me'): Flow<boolean> {
    const { source } = this;
    const side = by === 'opp' ? this.opp : this.me;
    return this.track(() => agree({ side, source }, { prompt, options: ['Yes', 'No'] }));
  }

  /**
   * "Then, [COST][…], …": offers a cost in the middle of an effect. True once it has been paid. `idle` if nothing would
   * come of it.
   */
  mayPay(cost: Cost[], idle?: boolean): Flow<boolean> {
    return this.track(function* (): Flow<boolean> {
      if (!payable(this, cost) || !(yield* agreeToUse(this, cost, idle))) return false;
      yield* payAll(this, cost);
      return true;
    });
  }

  /** Pays a cost that is part of another one. */
  pay(cost: Cost[]): Flow {
    return this.track(() => payAll(this, cost));
  }

  /** One of several things, or as many as there are to be: returns the indexes chosen, in ascending order. */
  option(
    prompt: string | null,
    options: string[],
    n: number | { min: number; max: number } = 1,
    by: 'me' | 'opp' = 'me',
    about: Pick<DecisionOf<'option'>, 'offers' | 'searches'> = {},
  ): Flow<number[]> {
    const { source } = this;
    const side = by === 'opp' ? this.opp : this.me;
    const limit = (wanted: number): number => Math.min(wanted, options.length);
    const [min, max] = typeof n === 'number' ? [limit(n), limit(n)] : [limit(n.min), limit(n.max)];
    return this.track(function* (): Flow<number[]> {
      if (min >= options.length) return options.map((_, i) => i);
      const { picks } = yield* ask<'option'>({
        side,
        source,
        body: { kind: 'option', prompt, options, min, max, ...about },
        check: ({ picks: p }) =>
          new Set(p).size === p.length && p.every((i) => i in options) && p.length >= min && p.length <= max
            ? null
            : 'Pick from the list.',
      });
      return picks.toSorted((a, b) => a - b);
    });
  }

  /** Put cards in an order of your choice; the first one ends up on top. */
  arrange(prompt: string, cards: number[]): Flow<number[]> {
    const { source, me } = this;
    return this.track(function* (): Flow<number[]> {
      if (cards.length < 2) return cards;
      const answer = yield* ask<'arrange'>({
        side: me,
        source,
        body: { kind: 'arrange', prompt, cards },
        check: ({ cards: c }) =>
          c.length === cards.length && cards.every((u) => c.includes(u)) ? null : 'Use every card once.',
      });
      return answer.cards;
    });
  }

  // ── Calling and riding ───────────────────────────────────────────────────────────────────────

  /** "Call it to (RC)". Asks for a circle for each card and returns the units that were called. */
  call(uids: number | number[], options: CallOptions & { by?: 'me' | 'opp' } = {}): Flow<number[]> {
    return this.track(() => this.callFlow(this.within(uids), options));
  }
  /** Whether this would put a card on a rear-guard circle: a unit that can be called, with a circle to go to. */
  canCall(uid: number, options: CallOptions = {}): boolean {
    const price = options.costless ? null : callCostOf(this.g, uid, this.me);
    return (
      this.isCallable(uid, options) &&
      (!price || canPayFor(price)) &&
      this.circlesFor(uid, this.me, options, [], price?.onto ?? null).length > 0
    );
  }
  private isCallable(uid: number, o: CallOptions): boolean {
    const { noCallFromDrop } = this.g.rules(this.me);
    return (
      (o.asUnit || this.isUnit(uid)) &&
      (o.anyway || (this.g.mayCall(uid) && !this.g.has(uid, 'cannotBeCalledToRear'))) &&
      this.g.mayCallToRear(uid) &&
      !(this.card(uid).zone === 'drop' && noCallFromDrop.some((kind) => this.is(uid, kind)))
    );
  }
  /**
   * Where a card can be called to, if others that are called with it go to those that are `taken`, and if it has to be put
   * on top of one of the units `onto`.
   */
  private circlesFor(
    uid: number,
    side: Side,
    o: CallOptions,
    taken: RearCircle[],
    onto: number[] | null,
  ): RearCircle[] {
    const below = o.onTopOf === undefined ? onto : [o.onTopOf];
    return REAR_CIRCLES.filter(
      (c) =>
        !taken.includes(c) &&
        this.g.mayStandOn(uid, side, c) &&
        (!Array.isArray(o.to) || o.to.includes(c)) &&
        (o.to !== 'front' || isFront(c)) &&
        (o.to !== 'back' || !isFront(c)) &&
        (!o.open || this.g.s.players[side].circles[c] === null) &&
        (!below || below.includes(this.g.unitAt(side, c) ?? 0)) &&
        (!o.differentRows || taken.every((t) => isFront(t) !== isFront(c))),
    );
  }
  private *callFlow(chosen: number[], o: CallOptions & { by?: 'me' | 'opp' }): Flow<number[]> {
    const side = o.by === 'opp' ? this.opp : this.me;
    // A unit that cannot be called stays where it is, and some go to another zone instead of a circle.
    const uids: number[] = [];
    for (const u of chosen.filter((x) => this.isCallable(x, o))) {
      const into = this.g.calledInto(u, this.cause);
      if (into) this.g.move([u], into, { by: this.cause });
      else uids.push(u);
    }
    // An order that would move to a circle goes to the drop zone instead (4.4.3).
    const orders = o.asUnit ? [] : chosen.filter((u) => !this.isUnit(u) && this.card(u).zone !== 'drop');
    this.toHand(orders.filter((u) => this.g.has(u, 'foundAsUnit')));
    this.toDrop(orders.filter((u) => !this.g.has(u, 'foundAsUnit')));
    const plan: { uid: number; circle: RearCircle; onTop: boolean; paidFrom?: Zone }[] = [];
    for (const uid of uids) {
      const taken = plan.map((p) => p.circle);
      const price = o.costless ? null : callCostOf(this.g, uid, side);
      const payable = !price || canPayFor(price);
      const circles = this.circlesFor(uid, side, o, taken, price?.onto ?? null).filter(
        // The centre column has a single rear-guard circle, so a pair never fits there.
        (c) => !o.sameColumn || uids.length < 2 || (c !== 'BC' && taken.every((t) => t[1] === c[1])),
      );
      if (price && !(payable && circles.length && (yield* this.isPaidFor(price)))) {
        // What is not paid for is not called, and goes to the drop zone (17.16.8.3).
        this.g.drop([uid], this.cause);
        continue;
      }
      if (!circles.length) continue;
      let circle = circles[0]!;
      if (circles.length > 1) {
        const growsFrom = this.g.rearsOf(side).filter((unit) => this.g.growsFrom(uid, unit));
        const answer = yield* ask<'circle'>({
          side,
          source: this.source,
          body: {
            kind: 'circle',
            prompt: `Call ${this.name(uid)}`,
            card: uid,
            of: side,
            circles,
            ...(growsFrom.length > 0 && { growsFrom }),
          },
          check: ({ circle: c }) => (circles.includes(c) ? null : 'Choose one of the highlighted circles.'),
        });
        circle = answer.circle;
      }
      const paidFrom = price ? yield* payCallCost(this.g, price, this.cause, this.shuffles) : undefined;
      const onTop = o.onTopOf !== undefined || !!price?.onto;
      plan.push({ uid, circle, onTop, ...(paidFrom && { paidFrom }) });
    }
    yield* clearMusic(
      this.g,
      side,
      plan.map(({ circle }) => circle),
    );
    // The units that make room leave together, and the cards called arrive together.
    const residents = new Map<number, Successor>();
    const previous = plan.map(({ uid, circle, onTop }) => {
      const resident = this.g.unitAt(side, circle);
      if (resident === null || uids.includes(resident) || this.g.growsFrom(uid, resident)) return undefined;
      residents.set(resident, { uid, by: this.cause, onTop });
      return resident;
    });
    const leaving = this.g.makeWay(residents);
    const placed: GameEvent[] = [];
    const called = plan.map((p) => p.uid);
    for (const [i, { uid, circle, paidFrom }] of plan.entries())
      this.g.place(uid, side, circle, this.def(uid).token ? 'token' : 'effect', {
        rest: o.rest ?? false,
        by: this.cause,
        muted: o.quiet ?? false,
        ...(o.quietFor && { mutedFor: this[o.quietFor] }),
        later: placed,
        ...(previous[i] !== undefined && { previous: previous[i] }),
        ...(paidFrom && { paidFrom }),
        ...(called.length > 1 && { together: called }),
      });
    if (o.flags) this.flag(called, o.flags, o.until ?? 'turn');
    this.g.release([...placed, ...leaving]);
    if (o.give && called.length) this.give(called, o.give, o.until ?? 'turn');
    return called;
  }
  private isUnit(uid: number): boolean {
    return this.def(uid).kind === 'unit';
  }
  /** Nobody has to pay for what the ability of another player calls (17.17.8.7 of the Japanese rules). */
  private *isPaidFor({ c, cost }: CallCost): Flow<boolean> {
    if (c.me === this.master) return true;
    return yield* agree(
      { side: c.me, source: c.source },
      {
        prompt: `Pay to call ${this.name(c.self)}?`,
        unit: c.self,
        options: ['Pay', 'Skip'],
        cost: costLabel(c, cost),
        prices: pricesOf(c, cost),
      },
    );
  }
  /**
   * Choose cards and call them in one step: `yield* c.callFrom(c.drop({ grade: 0 }))`. Orders can be chosen as well,
   * so ask for `unit: true` where the text says "unit card". Returns the units called.
   */
  callFrom(from: number[], options: CallOptions & Partial<ChooseOptions> = {}): Flow<number[]> {
    return this.track(function* (): Flow<number[]> {
      const unitsFirst = [...from.filter((u) => this.isUnit(u)), ...from.filter((u) => !this.isUnit(u))];
      const picked = yield* this.chooseFlow(unitsFirst, { ...options, intent: 'call' });
      return yield* this.callFlow(picked, options);
    });
  }
  /** Choose a rear-guard circle, with or without a unit on it. */
  chooseCircle(
    of: 'me' | 'opp',
    prompt: string,
    circles: readonly RearCircle[] = REAR_CIRCLES,
  ): Flow<RearCircle | null> {
    const { source, me } = this;
    const side = of === 'me' ? me : this.opp;
    return this.track(function* (): Flow<RearCircle | null> {
      if (circles.length < 2) return circles[0] ?? null;
      const { circle } = yield* ask<'circle'>({
        side: me,
        source,
        body: { kind: 'circle', prompt, card: null, of: side, circles: [...circles] },
        check: ({ circle: c }) => (circles.includes(c) ? null : 'Choose one of the highlighted circles.'),
      });
      return circle;
    });
  }
  /** Puts a named marker on a circle; it stays there whatever happens to the units. */
  addMarker(of: 'me' | 'opp', circle: Circle, name: string): void {
    const side = of === 'me' ? this.me : this.opp;
    this.g.setMarkers(side, circle, [...(this.g.s.players[side].markers[circle] ?? []), name]);
  }
  /** Takes one marker of this name off a circle. */
  removeMarker(of: 'me' | 'opp', circle: Circle, name: string): void {
    const side = of === 'me' ? this.me : this.opp;
    const here = this.g.s.players[side].markers[circle] ?? [];
    this.g.setMarkers(
      side,
      circle,
      here.filter((_, i) => i !== here.indexOf(name)),
    );
  }
  /** Creates tokens and calls them. */
  callTokens(def: string, n: number, options: CallOptions = {}): Flow<number[]> {
    const [root] = this.rears({ where: (uid) => this.g.has(uid, 'gathersPlants') });
    if (root !== undefined && this.g.db.def(def).name === 'Plant')
      return this.track(function* (): Flow<number[]> {
        this.createGauges(def, n, 'plant', root);
        return [];
      });
    const tokens = Array.from({ length: n }, () => this.g.createToken(def, this.me));
    return this.track(function* (): Flow<number[]> {
      const called = yield* this.callFlow(tokens, options);
      this.g.move(
        tokens.filter((t) => !called.includes(t)),
        'removed',
      );
      return called;
    });
  }
  /** Ride a card outside the usual once-per-turn ride. */
  ride(uid: number, options: { rest?: boolean; keepsTriggers?: boolean } = {}): void {
    for (const u of this.within(uid))
      rideCard(this.g, this.me, u, 'superiorRide', { ...options, by: this.cause });
  }

  /** Activates persona ride without riding. */
  personaRide(): void {
    personaRide(this.g, this.me, this.vg);
  }

  /** Adds more units to the attack as boosters, resting them. */
  boostWith(uids: number | number[]): void {
    const { battle } = this.g.s;
    if (!battle) return;
    const boosters = this.within(uids).filter((u) => !this.card(u).rest && !battle.boosters.includes(u));
    this.g.setRest(boosters, true);
    this.g.joinBattle('boosters', boosters);
    for (const uid of boosters)
      this.g.emit({ type: 'boosted', uid, side: this.me, attacker: battle.attacker });
  }
  /** "Change the unit being attacked to that unit", or with `besides`, "that attacking unit also battles …". */
  redirect(uids: number | number[], { besides = false } = {}): void {
    const { battle } = this.g.s;
    if (!battle || battle.attackerLeft) return;
    const targets = this.within(uids).filter((uid) => this.g.mayAttack(battle.attacker, uid));
    if (targets.length) this.g.aimAt(targets, besides);
  }
  /** "Arm it to your vanguard." Nothing happens if that vanguard cannot hold it. */
  arm(uids: number[]): number[] {
    return this.within(uids).filter((uid) => arm(this.g, this.me, uid, this.cause));
  }
  /** "D-Legion" with a card, which becomes a second vanguard. */
  dLegion(uid: number): void {
    dLegion(this.g, this.me, uid, this.cause);
  }
  /** "Attach them to this unit." */
  attach(uids: number[]): void {
    attach(this.g, this.me, this.within(uids), this.cause);
  }
  /** "Move it to an open (RC) as [Stand]", for a unit that is attached. */
  detach(uid: number, circles: RearCircle[]): Flow {
    return this.track(function* (): Flow {
      const circle = yield* this.chooseCircle('me', `Where does ${this.name(uid)} go?`, circles);
      if (circle) this.g.detach(uid, circle as RearCircle, { rest: false });
    });
  }
  /** "Activate all of its trigger effects and additional effects." */
  activateTrigger(uid: number): Flow {
    return this.track(function* (): Flow {
      yield* applyTrigger(this.g, this.me, uid, true);
    });
  }
  /** Whether an effect can play this order, perhaps without paying the cost. */
  canPlay(uid: number, free = false): boolean {
    return canPlayOrder(this.g, this.me, uid, ['normal', 'blitz', 'set', 'trigger'], free);
  }
  /** "Play it." It counts towards the limit of orders like any other. Returns whether it could be played. */
  play(uid: number, free = false): Flow<boolean> {
    return this.track(function* (): Flow<boolean> {
      if (!this.canPlay(uid, free)) return false;
      yield* playOrder(this.g, this.me, uid, { free });
      return true;
    });
  }
  /** "Play it without paying the cost." */
  playFree(uid: number): Flow<boolean> {
    return this.play(uid, true);
  }
  /**
   * "Choose one of its [ACT] abilities, and activate it without paying the cost." Which one is for the player to say if
   * there are several whose conditions are met.
   */
  activate(uid: number): Flow {
    return this.track(function* (): Flow {
      const { def, side } = this.card(uid);
      const usable = this.g.db.script(def).abilities.flatMap((ability) => {
        if (ability.kind !== 'act') return [];
        const c = new Ctx(this.g, { def, key: ability.key, uid, side });
        return !ability.options.if || ability.options.if(c) ? [{ c, ability }] : [];
      });
      const printed = printedAbilities(this.g.db.def(def));
      const [pick] = yield* this.option(
        this.name(uid),
        usable.map(({ ability: { text } }, i) => {
          const words = printed[(text ?? i + 1) - 1] ?? '';
          return words.replace(/^.*?\[COST\]\[.*?\]\]?,? (?:and )?/, '').replace(/[[\]]/g, '');
        }),
      );
      const chosen = usable[pick ?? 0];
      if (!chosen) return;
      this.g.emit({ type: 'custom', name: 'activated', uid, side });
      const flow = chosen.ability.run(chosen.c);
      if (flow) yield* flow;
    });
  }
  /** "Activate all of their original [AUTO] abilities." They wait until this ability is over, as they always do. */
  activateAutos(uids: number[]): void {
    for (const uid of this.within(uids)) this.g.activateAutos(uid);
  }
  /** Uses what another card, or this one, keeps under a name, as if this unit had it. */
  borrow(def: string, key: string): Flow {
    return this.track(function* (): Flow {
      const ability = this.g.db.script(def).grants[key];
      if (ability?.kind !== 'later') return;
      // What it sets up for later is to be found on the card that lends it.
      const flow = ability.run(
        new Ctx(this.g, { def, key, uid: this.self, side: this.me, life: this.life }, this.event),
      );
      if (flow) yield* flow;
    });
  }
  /** Creates a token order in your hand or order zone, such as a Persona Shield ticket, or gives you a crest. */
  create(def: string, zone: 'hand' | 'order' | 'crest'): number {
    const uid = this.g.createToken(def, this.me);
    this.g.move([uid], zone, { by: this.cause });
    // It does not exist if it cannot be put there.
    if (this.card(uid).zone === 'play') this.g.move([uid], 'removed');
    if (zone === 'crest') changeCards(this.g, this.me, this.def(uid));
    return uid;
  }
  /** Creates tokens that never see a circle, but become gauges right away. */
  createGauges(def: string, n: number, name: string, of?: number): void {
    if (!this.takesGauges(of)) return;
    const tokens = Array.from({ length: n }, () => this.g.createToken(def, this.me));
    this.g.move(tokens, 'gauge', {
      by: this.cause,
      gauge: { name, ...(of !== undefined && { of }) },
    });
  }

  // ── Looking through the deck ─────────────────────────────────────────────────────────────────

  /** "Search your deck for up to one …", then shuffle. Returns the cards taken. */
  search(options: SearchOptions): Flow<number[]> {
    return this.track(function* (): Flow<number[]> {
      this.shuffles = true;
      const picked = yield* this.lookAndTake(this.look(this.deck().length), options);
      const taken = yield* this.deliver(picked, options);
      this.g.shuffle(this.me);
      return taken;
    });
  }
  /** "Look at the top N cards of your deck, choose up to one … from among them …". */
  dig(options: DigOptions): Flow<number[]> {
    return this.track(function* (): Flow<number[]> {
      this.shuffles ||= options.others === 'shuffle';
      const seen = this.look(options.look);
      const picked = yield* this.lookAndTake(seen, options);
      const taken = yield* this.deliver(picked, options);
      const rest = seen.filter((u) => this.card(u).zone === 'deck');
      if (options.others === 'shuffle') this.g.shuffle(this.me);
      else if (options.others === 'bottom') this.toBottom(rest);
      else if (options.others === 'bottomShuffled') {
        this.toBottom(rest);
        this.g.shuffle(this.me, rest);
      } else if (options.others === 'drop') this.toDrop(rest);
      else if (options.others === 'soul') this.toSoul(rest);
      return taken;
    });
  }
  /**
   * Shows cards and lets the player take what fits. They see all of them even if nothing does, as they would
   * at a table; it also means that an opponent cannot tell from an instant answer that nothing was there.
   */
  private *lookAndTake(seen: number[], o: SearchOptions): Flow<number[]> {
    const { filter } = o;
    const matching = filter ? seen.filter((u) => this.is(u, filter)) : seen;
    if (!matching.length) {
      yield* this.show(seen, 'Nothing here can be chosen.');
      return [];
    }
    const { n = 1 } = o;
    const { prompt, ...found } = FOUND[o.into];
    return yield* this.chooseFlow(matching, {
      n,
      upTo: true,
      intent: o.intent ?? found.intent,
      verb: o.verb ?? found.verb,
      prompt: o.prompt ?? prompt(range(n, 0)),
      among: seen,
      ...(o.distinct && { distinct: o.distinct }),
    });
  }
  private *deliver(picked: number[], o: SearchOptions): Flow<number[]> {
    if (!picked.length) return picked;
    if (o.into === 'call') return yield* this.callFlow(picked, o);
    if (o.into === 'ride') this.ride(picked[0]!, { rest: o.rest ?? false });
    // What was found by its description is shown, so that everybody can see that it fits (7.10.1).
    if (o.into === 'hand') this.toHand(o.filter ? this.reveal(picked) : picked);
    if (o.into === 'soul') this.toSoul(picked);
    if (o.into === 'drop') this.toDrop(picked);
    return picked;
  }
  /** Shows cards to you without anything to choose. */
  show(cards: number[], prompt: string): Flow<void> {
    const { source, me } = this;
    return this.track(function* (): Flow<void> {
      if (!cards.length) return;
      yield* ask<'cards'>({
        side: me,
        source,
        body: {
          kind: 'cards',
          prompt,
          intent: 'gain',
          verb: 'Choose',
          from: [],
          among: cards,
          min: 0,
          max: 0,
          suggest: [],
        },
        check: ({ cards: c }) => (c.length === 0 ? null : 'There is nothing to choose.'),
      });
    });
  }
  /** The top cards of your deck. They stay where they are. */
  top(n: number): number[] {
    return this.g.s.players[this.me].deck.slice(0, n);
  }
  /** "A random card": one that chance takes out of cards nobody may look at. */
  random(uids: number[]): number[] {
    return uids.length ? [uids[nextInt(this.g.s.rng, uids.length)]!] : [];
  }
  /** "Look at the top N cards of your deck." */
  look(n: number): number[] {
    this.count('looked');
    return this.deck().slice(0, n);
  }
  /** Shows cards to both players. */
  reveal(uids: number | number[]): number[] {
    const cards = this.within(uids);
    if (cards.some((uid) => this.card(uid).zone === 'deck')) this.count('looked');
    if (cards.length)
      this.g.beat({
        t: 'reveal',
        side: this.me,
        cards: cards.map((uid) => ({ uid, def: this.g.card(uid).def })),
      });
    for (const uid of cards)
      this.g.emit({ type: 'revealed', uid, side: this.g.card(uid).owner, by: this.cause });
    return cards;
  }
  /** "Reveal cards from the top of your deck until you reveal …". All of them are, if there is none. */
  revealUntil(test: (uid: number) => boolean): number[] {
    const deck = this.deck();
    const found = deck.findIndex(test);
    return this.reveal(found < 0 ? deck : deck.slice(0, found + 1));
  }
  shuffle(): void {
    this.g.shuffle(this.me);
  }

  // ── Moving cards ─────────────────────────────────────────────────────────────────────────────

  draw(n = 1): number[] {
    return this.g.draw(this.me, n, this.cause);
  }
  /** Choose and discard from hand. */
  discard(n = 1, options: { filter?: Filter; upTo?: boolean; by?: 'me' | 'opp' } = {}): Flow<number[]> {
    const side = options.by === 'opp' ? this.opp : this.me;
    return this.track(function* (): Flow<number[]> {
      const hand = this.g.handOf(side).filter((u) => !options.filter || this.is(u, options.filter));
      const picked = yield* this.chooseFlow(hand, {
        n,
        upTo: options.upTo ?? false,
        intent: 'lose',
        by: options.by ?? 'me',
        verb: 'Discard',
        prompt: `Discard ${n === 1 ? 'a card' : `${n} cards`}`,
      });
      this.g.discard(picked, this.cause);
      return picked;
    });
  }
  retire(uids: number | number[]): number[] {
    return this.g.retire(this.within(uids), this.cause);
  }
  /** Cards return to their owner's hand. */
  toHand(uids: number | number[]): void {
    this.g.move(this.within(uids), 'hand', { by: this.cause });
  }
  /** "Leave this unit's Growth Factor on this (RC), and return this unit into hand". */
  leaveGrowthFactor(options: { rest: boolean }): void {
    if (this.growthFactorOf(this.self) !== undefined)
      this.g.move(this.within(this.self), 'hand', { by: this.cause, leaves: options });
  }
  /** Into the soul of their owner. */
  toSoul(uids: number | number[]): void {
    this.g.move(this.within(uids), 'soul', { by: this.cause });
  }
  toDrop(uids: number | number[]): void {
    this.g.drop(this.within(uids), this.cause);
  }
  /**
   * Whether this ability can bind a card. Some "cannot be bound other than by this card's ability", or than for the cost
   * of a [Fantôme Skill], and others say "you cannot bind cards with the same card name as this card".
   */
  mayBind(uid: number, forCost = false): boolean {
    const { staysInDrop, noBind } = this.g.rules(this.me);
    const names = [...noBind, ...(this.card(uid).zone === 'drop' ? staysInDrop : [])];
    if (names.some((name) => this.g.names(uid).includes(name))) return false;
    return !this.g.has(uid, 'cannotBeBound') || uid === this.self || (forCost && this.isFantomeSkill);
  }
  toBind(uids: number | number[], options: { faceDown?: boolean } = {}): void {
    const free = this.within(uids).filter((u) => this.mayBind(u));
    this.g.move(free, 'bind', { by: this.cause, up: !options.faceDown });
  }
  private intoDeck(uids: number | number[], at: 'top' | 'bottom'): void {
    const free = this.within(uids).filter((u) => u !== this.self || !this.g.has(u, 'refusesDeck'));
    this.g.move(free, 'deck', { by: this.cause, at });
  }
  toTop(uids: number | number[]): void {
    this.intoDeck(uids, 'top');
  }
  toBottom(uids: number | number[]): void {
    this.intoDeck(uids, 'bottom');
  }
  toOrderZone(uids: number | number[]): void {
    const { setOrdersBy } = this.g.rules(this.me);
    const noSets = setOrdersBy !== null && setOrdersBy !== this.def(this.self).name;
    const cards = this.within(uids).filter(
      (uid) =>
        !this.g.has(uid, 'playedOnly') &&
        !(noSets && this.def(uid).order === 'set') &&
        this.g.hasRoomFor(uid, this.me),
    );
    this.g.move(cards, 'order', { by: this.cause });
  }
  /** Whether there can be gauges for a card: it has to be there still, as a unit or an order. */
  private takesGauges(of: number | undefined): boolean {
    return of === undefined || this.within(of).some((u) => ['circle', 'order'].includes(this.g.card(u).zone));
  }
  /** Into your memory. Without one, nothing can be put there. */
  toMemory(uids: number | number[]): void {
    if (this.g.rules(this.me).memory) this.toOrderZone(uids);
  }
  /** Puts cards as gauges of yours, or of one of your cards. */
  toGauge(uids: number | number[], name: string, options: { of?: number; faceDown?: boolean } = {}): void {
    const { of, faceDown = false } = options;
    if (!this.takesGauges(of)) return;
    const gauge = { name, ...(of !== undefined && { of }) };
    this.g.move(this.within(uids), 'gauge', { by: this.cause, up: !faceDown, gauge });
  }
  /** "Put it into that unit's Buddy Soul", where it lies with what is there already (17.16.7). */
  toBuddySoul(uids: number | number[], of: number, options: { faceDown?: boolean } = {}): void {
    this.toGauge(uids, BUDDY_SOUL, { of, ...options });
  }
  /** "Put it into gauge": nothing happens as long as no crest says that you have gauge (17.16.5.3). */
  gainGauge(uids: number | number[], options: { faceDown?: boolean } = {}): void {
    if (this.g.rules(this.me).hasGauge) this.toGauge(uids, BUDDY_GAUGE, options);
  }
  /** Another turn of yours right after this one, without some of its phases. */
  extraTurn(skips: Phase[] = []): void {
    this.g.s.extraTurns = [...this.g.s.extraTurns, { side: this.me, skips }];
  }
  /** Another battle phase after this turn's own. */
  extraBattlePhase(): void {
    this.count('battlePhases');
  }
  /** Out of the fight altogether. */
  remove(uids: number | number[]): void {
    this.g.move(this.within(uids), 'removed', { by: this.cause });
  }
  /** "Discard N cards from the top of your deck". */
  mill(n: number): number[] {
    const cards = this.top(n);
    this.toDrop(cards);
    return cards;
  }
  /**
   * "Call … to (GC)" and "move … to (GC)". Each card guards one of the units being attacked, which its own player
   * chooses if there are several (10.4.1.10). An order goes to the drop zone instead (4.4.3), unless it is in hand and
   * can guard.
   */
  toGuard(uids: number | number[]): Flow<void> {
    const cards = this.within(uids).filter((u) => !this.g.has(u, 'cannotMoveToGuard'));
    return this.track(() => this.toGuardFlow(cards));
  }
  private *toGuardFlow(cards: number[]): Flow {
    const { battle } = this.g.s;
    if (!battle) return;
    const uids = cards.filter(
      (u) => this.isUnit(u) || (this.card(u).zone === 'hand' && canGuard(this.def(u))),
    );
    this.toDrop(cards.filter((u) => !uids.includes(u) && this.card(u).zone !== 'drop'));
    if (!uids.length) return;
    for (const uid of [...uids]) {
      const company = this.g.companyOf(uid).filter((u) => !uids.includes(u));
      uids.push(...(yield* chooseCompany(this.g, uid, company)));
    }
    const attacked = battle.targets.filter((u) => !uids.includes(u));
    const guarded = new Map<number, number | undefined>();
    for (const uid of uids) guarded.set(uid, yield* chooseGuarded(this.g, uid, attacked, this.source));
    this.g.guard(guarded, 'effect', this.cause);
  }
  /** Puts opposing cards into your prison, if you have one. */
  imprison(uids: number | number[]): number[] {
    if (!this.hasPrison) return [];
    const cards = this.within(uids);
    this.g.move(cards, 'order', { side: this.me, by: this.cause });
    return cards.filter((u) => this.card(u).zone === 'order');
  }
  /** "Alchemix": the parts go beneath the body. Each of these cards can have an ability for it, and so can others. */
  alchemix(parts: number[], body: number): void {
    const cards = this.within(parts).filter((uid) => uid !== body);
    if (!cards.length) return;
    this.putUnder(cards, body);
    for (const uid of [...cards, body]) this.g.emit({ type: 'custom', name: 'alchemix', uid, side: this.me });
    this.g.emit({ type: 'custom', name: 'alchemixed', uid: body, side: this.me });
  }
  /** Slides cards beneath a unit as its originalDress. */
  putUnder(uids: number | number[], unit: number): void {
    if (this.onField(unit)) this.g.putUnder(this.within(uids), unit, this.cause);
  }

  // ── Resources ────────────────────────────────────────────────────────────────────────────────

  soulCharge(n: number): number[] {
    const cards = this.top(n + (n > 0 ? this.g.rules(this.me).moreSoulCharge : 0));
    if (!cards.length) return cards;
    this.g.move(this.within(cards), 'soul', { by: this.cause, charged: true });
    return cards;
  }
  /** Turns up what a Counter-Blast would turn down last, so nobody is asked here either. */
  counterCharge(n: number): void {
    const spent = this.damage({ up: false });
    const cards = leastValuable(this.g, spent, spent.length).toReversed().slice(0, n);
    if (!cards.length) return;
    this.g.turnFace(cards, true);
    this.g.emit({
      type: 'counterCharged',
      uid: this.self,
      side: this.me,
      amount: cards.length,
      by: this.cause,
    });
  }
  /** Turns cards face up where they lie. That unlocks a locked card (7.31.3). */
  turnUp(uids: number[]): void {
    this.unlock(uids);
    this.g.turnFace(
      uids.filter((u) => !this.card(u).up),
      true,
    );
  }
  /** "[Stand] and dominate it, and it attacks …": the attack comes as soon as this ability is over. */
  dominate(uids: number | number[], on: OrderedAttack['on']): void {
    const units = this.within(uids).filter((u) => this.onField(u));
    this.stand(units);
    const attack = { side: this.me, on, source: this.source } as const;
    this.g.s.ordered = [
      ...this.g.s.ordered,
      ...units.map((uid) => ({ ...attack, attacker: { uid, life: this.card(uid).life } })),
    ];
  }
  lock(uids: number | number[]): number[] {
    return this.g.lock(this.within(uids), this.cause);
  }
  unlock(uids: number | number[]): number[] {
    return this.g.unlock(this.within(uids), this.cause);
  }
  energyCharge(n: number): void {
    this.g.emit({ type: 'energyCharged', uid: this.self, side: this.me, amount: n, by: this.cause });
    this.g.addEnergy(this.me, n);
  }
  /**
   * Whether this ability can heal: "you cannot heal with your vanguard's ability", or "by the ability of a card with the
   * same card name as this card".
   */
  get mayHeal(): boolean {
    const { noHealBy, noVanguardHeal } = this.g.rules(this.me);
    return !this.isOneOf(noHealBy) && !(noVanguardHeal && this.ofVanguard);
  }
  /** "Choose a card from your damage zone, and heal it". Returns the card as it was there, if there was one. */
  heal(): Flow<CardState | null> {
    return this.track(function* (): Flow<CardState | null> {
      return this.mayHeal ? yield* heal(this.g, this.me, this.source, this.cause) : null;
    });
  }
  /** "Heal it", for cards from your damage zone that have been chosen already. */
  healChosen(uids: number[]): void {
    if (this.mayHeal) this.g.move(this.within(uids), 'drop', { by: this.cause, why: 'heal' });
  }
  dealDamage(to: 'me' | 'opp', n: number): Flow<void> {
    const side = to === 'me' ? this.me : this.opp;
    return this.track(() => checkDamage(this.g, side, n - this.g.rules(side).lessDamage));
  }
  /** "You win the game" and "you lose this fight", which is so at once (1.2.5). */
  endFight(winner: 'me' | 'opp'): void {
    this.g.finish(winner === 'me' ? this.me : this.opp, 'effect');
  }

  // ── Strengthening and restricting ────────────────────────────────────────────────────────────

  /** Those of the cards that are on the field. No other can be strengthened or weakened. */
  private fielded(uids: number | number[]): number[] {
    return this.within(uids).filter((u) => ['circle', 'gc', 'beside'].includes(this.g.card(u).zone));
  }
  /**
   * The units on the field that a change reaches, and apart from them those whose drive it cannot reduce. Cards
   * elsewhere can only get another grade.
   */
  private reached(
    uids: number | number[],
    stats: Stats,
    reducesDrive: (uid: number) => boolean,
  ): [on: number[], stats: Stats][] {
    const on = this.fielded(uids);
    const spared = on.filter((u) => reducesDrive(u) && this.g.has(u, 'driveCannotDrop'));
    const { drive: _, ...others } = stats;
    const { grade } = stats;
    const elsewhere =
      grade === undefined
        ? []
        : this.within(uids).filter((u) => !on.includes(u) && this.g.card(u).zone !== 'deck');
    const all: [number[], Stats][] = [
      [on.filter((u) => !spared.includes(u)), { ...stats }],
      [spared, others],
      [elsewhere, { grade }],
    ];
    return all.filter(([units]) => units.length > 0);
  }
  /** `c.give(c.self, { power: 5000, critical: 1 }, 'battle')` */
  give(uids: number | number[], stats: Stats, until: Until): void {
    const { drive = 0 } = stats;
    // The additional effect of an over trigger is a trigger effect as well (11.10.4).
    const isTrigger = this.g.ability(this.ref)?.kind === 'over';
    for (const [on, give] of this.reached(uids, stats, () => drive < 0))
      if (isTrigger) giveByTrigger(this.g, this.me, on, give, until, this.cause);
      else this.g.modify({ on, give }, until, this.me, this.cause);
  }
  /** "Its original [Power] becomes N": further bonuses still add to it. */
  original(uids: number | number[], stats: Stats, until: Until): void {
    const on = this.fielded(uids);
    if (on.length) this.g.modify({ on, original: stats }, until, this.me, this.cause);
  }
  /**
   * "Reduce the cost of … by …", for particular units or for all of your cards of a kind.
   * With `once` it is used up by the next payment it reduces.
   */
  discount(whose: number | number[] | Filter, discount: Discount & { once?: true }, until: Until): void {
    const { once, ...rest } = discount;
    const kin = typeof whose === 'number' || Array.isArray(whose) ? null : whose;
    this.g.modify(
      {
        on: kin ? [] : this.within(whose as number | number[]),
        discount: rest,
        ...(once && { once }),
        ...(kin && { side: this.me, kin }),
      },
      until,
      this.me,
    );
  }
  /** "Becomes N": stays N whatever else applies. */
  set(uids: number | number[], stats: Stats, until: Until): void {
    const { drive = Number.POSITIVE_INFINITY } = stats;
    for (const [on, set] of this.reached(uids, stats, (u) => drive < this.g.values(u).drive))
      this.g.modify({ on, set }, until, this.me, this.cause);
  }
  /** "Increase or decrease its [Power] to N": it can still change afterwards. */
  setPower(uids: number | number[], power: number, until: Until): void {
    for (const u of this.within(uids)) this.give(u, { power: power - this.power(u) }, until);
  }
  flag(uids: number | number[], flags: Flag | Flag[], until: Until): void {
    const on = this.within(uids).filter((u) => this.g.card(u).zone !== 'deck');
    if (on.length)
      this.g.modify({ on, flags: Array.isArray(flags) ? flags : [flags], source: this.self }, until, this.me);
  }
  /** Gives units one of this card's `grants`, or an ability printed on another card. */
  grant(
    uids: number | number[],
    ability: string | AbilityRef,
    until: Until,
    data?: Record<string, number>,
  ): void {
    const ref: AbilityRef =
      typeof ability === 'string' ? { def: this.ref.def, key: ability } : { ...ability };
    if (data) ref.data = data;
    const on = this.fielded(uids);
    if (on.length) this.g.modify({ on, grant: [ref] }, until, this.me);
  }
  /** "You get '…' until …": the ability belongs to you, not to a card, so it stays when this card moves. */
  gain(ability: string, until: Until, data?: Record<string, number>): void {
    const ref: AbilityRef = { def: this.ref.def, key: ability, ...(data && { data }) };
    const { def, text } = this.source;
    this.g.modify(
      { on: [], side: this.me, source: this.self, grant: [ref], from: { def, text } },
      until,
      this.me,
    );
  }
  /** "You lose this ability", said by an ability you gained. */
  lose(ability: string = this.ref.key): void {
    this.g.expire(
      (m) =>
        !!m.grant?.some((r) => r.def === this.ref.def && r.key === ability) &&
        (m.on.length ? m.on.includes(this.self) : m.side === this.me),
    );
  }
  /** A rule for a whole player: `c.rule('opp', { guardAtLeast: 2 }, 'battle')`. */
  rule(side: 'me' | 'opp', change: RuleChange, until: Until): void {
    const { def, text } = this.source;
    const whom = side === 'me' ? this.me : other(this.me);
    this.g.modify(
      { on: [], side: whom, source: this.self, rule: change, from: { def, text } },
      until,
      this.me,
    );
  }
  /**
   * Enters a named state: `c.enterState('Final Rush', 'turn')` for you, or with units for them. It is no ability,
   * so nothing nullifies it. Ask for it with `c.inState`; players see it on the table.
   */
  enterState(name: string, until: Until, uids?: number | number[]): void {
    const { def, text } = this.source;
    const on = this.within(uids ?? []);
    if (uids === undefined)
      this.g.modify({ on, side: this.me, state: name, from: { def, text } }, until, this.me);
    else if (on.length) this.g.modify({ on, state: name }, until, this.me);
    for (const uid of on) this.raise(`entered ${name}`, uid);
  }
  /** Whether this ability is that of a card with one of these names. */
  private isOneOf(names: string[]): boolean {
    return this.g.names(this.self).some((name) => names.includes(name));
  }
  stand(uids: number | number[]): number[] {
    const barred = this.isOneOf(this.g.rules(this.me).noStandBy);
    const units = this.within(uids).filter((u) => !barred || this.card(u).circle === 'V');
    return this.g.setRest(units, false, this.cause);
  }
  rest(uids: number | number[]): number[] {
    return this.g.setRest(this.within(uids), true, this.cause);
  }
  private staysPut(uid: number | null): boolean {
    return uid !== null && this.g.has(uid, 'cannotMove');
  }
  /** "Swap their positions". */
  swap(a: number, b: number): void {
    if (this.within([a, b]).length < 2 || this.staysPut(a) || this.staysPut(b)) return;
    const [x, y] = [this.g.card(a), this.g.card(b)];
    if (x.circle && y.circle && x.side === y.side) this.g.swap(x.side, x.circle, y.circle);
  }
  /** Moves a unit to another of your rear-guard circles, trading places with a unit already there. */
  shift(uid: number, circle: RearCircle): void {
    const card = this.g.card(uid);
    if (!this.g.mayStandOn(uid, card.side, circle) || this.staysPut(uid)) return;
    if (this.staysPut(this.g.s.players[card.side].circles[circle])) return;
    if (this.within(uid).length && card.circle && card.circle !== 'V' && card.circle !== circle)
      this.g.swap(card.side, card.circle, circle);
  }

  // ── Memory and timing ────────────────────────────────────────────────────────────────────────

  /** Adds to a counter that lasts this turn, or the whole fight. Read it with `c.turn` or `c.fight`. */
  count(key: Counter, by = 1, span: 'turn' | 'fight' = 'turn'): void {
    this.g.count(this.me, key, by, span);
  }
  setMark(uid: number, name: string, value = 1): void {
    this.g.setMark(uid, name, value);
  }
  /**
   * "At the end of that battle/turn, …": runs `grants[ability]` with `uids` as `c.targets`. If cards are given but
   * none is left, there is nothing to come back to, unless the ability happens regardless.
   */
  later(
    at: 'battleEnd' | 'turnEnd',
    ability: string,
    uids?: number | number[],
    data: Record<string, number> | undefined = this.ref.data,
  ): void {
    const cards = this.within(uids ?? []);
    const effect = this.g.ability({ def: this.ref.def, key: ability });
    const regardless = effect?.kind === 'later' && effect.regardless;
    if (uids !== undefined && !cards.length && !regardless) return;
    // "At the end of that battle" means nothing without a battle (11.3.1.2.1), be it one that is yet to come.
    if (at === 'battleEnd' && !this.battle && !this.g.s.ordered.length) return;
    const attacker = at === 'battleEnd' ? this.g.orderedAttacker(cards) : undefined;
    this.g.delay({
      def: this.ref.def,
      key: ability,
      at,
      uid: this.self,
      life: this.lost.includes(this.self) ? this.life : this.g.card(this.self).life,
      side: this.me,
      cards: cards.map((uid) => ({ uid, life: this.g.card(uid).life })),
      text: this.source.text,
      ...(data && { data }),
      ...(attacker && { attacker }),
    });
  }
  /** Announces something other cards may be waiting for, such as operating a Product. */
  raise(name: string, uid: number = this.self, data?: Record<string, number>): void {
    this.g.emit({ type: 'custom', name, uid, side: this.me, ...(data && { data }) });
  }
}

const count = (n: number): string => (n === 1 ? 'a card' : `${n} cards`);
const range = (max: number, min: number): string =>
  min === max ? count(max) : `up to ${max === 1 ? 'one card' : count(max)}`;
/** What a player gains without taking the card: the question then says what becomes of it. */
const NOT_TAKEN: ReadonlySet<Verb> = new Set(['Ride', 'Heal', 'Train']);
const DEFAULT_PROMPT: Record<Intent, (cards: string, verb?: Verb) => string> = {
  help: (cards) => `Choose ${cards} to strengthen`,
  harm: (cards) => `Choose ${cards}`,
  lose: (cards) => `Choose ${cards} to give up`,
  gain: (cards, verb) => `Choose ${cards} to ${verb && NOT_TAKEN.has(verb) ? verb.toLowerCase() : 'take'}`,
  call: (cards) => `Choose ${cards} to call`,
  arrange: (cards) => `Choose ${cards}`,
};
const DEFAULT_VERB: Record<Intent, Verb> = {
  help: 'Choose',
  harm: 'Choose',
  lose: 'Choose',
  gain: 'Take',
  call: 'Call',
  arrange: 'Choose',
};
/** The same for cards found in the deck, by where they go. */
const FOUND: Record<Destination, { intent: Intent; verb: Verb; prompt: (cards: string) => string }> = {
  hand: { intent: 'gain', verb: 'Take', prompt: (cards) => `Choose ${cards} to take` },
  call: { intent: 'call', verb: 'Call', prompt: (cards) => `Choose ${cards} to call` },
  ride: { intent: 'gain', verb: 'Ride', prompt: (cards) => `Choose ${cards} to ride` },
  soul: { intent: 'arrange', verb: 'To soul', prompt: (cards) => `Put ${cards} into your soul` },
  drop: { intent: 'arrange', verb: 'Discard', prompt: (cards) => `Discard ${cards}` },
};
