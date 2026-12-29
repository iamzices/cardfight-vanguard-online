/**
 * The complete state of a match. It is plain JSON at all times: that is what lets a match be cloned for the computer's
 * look-ahead, stored, and rebuilt after a page reload.
 */
import type { Filter } from './filter.ts';
import type { Source } from './questions.ts';
import type { RngState } from './rng.ts';
import {
  type BattleStep,
  type Circle,
  forLists,
  LIST_ZONES,
  type ListZone,
  type Phase,
  type RearCircle,
  type Side,
  type TriggerKind,
  type Until,
  type Zone,
} from './types.ts';

/** "Put it face up as your AutoMOD gauge", "… as your Blast token's plant gauge": cards that are kept to be counted. */
export interface Gauge {
  name: string;
  of?: number;
}

interface ExtraTurn {
  side: Side;
  skips: Phase[];
}

/** What a card on the vanguard circle can be, other than the vanguard. */
export type Beside = 'arms' | 'attached' | 'mate';

export interface CardState {
  uid: number;
  def: string;
  owner: Side;
  /** Whose zone the card is in. Differs from `owner` only while it is held by the opponent (a prison). */
  side: Side;
  zone: Zone;
  circle: Circle | null;
  rest: boolean;
  /** Face up. Damage turns face down when spent, and some effects bind cards face down. */
  up: boolean;
  /** A locked card: face down on its circle, and no unit until it is unlocked. `unseen` if it was locked at once. */
  locked?: 'seen' | 'unseen';
  /** Cards stacked beneath this unit (its originalDress), nearest first. */
  under: number[];
  /** In the gauge zone: what kind of gauge it is, and the card it belongs to if it is not simply the player's. */
  gauge?: Gauge;
  /** Beside the vanguard: what it is there as. */
  beside?: Beside;
  /** Named states and counters that last while the card stays where it is. */
  marks: Record<string, number>;
  /** Began the match in the ride deck, and returns there instead of going to the deck. */
  home?: 'ride';
  /** Goes up whenever the card becomes a new object, so that old effects never follow it. */
  life: number;
}

interface PlayerState extends Record<ListZone, number[]> {
  circles: Record<Circle, number | null>;
  energy: number;
  /** Named markers lying on this player's circles, e.g. `{ FL: ['Infinity Eyes'] }`. */
  markers: Partial<Record<Circle, string[]>>;
  /** What the turn's history does not know: `orders`, which are limited, and what abilities count for themselves. */
  turn: Counters;
  /** Counters and states that last for the whole fight, e.g. `divine`. */
  fight: Counters;
  /** A card of the deck that lies face up for as long as it is the top one. */
  openTop: number | null;
}

export interface Stats {
  power?: number;
  critical?: number;
  drive?: number;
  shield?: number;
  grade?: number;
}

export type Resource = 'counter' | 'soul' | 'energy';

/** What is counted during a turn or a fight. Card scripts keep numbers of their own under names that say so. */
export type Counter =
  | 'orders'
  | 'startGrade'
  | 'strodeFree'
  | 'fusing'
  | 'freeSet'
  | 'freeStride'
  | 'noCallsFromDrop'
  | 'cannotArm'
  | 'weakTriggers'
  | 'battlePhases'
  | 'dulled'
  | 'dulled power'
  | 'dulled critical'
  | 'legion'
  | 'regalis'
  | 'divine'
  | 'looked'
  | 'spared'
  | 'struckOn'
  | 'struckBy'
  | 'attached'
  /** Uses of an ability that is limited. */
  | `once:${string}`
  | `own ${string}`;
type Counters = Partial<Record<Counter, number>>;

/** What a cost can be reduced in: one of the resources, or cards from hand. */
export type Saving = Resource | 'discard';
/** "Reduce the cost of … by …". Applies to the abilities printed on a card. */
export type Discount = Partial<Record<Saving, number>> & {
  /** Only for abilities of this kind. */
  kind?: 'act' | 'auto';
  /** Only for orders that are played together (Alchemagic). */
  fused?: true;
};

