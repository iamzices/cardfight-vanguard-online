/** Where units belong: which cards to call, onto which circles, and how much that improves the attack. */
import { behind, type Circle, other, REAR_CIRCLES, type RearCircle, type Side } from '#engine';
import { mayAttackNow } from '#engine/battle.ts';
import { normalCalls } from '#engine/callCost.ts';
import type { Game } from '#engine/game.ts';
import { musicOn } from '#engine/music.ts';
import { PERSONA_POWER } from '#engine/rides.ts';
import { criticalOnAttack, readingOf } from '../reading.ts';
import { TUNING as T } from '../tuning.ts';
import {
  arrivalWorth,
  attacksFrom,
  callWorth,
  handWorth,
  isMaterialFor,
  partingWorth,
  piecesIn,
  placeWorth,
  unitWorth,
} from '../worth.ts';
import { strikeOn } from './battle.ts';

const COLUMNS: { front: Circle; back: RearCircle }[] = [
  { front: 'FL', back: 'BL' },
  { front: 'V', back: 'BC' },
  { front: 'FR', back: 'BR' },
];

/** A unit as far as attacking is concerned, already there or on its way. */
interface Fighter {
  power: number;
  critical: number;
  boosts: boolean;
  /** It may attack from the back row. */
  reaches: boolean;
  ready: boolean;
  /** It may attack this turn, which on the first turn of the match only a few units may. */
  attacks: boolean;
}

/** How freely a player calls units this turn. */
export type Calling = 'eager' | 'usual' | 'careful';
const THRIFT: Record<Calling, number> = { eager: 0.5, usual: 1, careful: 1.6 };

interface Call {
  uid: number;
  circle: RearCircle;
  value: number;
}

/**
 * Perfect guards are kept for guarding, however well one more unit would look on the field. Others would never get to
 * a circle.
 */
export const isForCalling = (g: Game, uid: number): boolean =>
  !g.def(uid).sentinel && !g.calledInto(uid, null);

/** Judges calls for one player at one moment. Everything that stays the same is worked out only once. */
export class Formation {
  private readonly g: Game;
  private readonly side: Side;
  private readonly strikes: ((power: number, critical: number) => number)[];
  private readonly here: Partial<Record<Circle, Fighter | null>> = {};
  private readonly frontBonus: number;
  /** Pieces in hand that want something to be stacked on. */
  private readonly pieces: number[];
  /** Names on the field, and how many units abilities still ask for. */
  private readonly names: Set<string>;
  private readonly wanted: { more: boolean; variety: boolean };
  /** Parts of names of which an ability wants one unit each, and what it promises for all of them. */
  private readonly teams: { names: string[]; gain: number }[];
  /** How much a card in hand counts against calling it. */
  private readonly thrift: number;
  private readonly fares = new Map<number, number>();

  constructor(g: Game, side: Side, calling: Calling = 'usual') {
    this.g = g;
    this.side = side;
    this.thrift = T.callCard * THRIFT[calling];
    const { circles } = g.s.players[other(side)];
    this.strikes = (['V', 'FL', 'FR'] as const)
      .map((c) => circles[c])
      .filter((u) => u !== null)
      .map((u) => strikeOn(g, u));
    this.frontBonus = g.s.active === side ? PERSONA_POWER * g.personaRides(side) : 0;
    this.pieces = piecesIn(g, side);
    const units = g.unitsOf(side);
    this.names = new Set(units.map((u) => g.def(u).name));
    const { hand } = g.s.players[side];
    const asking = [...units, ...hand].map((u) => readingOf(g.def(u))).filter((r) => r.crowd);
    const variety = asking.some((r) => r.variety);
    const there = variety ? this.names.size : units.length;
    this.wanted = { more: asking.some((r) => r.crowd > there), variety };
    const cards = new Set([...units, ...musicOn(g, side), ...hand].map((u) => g.def(u)));
    this.teams = [...cards].flatMap((def) =>
      readingOf(def).abilities.flatMap(({ team, gain }) => (team.length ? { names: team, gain } : [])),
    );
  }

