/** What the slots of the reader's phrases stand for. */
import type { Ability, Cost, Limit, Where } from '#engine/abilities.ts';
import type { Cont } from '#engine/board.ts';
import type { CallOptions, ChooseOptions, Ctx, PaidKind } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { Flow, Intent, Price, Verb } from '#engine/questions.ts';
import type { Cause, EventType, Flag, GameEvent, Resource, Stats } from '#engine/state.ts';
import type { Phase, Until, Zone } from '#engine/types.ts';

type EventIs = (e: GameEvent) => boolean;
const isDiscard: EventIs = (e) =>
  e.type === 'moved' && e.to === 'drop' && (e.from === 'hand' || e.from === 'deck');
/** What an ability can do to cards, and the event by which the game remembers it. */
const DEEDS = {
  bind: (e) => e.type === 'moved' && e.to === 'bind',
  call: (e) =>
    (e.type === 'placed' && (e.how === 'effect' || e.how === 'token')) ||
    (e.type === 'guarded' && e.how === 'effect'),
  discard: isDiscard,
  draw: (e) => e.type === 'moved' && e.drawn === true,
  lock: (e) => e.type === 'locked',
  move: (e) => e.type === 'custom' && e.name === 'moved',
  put: (e) => e.type === 'moved' && !e.drawn && !isDiscard(e),
  retire: (e) => e.type === 'retired',
  reveal: (e) => e.type === 'revealed',
  ride: (e) => e.type === 'placed' && e.how === 'superiorRide',
  soulCharge: (e) => e.type === 'soulCharged',
  stand: (e) => e.type === 'stood',
  unlock: (e) => e.type === 'unlocked',
} satisfies Record<string, EventIs>;
export type Deed = keyof typeof DEEDS;

/** The cards that a cost may take in this way. */
const spendable = (c: Query, way: PaidKind): number[] => {
  if (way === 'soul') return c.soul();
  if (way === 'retire') return c.rears();
  if (way === 'discard' || way === 'reveal') return c.hand();
  return [...c.hand(), ...c.soul(), ...c.drop(), ...c.rears()];
};
/** What has happened so far while an ability resolves, because its text refers back to it. */
export class Scene {
  private spoken: number[];
  /** Something has been spoken of, even if it came to nothing: "that unit" is not this one any more. */
  hasSpoken = false;
  private shown: number[] | undefined;
  /** The cards of `seen` that nobody has taken yet, for "from among them" and "the rest". */
  left: number[] = [];
  /** Set when the player turns down what everything else depends on. */
  over = false;
  /** What was chosen last, and all that has been chosen so far. */
  chosen: number[] = [];
  taken: number[] = [];
  /** The cards that "if it is …" was true of, because "if it is not" is about the others. */
  sorted: number[] = [];
  /** The deck has been searched. */
  searched = false;
  /** The player has said yes to "you may …". */
  accepted = false;
  /** The card that the event was about, if not this one. */
  readonly about: number[];
  /** Where the cards of the last choice were. */
  readonly from = new Map<number, Zone>();
  /** The ability has begun: from now on this card only moves because the ability says so. */
  begun = false;
  /** Numbers of later sentences that are already part of a gift. */
  readonly amended = new Set<Step>();
  /** What the cost takes in each way to pay it, as long as nobody has done so. */
  prices: readonly Price[] = [];
  /** The last choice was also the answer to "you may": nobody is asked again. */
  agreed = false;
  /** The grade that the player has named. */
  declared: number | undefined;
  /** What the last gift was in numbers, for "if it gets [Power] +10000 or more". */
  given: Stats = {};
  /** Who got the last gift and how long it lasts, for "it also gets …". */
  gifted: number[] | undefined;
  until: Until = 'turn';
  private count: Counted | undefined;
  /** How many events this turn already had when the ability began to resolve. */
  private readonly since: number;

