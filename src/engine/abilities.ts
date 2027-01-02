/**
 * How printed abilities are written down. Card scripts are built only from these pieces:
 *
 *   auto(when.placed('RC'), { cost: [counterBlast(1)] }, function* (c) { … })   [AUTO]
 *   act('VC', { cost: [soulBlast(1)], limit: 'turn' }, function* (c) { … })      [ACT]
 *   cont('RC', (c) => { … })                                                     [CONT]
 *   play({ cost: [counterBlast(1)] }, function* (c) { … })                       "Play this with…"
 */
import type { Cont } from './board.ts';
import type { Ctx } from './ctx.ts';
import type { Query } from './query.ts';
import type { Flow, Price } from './questions.ts';
import {
  type CardState,
  type Discount,
  type EventOf,
  type EventType,
  type GameEvent,
  isBlank,
  type Placement,
} from './state.ts';
import type { Phase, Zone } from './types.ts';

export type ActiveZone =
  | 'VC'
  | 'RC'
  | 'GC'
  | 'hand'
  | 'drop'
  | 'soul'
  | 'damage'
  | 'bind'
  | 'order'
  | 'crest'
  | 'gauge'
  | 'gzone'
  | 'ride'
  | 'deck'
  | 'trigger'
  | 'under';
/** Where an ability works, written as on the card: `'VC'`, `'VC/RC'`, `'RC/hand/drop'`. */
export type Where = ActiveZone | `${ActiveZone}/${string}` | 'anywhere';

/** The places in each of these, taken apart only once. */
const places = new Map<Where, readonly string[]>();
function placesIn(where: Where): readonly string[] {
  let found = places.get(where);
  if (!found) {
    found = where.split('/');
    places.set(where, found);
  }
  return found;
}

export function isActiveIn(card: CardState, where: Where): boolean {
  const { zone, circle, beside } = card;
  // A heart is in no zone, and the abilities of an attached unit are those of the vanguard.
  if (isBlank(card) || zone === 'heart' || (zone === 'beside' && beside === 'attached')) return false;
  if (where === 'anywhere') return true;
  const onVanguard = circle === 'V' || zone === 'beside';
  const here = onVanguard ? 'VC' : zone === 'circle' ? 'RC' : zone === 'gc' ? 'GC' : zone;
  return placesIn(where).includes(here);
}

export interface Cost {
  /** Short description for buttons and prompts, e.g. `Counter-Blast 1`. */
  label: string;
  /** The description right now, where reductions can change it. Empty when nothing is left to pay. */
  describe?(c: Ctx): string;
  can(c: Ctx): boolean;
  /** Whether it need not be paid right now, which leaves nothing to ask about. */
  free?(c: Ctx): boolean;
  /** What it takes from supplies that other parts of the same cost may also need. */
  needs?(c: Ctx): Price;
  /** The price of every way to pay it, unless there is only one and `needs` says it all. */
  prices?(c: Ctx): Price[];
  // biome-ignore lint/suspicious/noConfusingVoidType: a payment that asks nothing simply returns nothing.
  pay(c: Ctx): Flow | void;
}

/**
 * - `turn`: [1/turn]
 * - `turn2`: [2/turn]
 * - `turnByName`: once per turn for this card name
 * - `unit`: once for this unit, which is a new one when its card comes again from somewhere else (4.1.8)
 * - `fight`: once per fight for this card name
 * - `divine`: a [Divine Skill]; one per fight among all of a player's cards
 * - `unique`: a [Unique Skill]; the same, but apart from those
 */
export type Limit = 'turn' | 'turn2' | 'turnByName' | 'unit' | 'fight' | 'divine' | 'unique';

export interface AbilityOptions {
  /** The "if …" part. Asked before the cost is paid; for [ACT], also to know whether it can be used. */
  if?: (c: Ctx) => boolean;
  /** Everything after [COST]. Paying is always the player's choice. */
  cost?: Cost[];
  /** "This cost is reduced by …". */
  less?: (c: Ctx) => Discount;
  /**
   * Whether nothing would come of using it now. Its player may do so all the same, since a payment can be good for
   * something by itself. The computer does not.
   */
  idle?: (c: Ctx) => boolean;
  /** Optional although it has no cost ("you may …" covering the whole effect). */
  may?: boolean;
  limit?: Limit;
  /**
   * [AUTO] only: goes ahead of other waiting abilities without asking for an order. For abilities where
   * nobody ever gains anything by waiting, such as charging energy.
   */
  ahead?: boolean;
  /**
   * Which printed ability this implements, counting from 1. Only needed when one printed ability takes
   * several scripted ones, or when they are written out of order.
   */
  text?: number;
  /** [ACT] only: it is the opponent who may use it, as with releasing prisoners. */
  foreign?: boolean;
  /** The name that stands in front of it, such as "Double Attack", by which other cards speak of it (17.16.14). */
  name?: string;
}

