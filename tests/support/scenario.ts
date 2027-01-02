/**
 * Sets up any board and plays it forward, for testing a card in a few lines:
 *
 *   const t = scenario({ me: { V: 'D-BT02/001', FL: 'D-BT02/028', damage: 3 }, opp: { FR: 'D-SD01/006' } });
 *   t.battle().attack('FL', 'V').yes().pick('FR');
 *   expect(t.opp.at('FR')).toBeNull();
 *
 * Cards are named by id. Whatever is not given gets a harmless default.
 */
import { cardDb } from '#cards';
import {
  type Answer,
  type CardDb,
  type CardDef,
  type Circle,
  type Decision,
  type DecisionKind,
  type DecisionOf,
  type ListZone,
  Match,
  other,
  type RearCircle,
  type Side,
} from '#engine';
import type { CardScript } from '#engine/abilities.ts';
import { seedRng } from '#engine/rng.ts';
import { addCard, BUDDY_SOUL, type CardState, emptyState, type Flag, type GameEvent } from '#engine/state.ts';

type Cards = string[] | number;

export interface SideSetup extends Partial<Record<Circle, string>> {
  hand?: Cards;
  /** Top of the deck first. A number, or anything short of 20 cards, is filled up with blank units. */
  deck?: Cards;
  ride?: string[];
  soul?: Cards;
  /** Cards in the soul that were in the ride deck. */
  fromRide?: Cards;
  drop?: Cards;
  /** Face-up damage. */
  damage?: Cards;
  /** Face-down damage, in addition to `damage`. */
  spent?: number;
  bind?: Cards;
  /** Face down in the G zone, and cards that lie there face up already. */
  gzone?: Cards;
  strode?: Cards;
  /** Cards bound face down, in addition to `bind`. */
  boundFaceDown?: Cards;
  order?: Cards;
  /** Cards conducting Training, in addition to `order`. */
  training?: Cards;
  /** Arms that the vanguard holds already. */
  arms?: string[];
  /** The other vanguard of a legion. */
  mate?: string;
  energy?: number;
  /** Gauges by their kind. Those of a card, such as plant gauges, belong to the unit on this circle. */
  gauges?: Record<string, Cards>;
  gaugesOn?: Circle;
  /** Circles whose units start at [Rest]. */
  rested?: Circle[];
  /** Crests next to the Energy Generator. */
  crest?: string[];
  /** Leaves out the Energy Generator every side otherwise has. */
  noCrest?: boolean;
  /** Cards beneath a unit, as its originalDress. */
  under?: Partial<Record<Circle, string[]>>;
  /** The same as its Buddy Soul. */
  buddySoul?: Partial<Record<Circle, string[]>>;
  /** Names of the markers on this side's circles. */
  markers?: Partial<Record<Circle, string[]>>;
}

export interface Setup {
  me?: SideSetup;
  opp?: SideSetup;
  /** Even turns belong to the player who went second. Defaults to 6, with you going second. */
  turn?: number;
  /** Defaults to `main`. */
  phase?: 'ride' | 'main' | 'battle' | 'end';
  /** Whose turn it is. Defaults to yours. */
  active?: 'me' | 'opp';
  /** Set when the phase's "at the beginning of …" abilities should still happen. */
  fresh?: boolean;
}

/** The ids of units without abilities or triggers, one of each grade. They also fill gaps. */
export const G0 = 'BLANK/0';
export const G1 = 'BLANK/1';
export const G2 = 'BLANK/2';
export const G3 = 'BLANK/3';
const blank = (id: string, grade: number): CardDef => ({
  id,
  name: `Blank Grade ${grade}`,
  nation: null,
  kind: 'unit',
  grade,
  power: [6000, 8000, 10_000, 13_000][grade]!,
  shield: grade === 3 ? null : 5000,
  critical: 1,
  drive: grade === 3 ? 2 : 1,
  ...(grade <= 1 && { boost: true as const }),
  ...(grade === 2 && { intercept: true as const }),
  text: [],
  rarity: '',
  lines: [],
});
const BLANKS = new Map<string, CardDef>([G0, G1, G2, G3].map((id, grade) => [id, blank(id, grade)]));
/** Cards a test makes up for itself. */
export const extraCards = new Map<string, { def: CardDef; script: CardScript }>();
const db: CardDb = {
  def: (id) => BLANKS.get(id) ?? extraCards.get(id)?.def ?? cardDb.def(id),
  script: (id) => extraCards.get(id)?.script ?? cardDb.script(id),
  marker: (name) => cardDb.marker?.(name),
};