/** Permissions and restrictions a unit can have. Scripts may only use these. */
export type Flag =
  | 'cannotBeHit'
  | 'powerIsSet' // to a number by an effect, and no shield is added to that (11.11.1.9)
  | 'resist' // cannot be chosen by the opponent's card effects
  | 'immune' // not affected by the opponent's cards at all
  | 'cannotBeRetired' // by the opponent's card effects
  | 'cannotBeRetiredByYou' // by its own player's card effects; payments still can
  | 'cannotAttack'
  | 'cannotAttackVanguards'
  | 'safeFromRears' // rear-guards cannot attack it
  | 'cannotBeAttacked'
  | 'attacksFromCenterBack' // from the back row center circle
  | 'attacksFromBack'
  | 'attacksVanguardFromBack' // only one of grade 3 or greater
  | 'attacksAllFront'
  | 'attacksFrontRears' // all of them, when it attacks a rear-guard
  | 'attacksColumn' // battles every unit in the column of its target, which may be in either row
  | 'tripleDrive' // has "Triple Drive", as if it were printed
  | 'attacksIntoBack' // units in the back row as well
  | 'attacksDownColumn' // the unit in the back row of its own column as well
  | 'attacksRearColumn' // attacking a rear-guard, battles all rear-guards of its column
  | 'attacksColumnOfRear' // attacking a rear-guard, battles every unit in its column
  | 'attacksThree' // may battle up to three units, in either row
  | 'attacksVanguardAndFront' // the vanguard, and a unit on one front row circle of the player's choice
  | 'attacksVanguardAndTwo' // the vanguard, and the units on two circles of the player's choice
  | `attacksVanguardAnd${RearCircle}` // the vanguard, and whatever is on that circle by then
  | 'attacksThrice' // up to three times, and without being rested for it
  | 'boost'
  | 'cannotBoost'
  | 'cannotBeBoosted'
  | 'intercept'
  | 'interceptsFromBack'
  | 'cannotIntercept'
  | 'cannotMoveToGuard' // from its circle, whatever would put it there
  | 'drives' // performs drive checks although it is a rear-guard
  | 'doesNotStand'
  | 'notStoodByCards' // stands in the stand phase, but not through any card's ability
  | 'driveCannotDrop'
  | 'sharesTriggers' // gets what triggers give its vanguard as well
  | 'drivesToBottom' // what its drive checks reveal goes to the bottom of the deck, not to hand
  | 'cannotBeRidden'
  | 'cannotBeCalled'
  | 'cannotBeCalledToRear' // which leaves the guardian circle
  | 'noNormalCall' // from hand to a rear-guard circle in the main phase
  | 'cannotMove' // to another rear-guard circle
  | 'immovable' // the opponent's card effects cannot put it anywhere but on a rear-guard circle
  | 'gathersPlants' // Plant tokens become its gauges instead of units, and pay for costs from there
  | 'cannotStride' // a G unit that has a condition of its own
  | 'stridesAsThree' // may be discarded as a grade 3 while paying for a stride
  | 'paysForStride' // may be removed from hand or drop in place of the discard, if no names are asked for
  | 'anyGradeForG' // may be discarded as any grade from 0 to 3 for the costs of G units
  | 'pastGenerations' // its [Generation Break] abilities are active whatever the G zone has
  | 'refusesSoul' // cannot be put into soul by its vanguard's ability, which "Greedon" does only as a cost
  | 'cannotBeBound' // other than by its own ability, or for the cost of a [Fantôme Skill] ability
  | 'staysBound' // cannot be chosen or moved while it is in the bind zone
  | 'moonlit' // regarded as a Crimson Moon card by the abilities of Crimson Moon cards
  | 'safeInBind' // cannot be moved from the bind zone by the opponent's card effects
  | 'staysInHand' // on its owner's turn, cannot be discarded or chosen from hand
  | 'noCont' // has lost its [CONT] abilities
  | 'noAct' // its [ACT] abilities cannot be used
  | 'countsAsNormal' // a trigger unit or an order regarded as a normal unit
  | 'countsAsSetOrder' // a unit in the order zone regarded as a set order
  | 'cannotBePlayed'
  | 'ignoresGrade' // an order that can be played whatever the grade of the vanguard is
  | 'hitsBelowGrade3' // hits whatever the [Power] if the guardians have lower grades than that in all
  | 'bindsWhatItHits' // rear-guards that it hits are bound instead of retired
  | 'hitsBelow15000' // hits whatever the [Power] if the guardians have less [Shield] than that in all
  | 'noAuto' // its [AUTO] abilities do not activate
  | 'playableFromPile' // an order that may be played from drop or soul, wherever it says so
  | 'boundAfterPlay' // an order that is bound instead of going to the drop zone after it was played
  | 'bottomAfterPlay' // an order that goes to the bottom of the deck instead of the drop after it was played
  | 'losesRegalis' // is no Regalis Piece any more
  | 'playedOnly' // cannot be put into the order zone by abilities
  | 'attacksForDiscard' // cannot attack unless its player discards a card from hand
  | 'foundAsUnit' // an order that can be found in the deck where the text asks for a unit card
  | 'countsAsToken' // a unit regarded as a token unit
  | 'countsTwice' // as two cards when an ability counts them
  | 'countsAsTwoDragons' // as two cards when an ability counts the cards with <Dragon> in their races in drop
  | 'countsAsItself' // a name of its own for every copy when an ability counts names
  | 'discardedAsOrder' // may be discarded where the text asks for an order
  | 'doubleDiscard' // may count as two cards when discarded for a cost
  | 'doubleReveal' // the same when revealed for a cost that asks for grade 3 cards
  | 'revealedAsGrade3' // may be revealed for such a cost
  | 'doubleRetire' // may count as two rear-guards when retired for a cost
  | 'doubleRetireForVanguard' // the same, but only for the abilities of its vanguard
  | 'doubleToSoulForVanguard'; // may count as two units that such an ability puts into soul

