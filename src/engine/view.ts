/**
 * What one player is allowed to see. This is the only form in which a match leaves the engine, so hidden
 * cards cannot leak to an opponent, the interface or the network.
 */
import { mostPerTrigger } from './checks.ts';
import type { Game } from './game.ts';
import type { Decision } from './questions.ts';
import {
  type Beside,
  BUDDY_SOUL,
  type Flag,
  type Gauge,
  GROWTH_FACTOR,
  isBlank,
  type LossReason,
} from './state.ts';
import { usedUp } from './timing.ts';
import {
  type BattleStep,
  type Circle,
  canGuard,
  forLists,
  LIST_ZONES,
  type ListZone,
  type Phase,
  type Side,
  type Zone,
} from './types.ts';

export interface CardView {
  uid: number;
  /** Printed card. Missing when this player may not know what the card is. */
  def?: string;
  owner: Side;
  side: Side;
  zone: Zone;
  circle: Circle | null;
  rest: boolean;
  up: boolean;
  /** A locked card, which is no unit. */
  locked?: true;
  /** What lies beneath it: its originalDress or its growth factor. */
  under?: number[];
  /** The cards of its Buddy Soul, which lie beneath it as well. */
  buddySoul?: number[];
  gauge?: Gauge;
  /** What it lies beside the vanguard as, or is being played as. */
  beside?: Beside;
  /**
   * Current values, for units on the field and guardians. They can be below zero. Your own hand has `grade` and
   * `shield`; during an opposing attack that is what the card would be worth as a guardian.
   */
  power?: number;
  critical?: number;
  drive?: number;
  shield?: number;
  grade?: number;
  flags?: Flag[];
  /** The unit that goes to the guardian circle whenever this one does. */
  companion?: number;
  marks?: Record<string, number>;
  /** Named states it is in, such as "Malwyrm". */
  states?: string[];
  /** Its Arcana, which its player can have markers of. */
  arcana?: string[];
  /** Abilities for once a turn that it has used, by the number of their paragraph. */
  used?: number[];
}

/**
 * What is left of a main deck for somebody who cannot see all of it: in the deck, in the other player's hand, or face
 * down. Every deck has the same number of triggers, so anybody at the table could count this.
 */
export interface Unseen {
  cards: number;
  /** How many of these are triggers, of any kind. */
  triggers: number;
  /** An over trigger could be among them. Whether the deck has one at all, only its owner knows. */
  over: boolean;
}

export interface SideView extends Record<Exclude<ListZone, 'deck'>, number[]> {
  /** How many cards are left. */
  deck: number;
  /** The printed card on top of it, while that lies face up. */
  top: string | null;
  circles: Record<Circle, number | null>;
  energy: number;
  markers: Partial<Record<Circle, string[]>>;
  loseAt: number;
  /** The most that one of their triggers can give. An over trigger gives far more, and counts apart from the others. */
  triggerPower: number;
  unseen: Unseen;
  personaRode: boolean;
  divineUsed: boolean;
  /** The order zone is also regarded as memory (17.14.1). */
  memory: boolean;
  /** Named states this player is in, such as "Final Rush". */
  states: string[];
  /** Everything else that currently applies to this player as a whole: the card and the paragraph that say so. */
  effects: { def: string; text: number | null }[];
}

export interface PlayerView {
  you: Side;
  turn: number;
  first: Side;
  active: Side;
  phase: Phase;
  cards: Record<number, CardView>;
  sides: [SideView, SideView];
  battle: {
    step: BattleStep;
    side: Side;
    attacker: number;
    boosters: number[];
    attack: number;
    targets: { uid: number; defence: number }[];
  } | null;
  winner: Side | null;
  reason: LossReason | null;
}

/** A growth factor lies beneath its unit and not with the gauges (17.15.6.2). */
const isGrowthFactor = (g: Game, uid: number): boolean => g.card(uid).gauge?.name === GROWTH_FACTOR;

function cardView(g: Game, uid: number, known: boolean): CardView {
  const c = g.card(uid);
  const view: CardView = {
    uid,
    owner: c.owner,
    side: c.side,
    zone: isGrowthFactor(g, uid) ? 'under' : c.zone,
    circle: c.circle,
    rest: c.rest,
    up: c.up,
  };
  if (c.locked) view.locked = true;
  if (!known) return view;
  view.def = c.def;
  const under = c.under.concat(g.growthFactorOf(uid) ?? []);
  if (under.length) view.under = under;
  if (c.gauge) view.gauge = { ...c.gauge };
  if (c.beside) view.beside = c.beside;
  if ((c.zone === 'circle' && g.isUnit(uid)) || c.zone === 'gc') {
    view.power = g.power(uid);
    view.critical = g.critical(uid);
    view.shield = g.shield(uid);
    view.grade = g.grade(uid);
    if (c.circle === 'V' || g.has(uid, 'drives')) view.drive = g.drive(uid);
    view.flags = [...g.values(uid).flags];
    const companion = g.companionOf(uid);
    if (companion !== undefined) view.companion = companion;
  }
  if (Object.keys(c.marks).length) view.marks = { ...c.marks };
  const { states, arcana } = g.values(uid);
  if (states.length) view.states = [...new Set(states)];
  if (arcana.length) view.arcana = [...new Set(arcana)];
  if (c.zone === 'circle') {
    const used = usedUp(g, uid);
    if (used.length) view.used = used;
  }
  return view;
}

/** The named states a player is in. */
const statesOf = (g: Game, side: Side): string[] => [
  ...new Set(g.s.mods.filter((m) => m.side === side).flatMap((m) => m.state ?? [])),
  ...g.rules(side).buddies.map((name) => `Buddy Monster: ${name}`),
];
const isBuddySoul = (g: Game, uid: number): boolean => g.card(uid).gauge?.name === BUDDY_SOUL;