/**
 * What an ability does: at once, or as a flow if it asks somebody something. A result is ignored. It may be carried out
 * again from the beginning (see `midway.ts`), so it keeps nothing in mind outside of itself.
 */
export type Run = (c: Ctx) => Flow<unknown> | Generator<never, void, never> | void;

interface Common {
  /** Unique within the card. Assigned by `defineCards`. */
  key: string;
  text: number | null;
  options: AbilityOptions;
}

export interface AutoAbility extends Common {
  kind: 'auto';
  when: When;
  run: Run;
}
export interface ActAbility extends Common {
  kind: 'act';
  where: Where;
  run: Run;
}
export interface ContAbility extends Common {
  kind: 'cont';
  where: Where;
  apply: (c: Cont) => unknown;
}
/** The effect of an order card. */
export interface PlayAbility extends Common {
  kind: 'play';
  run: Run;
}
/** overDress and XoverDress: which sets of units this card may be stacked on. */
export interface DressAbility extends Common {
  kind: 'dress';
  /** XoverDress: the unit may go to any rear-guard circle, not only where its material lies (6.8.3). */
  anywhere: boolean;
  onto: (c: Query) => number[][];
}
/** "[Stride]-Stride Step-[COST][…]": what it costs to place this card on the vanguard. */
interface StrideAbility extends Common {
  kind: 'stride';
}
/** "[Call Cost][…]": what has to be paid whenever the card is called to a rear-guard circle (17.16.8). */
export interface CallCostAbility extends Common {
  kind: 'callCost';
  /** "Put this card on top of a unit with …": the units that it can be put on, if it goes nowhere else. */
  onto: ((c: Query) => number[]) | null;
}
/** The additional effect of an over trigger, used when a drive check reveals it. */
interface OverAbility extends Common {
  kind: 'over';
  run: Run;
}
/** Runs later on chosen cards; see `c.later`. */
export interface LaterAbility extends Common {
  kind: 'later';
  run: Run;
  /** It is about more than those cards, and happens even if none of them is left. */
  regardless: boolean;
}
/** Printed text with nothing to script, such as deck-building limits. Keeps numbering and audits honest. */
interface NoteAbility extends Common {
  kind: 'note';
}

export type Ability =
  | AutoAbility
  | ActAbility
  | ContAbility
  | PlayAbility
  | DressAbility
  | StrideAbility
  | CallCostAbility
  | OverAbility
  | LaterAbility
  | NoteAbility;

const common = (options: AbilityOptions = {}): Common => ({ key: '', text: options.text ?? null, options });

function split(a: AbilityOptions | Run, b?: Run): [AbilityOptions, Run] {
  return typeof a === 'function' ? [{}, a] : [a, b!];
}

export function auto(when: When, run: Run): AutoAbility;
export function auto(when: When, options: AbilityOptions, run: Run): AutoAbility;
export function auto(when: When, a: AbilityOptions | Run, b?: Run): AutoAbility {
  const [options, run] = split(a, b);
  return { ...common(options), kind: 'auto', when, run };
}

export function act(where: Where, options: AbilityOptions, run: Run): ActAbility {
  return { ...common(options), kind: 'act', where, run };
}

export function cont(where: Where, apply: (c: Cont) => unknown, options: AbilityOptions = {}): ContAbility {
  return { ...common(options), kind: 'cont', where, apply };
}

export function play(run: Run): PlayAbility;
export function play(options: AbilityOptions, run: Run): PlayAbility;
export function play(a: AbilityOptions | Run, b?: Run): PlayAbility {
  const [options, run] = split(a, b);
  return { ...common(options), kind: 'play', run };
}

export const overDress = (onto: (c: Query) => number[][]): DressAbility => ({
  ...common(),
  kind: 'dress',
  anywhere: false,
  onto,
});
/** `onto` lists every set of rear-guards that may lie beneath it. */
export const xoverDress = (onto: (c: Query) => number[][]): DressAbility => ({
  ...overDress(onto),
  anywhere: true,
});
export const stride = (...cost: Cost[]): StrideAbility => ({ ...common({ cost }), kind: 'stride' });
export const callCost = (cost: Cost[], onto: CallCostAbility['onto'] = null): CallCostAbility => ({
  ...common({ cost }),
  kind: 'callCost',
  onto,
});
export const additionalEffect = (run: Run): OverAbility => ({ ...common(), kind: 'over', run });
export const later = (run: Run, regardless = false): LaterAbility => ({
  ...common(),
  kind: 'later',
  run,
  regardless,
});
export const note = (options: AbilityOptions = {}): NoteAbility => ({ ...common(options), kind: 'note' });
/** An ability with a name in front of it. */
export const named = (ability: Ability, name: string): Ability =>
  ({ ...ability, options: { ...ability.options, name } }) as Ability;