/** Restrictions and permissions that apply to a player rather than to a unit. */
export interface SideRules {
  /** Damage at which this player loses. */
  loseAt: number;
  /** Fewest cards that may be called to the guardian circle from hand at once. */
  guardAtLeast: number;
  /** What may not be called to the guardian circle from hand. */
  noGuard: Filter[];
  noIntercept: boolean;
  noBlitz: boolean;
  noOrders: boolean;
  /** Only orders like this may be played. */
  ordersOnly: Filter | null;
  /** Sentinels may not be called to the guardian circle from hand. */
  noSentinels: boolean;
  /** Orders with Sentinel may not be played. */
  noSentinelOrders: boolean;
  /** Without Sentinel, only this many cards of different grades at once may guard from hand. */
  guardGrades: number;
  noPersonaRide: boolean;
  /** "You can perform [Stride]". */
  strides: boolean;
  /** What may be ridden, for every limit there is: only cards with this in their name, from some grade on. */
  rideOnly: { has?: string | string[]; tag?: string; from?: number; zone?: Zone }[];
  /** Nothing has to be discarded to ride from the ride deck. */
  ridesFree: boolean;
  /** "You cannot [Stride]", whatever says that you can. */
  noStride: boolean;
  /** Riding from the ride deck can be paid for in another way as well. */
  ridesWith: RidePrice | null;
  /** Nothing that has to do with an intercept activates [AUTO] abilities. */
  quietIntercepts: boolean;
  /** Rear-guards perform drive checks when they attack. */
  rearsDrive: boolean;
  /** Abilities this player (not a card) has been given do nothing. */
  nullified: boolean;
  /** Energy may only be spent on abilities of cards with one of these in their name. */
  energyBlastOnly: string[];
  ordersPerTurn: number;
  /** "You can play an additional order": added to that number. */
  moreOrders: number;
  /** An additional order of these kinds. */
  moreOrdersOf: Filter[];
  /** No order may have the name of one that was played this turn. */
  noOrderTwice: boolean;
  /** Added to the [Power] this player's triggers give. */
  triggerBonus: number;
  /** Added to the [Power] that such cards give as triggers. */
  triggerBonusOf: { cards: Filter; by: number }[];
  /** What triggers of a kind give instead. */
  triggersGive: Partial<Record<TriggerKind, number>>;
  /** Additional effects of the triggers that this player's drive checks reveal. */
  triggersAlso: (AbilityRef & { uid: number })[];
  /** "Your trigger effects activate twice." */
  triggersTwice: boolean;
  /** No [AUTO] ability of this player's cards activates. */
  silent: boolean;
  /** Abilities behind White Wings and Black Wings work whatever lies in the bind zone. */
  bothWings: boolean;
  /** The next [Critical] that this player's drive checks reveal loses one of its two effects. */
  dullsCritical: boolean;
  /** Cards that count as put by [Soul-Charge] when abilities put them into soul. */
  chargedAsWell: Filter | null;
  /** The other player's Prison does not let this player's cards go. */
  noRelease: boolean;
  /** Where a second normal order may come from when playing one (Alchemagic), and which ability says so. */
  alchemagic: { from: Fusion; source: Source | null }[];
  maxEnergy: number;
  /** What effects add to `maxEnergy`. */
  moreEnergy: number;
  /** A unit that rides over this player's vanguard keeps its trigger effects and what Strategy cards gave it. */
  passesOn: boolean;
  /** Circles that are an Astral Plane as well (17.3). */
  astralPlanes: RearCircle[];
  /** Units can also move to the other circles of their row. */
  movesSideways: boolean;
  /** Persona rides strengthen the back row as well. */
  personaForAll: boolean;
  /** How much more a persona ride gives, and how many more cards it draws. */
  personaPower: number;
  personaDraw: number;
  /** Added to what each [Soul-Charge] puts into soul. */
  moreSoulCharge: number;
  /** Names of cards whose [ACT] abilities this player cannot use. */
  noAct: string[];
  /** Names of cards for whose [AUTO] abilities this player cannot pay. */
  noAutoCost: string[];
  /** Names of cards whose abilities cannot [Stand] this player's rear-guards. */
  noStandBy: string[];
  /** Names of cards this player cannot call from hand to a rear-guard circle. */
  noCall: string[];
  /** Names of cards this player cannot bind from the drop zone. */
  staysInDrop: string[];
  /** The same from anywhere. */
  noBind: string[];
  /** Units that this player's vanguard battles as well when it attacks. */
  alsoBattles: number[];
  /** "Your World becomes …". */
  world: string | null;
}