/** What applies to a player as a whole, each source once. */
function effectsOn(g: Game, side: Side): SideView['effects'] {
  const effects = new Map<string, { def: string; text: number | null }>();
  for (const { side: whose, from, state } of g.s.mods)
    if (whose === side && from && !state) effects.set(`${from.def}.${from.text}`, from);
  return [...effects.values()];
}

/** What a player cannot see of a main deck. Whatever began in the ride deck is known without being seen. */
function unseenOf(g: Game, you: Side, side: Side): Unseen {
  const unseen: Unseen = { cards: 0, triggers: 0, over: true };
  // The first one stands for no card at all.
  for (const { uid, owner, home } of g.s.cards.slice(1)) {
    const { trigger, stride } = g.def(uid);
    if (owner !== side || stride) continue;
    if (home !== 'ride' && !sees(g, you, uid)) {
      unseen.cards++;
      if (trigger) unseen.triggers++;
    } else if (trigger === 'over') unseen.over = false;
  }
  return { ...unseen, over: unseen.over && unseen.triggers > 0 };
}

/** Who can see what lies there: nobody, its owner, also others where it lies face up, or everybody. */
const VISIBLE: Record<ListZone, 'never' | 'owner' | 'faceUp' | 'always'> = {
  deck: 'never',
  hand: 'owner',
  // Cards that came back to the ride deck lie there face up (4.18.5).
  ride: 'faceUp',
  bind: 'faceUp',
  gc: 'always',
  soul: 'always',
  drop: 'always',
  damage: 'always',
  order: 'always',
  crest: 'always',
  gauge: 'faceUp',
  gzone: 'faceUp',
  heart: 'always',
  beside: 'always',
  trigger: 'always',
  play: 'always',
  removed: 'always',
};

/** Whether a player may know what a card is because of where it lies, leaving aside what a question shows them. */
export function sees(g: Game, you: Side, uid: number): boolean {
  const { zone, side, up, locked } = g.card(uid);
  if (zone === 'under') return true;
  if (zone === 'circle') return side === you || (g.s.phase !== 'setup' && locked !== 'unseen');
  const visible = VISIBLE[zone];
  return visible === 'always' || (visible !== 'never' && (side === you || (visible === 'faceUp' && up)));
}

/** `decision` adds the cards that player is being shown, such as the ones from a deck search. */
export function viewFor(g: Game, you: Side, decision: Decision | null = null): PlayerView {
  const { s } = g;
  const cards: Record<number, CardView> = {};
  const add = (uid: number, known: boolean): void => {
    cards[uid] = cardView(g, uid, known);
  };
  const sides = s.players.map((p, i) => {
    const side = i as Side;
    const mine = side === you;
    for (const zone of LIST_ZONES)
      if (VISIBLE[zone] !== 'never') for (const u of p[zone]) add(u, sees(g, you, u));
    if (mine)
      for (const u of p.hand) {
        cards[u]!.grade = g.grade(u);
        if (canGuard(g.def(u)))
          cards[u]!.shield =
            s.battle?.side !== side && s.battle ? g.asIfGuarding(u, () => g.shield(u)) : g.shield(u);
      }
    for (const u of p.gc) for (const below of g.card(u).under) add(below, true);
    for (const u of Object.values(p.circles)) {
      if (u === null) continue;
      add(u, sees(g, you, u));
      for (const below of g.card(u).under) add(below, true);
    }
    for (const u of p.gauge) {
      const host = isBuddySoul(g, u) ? cards[g.card(u).gauge?.of ?? -1] : undefined;
      if (host) host.buddySoul = [...(host.buddySoul ?? []), u];
    }
    return {
      ...forLists((zone) => p[zone].slice()),
      gauge: p.gauge.filter((u) => !isBuddySoul(g, u) && !isGrowthFactor(g, u)),
      deck: p.deck.length,
      top: p.openTop !== null && p.deck[0] === p.openTop ? g.card(p.openTop).def : null,
      circles: { ...p.circles },
      energy: p.energy,
      markers: { ...p.markers },
      loseAt: g.rules(side).loseAt,
      triggerPower: mostPerTrigger(g, side),
      unseen: unseenOf(g, you, side),
      personaRode: g.personaRides(side) > 0,
      divineUsed: !!p.fight.divine,
      memory: g.rules(side).memory,
      states: statesOf(g, side),
      effects: effectsOn(g, side),
    } satisfies SideView;
  }) as [SideView, SideView];

  if (decision?.side === you) {
    // Whoever is asked about cards has looked at them, unless they are the opponent's and lie face down.
    const show = (u: number): void => {
      if (!cards[u]?.def) add(u, g.card(u).side === you || !isBlank(g.card(u)));
    };
    if (decision.kind === 'cards') [...decision.from, ...decision.among].forEach(show);
    if (decision.kind === 'arrange') decision.cards.forEach(show);
    if (decision.kind === 'circle' && decision.card !== null) show(decision.card);
  }
  const { battle } = s;
  return {
    you,
    turn: s.turn,
    first: s.first,
    active: s.active,
    phase: s.phase,
    cards,
    sides,
    battle: battle && {
      step: battle.step,
      side: battle.side,
      attacker: battle.attacker,
      boosters: battle.boosters.slice(),
      attack: g.attackPower(),
      targets: battle.targets.map((uid) => ({ uid, defence: g.defencePower(uid) })),
    },
    winner: s.winner,
    reason: s.reason,
  };
}