export class SideHandle {
  readonly match: Match;
  readonly side: Side;
  constructor(match: Match, side: Side) {
    this.match = match;
    this.side = side;
  }
  private get player() {
    return this.match.game.s.players[this.side];
  }
  /** Card id on a circle, or `null`. */
  at(circle: Circle): string | null {
    const uid = this.player.circles[circle];
    return uid === null ? null : this.match.game.card(uid).def;
  }
  uid(circle: Circle): number {
    const uid = this.player.circles[circle];
    if (uid === null) throw new Error(`nothing on ${circle}`);
    return uid;
  }
  power(circle: Circle): number {
    return this.match.game.power(this.uid(circle));
  }
  critical(circle: Circle): number {
    return this.match.game.critical(this.uid(circle));
  }
  drive(circle: Circle = 'V'): number {
    return this.match.game.drive(this.uid(circle));
  }
  rested(circle: Circle): boolean {
    return this.match.game.card(this.uid(circle)).rest;
  }
  has(circle: Circle, flag: Flag): boolean {
    return this.match.game.has(this.uid(circle), flag);
  }
  /** The states of a unit, as both players see them. */
  states(circle: Circle): string[] {
    return this.match.view(this.side).cards[this.uid(circle)]!.states ?? [];
  }
  /** What the unit that came to the guardian circle last is worth there. */
  get shield(): number {
    const guardian = this.player.gc.at(-1);
    if (guardian === undefined) throw new Error('nobody is guarding');
    return this.match.game.shield(guardian);
  }
  /** Card ids in a zone, in order. */
  zone(zone: ListZone): string[] {
    return this.player[zone].map((u) => this.match.game.card(u).def);
  }
  count(zone: ListZone): number {
    return this.player[zone].length;
  }
  get faceUpDamage(): number {
    return this.player.damage.filter((u) => this.match.game.card(u).up).length;
  }
  get boundFaceDown(): number {
    return this.player.bind.filter((u) => !this.match.game.card(u).up).length;
  }
  get energy(): number {
    return this.player.energy;
  }
  get markers(): Partial<Record<Circle, string[]>> {
    return this.player.markers;
  }
}

export class Scenario {
  readonly match: Match;
  readonly me: SideHandle;
  readonly opp: SideHandle;

  constructor(match: Match) {
    this.match = match;
    this.me = new SideHandle(match, 0);
    this.opp = new SideHandle(match, 1);
  }

  /** The open question. Fails if nobody is being asked. */
  get asking(): Decision {
    const d = this.match.decisions[0];
    if (!d) throw new Error('nobody is being asked anything');
    return d;
  }
  expect<K extends DecisionKind>(kind: K, side?: 'me' | 'opp'): DecisionOf<K> {
    const d = this.asking;
    if (d.kind !== kind)
      throw new Error(`expected a ${kind} question, but got ${d.kind}: ${JSON.stringify(d).slice(0, 300)}`);
    if (side && d.side !== (side === 'me' ? 0 : 1)) throw new Error(`expected ${side} to be asked`);
    return d as DecisionOf<K>;
  }
  answer(answer: Answer): this {
    this.match.answer(this.asking.side, answer);
    return this;
  }
  /** Whose turn it is. */
  get active(): 'me' | 'opp' {
    return this.match.game.s.active === 0 ? 'me' : 'opp';
  }
  /** While somebody may guard: the power of the attack, and what stands against it. */
  get attacking(): number {
    return this.expect('guard').targets[0]!.attack;
  }
  get defending(): number {
    return this.expect('guard').targets[0]!.defence;
  }
  /** The ids of cards that a question names by their numbers. */
  ids(uids: number[]): string[] {
    return uids.map((uid) => this.match.game.card(uid).def);
  }

