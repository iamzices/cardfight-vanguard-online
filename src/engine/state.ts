/**
 * The complete state of a match. It is plain JSON at all times: that is what lets a match be cloned for the computer's
 * look-ahead, stored, and rebuilt after a page reload.
 */
import type { Filter } from './filter.ts';
import type { Source } from './questions.ts';
import type { RngState } from './rng.ts';
import {
  type BattleStep,
  type CardDef,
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
/** The state of a player whose Flag has found them a Buddy Monster (17.16.4). */
export const BUDDYFIGHTER = 'Buddyfighter';
/** The state of units that add their [Power] to an attack of their side (17.16.11). */
export const LINK_ATTACK = 'Link Attack';
/** What the cards of Buddyfight simply call "gauge" (17.16.5). */
export const BUDDY_GAUGE = 'gauge';
/** The cards beneath a unit or set order that are neither its originalDress nor units themselves (17.16.7). */
export const BUDDY_SOUL = 'Buddy Soul';

/** The gauge that a unit in the Explosive Growth state has: the unit that it was called onto (17.15.6.2). */
export const GROWTH_FACTOR = 'growth factor';

interface ExtraTurn {
  side: Side;
  skips: Phase[];
}

/** What a card on the vanguard circle can be, other than the vanguard. */
export type Beside = 'arms' | 'attached' | 'mate';

/** Its lists and records are replaced instead of changed, so that copies of a match can share them. */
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
  under: readonly number[];
  /** In the gauge zone: what kind of gauge it is, and the card it belongs to if it is not simply the player's. */
  gauge?: Gauge;
  /** Beside the vanguard: what it is there as. Arms are that from when they are played. */
  beside?: Beside;
  /** Named states and counters that last while the card stays where it is. */
  marks: Readonly<Record<string, number>>;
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

export type Resource = 'counter' | 'soul' | 'energy' | 'gauge';

/** What is counted during a turn or a fight. Card scripts keep numbers of their own under names that say so. */
export type Counter =
  | 'orders'
  | 'startGrade'
  | 'strodeFree'
  | 'fusing'
  | 'freeSet'
  | 'freeStride'
  | 'cannotArm'
  | 'weakTriggers'
  | 'battlePhases'
  | 'dulled'
  | 'dulled power'
  | 'dulled critical'
  | 'legion'
  | 'regalis'
  | 'divine'
  | 'unique'
  | 'personaRode'
  | 'looked'
  | 'spared'
  | 'struckOn'
  | 'struckBy'
  | 'attached'
  | 'impacts'
  /** Uses of an ability that is limited. */
  | `once:${string}`
  | `own ${string}`;
type Counters = Partial<Record<Counter, number>>;

/** What a cost can be reduced in: one of the resources, cards from hand, or cards that go to the damage zone. */
export type Saving = Resource | 'discard' | 'damage';
/** "Reduce the cost of … by …". Applies to the abilities printed on a card. */
export type Discount = Partial<Record<Saving, number>> & {
  /** Only for abilities of this kind, or for playing an order. */
  kind?: 'act' | 'auto' | 'play';
  /** Only for orders that are played together (Alchemagic). */
  fused?: true;
  /** Only for the order that is played next, whatever that one costs. */
  nextOrder?: true;
};

/** Permissions and restrictions a unit can have. Scripts may only use these. */
export type Flag =
  | 'cannotBeHit'
  | 'powerIsSet' // to a number by an effect, and no shield is added to that (11.11.1.9)
  | 'resist' // cannot be chosen by the opponent's card effects
  | 'immune' // not affected by the opponent's cards at all
  | 'unaffected' // by any ability or effect but its own
  | 'cannotBeRetired' // by the opponent's card effects
  | 'cannotBeRetiredByYou' // by its own player's card effects; payments still can
  | 'cannotAttack'
  | 'cannotAttackVanguards'
  | 'attacksOnFirstTurn' // even on the first turn of all
  | 'canRetry' // has the [Retry] ability (17.15.2)
  | 'safeFromRears' // rear-guards cannot attack it
  | 'cannotBeAttacked'
  | 'attacksFromCenterBack' // from the back row center circle
  | 'attacksFromBack'
  | 'attacksVanguardFromBack' // only one of grade 3 or greater
  | 'attacksFrontRearsFromBack' // only rear-guards in the front row
  | 'attacksBackFromBack' // only units in the back row
  | 'attacksAll'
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
  | 'boostsOtherColumns' // a unit in another column as well, in place of any other booster
  | 'intercept'
  | 'interceptsFromBack'
  | 'cannotIntercept'
  | 'cannotMoveToGuard' // from its circle, whatever would put it there
  | 'guardsTogether' // moves to the guardian circle at the same time as the one of its column that has this, too
  | 'drives' // performs drive checks although it is a rear-guard
  | 'doesNotStand'
  | 'mayStayRested' // its player decides in every stand phase whether it stands
  | 'notStoodByCards' // stands in the stand phase, but not through any card's ability
  | 'driveCannotDrop'
  | 'sharesTriggers' // gets what triggers give its vanguard as well
  | 'passesTriggers' // its vanguard gets what triggers give it as well
  | 'doublesTriggers' // gets twice the [Power] that its player's trigger effects would give it
  | 'drivesToBottom' // what its drive checks reveal goes to the bottom of the deck, not to hand
  | 'drivesOneOfTwo' // each of its drive checks takes one of the top two cards, and puts the other on the bottom
  | 'cannotBeRidden'
  | 'cannotBeCalled'
  | 'cannotBeCalledToRear' // which leaves the guardian circle
  | 'noNormalCall' // from hand to a rear-guard circle in the main phase
  | 'cannotMove' // to another rear-guard circle
  | 'immovable' // the opponent's card effects cannot put it anywhere but on a rear-guard circle
  | 'immovableOnce' // the same, but only until they would do so
  | 'gathersPlants' // Plant tokens become its gauges instead of units, and pay for costs from there
  | 'cannotStride' // a G unit that has a condition of its own
  | 'stridesAsThree' // may be discarded as a grade 3 while paying for a stride
  | 'paysForStride' // may be removed from hand or drop in place of the discard, if no names are asked for
  | 'anyGradeForG' // may be discarded as any grade from 0 to 3 for the costs of G units
  | 'pastGenerations' // its [Generation Break] abilities are active whatever the G zone has
  | 'refusesSoul' // cannot be put into soul by its vanguard's ability, which "Greedon" does only as a cost
  | 'refusesDeck' // cannot be put into the deck by its own abilities
  | 'staysInSoul' // cannot leave the soul by any card's ability, not even for its cost
  | 'cannotBeBound' // other than by its own ability, or for the cost of a [Fantôme Skill] ability
  | 'staysBound' // cannot be chosen or moved while it is in the bind zone
  | 'moonlit' // regarded as a Crimson Moon card by the abilities of Crimson Moon cards
  | 'safeInBind' // cannot be moved from the bind zone by the opponent's card effects
  | 'keepsBuddySoul' // its Buddy Soul cannot be moved by the opponent's card effects
  | 'noSoulguard' // cannot get [Soulguard]
  | 'staysInHand' // on its owner's turn, cannot be discarded or chosen from hand
  | 'noOriginal' // has lost its original abilities, but not those that it gets from elsewhere
  | 'givesNoPower' // a trigger whose effect no longer increases [Power]
  | 'noOriginalCont' // has lost its original [CONT] abilities, among them "Twin Drive"
  | 'noCont' // has lost its [CONT] abilities
  | 'noAct' // its [ACT] abilities cannot be used
  | 'unusable' // none of its abilities can be used, as an Impact order says of itself
  | 'countsAsNormal' // a trigger unit or an order regarded as a normal unit
  | 'countsAsSetOrder' // a unit in the order zone regarded as a set order
  | 'cannotBePlayed'
  | 'ignoresGrade' // can be played or called whatever the grade of the vanguard is
  | 'hitsBelowGrade3' // hits whatever the [Power] if the guardians have lower grades than that in all
  | 'bindsWhatItHits' // rear-guards that it hits are bound instead of retired
  | 'staysWhenHit' // is not retired by an attack that hits it
  | 'hitsBelow15000' // hits whatever the [Power] if the guardians have less [Shield] than that in all
  | 'noAuto' // its [AUTO] abilities do not activate
  | 'freeAuto' // the costs of its [AUTO] abilities are lost
  | 'reworded' // another ability of it puts other words in the place of some in its [AUTO] ability
  | 'playableFromPile' // an order that may be played from drop or soul, wherever it says so
  | 'boundAfterPlay' // an order that is bound instead of going to the drop zone after it was played
  | 'bottomAfterPlay' // an order that goes to the bottom of the deck instead of the drop after it was played
  | 'losesRegalis' // is no Regalis Piece any more
  | 'playedOnly' // cannot be put into the order zone by abilities
  | 'onlyOneInOrderZone' // an order that its player's order zone holds one of at most
  | 'attacksForDiscard' // cannot attack unless its player discards a card from hand
  | 'foundAsUnit' // an order that can be found in the deck where the text asks for a unit card
  | 'countsAsToken' // a unit regarded as a token unit
  | 'countsTwice' // as two cards when an ability counts them
  | 'countsAsTwoDragons' // as two cards when an ability counts the cards with <Dragon> in their races in drop
  | 'countsAsItself' // a name of its own for every copy when an ability counts names
  | 'discardedAsOrder' // may be discarded where the text asks for an order
  | 'doubleDiscard' // may count as two cards when discarded for a cost
  | 'doubleDiscardForVanguard' // the same, but only for the abilities of its player's vanguard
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
  /** The card whose abilities alone may put set orders into the order zone. Playing them is out of the question, then. */
  setOrdersBy: string | null;
  /** Sentinels may not be called to the guardian circle from hand. */
  noSentinels: boolean;
  /** Orders with Sentinel may not be played. */
  noSentinelOrders: boolean;
  /** Without Sentinel, only this many cards of different grades at once may guard from hand. */
  guardGrades: number;
  noPersonaRide: boolean;
  /** "You can perform [Stride]". */
  strides: boolean;
  /** What may be ridden, for every limit there is: only cards like this, from some grade on. */
  rideOnly: (Pick<Filter, 'name' | 'has' | 'tag' | 'race'> & { from?: number; zone?: Zone })[];
  /** "You cannot normal ride from hand". Effects can still ride such a card. */
  noRideFromHand: boolean;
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
  /** What is taken off the costs of the player's cards of some kind. */
  discounts: (Discount & { of: Filter })[];
  /** No order of this kind may have the name of one that was played this turn. */
  noOrderTwice: Filter | null;
  /** Taken off the damage that abilities deal to this player. */
  lessDamage: number;
  /** Added to the [Power] this player's triggers give. */
  triggerBonus: number;
  /** Added to the [Power] that such cards give as triggers, or only as triggers that this player's drive checks reveal. */
  triggerBonusOf: { cards: Filter; by: number; drive?: true }[];
  /** What triggers of a kind give instead. */
  triggersGive: Partial<Record<TriggerKind, number>>;
  /** Additional effects of the triggers that this player's drive checks reveal. */
  triggersAlso: (AbilityRef & { uid: number })[];
  /** What such triggers do instead of all but giving [Power], if the drive check of the vanguard reveals them. */
  triggersChanged: (AbilityRef & { uid: number; cards: Filter })[];
  /** What meets a trigger that the other player's drive check reveals, before that does anything. */
  meetsTriggers: (AbilityRef & { uid: number })[];
  /** "Your trigger effects activate twice." */
  triggersTwice: boolean;
  /** An over trigger may go to this player's hand where its effect would remove it. */
  keepsOver: boolean;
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
  /** What may not be put into the order zone. */
  noOrderZone: Filter[];
  /** The order zone is also regarded as memory (17.14.1). */
  memory: boolean;
  /** Only cards like this go to memory. Any other goes to the drop zone instead. */
  memoryOnly: Filter | null;
  /** This player's vanguard cannot heal with its abilities. */
  noVanguardHeal: boolean;
  /** Where a second normal order may come from when playing one (Alchemagic), and which ability says so. */
  alchemagic: { from: Fusion; source: Source | null }[];
  maxEnergy: number;
  /** What effects add to `maxEnergy`. */
  moreEnergy: number;
  /** How many Arcana markers with one name this player's order zone can have. */
  maxArcana: number;
  /** Names of Arcana markers that this player cannot put there at all. */
  noArcana: string[];
  /** A unit that rides over this player's vanguard keeps its trigger effects and what Strategy cards gave it. */
  passesOn: boolean;
  /** Circles that are an Astral Plane as well (17.3). */
  astralPlanes: RearCircle[];
  /** Circles that this player cannot put unit cards on. */
  closed: RearCircle[];
  /** Music that this player may bind when it would go from its circle to the drop zone. */
  bindsMusic: Filter[];
  /** Units can also move to the other circles of their row. */
  movesSideways: boolean;
  /** Persona rides strengthen the back row as well. */
  personaForAll: boolean;
  /** How much more a persona ride gives, and how many more cards it draws. */
  personaPower: number;
  personaDraw: number;
  /** Added to what each [Soul-Charge] puts into soul. */
  moreSoulCharge: number;
  /** This player sees only the top card when looking at the deck, as in every search of it. */
  seesOnlyTop: boolean;
  /** Cards whose [ACT] abilities this player cannot use. */
  noAct: Filter[];
  /** The same for cards in hand. */
  noActInHand: Filter[];
  /** Names of cards for whose [AUTO] abilities this player cannot pay. */
  noAutoCost: string[];
  /** Names of cards whose abilities cannot [Stand] this player's rear-guards. */
  noStandBy: string[];
  /** Names of cards whose abilities cannot heal this player's damage. */
  noHealBy: string[];
  /** Names of cards this player cannot call from hand to a rear-guard circle. */
  noCall: string[];
  /** What this player cannot call at all, from wherever. */
  neverCalled: Filter[];
  /** What this player cannot call from the drop zone to a rear-guard circle. */
  noCallFromDrop: Filter[];
  /** What this player cannot call to a rear-guard circle, from wherever it comes. */
  noRearCalls: Filter[];
  /** Names of orders this player cannot play in the main phase of their turn. */
  notPlayedInMain: string[];
  /** Names of cards this player cannot bind from the drop zone. */
  staysInDrop: string[];
  /** The same from anywhere. */
  noBind: string[];
  /** The other player's card effects cannot choose cards in this player's bind zone. */
  bindResists: boolean;
  /** This player's locked cards cannot be unlocked in the end phase. */
  staysLocked: boolean;
  /** Units that this player's vanguard battles as well when it attacks, if it has one of these names. */
  alsoBattles: { units: number[]; has?: string[] }[];
  /** "Your World becomes …". */
  world: string | null;
  /** Flags, which say what this player can ride, call, and use of the cards from their nation alone (17.16.3). */
  raised: CardDef[];
  /** Names of the cards that are this player's Buddy Monsters (17.16.4). */
  buddies: string[];
  /** "You have gauge": cards can be put there, and pay for costs (17.16.5). */
  hasGauge: boolean;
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
  /** The attack that it lasts until the end of, if that has only been ordered. */
  attacker?: OrderedAttack['attacker'];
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
      previousStates?: readonly string[];
      /** Everything that was called at that moment, if it was not the only one. */
      together?: number[];
      /** The unit's own abilities do not react to this. */
      muted?: true;
      /** Its call cost was paid (17.16.8). */
      paid?: true;
      /** The abilities of no card of this player do. */
      mutedFor?: Side;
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
  /** An attack that hit nothing, for whatever reason (10.7.1.7). */
  | { type: 'missed'; uid: number; side: Side; boosters: number[] }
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
      /** What has been its Buddy Soul until now. */
      buddySoul?: number[];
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
  /** A card has lost the last card of its Buddy Soul. */
  | { type: 'emptied'; uid: number; side: Side }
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
  /**
   * An effect has increased or reduced the [Power] of a unit by so much, and not just for as long as something is so.
   * `by` is null for that of a trigger.
   */
  | { type: 'strengthened'; uid: number; side: Side; power: number; by: Cause | null }
  | { type: 'weakened'; uid: number; side: Side; power: number; by: Cause | null }
  | { type: 'personaRode'; uid: number; side: Side; power: number }
  /** A player's first vanguard was turned face up, which begins the match (7.45). */
  | { type: 'stoodUp'; uid: number; side: Side }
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
  attacker?: OrderedAttack['attacker'];
}

export type LossReason = 'damage' | 'deckOut' | 'noVanguard' | 'effect' | 'concede';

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

/** Makes one plain object the same as another. */
function become<T extends object>(now: T, then: T): void {
  for (const key of Object.keys(now)) if (!(key in then)) delete now[key as keyof T];
  Object.assign(now, then);
}
/**
 * Puts everything back to an earlier moment. Whoever is in the middle of something may hold on to cards, players, their
 * zones, and the battle, so these stay the same objects.
 */
export function restoreState(s: GameState, before: GameState): void {
  const { cards, players, battle, ...rest } = cloneState(before);
  Object.assign(s, rest);
  s.cards.length = cards.length;
  for (const [i, card] of cards.entries()) become(s.cards[i]!, card);
  for (const side of [0, 1] as const) {
    const now = s.players[side];
    for (const zone of LIST_ZONES) {
      now[zone].splice(0, now[zone].length, ...players[side][zone]);
      players[side][zone] = now[zone];
    }
    become(now, players[side]);
  }
  if (s.battle && battle) become(s.battle, battle);
  else s.battle = battle;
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
    cards: s.cards.map((c) => ({ ...c })),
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