  constructor(it: number[] = [], since = Number.POSITIVE_INFINITY) {
    this.spoken = it;
    this.about = it;
    this.since = since;
  }
  /** The same scene for whoever looks ahead, which leaves this one as it is. */
  ahead(): Scene {
    return Object.assign(Object.create(Scene.prototype), this);
  }
  /** "It", "them", "that unit": the cards spoken of last. */
  get it(): number[] {
    return this.spoken;
  }
  set it(cards: number[]) {
    this.spoken = cards;
    this.hasSpoken = true;
  }
  /** The cards that are being looked at. Where a text looks at none, they are the ones that it chooses first. */
  get seen(): number[] {
    return this.shown ?? [];
  }
  set seen(cards: number[]) {
    this.shown = cards;
    this.left = cards;
  }
  /** Remembers that these cards were chosen. They are not among the others any more. */
  take(cards: number[]): void {
    this.taken.push(...cards);
    if (this.shown) this.left = this.left.filter((uid) => !cards.includes(uid));
    else this.seen = cards;
  }
  /** The revealed cards that nobody has taken yet. */
  revealed(c: Query): number[] {
    return this.cardsOf(c, 'reveal').filter((uid) => c.card(uid).zone === 'deck');
  }
  /** The cost takes something that it does not name. Then any card of its player may be anywhere afterwards. */
  get unsure(): boolean {
    return this.prices.some(({ others }) => others);
  }
  /** Whether the cost may take something of these kinds. */
  takes(...kinds: (keyof Price)[]): boolean {
    return this.unsure || this.prices.some((price) => kinds.some((kind) => price[kind]));
  }
  /** Cards that can pay the cost, which the effect may then find where they have gone. */
  payable(c: Query): number[] {
    return [
      ...(this.unsure ? [...c.drop(), ...c.bind(), ...c.orderZone(), ...c.deck()] : []),
      ...(this.takes('fromHand') ? c.hand() : []),
      ...(this.takes('fromSoul') ? c.soul() : []),
      ...(this.takes('rears') ? c.rears() : []),
      ...(this.takes('itself') ? [c.self] : []),
    ];
  }
  /** What a condition has counted last, for "if you have five or more" and "if it has three or more" after it. */
  get counted(): Counted {
    if (!this.count) throw new Error('A condition speaks of a number that nothing has counted');
    return this.count;
  }
  set counted(count: Counted) {
    this.count = count;
  }
  /**
   * The cards that the cost was paid with in these ways. Before it is paid nobody knows which these will be. So they
   * are all that could be, because an effect on "a unit with the same grade as the card discarded for this cost" is
   * worth its cost if one of them has a grade that fits.
   */
  paidWith(c: Query, ways: readonly PaidKind[]): number[] {
    return ways.flatMap((way) => (this.begun ? (c as Ctx).paid[way] : spendable(c, way)));
  }
  /**
   * The cards that this ability has done something to so far, other than for its cost. It takes that from what has
   * happened since it began: what was only tried, or came to something else, has left no trace there.
   */
  cardsOf(
    c: Query,
    deed: Deed,
    { from, to }: { from?: readonly Zone[]; to?: readonly Zone[] } = {},
  ): number[] {
    return c.g.s.history.slice(this.since).flatMap(({ event: e }) => {
      if (!DEEDS[deed](e) || ('by' in e && (!e.by || (e.by as Cause).cost))) return [];
      if (from && !('from' in e && from.includes(e.from))) return [];
      if (to && !('to' in e && to.includes(e.to))) return [];
      return e.type === 'soulCharged' ? e.cards : [e.uid];
    });
  }
}
/** The scene of an ability that begins to resolve now. */
export const beginning = (c: Query, it: number[] = []): Scene => new Scene(it, c.g.s.history.length);

export type Test = (c: Query, s: Scene) => boolean;
export type Count = (c: Query, s: Scene) => number;
/** "For every two …": how many times over that is. */
export const forEvery =
  (n: number, count: Count): Count =>
  (c, s) =>
    Math.floor(count(c, s) / n);