  private handle(side: Side): SideHandle {
    return side === 0 ? this.me : this.opp;
  }
  /** Finds a card by circle (yours unless it belongs to the other side of the question) or by id. */
  private find(what: string | number, among: number[]): number {
    if (typeof what === 'number') return what;
    const g = this.match.game;
    const uid = among.find((u) => g.card(u).circle === what) ?? among.find((u) => g.card(u).def === what);
    if (uid === undefined)
      throw new Error(`${what} is not among ${among.map((u) => g.card(u).circle ?? g.card(u).def)}`);
    return uid;
  }

  /** Finds several cards, never the same one twice. */
  private findAll(what: string[], among: number[]): number[] {
    const left = among.slice();
    return what.map((w) => {
      const uid = this.find(w, left);
      left.splice(left.indexOf(uid), 1);
      return uid;
    });
  }

  // ── Answers ──────────────────────────────────────────────────────────────────────────────────

  yes(): this {
    this.expect('option');
    return this.answer({ kind: 'option', picks: [0] });
  }
  no(): this {
    this.expect('option');
    return this.answer({ kind: 'option', picks: [1] });
  }
  /** Picks options by position, starting at 0, or by some of their words. */
  choose(...what: (number | string)[]): this {
    const { options } = this.expect('option');
    const picks = what.map((w) => (typeof w === 'number' ? w : options.findIndex((o) => o.includes(w))));
    if (picks.includes(-1)) throw new Error(`${what} is not among ${options}`);
    return this.answer({ kind: 'option', picks });
  }
  /** Picks cards by circle or id; nothing means declining. */
  pick(...what: string[]): this {
    return this.answer({ kind: 'cards', cards: this.findAll(what, this.expect('cards').from) });
  }
  to(circle: RearCircle): this {
    this.expect('circle');
    return this.answer({ kind: 'circle', circle });
  }
  /** Hands out a trigger's bonus. */
  trigger(power: Circle, critical: Circle = power): this {
    const d = this.expect('trigger');
    return this.answer({
      kind: 'trigger',
      power: this.find(power, d.units),
      ...(d.critical && { critical: this.find(critical, d.units) }),
    });
  }
  /** Resolves a waiting ability of the given card first. */
  first(id: string): this {
    const d = this.expect('stack');
    return this.answer({ kind: 'stack', pick: d.items.findIndex((i) => i.def === id) });
  }

  // ── Your turn ────────────────────────────────────────────────────────────────────────────────

