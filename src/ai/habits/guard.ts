/** Defending: what to guard, with which cards, weighed against the attacks still to come. */
import type { Answer, DecisionOf, Side } from '#engine';
import { other } from '#engine';
import { mostPerTrigger } from '#engine/checks.ts';
import type { Game } from '#engine/game.ts';
import { isPerfectGuard } from '#engine/text.ts';
import { balance, chance } from '../position.ts';
import { orderEffects } from '../reading.ts';
import { TUNING as T } from '../tuning.ts';
import { damageWorth, handWorth, shieldWorth, unitWorth } from '../worth.ts';
import { threats } from './battle.ts';

/** Cards considered at once. More would only add clumsy combinations. */
const MOST = 9;
/** How likely it is that an attack which nothing can stop never comes, or is aimed at something else. */
const HOPE = 0.15;

interface Guardian {
  uid: number;
  shield: number;
  worth: number;
  perfect: boolean;
  fromHand: boolean;
}

interface Incoming {
  /** How far the attack is ahead of the defence. No shield is enough where an effect has set the power. */
  over: number;
  critical: number;
  drives: number;
}

export interface GuardOption {
  answer: Answer;
  /** Chance of winning the match, as far as it can be told without playing on. */
  value: number;
}

const DONE: Answer = { kind: 'guard', do: 'done' };

/** Share of a deck's cards that are triggers, critical triggers and heal triggers. */
function triggerOdds(g: Game, side: Side): { any: number; critical: number; heal: number } {
  const { deck } = g.s.players[side];
  let [any, critical, heal] = [0, 0, 0];
  for (const u of deck) {
    const { trigger } = g.def(u);
    if (trigger) any++;
    if (trigger === 'critical') critical++;
    if (trigger === 'heal') heal++;
  }
  const n = Math.max(1, deck.length);
  return { any: any / n, critical: critical / n, heal: heal / n };
}

/** Probability of exactly `k` successes in `n` tries. */
function binomial(n: number, k: number, p: number): number {
  let ways = 1;
  for (let i = 0; i < k; i++) ways = (ways * (n - i)) / (i + 1);
  return ways * p ** k * (1 - p) ** (n - k);
}

/** The chance `p` after also losing something worth `worth`. */
const after = (p: number, worth: number): number =>
  p <= 0 || p >= 1 ? p : chance(Math.log(p / (1 - p)) - worth);