/** A card from soul, energy, or a unit that goes into soul. */
type RidePrice = { soul: Filter } | { energy: number } | { unit: number };

type Fusion = 'drop' | 'dropSameName' | 'dropDifferentName' | 'bindDifferentName';
export type RuleChange = Partial<Omit<SideRules, 'alchemagic'>> & { alchemagic?: Fusion[] };

/** Points at an ability on a printed card; how granted and pending abilities are stored. */
export interface AbilityRef {
  def: string;
  key: string;
  /** Extra values captured when the ability was granted. */
  data?: Record<string, number>;
}

/** A temporary effect created by an ability or a trigger. */
export interface Modifier {
  id: number;
  /** Units it applies to. Empty for rules that bind a whole side. */
  on: number[];
  give?: Stats;
  /** Replaces printed values; a later one replaces an earlier one. */
  original?: Stats;
  /** "Becomes N": applied after everything that adds or subtracts. */
  set?: Stats;
  flags?: Flag[];
  grant?: AbilityRef[];
  /** With `rule` or `grant` but no units: applies to this player as a whole. */
  side?: Side;
  /** The card whose ability gave a player this. */
  source?: number;
  rule?: RuleChange;
  /** A named state such as "Final Rush", of the player or of the units. */
  state?: string;
  /** Which card, and which paragraph of it, put this on a player. For showing it. */
  from?: { def: string; text: number | null };
  discount?: Discount;
  /** With `discount`: for every such card of `side`, instead of particular units. */
  kin?: Filter;
  /** The discount is used up by the first payment it reduces. */
  once?: true;
  /** How long it lasts. When "your opponent's next turn" comes depends on whose effect it is and when that began. */
  until: Until;
  by: Side;
  since: number;
  /** Came from a trigger, which a few cards care about. */
  trigger?: true;
}

