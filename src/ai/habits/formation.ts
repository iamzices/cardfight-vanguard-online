/** Where units belong: which cards to call, onto which circles, and how much that improves the attack. */
import { behind, type Circle, isFront, other, REAR_CIRCLES, type RearCircle, type Side } from '#engine';
import type { Game } from '#engine/game.ts';
import { PERSONA_POWER } from '#engine/rides.ts';
import { readingOf } from '../reading.ts';
import { TUNING as T } from '../tuning.ts';
import {
  arrivalWorth,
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
  ready: boolean;
}

/** How freely a player calls units this turn. */
export type Calling = 'eager' | 'usual' | 'careful';
const THRIFT: Record<Calling, number> = { eager: 0.5, usual: 1, careful: 1.6 };

interface Call {
  uid: number;
  circle: RearCircle;
  value: number;
}

/** Perfect guards are kept for guarding, however well one more unit would look on the field. */
export const isForCalling = (g: Game, uid: number): boolean => !g.def(uid).sentinel;

/** Judges calls for one player at one moment. Everything that stays the same is worked out only once. */
export class Formation {
  private readonly g: Game;
  private readonly side: Side;
  private readonly strikes: ((power: number, critical: number) => number)[];
  private readonly here: Partial<Record<Circle, Fighter | null>> = {};
  private readonly frontBonus: number;
  /** Nobody attacks on the first turn of the match. */
  private readonly attacking: boolean;
  /** Pieces in hand that want something to be stacked on. */
  private readonly pieces: number[];
  /** Names on the field, and how many units abilities still ask for. */
  private readonly names: Set<string>;
  private readonly wanted: { more: boolean; variety: boolean };
  /** How much a card in hand counts against calling it. */
  private readonly thrift: number;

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
    this.attacking = g.s.turn > 1 && g.s.active === side;
    this.pieces = piecesIn(g, side);
    const units = g.unitsOf(side);
    this.names = new Set(units.map((u) => g.def(u).name));
    const asking = [...units, ...g.s.players[side].hand]
      .map((u) => readingOf(g.def(u)))
      .filter((r) => r.crowd);
    const variety = asking.some((r) => r.variety);
    const there = variety ? this.names.size : units.length;
    this.wanted = { more: asking.some((r) => r.crowd > there), variety };
  }

  private at(circle: Circle): Fighter | null {
    const known = this.here[circle];
    if (known !== undefined) return known;
    const uid = this.g.unitAt(this.side, circle);
    const fighter = uid === null ? null : this.fighter(uid, !this.g.card(uid).rest);
    this.here[circle] = fighter;
    return fighter;
  }
  private fighter(uid: number, ready: boolean): Fighter {
    const { power, critical, flags } = this.g.values(uid);
    return { power, critical, boosts: flags.has('boost') && !flags.has('cannotBoost'), ready };
  }

  /** What the attack of a column is worth this turn. */
  private attack(front: Fighter | null, back: Fighter | null): number {
    if (!this.attacking || !front?.ready) return 0;
    const power = front.power + (back?.ready && back.boosts ? Math.max(0, back.power) : 0);
    let best = 0;
    for (const strike of this.strikes) best = Math.max(best, strike(power, front.critical));
    return best;
  }

  /** Whether the vanguard is going to need this card as a rear-guard, to give it up. */
  private isFuel(uid: number): boolean {
    const { g, side } = this;
    const { count, names } = readingOf(g.def(g.vanguard(side))).fuel;
    const { name } = g.def(uid);
    return (names.includes(name.toLowerCase()) && !this.names.has(name)) || g.rearsOf(side).length < count;
  }

  /** What a card adds by standing on a circle, apart from this turn's attack. */
  private settle(uid: number, circle: RearCircle, fighter: Fighter, fromHand: boolean): number {
    const { g, side } = this;
    const front = isFront(circle);
    let value = placeWorth(g, side, uid, front, fighter.power) + T.callArrival * arrivalWorth(g, side, uid);
    if (!front && !fighter.boosts) value -= T.back + 0.1;
    if (this.wanted.more && !(this.wanted.variety && this.names.has(g.def(uid).name))) value += T.crowd;
    if (this.pieces.some((p) => p !== uid && isMaterialFor(g, p, uid))) value += T.piece;
    if (this.isFuel(uid)) value += T.fuel + partingWorth(g, side, uid, 'retired');
    if (fromHand) value -= this.thrift * handWorth(g, side, uid);
    const resident = g.unitAt(side, circle);
    if (resident !== null) {
      value -= unitWorth(g, resident) + T.replace;
      if (this.pieces.some((p) => isMaterialFor(g, p, resident))) value -= T.piece;
    }
    return value;
  }

  /** How much better off the player is with this card on that circle. */
  call(uid: number, circle: RearCircle, fromHand = true): number {
    const { front, back } = COLUMNS.find((c) => c.front === circle || c.back === circle)!;
    const arrival = this.fighter(uid, true);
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
    const reach = new Map(cards.map((u) => [u, this.g.callableTo(u)]));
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
          const [first, second] = [this.fighter(a, true), this.fighter(b, true)];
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
    const worth = (circle: Circle, asFront: boolean): number => {
      const uid = g.unitAt(side, circle);
      return uid === null ? 0 : placeWorth(g, side, uid, asFront, this.at(circle)!.power);
    };
    const now = worth(front, true) + worth(back, false);
    const then = worth(back, true) + worth(front, false);
    return then - now + T.callAttack * (this.attack(b, f) - this.attack(f, b));
  }
}