  private at(circle: Circle): Fighter | null {
    const known = this.here[circle];
    if (known !== undefined) return known;
    const uid = this.g.unitAt(this.side, circle);
    const fighter = uid === null ? null : this.fighter(uid, circle, !this.g.card(uid).rest);
    this.here[circle] = fighter;
    return fighter;
  }
  private fighter(uid: number, circle: Circle, ready: boolean): Fighter {
    const { g, side } = this;
    const { power, critical, flags } = g.values(uid);
    return {
      power,
      critical: critical || criticalOnAttack(g.def(uid)),
      boosts: flags.has('boost') && !flags.has('cannotBoost'),
      reaches: flags.has('attacksFromBack') || (circle === 'BC' && attacksFrom(g, side, uid, circle)),
      ready,
      attacks: g.s.active === side && mayAttackNow(g, uid),
    };
  }

  /** What the attacks of a column are worth this turn. */
  private attack(front: Fighter | null, back: Fighter | null): number {
    const worth = (unit: Fighter | null, boost = 0): number => {
      if (!unit?.ready || !unit.attacks) return 0;
      return this.strikes.reduce((n, strike) => Math.max(n, strike(unit.power + boost, unit.critical)), 0);
    };
    const together = worth(front, back?.ready && back.boosts ? Math.max(0, back.power) : 0);
    return back?.reaches ? Math.max(together, worth(front) + worth(back)) : together;
  }

  /** Whether the vanguard is going to need this card as a rear-guard, to give it up. */
  private isFuel(uid: number): boolean {
    const { g, side } = this;
    const { count, names } = readingOf(g.def(g.vanguard(side))).fuel;
    const isMissing = names.some((part) => {
      const fits = (name: string): boolean => name.toLowerCase().includes(part);
      return fits(g.def(uid).name) && ![...this.names].some(fits);
    });
    return isMissing || g.rearsOf(side).length < count;
  }

  /** What it costs to call a card, apart from the card itself. */
  private fare(uid: number): number {
    const fare = this.fares.get(uid) ?? callWorth(this.g, this.side, uid);
    this.fares.set(uid, fare);
    return fare;
  }

  /** What teams gain by this card, if another unit makes way for it. The last one to complete a team is worth most. */
  private joining(uid: number, resident: number | null): number {
    const { g, side, teams } = this;
    if (!teams.length) return 0;
    const now = g.unitsOf(side);
    const then = [...now.filter((u) => u !== resident), uid];
    const isThere = (units: number[], part: string): boolean =>
      units.some((u) => g.names(u).some((name) => name.toLowerCase().includes(part)));
    const distance = (units: number[], names: string[]): number =>
      names.filter((name) => !isThere(units, name)).reduce((sum, _, i) => sum + 1 / (i + 1), 0);
    return teams.reduce((n, { names, gain }) => n + gain * (distance(now, names) - distance(then, names)), 0);
  }

  /** Whether something in hand can be stacked on this unit. A card that grows from it has to attack from its circle. */
  private isMaterial(uid: number, front: boolean): boolean {
    const { g, pieces } = this;
    return pieces.some((p) => p !== uid && isMaterialFor(g, p, uid) && (front || !g.growsFrom(p, uid)));
  }