/** Where the card has to be for an ability to work, if the ability says so. */
export const whereOf = (a: Ability): Where | null => {
  if (a.kind === 'auto') return a.when.where;
  return a.kind === 'act' || a.kind === 'cont' ? a.where : null;
};

// ── Timings ──────────────────────────────────────────────────────────────────────────────────────

export interface When {
  on: EventType[];
  /** The event has to be about the card itself. */
  self: boolean;
  /** Where the card must be. `null` when the event itself settles that, as with "is retired". */
  where: Where | null;
  test?: (e: GameEvent, c: Ctx) => boolean;
}

type Test<T extends EventType> = (e: EventOf<T>, c: Ctx) => boolean;

function on<T extends EventType>(
  type: T,
  self: boolean,
  where: Where | null,
  ...tests: (Test<T> | undefined)[]
): When {
  const active = tests.filter((t): t is Test<T> => t !== undefined);
  return {
    on: [type],
    self,
    where,
    test: active.length ? (e, c) => active.every((t) => t(e as EventOf<T>, c)) : undefined,
  };
}

/** A card that has left its circle and come back is a new unit, which took no part in the battle. */
const tookPart = (c: Ctx, units: number[]): boolean => units.includes(c.self) && c.g.tookPart(c.self);

/** Every timing used on cards. The comments quote the wording each one stands for. */
export const when = {
  /** "When this unit is placed on (VC)/(RC)". Add `how`/`from` for "from hand", "by riding" and so on. */
  placed: (where: 'VC' | 'RC' | 'VC/RC', test?: Test<'placed'>): When => on('placed', true, where, test),
  placedFrom: (zone: Zone, where: 'VC' | 'RC' | 'VC/RC' = 'RC', test?: Test<'placed'>): When =>
    on('placed', true, where, (e) => e.from === zone, test),
  placedBy: (how: Placement[], where: 'VC' | 'RC' | 'VC/RC', test?: Test<'placed'>): When =>
    on('placed', true, where, (e) => how.includes(e.how), test),
  /** "When this unit is placed on (RC) other than during the battle phase". */
  placedOutsideBattle: (test?: Test<'placed'>): When =>
    on('placed', true, 'RC', (_, c) => c.phase !== 'battle', test),
  /** "When this unit is rode upon", optionally by a particular card. `e.by` is the new vanguard. */
  rodeUpon: (test?: Test<'rodeUpon'>): When => on('rodeUpon', true, null, test),
  /** "When this unit is put on (GC)". */
  guards: (test?: Test<'guarded'>): When => on('guarded', true, 'GC', test),
  /** "When this unit attacks". */
  attacks: (where: 'VC' | 'RC' | 'VC/RC', test?: Test<'attacked'>): When => on('attacked', true, where, test),
  /** "When this unit attacks a vanguard". */
  attacksVanguard: (where: 'VC' | 'RC' | 'VC/RC', test?: Test<'attacked'>): When =>
    on('attacked', true, where, (e, c) => e.targets.includes(c.oppVg), test),
  /** "When this unit attacks a grade N or greater unit". */
  attacksGrade: (where: 'VC' | 'RC' | 'VC/RC', min: number, test?: Test<'attacked'>): When =>
    on('attacked', true, where, (e, c) => e.targets.some((t) => c.grade(t) >= min), test),
  /** "When your vanguard attacks": the ability belongs to another card. */
  vanguardAttacks: (where: Where, test?: Test<'attacked'>): When =>
    on('attacked', false, where, (e, c) => e.uid === c.vg, test),
  /** "At the beginning of the guard step". `e.uid` is the attacking unit. */
  guardStep: (where: Where, test?: Test<'guardStep'>): When => on('guardStep', false, where, test),
  /** "When this unit is attacked". */
  attacked: (where: 'VC' | 'RC' | 'VC/RC', test?: Test<'attacked'>): When =>
    on('attacked', false, where, (e, c) => e.targets.includes(c.self), test),
  /** "When this unit boosts". `e.attacker` is the unit it boosts. */
  boosts: (test?: Test<'boosted'>): When => on('boosted', true, 'RC', test),
  /** "When this unit's attack hits (a vanguard)". */
  hits: (where: 'VC' | 'RC' | 'VC/RC', test?: Test<'hit'>): When => on('hit', true, where, test),
  hitsVanguard: (where: 'VC' | 'RC' | 'VC/RC', test?: Test<'hit'>): When =>
    on('hit', true, where, (e) => e.vanguard, test),
  /** "When the attack this unit boosted hits (a vanguard)". */
  boostedHits: (test?: Test<'hit'>): When =>
    on('hit', false, 'RC', (e, c) => e.boosters.includes(c.self), test),
  /** "At the end of the battle this unit attacked". */
  attackEnds: (where: 'VC' | 'RC' | 'VC/RC', test?: Test<'battleEnded'>): When =>
    on('battleEnded', true, where, test),
  /** "At the end of the battle this unit boosted". */
  boostEnds: (test?: Test<'battleEnded'>): When =>
    on('battleEnded', false, 'RC', (e, c) => tookPart(c, e.boosters), test),
  /** "At the end of the battle this unit attacked or boosted". */
  battleEnds: (test?: Test<'battleEnded'>): When =>
    on('battleEnded', false, 'RC', (e, c) => tookPart(c, [e.uid, ...e.boosters]), test),
  /** "At the end of the battle your vanguard attacked". */
  vanguardAttackEnds: (where: Where, test?: Test<'battleEnded'>): When =>
    on('battleEnded', false, where, (e, c) => e.side === c.me && e.uid === c.vg, test),
  /** "When your drive check reveals …". `e.uid` is the revealed card. */
  driveChecks: (where: Where, test?: Test<'driveChecked'>): When =>
    on('driveChecked', false, where, (e, c) => e.side === c.me, test),
  /** "When this card is discarded from hand". */
  discarded: (test?: Test<'discarded'>): When => on('discarded', true, null, test),
  /** "When this unit is retired" (from a rear-guard circle). */
  retired: (test?: Test<'retired'>): When => on('retired', true, null, (e) => e.circle !== null, test),
  /** "When this card is put into soul / the order zone / drop …". */
  movedTo: (zone: Zone, test?: Test<'moved'>): When => on('moved', true, null, (e) => e.to === zone, test),
  /** "At the beginning of your … phase". */
  phaseStarts: (phase: Phase, where: Where, test?: Test<'phase'>): When =>
    on('phase', false, where, (e, c) => e.phase === phase && e.side === c.me, test),
  /** "At the end of your turn". */
  turnEnds: (where: Where, test?: Test<'turnEnding'>): When =>
    on('turnEnding', false, where, (e, c) => e.side === c.me, test),
  /** "When you play an order". */
  orderPlayed: (where: Where, test?: Test<'orderPlayed'>): When =>
    on('orderPlayed', false, where, (e, c) => e.side === c.me, test),
  /** "When this unit [Stand]" by an effect. */
  stands: (test?: Test<'stood'>): When => on('stood', true, 'VC/RC', test),
  /** "When this unit is chosen by the ability of …". */
  chosen: (where: Where, test?: Test<'chosen'>): When => on('chosen', true, where, test),
  /** Any other timing: something happens elsewhere while this card is in `where`. */
  event: <T extends EventType>(type: T, where: Where, test?: Test<T>): When => on(type, false, where, test),
  /** Any other timing about this very card, wherever it is. */
  own: <T extends EventType>(type: T, test?: Test<T>): When => on(type, true, null, test),
  /** A named event raised by a script with `c.raise`. */
  custom: (name: string, where: Where, test?: Test<'custom'>): When =>
    on('custom', false, where, (e) => e.name === name, test),
};