  call(id: string, circle: RearCircle): this {
    const d = this.expect('main');
    return this.answer({ kind: 'main', do: 'call', uid: this.find(id, d.call), circle });
  }
  /** Uses an [ACT] ability of the card on a circle, or of a card by id. `key` picks one of several. */
  act(what: string, key?: string): this {
    const d = this.expect('main');
    const uid = this.find(
      what,
      d.act.map((a) => a.uid),
    );
    const options = d.act.filter((a) => a.uid === uid && (!key || a.key === key));
    if (options.length !== 1)
      throw new Error(`${options.length} abilities match; keys: ${options.map((o) => o.key)}`);
    return this.answer({ kind: 'main', do: 'act', uid, key: options[0]!.key });
  }
  /** The [ACT] abilities of the card on a circle, or of a card by id, that can be used. */
  acts(what: string): DecisionOf<'main'>['act'] {
    return this.expect('main').act.filter(({ uid }) => {
      const { circle, def } = this.match.game.card(uid);
      return circle === what || def === what;
    });
  }
  canAct(what: string): boolean {
    return this.acts(what).length > 0;
  }
  play(id: string): this {
    const d = this.expect('main');
    return this.answer({ kind: 'main', do: 'order', uid: this.find(id, d.order) });
  }
  /** Stacks a card from hand on units, by circle. The stack goes to the first circle named. */
  dress(id: string, ...onto: RearCircle[]): this {
    return this.dressAt(onto[0]!, id, ...onto);
  }
  /** The same on any circle, as an XoverDress may. */
  dressAt(circle: RearCircle, id: string, ...onto: RearCircle[]): this {
    const d = this.expect('main');
    const uid = this.find(
      id,
      d.dress.map((x) => x.uid),
    );
    return this.answer({ kind: 'main', do: 'dress', uid, onto: onto.map((c) => this.me.uid(c)), circle });
  }
  ride(id: string, discard?: string): this {
    const d = this.expect('ride');
    const uid = this.find(id, [...d.hand, ...d.deck]);
    return this.answer({
      kind: 'ride',
      uid,
      ...(d.deck.includes(uid) &&
        d.discard.length && { discard: discard ? this.find(discard, d.discard) : d.discard[0]! }),
    });
  }
  stride(id: string): this {
    return this.answer({ kind: 'stride', uid: this.find(id, this.expect('stride').units) });
  }
  /** Ends the main phase. */
  battle(): this {
    if (this.asking.kind === 'main') this.answer({ kind: 'main', do: 'end' });
    return this;
  }
  /** As if this many attacks more had already been made this turn, all of them on the same unit if one is named. */
  afterAttacks(n: number, target?: Circle): this {
    const { active, history, phase } = this.match.game.s;
    const targets = target ? [this.handle(active === 0 ? 1 : 0).uid(target)] : [];
    for (let i = 0; i < n; i++) {
      const event: GameEvent = {
        type: 'attacked',
        uid: 0,
        side: active,
        circle: 'V',
        targets,
        boosters: [],
      };
      history.push({ event, phase, life: 0, def: '' });
    }
    this.match.game.touch();
    return this;
  }
  attack(from: Circle, target: Circle, boost = false): this {
    const d = this.expect('battle');
    const attacker = this.handle(d.side).uid(from);
    return this.answer({
      kind: 'battle',
      attacker,
      target: this.handle(d.side === 0 ? 1 : 0).uid(target),
      boost,
    });
  }
  /** Ends the battle phase, and with it the turn. */
  endTurn(): this {
    if (this.asking.kind === 'main') this.battle();
    if (this.asking.kind === 'battle') this.answer({ kind: 'battle', attacker: null });
    return this;
  }

  // ── Guarding ─────────────────────────────────────────────────────────────────────────────────

  guard(...what: string[]): this {
    const d = this.expect('guard');
    return this.answer({
      kind: 'guard',
      do: 'guard',
      cards: this.findAll(what, [...d.hand, ...d.intercept, ...Object.values(d.company).flat()]),
    });
  }
  blitz(id: string): this {
    const d = this.expect('guard');
    return this.answer({ kind: 'guard', do: 'blitz', uid: this.find(id, d.blitz) });
  }
  noGuard(): this {
    if (this.match.decisions[0]?.kind === 'guard') this.answer({ kind: 'guard', do: 'done' });
    return this;
  }

  /**
   * Answers questions with simple defaults (use whatever is good for something, take the first legal choice, never
   * guard) until one of the given kind comes up, or the match ends.
   */
  until(...kinds: DecisionKind[]): this {
    for (let i = 0; i < 500 && this.match.decisions.length; i++) {
      const d = this.asking;
      if (kinds.includes(d.kind)) return this;
      const tries = defaultAnswers(d);
      const legal = tries.find((a) => this.match.whyIllegal(d.side, a) === null);
      if (!legal) throw new Error(`no default answer for ${JSON.stringify(d).slice(0, 300)}`);
      this.answer(legal);
    }
    return this;
  }
}