export interface Battle {
  step: BattleStep;
  side: Side;
  attacker: number;
  /** The attacker has left its circle: nothing attacks any more, even if the card is back by now (10.4.1.5.1). */
  attackerLeft?: true;
  /** Who is being attacked and who boosts right now, which ends when they leave their circle (10.4.1.9, 7.47.1.2). */
  targets: number[];
  boosters: number[];
  /** Everyone who was attacked or boosted in this battle, and the `life` with which each unit entered it. */
  attacked: number[];
  boosted: number[];
  lives: Record<number, number>;
  /** Which target each guardian protects. */
  guarding: Record<number, number>;
  /** Cards put on the guardian circle so far this battle. */
  guards: number;
  drivesDone: number;
  /** What the drive checks of this battle showed, as it was at that moment. */
  revealed: { uid: number; grade: number; trigger: TriggerKind | null }[];
  hits: number[];
  /** The attacker is dominated: it belongs to the player who is attacked, and `side` only uses it (7.39). */
  dominated?: true;
}

/** "… and it attacks your opponent's other unit": an attack that comes once the ability is over (7.36). */
export interface OrderedAttack {
  side: Side;
  attacker: { uid: number; life: number };
  on: 'vanguard' | 'rears' | 'others';
  source: Source;
}

/** Face down in one of these zones, a card has no information at all (4.11.3, 4.12.4, 4.17.3.1, 7.30.1.2). */
export const isBlank = ({ up, zone }: CardState): boolean =>
  !up && (zone === 'bind' || zone === 'damage' || zone === 'order' || zone === 'circle');
/** The circle that a card is on. What lies beside the vanguard is on the vanguard circle, too. */
export const circleOf = ({ zone, circle }: CardState): Circle | null => (zone === 'beside' ? 'V' : circle);

/** Which ability moved or changed something. `cost` tells payments from effects. */
export interface Cause extends AbilityRef {
  uid: number;
  /** The player whose ability it is. */
  side: Side;
  /** The card was that player's vanguard when it used the ability. */
  vanguard?: true;
  cost?: true;
}

export type Placement = 'normal' | 'effect' | 'ride' | 'superiorRide' | 'stride' | 'dress' | 'token';