/** Ways to answer one attack, each with what it is expected to lead to. */
export function guardOptions(g: Game, d: DecisionOf<'guard'>): GuardOption[] {
  const { side } = d;
  const perTrigger = mostPerTrigger(g, other(side));
  const { battle } = g.s;
  const vanguard = g.vanguard(side);
  const attacked =
    d.targets.find((t) => t.uid === vanguard) ??
    d.targets.toSorted((a, b) => unitWorth(g, b.uid) - unitWorth(g, a.uid))[0];
  if (!battle || !attacked || attacked.cannotBeHit) return [{ answer: DONE, value: 1 }];
  const ahead = (uid: number, by: number): number =>
    by >= 0 && g.has(uid, 'powerIsSet') ? Number.POSITIVE_INFINITY : by;
  const now: Incoming = {
    over: ahead(attacked.uid, attacked.attack - attacked.defence),
    critical: g.critical(battle.attacker),
    drives: Math.max(0, g.drive(battle.attacker) - battle.drivesDone),
  };
  /** Triggers the defence withstands as it is; -1 when the attack already gets through. */
  const already = now.over < 0 ? Math.floor((-now.over - 1) / perTrigger) : -1;
  if (already >= now.drives) return [{ answer: DONE, value: 1 }];

  // ── The cards at hand, and every combination of them ───────────────────────────────────────────

  const able: Guardian[] = [
    ...d.hand.map((uid) => ({
      uid,
      shield: shieldWorth(g, side, uid),
      worth: handWorth(g, side, uid),
      perfect: !!g.def(uid).sentinel,
      fromHand: true,
    })),
    ...[...d.intercept, ...new Set(Object.values(d.company).flat())].map((uid) => {
      // Some units take the one behind them along.
      const both = [uid, g.companionOf(uid)].filter((u) => u !== undefined);
      return {
        uid,
        shield: both.reduce((n, u) => n + shieldWorth(g, side, u), 0),
        worth: both.reduce((n, u) => n + unitWorth(g, u), 0),
        perfect: false,
        fromHand: false,
      };
    }),
  ]
    .filter((x) => x.shield > 0 || x.perfect || d.atLeast > 1)
    .sort((a, b) => (b.shield + 1) / b.worth - (a.shield + 1) / a.worth);
  // Each perfect guard costs another card as well, ideally one that is no good for guarding.
  const discards: Guardian[] = g.s.players[side].hand
    .filter((uid) => !able.some((x) => x.uid === uid))
    .map((uid) => ({ uid, shield: 0, worth: handWorth(g, side, uid), perfect: false, fromHand: true }))
    .sort((a, b) => a.worth - b.worth)
    .slice(0, able.filter((x) => x.perfect).length);
  const fit = able.slice(0, MOST - discards.length);
  const guardians = [...fit, ...discards];
  const { guardGrades, loseAt } = g.rules(side);
  const all = 1 << guardians.length;
  const idle = all - (1 << fit.length);
  const shieldOf = new Float64Array(all);
  const worthOf = new Float64Array(all);
  const allowed = new Uint8Array(all).fill(1);
  for (let mask = 1; mask < all; mask++) {
    const low = mask & -mask;
    const x = guardians[31 - Math.clz32(low)]!;
    shieldOf[mask] = shieldOf[mask ^ low]! + (x.perfect ? 0 : x.shield);
    worthOf[mask] = worthOf[mask ^ low]! + x.worth;
  }
  if (d.atLeast > 1 || guardGrades > 1)
    for (let mask = 1; mask < all; mask++) {
      const cards = guardians.filter((x, i) => mask & (1 << i) && x.fromHand);
      const plain = cards.filter((x) => !x.perfect).map((x) => g.grade(x.uid));
      const mixed = new Set(plain).size;
      if (cards.length && cards.length < d.atLeast) allowed[mask] = 0;
      if (guardGrades > 1 && plain.length && (mixed < guardGrades || mixed < plain.length)) allowed[mask] = 0;
    }
  // Some units only come along with one that intercepts.
  guardians.forEach(({ uid, fromHand }, i) => {
    if (fromHand || d.intercept.includes(uid)) return;
    const leads = guardians.reduce(
      (bits, other, j) => (d.company[other.uid]?.includes(uid) ? bits | (1 << j) : bits),
      0,
    );
    for (let mask = 1 << i; mask < all; mask++) if (mask & (1 << i) && !(mask & leads)) allowed[mask] = 0;
  });

  /** The least valuable free cards that together give more than `over` shield, or -1. */
  const cheapest = (over: number, used: number): number => {
    let best = -1;
    for (let mask = 1; mask < all; mask++)
      if (!(mask & (used | idle)) && allowed[mask] && shieldOf[mask]! > over)
        if (best < 0 || worthOf[mask]! < worthOf[best]!) best = mask;
    return best;
  };
  /** Everything that is gone once a perfect guard has been called, and a card discarded for it; -1 if that cannot be. */
  const withDiscard = (perfect: number, called: number): number => {
    let discard = -1;
    guardians.forEach((x, i) => {
      if (x.fromHand && !(called & (1 << i)) && (discard < 0 || x.worth < guardians[discard]!.worth))
        discard = i;
    });
    if (discard >= 0) return called | (1 << discard);
    return isPerfectGuard(g.def(guardians[perfect]!.uid), 0) ? called : -1;
  };
  /** The same for the next perfect guard, called alone when `used` are gone already. */
  const perfectly = (used: number): number => {
    const perfect = guardians.findIndex((x, i) => x.perfect && !(used & (1 << i)));
    return perfect < 0 ? -1 : withDiscard(perfect, used | (1 << perfect));
  };

  // ── What becomes of the match ──────────────────────────────────────────────────────────────────

  const taken = g.s.players[side].damage.length;
  const theirs = triggerOdds(g, other(side));
  const mine = triggerOdds(g, side);
  const base = balance(g, side) - damageWorth(taken, loseAt);
  const canHeal = taken >= g.s.players[other(side)].damage.length;
  const value = (damage: number, used: number): number => {
    const left = base - worthOf[used]!;
    if (damage < loseAt) return chance(left + damageWorth(damage, loseAt));
    // One damage too many can still be saved by a heal trigger.
    return damage === loseAt && canHeal ? mine.heal * chance(left + damageWorth(damage - 1, loseAt)) : 0;
  };

  const later: Incoming[] = threats(g, battle.side)
    .filter((t) => t.uid !== battle.attacker)
    .map(({ power, critical, drives }) => ({
      over: ahead(vanguard, power - g.power(vanguard)),
      critical,
      drives,
    }))
    .filter((t) => t.over + (t.drives ? perTrigger : 0) >= 0)
    .sort((a, b) => a.over - b.over)
    .slice(-3);
  /** Expected outcome once the attacks from `i` on have been answered sensibly. */
  const rest = (i: number, damage: number, used: number): number => {
    const next = later[i];
    if (damage >= loseAt || !next) return value(damage, used);
    let best = hit(next, damage, used, i + 1);
    for (const mask of [cheapest(next.over + (next.drives ? perTrigger : 0), used), perfectly(used)])
      if (mask >= 0) best = Math.max(best, rest(i + 1, damage, used | mask));
    return best < HOPE ? Math.max(best, HOPE * rest(i + 1, damage, used)) : best;
  };
  /** Expected outcome of an attack that gets through. */
  const hit = (attack: Incoming, damage: number, used: number, i: number): number => {
    if (!attack.drives) return rest(i, damage + attack.critical, used);
    let sum = 0;
    for (let k = 0; k <= attack.drives; k++)
      sum += binomial(attack.drives, k, theirs.critical) * rest(i, damage + attack.critical + k, used);
    return sum;
  };

  const struck = (used: number): number =>
    attacked.uid === vanguard
      ? hit(now, taken, used, 0)
      : after(rest(0, taken, used), T.protect * unitWorth(g, attacked.uid));
  /** Expected outcome of a guard that withstands up to `margin` triggers. */
  const guarded = (used: number, margin: number): number => {
    let holds = 0;
    for (let k = 0; k <= Math.min(margin, now.drives); k++) holds += binomial(now.drives, k, theirs.any);
    const safe = rest(0, taken, used);
    return holds >= 1 ? safe : holds * safe + (1 - holds) * struck(used);
  };

  // ── The options ────────────────────────────────────────────────────────────────────────────────

  const target = attacked.uid;
  const cardsIn = (mask: number): number[] => guardians.filter((_, i) => mask & (1 << i)).map((x) => x.uid);
  const options: GuardOption[] = [{ answer: DONE, value: already < 0 ? struck(0) : guarded(0, already) }];
  for (let margin = already + 1; margin <= now.drives; margin++) {
    const over = now.over + margin * perTrigger;
    const mask = cheapest(over, 0);
    if (mask >= 0)
      options.push({
        answer: { kind: 'guard', do: 'guard', cards: cardsIn(mask), target },
        value: guarded(mask, margin),
      });
    for (const uid of d.blitz)
      if (orderEffects(g.def(uid)).some((x) => x.power > over))
        options.push({
          answer: { kind: 'guard', do: 'blitz', uid },
          value: after(guarded(0, margin), handWorth(g, side, uid)),
        });
  }
  for (const uid of d.blitz)
    if (orderEffects(g.def(uid)).some((x) => x.effects.safe)) {
      // The attack misses, whatever it checks. Such an order costs another card as well.
      const others = g.s.players[side].hand.filter((x) => x !== uid).map((x) => handWorth(g, side, x));
      const worth = handWorth(g, side, uid) + (others.length ? Math.min(...others) : 0);
      options.push({ answer: { kind: 'guard', do: 'blitz', uid }, value: after(rest(0, taken, 0), worth) });
    }
  const perfect = fit.findIndex((x) => x.perfect);
  if (perfect >= 0) {
    // It may have to come along with other cards.
    let called = -1;
    for (let mask = 1 << perfect; mask < all; mask++)
      if (mask & (1 << perfect) && !(mask & idle) && allowed[mask])
        if (called < 0 || worthOf[mask]! < worthOf[called]!) called = mask;
    const used = called < 0 ? -1 : withDiscard(perfect, called);
    if (used >= 0)
      options.push({
        answer: { kind: 'guard', do: 'guard', cards: cardsIn(called), target },
        value: rest(0, taken, used),
      });
  }
  // As long as an attack that would lose the match can be stopped, it is, whatever may follow.
  const deadly = already < 0 && target === vanguard && taken + now.critical >= loseAt;
  return deadly && options.length > 1 ? options.slice(1) : options;
}

export function guard(g: Game, d: DecisionOf<'guard'>): Answer {
  return guardOptions(g, d).reduce((a, b) => (b.value > a.value ? b : a)).answer;
}