// ── Card scripts ─────────────────────────────────────────────────────────────────────────────────

export interface CardScript {
  abilities: Ability[];
  /** Abilities this card can hand to units, or schedule for later, by name. */
  grants: Record<string, Ability>;
  /** Only the paragraphs that nobody else has. The others are read from the text. */
  partly?: true;
}

type ScriptInput = Ability[] | (Partial<CardScript> & Pick<CardScript, 'abilities'>);

/** Registers scripts by card id, numbering abilities in printed order. */
export function defineCards(cards: Record<string, ScriptInput>): Record<string, CardScript> {
  const out: Record<string, CardScript> = {};
  for (const [id, input] of Object.entries(cards)) {
    const {
      abilities,
      grants = {},
      partly,
    }: Partial<CardScript> & Pick<CardScript, 'abilities'> = Array.isArray(input)
      ? { abilities: input }
      : input;
    let printed = 0;
    abilities.forEach((ability, index) => {
      const numbered = !['dress', 'callCost', 'over', 'play'].includes(ability.kind);
      if (ability.options.text !== undefined) printed = ability.options.text;
      else if (numbered) printed += 1;
      ability.key = String(index + 1);
      ability.text = numbered || ability.options.text !== undefined ? printed : null;
    });
    for (const [name, ability] of Object.entries(grants)) {
      ability.key = name;
      ability.text = ability.options.text ?? null;
    }
    out[id] = { abilities, grants, ...(partly && { partly }) };
  }
  return out;
}