  /** What a card adds by standing on a circle, apart from this turn's attack. */
  private settle(uid: number, circle: RearCircle, fighter: Fighter, fromHand: boolean): number {
    const { g, side } = this;
    const front = attacksFrom(g, side, uid, circle);
    const resident = g.s.players[side].circles[circle];
    const grows = resident !== null && g.growsFrom(uid, resident);
    let value =
      placeWorth(g, side, uid, circle, fighter.power) + T.callArrival * arrivalWorth(g, side, uid, circle);
    if (!front && !fighter.boosts) value -= T.back + 0.1;
    if (this.wanted.more && !(this.wanted.variety && this.names.has(g.def(uid).name))) value += T.crowd;
    if (this.isMaterial(uid, front)) value += T.piece;
    if (this.isFuel(uid)) value += T.fuel + partingWorth(g, side, uid, 'retired');
    if (fromHand) value -= this.fare(uid);
    // A unit that has grown goes back to hand when it has attacked, and leaves its growth factor on the circle.
    if (fromHand && !(grows && front)) value -= this.thrift * handWorth(g, side, uid);
    value += T.lasting * this.joining(uid, resident);
    if (resident !== null && !grows) {
      value -= unitWorth(g, resident) + T.replace;
      if (this.isMaterial(resident, front)) value -= T.piece;
    }
    return value;
  }

  /** How much better off the player is with this card on that circle. */
  call(uid: number, circle: RearCircle, fromHand = true): number {
    const { front, back } = COLUMNS.find((c) => c.front === circle || c.back === circle)!;
    const arrival = this.fighter(uid, circle, true);
    if (circle === front) arrival.power += this.frontBonus;
    const [f, b] = [this.at(front), this.at(back)];
    const gain =
      circle === back
        ? this.attack(f, arrival) - this.attack(f, b)
        : this.attack(arrival, b) - this.attack(f, b);
    return this.settle(uid, circle, arrival, fromHand) + T.callAttack * gain;
  }

  /** The best circle for a card. */
  best(uid: number, circles: readonly RearCircle[] = REAR_CIRCLES, fromHand = true): Call {
    let best: Call = { uid, circle: circles[0]!, value: Number.NEGATIVE_INFINITY };
    for (const circle of circles) {
      const value = this.call(uid, circle, fromHand);
      if (value > best.value) best = { uid, circle, value };
    }
    return best;
  }

  /** The first call of the best plan for any one column: an attacker, a booster, or both. */
  plan(hand: number[]): Call | null {
    const cards = hand.filter((u) => isForCalling(this.g, u));
    let best: Call | null = null;
    const consider = (uid: number, circle: RearCircle, value: number): void => {
      if (value > (best?.value ?? 0)) best = { uid, circle, value };
    };
    const seen = new Set<string>();
    const kinds = cards.filter((u) => !seen.has(this.g.card(u).def) && seen.add(this.g.card(u).def));
    const reach = new Map(cards.map((u) => [u, normalCalls(this.g, this.side, u)]));
    for (const uid of kinds)
      for (const circle of reach.get(uid)!) consider(uid, circle, this.call(uid, circle));
    // A weak attacker may only be worth calling together with its booster.
    for (const { front, back } of COLUMNS) {
      if (
        front === 'V' ||
        this.g.s.players[this.side].circles[front] ||
        this.g.s.players[this.side].circles[back]
      )
        continue;
      for (const a of kinds)
        for (const b of cards) {
          if (a === b || !reach.get(a)!.includes(front) || !reach.get(b)!.includes(back)) continue;
          const [first, second] = [this.fighter(a, front, true), this.fighter(b, back, true)];
          if (!second.boosts) continue;
          first.power += this.frontBonus;
          const value =
            this.settle(a, front as RearCircle, first, true) +
            this.settle(b, back, second, true) +
            T.callAttack * this.attack(first, second);
          consider(a, front as RearCircle, value);
        }
    }
    return best;
  }

  /** What trading places between a front row unit and the one behind it would gain. */
  move(front: Circle): number {
    const back = behind(front)!;
    const [f, b] = [this.at(front), this.at(back)];
    if (!b) return Number.NEGATIVE_INFINITY;
    const { g, side } = this;
    const worth = (from: Circle, to: Circle): number => {
      const uid = g.unitAt(side, from);
      return uid === null ? 0 : placeWorth(g, side, uid, to, this.at(from)!.power);
    };
    const now = worth(front, front) + worth(back, back);
    const then = worth(back, front) + worth(front, back);
    return then - now + T.callAttack * (this.attack(b, f) - this.attack(f, b));
  }
}