/** The number of whatever a condition has named, or of the part that a later one speaks of: "three or more Bases". */
export type Counted = (c: Query, s: Scene, which?: Which) => number;
export type Cards = (c: Query, s: Scene) => number[];
/** A description of a card. Some depend on the match: "with grade less than or equal to your vanguard". */
export type Which = (c: Query, s: Scene) => Filter;
/** A group of cards, such as "your opponent's front row rear-guards" or "cards in drop". */
export interface Group {
  of: Cards;
  whose: 'me' | 'opp';
  /** "It", "that unit": nothing at all if the choice before had nothing to choose from. */
  spokenOf?: true;
  /** "This unit", which may have gone somewhere else in the meantime. */
  itself?: true;
}
/** How many of a group are chosen. */
export type Quantity = Pick<ChooseOptions, 'upTo' | 'any'> & {
  n?: number;
  /** So many times over: "one of your rear-guards for every two cards in soul". */
  times?: Count;
};
/** "One of your opponent's rear-guards", "up to two cards from drop". */
interface Some extends Group {
  quantity: Quantity;
  distinct?: 'grade' | 'name';
  /** Whether two of them can be chosen together, where they need the same name, or different original ones. */
  together?: (c: Query, a: number, b: number) => boolean;
  /** What they have to be, if they are in a pile and not on circles. */
  wanted?: Which;
  /** The cards that they are among, which are all shown. */
  among?: Cards;
}

/** What becomes of chosen cards, by whose they are. It tells the player and the computer what the choice is about. */
export interface Fate {
  mine: Intent;
  theirs: Intent;
  verb?: Verb;
}
export interface Step {
  /** `after` is what follows it in the same ability. */
  // biome-ignore lint/suspicious/noConfusingVoidType: a step that asks nothing simply returns nothing.
  run(c: Ctx, s: Scene, after: readonly Step[]): Flow<unknown> | void;
  fate?: Fate;
  /** What something is done to, which "it" stands for from then on. */
  them?: Group;
  /** It shows the player the cards that were looked at. */
  shows?: true;
  /**
   * Whether it would come to nothing. A choice does nothing by itself: there it depends on what comes `after`, with all
   * that could be chosen as "it".
   */
  idle?: (c: Ctx, s: Scene, after: readonly Step[]) => boolean;
  /** Whether it can be done with the cards it is about. Nobody can decide on it otherwise. */
  possible?: (c: Ctx, s: Scene) => boolean;
  /** Steps that depend on something, such as a condition or a price. */
  if?: Test;
  cost?: Cost[];
  steps?: Step[];
  /** "You may …": the step that is optional. */
  may?: Step;
  /** "+10000 instead of +5000". */
  instead?: { stat: keyof Stats; from: number; to: number };
  /** "… instead of …": it means nothing without the sentence before it. */
  adds?: true;
  /** What it changes about a step before it, and does nothing else. */
  amends?: Amendment;
  /** What a later sentence may change about it. */
  open?: readonly (keyof Amendment)[];
  /** "At the end of that battle, …": what happens then. */
  waits?: { at: 'battleEnd' | 'turnEnd'; steps: Step[] };
}
/** What a sentence changes about the nearest step before it that is open to that. */
export interface Amendment {
  /** "Choose up to two cards instead of one." */
  quantity?: Quantity;
  /** "Look at five cards instead of three." */
  looks?: number;
  /** "You may call it as [Stand] instead of [Rest]." */
  stands?: true;
  /** "Bind that rear-guard instead of retiring it." */
  deed?: { steps: Step[]; question?: string };
}
/** A sentence of an effect. */
export interface Sentence {
  if?: Test;
  /** Begins with "Then": it only happens if what came before did. */
  follows?: boolean;
  cost?: Cost[];
  steps: Step[];
}

/** What is so as long as a [CONT] ability is active. It answers `false` if its condition is not met. */
// biome-ignore lint/suspicious/noConfusingVoidType: most states have no condition, and then return nothing.
export type State = (c: Cont, s: Scene) => boolean | void;

/** What a unit gets, other than for good. */
export interface Gift {
  stats?: (c: Query, s: Scene) => Stats;
  /** How many times over it is given: "+2000 for each …". */
  times?: Count;
  flags?: Flag[];
  /** The name of a quoted ability. */
  ability?: string;
  /** A bad thing to get. */
  harm?: boolean;
  instead?: Step['instead'];
  adds?: Step['adds'];
}

export interface Bullet {
  label: string;
  /** The circle that this line is for, where that makes the difference. */
  at?: Where;
  body: Sentence;
}

/** "If …, this card is only from <…>, and it gets all of the following." */
interface Heading {
  if: Test;
  /** What it says besides, whether or not the rest counts. */
  also: Ability[];
}
/** A line of "according to the grade of …": which numbers it is for. */
export interface Case {
  fits: (value: number, c: Query, s: Scene) => boolean;
  body: Sentence;
}