/** Things that happen in the rules. Automatic abilities listen for these. */
export type GameEvent =
  | {
      type: 'placed';
      uid: number;
      side: Side;
      circle: Circle;
      from: Zone;
      how: Placement;
      by: Cause | null;
      /** The unit that was there before, and the named states of one that is ridden over. */
      previous?: number;
      previousStates?: string[];
      /** The unit's own abilities do not react to this. */
      muted?: true;
    }
  | { type: 'rodeUpon'; uid: number; side: Side; by: number }
  | {
      type: 'guarded';
      uid: number;
      side: Side;
      from: Zone;
      /** The circle that a unit has intercepted from. */
      circle: Circle | null;
      how: 'guard' | 'intercept' | 'effect';
      /** Everything that was put there at that moment. */
      together: number[];
      /** No ability reacts to this. */
      muted?: true;
    }
  | {
      type: 'attacked';
      uid: number;
      side: Side;
      circle: Circle;
      targets: number[];
      boosters: number[];
      dominated?: true;
    }
  | { type: 'guardStep'; uid: number; side: Side; targets: number[] }
  | { type: 'boosted'; uid: number; side: Side; attacker: number }
  | {
      type: 'hit';
      uid: number;
      side: Side;
      /** The unit that was hit. An attack on several units hits each of them (10.7.1.6.1). */
      target: number;
      /** Whether that unit was a vanguard. */
      vanguard: boolean;
      boosters: number[];
      /** All units this attack hit. */
      together: number[];
      dominated?: true;
    }
  | {
      type: 'battleEnded';
      uid: number;
      side: Side;
      targets: number[];
      boosters: number[];
      hits: number[];
      guards: number;
    }
  | { type: 'driveChecked'; uid: number; side: Side; trigger: TriggerKind | null; attacker: number }
  | { type: 'damageChecked'; uid: number; side: Side; trigger: TriggerKind | null }
  | {
      type: 'retired';
      uid: number;
      side: Side;
      circle: Circle | null;
      by: Cause | null;
      /** Everything retired at that moment. */
      together: number[];
    }
  | { type: 'discarded'; uid: number; side: Side; by: Cause | null; forRide: boolean }
  | {
      type: 'moved';
      uid: number;
      side: Side;
      from: Zone;
      to: Zone;
      circle: Circle | null;
      /** The kind of gauge it has become, or has been until now. */
      gauge?: string;
      /** It has been drawn, which no text calls "put into hand". */
      drawn?: true;
      /** It went to the bottom of the deck, and not to the top. */
      bottom?: true;
      /** It lay beneath a unit that was retired: its outerDress. */
      outerRetired?: true;
      by: Cause | null;
      /** Everything that moved at the same time. */
      together: number[];
    }
  | {
      type: 'paid';
      uid: number;
      side: Side;
      what: Resource | 'retire';
      /** Rear-guards that may stand for two can make this more than the number of cards. */
      amount: number;
      cards: number[];
      by: Cause | null;
    }
  | { type: 'soulCharged'; uid: number; side: Side; cards: number[]; by: Cause | null }
  | { type: 'energyCharged'; uid: number; side: Side; amount: number; by: Cause | null }
  | { type: 'counterCharged'; uid: number; side: Side; amount: number; by: Cause | null }
  | { type: 'orderPlayed'; uid: number; side: Side; from: Zone }
  /** Shown to both players by an ability. */
  | { type: 'revealed'; uid: number; side: Side; by: Cause }
  | { type: 'stood'; uid: number; side: Side; by: Cause | null }
  | { type: 'locked'; uid: number; side: Side; circle: Circle; by: Cause | null }
  | { type: 'unlocked'; uid: number; side: Side; circle: Circle; by: Cause | null }
  | { type: 'chosen'; uid: number; side: Side; by: Cause }
  | { type: 'personaRode'; uid: number; side: Side; power: number; forAll?: true }
  | { type: 'phase'; uid: number; side: Side; phase: Phase }
  | { type: 'attackStep'; uid: number; side: Side }
  | { type: 'driveStep'; uid: number; side: Side }
  | { type: 'turnEnding'; uid: number; side: Side }
  | { type: 'custom'; uid: number; side: Side; name: string; data?: Record<string, number> };

export type EventType = GameEvent['type'];
export type EventOf<T extends EventType> = Extract<GameEvent, { type: T }>;

/** Something that happened earlier this turn. */
export interface Past {
  event: GameEvent;
  phase: Phase;
  /** `life` of the event's card at that moment, to tell whether it is still the same object. */
  life: number;
  /** The printed card it was, or an empty string if the event is not about one. */
  def: string;
  /** The names that it had besides the printed one. */
  aliases?: string[];
}

/** An automatic ability that has triggered and is waiting to be used. */
export interface Pending extends AbilityRef {
  id: number;
  uid: number;
  life: number;
  side: Side;
  event: GameEvent;
  /** `life` of the card that the event is about, at that moment. */
  eventLife?: number;
  /** For effects set up earlier: the cards they are about, and the paragraph that set them up. */
  cards?: Delayed['cards'];
  text?: number | null;
}

/** An effect waiting for a later moment, such as "at the end of that turn, put it into your soul". */
export interface Delayed extends AbilityRef {
  id: number;
  at: 'battleEnd' | 'turnEnd';
  uid: number;
  life: number;
  side: Side;
  /** The cards it is about; ones that have since become new objects are skipped. */
  cards: { uid: number; life: number }[];
  /** The paragraph of the card's text that set it up. */
  text: number | null;
  /** The attack that it waits for the end of, if that has only been ordered. */
  attacker?: { uid: number; life: number };
}