function defaultAnswers(d: Decision): Answer[] {
  switch (d.kind) {
    case 'first':
      return [{ kind: 'first', first: true }];
    case 'mulligan':
      return [{ kind: 'mulligan', cards: [] }];
    case 'ride':
      return [{ kind: 'ride', uid: null }];
    case 'stride':
      return [{ kind: 'stride', uid: null }];
    case 'main':
      return [{ kind: 'main', do: 'end' }];
    case 'battle':
      return [{ kind: 'battle', attacker: null }];
    case 'guard':
      return [{ kind: 'guard', do: 'done' }];
    case 'cards':
      return [
        { kind: 'cards', cards: d.from.slice(0, d.max) },
        ...d.from.map((u): Answer => ({ kind: 'cards', cards: [u] })),
        { kind: 'cards', cards: [] },
      ];
    case 'circle':
      return [{ kind: 'circle', circle: d.circles[0]! }];
    case 'option':
      if (d.idle) return [{ kind: 'option', picks: [1] }];
      return [{ kind: 'option', picks: Array.from({ length: Math.max(1, d.min) }, (_, i) => i) }];
    case 'trigger':
      return [{ kind: 'trigger', power: d.units[0]!, critical: d.units[0]! }];
    case 'arrange':
      return [{ kind: 'arrange', cards: d.cards }];
    case 'stack':
      return [{ kind: 'stack', pick: 0 }];
  }
}

export function scenario(setup: Setup = {}): Scenario {
  const { me = {}, opp = {}, phase = 'main', fresh = false } = setup;
  const active: Side = setup.active === 'opp' ? 1 : 0;
  const turn = setup.turn ?? 6;
  const first = turn % 2 === 1 ? active : other(active);
  const state = Object.assign(emptyState(seedRng('scenario'), first), { turn, active, phase, begun: !fresh });
  for (const side of [0, 1] as const) {
    const s = side === 0 ? me : opp;
    const player = state.players[side];
    const make = (def: string, extra: Partial<CardState>): number => {
      db.def(def);
      return addCard(state, def, side, 'deck', extra);
    };
    const fill = (zone: ListZone, cards: Cards | undefined, extra: Partial<CardState> = {}): void => {
      for (const def of typeof cards === 'number' ? Array<string>(cards).fill(G1) : (cards ?? []))
        player[zone].push(make(def, { zone, ...extra }));
    };
    for (const circle of ['V', 'FL', 'FR', 'BL', 'BC', 'BR'] as const) {
      const def = s[circle] ?? (circle === 'V' ? G3 : undefined);
      if (!def) continue;
      const uid = make(def, { zone: 'circle', circle, rest: s.rested?.includes(circle) ?? false });
      player.circles[circle] = uid;
      state.cards[uid]!.under = (s.under?.[circle] ?? []).map((below) => make(below, { zone: 'under' }));
      fill('gauge', s.buddySoul?.[circle], { gauge: { name: BUDDY_SOUL, of: uid } });
    }
    fill('deck', s.deck);
    fill('deck', Math.max(0, 20 - player.deck.length));
    fill('hand', s.hand);
    fill('ride', s.ride, { up: false, home: 'ride' });
    fill('soul', s.soul);
    fill('soul', s.fromRide, { home: 'ride' });
    fill('drop', s.drop);
    fill('damage', s.damage);
    fill('damage', s.spent ?? 0, { up: false });
    fill('bind', s.bind);
    fill('bind', s.boundFaceDown, { up: false });
    fill('order', s.order);
    fill('order', s.training, { marks: { training: 1 } });
    fill('beside', s.arms, { beside: 'arms' });
    fill('beside', s.mate ? [s.mate] : [], { beside: 'mate' });
    fill('gzone', s.gzone, { up: false });
    fill('gzone', s.strode);
    const of = s.gaugesOn && player.circles[s.gaugesOn]!;
    for (const [name, cards] of Object.entries(s.gauges ?? {}))
      fill('gauge', cards, { gauge: { name, ...(of && { of }) } });
    if (!s.noCrest) fill('crest', ['DZ-TD01/005', ...(s.crest ?? [])]);
    player.energy = s.energy ?? 0;
    player.markers = { ...s.markers };
  }
  return new Scenario(Match.resume({ state, since: [] }, db));
}