/** What has to be true of an event. `phase` is the one it happened in, if that is not now. */
export type EventTest = (e: GameEvent, c: Ctx, phase?: Phase) => boolean;
export interface Time {
  on: EventType[];
  self: boolean;
  /** Where the card has to be, if the timing itself says so. */
  where: Where | null;
  tests: EventTest[];
  /** The units it is about, if they are not the one the event is about. */
  about?: (e: GameEvent, c: Ctx) => number[];
}
export interface Head {
  where: Where | null;
  limit?: Limit;
  /** "Front Row (RC)" and conditions that stand before the ability. */
  if?: Test;
}

export interface Slots {
  n: number;
  digits: number;
  name: string;
  names: string[];
  race: string;
  races: string[];
  tag: string;
  /** The name of an ability, such as "Friend" or "[Fantôme Skill]". */
  keyword: string;
  paidcards: Cards;
  /** "Discarded", "put into soul": the cards that were given up like that for the cost. */
  spent: Cards;
  /** "A Chrono icon", as the mark of the cards that have it. */
  icon: string;
  order: Which;
  /** One card by what it is: a single description, or several with "or" between them. */
  card: Which;
  single: Which;
  /** "A grade 3 card", "one <Dragon>". */
  one: Which;
  adjective: Which;
  noun: Which;
  tail: Which;
  tails: Which;
  /** The same for units, by where they stand. */
  unit: Units;
  rank: Rank;
  place: Place;
  quantity: Quantity;
  some: Some;
  them: Group;
  /** Cards that the text has spoken of before: "it", "that unit", "the called unit". */
  that: Cards;
  count: Count;
  /** "The number of cards in soul". */
  number: Count;
  test: Test;
  tests: Test;
  event: Time;
  resource: Resource;
  phase: Phase;
  worlds: string[];
  statename: string;
  /** What can happen to a card, for timings that name two such things. */
  happening: Time;
  how: EventTest;
  bywhom: (by: Cause | null, c: Query, s: Scene) => boolean;
  hows: EventTest[];
  cost: Cost[];
  costs: Cost[];
  costlist: Cost[];
  until: Until;
  stat: keyof Stats;
  gift: Gift;
  gifts: Gift[];
  quoted: string;
  promise: string;
  spot: (c: Ctx) => CallOptions | undefined;
  /** "It is a normal unit", and what is done with a card that is one, or is not. */
  kind: (c: Query, uid: number, s: Scene) => boolean;
  way: { fate: Fate; go: (c: Ctx, uids: number[]) => Flow };
  tokenname: string;
  gaugename: string;
  markername: string;
  /** "This unit's", "its". */
  whose: Group;
  /** Something that goes on until some time, perhaps several times over. */
  lasting: (until: Until, times?: Count) => Step;
  lastings: ((until: Until, times?: Count) => Step)[];
  step: Step;
  steps: Step[];
  sentence: Sentence;
  sentences: Sentence[];
  /** The things to choose from after "perform one of the following", in the words that the player reads. */
  bullets: Bullet[];
  bullet: Bullet;
  /** "Four or more - Draw a card." */
  level: { from: number; body: Sentence };
  levels: { from: number; body: Sentence }[];
  case: Case;
  cases: Case[];
  state: State;
  clause: State;
  addition: State;
  additions: State;
  statement: State;
  states: State[];
  giftlevels: { from: number; gifts: Gift[] }[];
  /** What counts from so many cards on. */
  worldlevels: { from: number; state: State }[];
  zone: Where;
  head: Head;
  limit: Limit;
  ability: Ability;
  /** "If …, this card gets all of the following", which are the entries after it. */
  heading: Heading;
  terms: { cost?: Cost[]; if?: Test };
  skillname: string;
  entry: Ability[];
}
/** "Rear-guards with grade 2 or less", still without an owner. */
export interface Units {
  rank: Rank;
  which: Which;
}
export type Rank = 'units' | 'rears' | 'vanguard' | 'guardians';
export interface Place {
  cards: (c: Query, s: Scene, filter: Filter) => number[];
  whose: 'me' | 'opp';
  /** The zones it is in, for whatever came from there or went there. */
  zones: readonly Zone[];
  /** What a cost needs to know to take cards from there. */
  pile?: 'hand' | 'soul' | 'drop' | 'bind' | 'rears' | 'order';
  among?: Cards;
}