export type LossReason = 'damage' | 'deckOut' | 'noVanguard' | 'concede';

export interface GameState {
  rng: RngState;
  /** 1 for the first player's first turn. */
  turn: number;
  first: Side;
  /** Nobody has decided that yet: it only names the player who may. */
  undecided?: true;
  active: Side;
  phase: Phase;
  /** Whether the current phase's opening events have already happened. */
  begun: boolean;
  /** Turns that a player gets in between, before the other one's. */
  extraTurns: ExtraTurn[];
  /** Phases that this turn does not have. */
  skips: Phase[];
  /** Indexed by uid; entry 0 is unused. */
  cards: CardState[];
  players: [PlayerState, PlayerState];
  battle: Battle | null;
  ordered: OrderedAttack[];
  mods: Modifier[];
  pending: Pending[];
  delayed: Delayed[];
  /** Everything that has happened this turn. */
  history: Past[];
  /** Uses of limited abilities this turn, by `uid.life.def.key`. */
  used: Record<string, number>;
  serial: number;
  winner: Side | null;
  reason: LossReason | null;
}

const emptyPlayer = (): PlayerState => ({
  ...forLists((): number[] => []),
  circles: { V: null, FL: null, FR: null, BL: null, BC: null, BR: null },
  energy: 0,
  markers: {},
  turn: {},
  fight: {},
  openTop: null,
});

/** A match in which nobody has any cards yet. */
export function emptyState(rng: RngState, first: Side): GameState {
  const state: GameState = {
    rng,
    turn: 0,
    first,
    active: first,
    phase: 'setup',
    begun: false,
    extraTurns: [],
    skips: [],
    cards: [],
    players: [emptyPlayer(), emptyPlayer()],
    battle: null,
    ordered: [],
    mods: [],
    pending: [],
    delayed: [],
    history: [],
    used: {},
    serial: 0,
    winner: null,
    reason: null,
  };
  // Nobody's card, so that a card's uid is its index and 0 can mean "no card".
  addCard(state, '', 0, 'removed', { up: false });
  return state;
}

/** Brings a new card into the match and returns its uid. The caller puts it where it says that it is. */
export function addCard(
  { cards }: GameState,
  def: string,
  owner: Side,
  zone: Zone,
  more: Partial<CardState> = {},
): number {
  const uid = cards.length;
  const card = { uid, def, owner, side: owner, zone, circle: null, rest: false, up: true, life: 0 };
  cards.push({ ...card, under: [], marks: {}, ...more });
  return uid;
}

/** Much faster than `structuredClone` for this shape, which matters to the computer's look-ahead. */
export function cloneState(s: GameState): GameState {
  const player = (p: PlayerState): PlayerState => {
    const copy = {
      ...p,
      circles: { ...p.circles },
      markers: { ...p.markers },
      turn: { ...p.turn },
      fight: { ...p.fight },
    };
    for (const z of LIST_ZONES) copy[z] = p[z].slice();
    return copy;
  };
  return {
    ...s,
    rng: [...s.rng] as RngState,
    cards: s.cards.map((c) => ({
      ...c,
      under: c.under.length ? c.under.slice() : [],
      marks: { ...c.marks },
    })),
    players: [player(s.players[0]), player(s.players[1])],
    battle: s.battle && {
      ...s.battle,
      targets: s.battle.targets.slice(),
      boosters: s.battle.boosters.slice(),
      attacked: s.battle.attacked.slice(),
      boosted: s.battle.boosted.slice(),
      lives: { ...s.battle.lives },
      hits: s.battle.hits.slice(),
      revealed: s.battle.revealed.slice(),
      guarding: { ...s.battle.guarding },
    },
    ordered: s.ordered.slice(),
    mods: s.mods.slice(),
    pending: s.pending.slice(),
    delayed: s.delayed.slice(),
    history: s.history.slice(),
    used: { ...s.used },
  };
}
