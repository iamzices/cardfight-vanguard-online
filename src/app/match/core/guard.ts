/**
 * The sums behind guarding, for showing and suggesting. The match itself decides what hits; this only adds up
 * the numbers that come from there.
 */
import { type DecisionOf, printedWorth, type Unseen } from '#engine';
import type { Board } from './board.ts';

/** Every shield is a multiple of this, so "how much is missing" is too. */
const SHIELD_STEP = 5000;

export type GuardDecision = DecisionOf<'guard'>;

export interface GuardSum {
  target: number;
  attack: number;
  /** Defence as it stands, and what the chosen cards would add. */
  defence: number;
  added: number;
  total: number;
  /** Smallest shield that would still have to be added to stop the attack. 0 once it falls short, infinite if none can. */
  missing: number;
  /** Drive checks still to come, and the most that each trigger among them adds to the attack. */
  checks: number;
  triggerPower: number;
  /** How many triggers would get the attack through after all; `null` if there cannot be as many. */
  brokenBy: number | null;
  /** The cards that the checks come from, as far as anybody can tell. */
  unseen: Unseen;
  /** How likely the checks are to bring an over trigger, in percent, if there is one. 0 once it cannot be there. */
  over: number;
  /** Nothing can hit this unit during this battle. */
  untouchable: boolean;
}

/** Shield needed so that `defence` ends up above `attack`; a tie is a hit. */
export const shieldNeeded = (attack: number, defence: number): number =>
  attack < defence ? 0 : (Math.floor((attack - defence) / SHIELD_STEP) + 1) * SHIELD_STEP;

/**
 * A perfect guard: it has no shield to speak of, but the unit it protects cannot be hit at all. Some ask for a card from
 * hand first, and one has to be left there once all the chosen cards have been called.
 */
export function isPerfect(board: Board, uid: number, chosen: number[]): boolean {
  const def = board.def(uid);
  if (!def?.sentinel) return false;
  // An order is only offered if it can be paid for.
  const costs = def.kind === 'unit' && def.text.some((text) => text.includes('[COST]'));
  return !costs || board.mine.hand.some((card) => card !== uid && !chosen.includes(card));
}

/** Those from hand that have no Sentinel. Where the grades of guardians matter, only these have to differ. */
const plain = (d: GuardDecision, board: Board, cards: number[]): number[] =>
  cards.filter((uid) => d.hand.includes(uid) && !board.def(uid)?.sentinel);

/** Everything that can be chosen now. Some units only come along with one that intercepts. */
export const guardChoices = (d: GuardDecision, chosen: number[]): number[] => [
  ...d.hand,
  ...d.intercept,
  ...new Set(chosen.flatMap((uid) => d.company[uid] ?? [])),
];
/** Chooses a card, or puts it back along with whoever only came because of it. */
export function toggledGuard(d: GuardDecision, chosen: number[], uid: number): number[] {
  if (!chosen.includes(uid)) return [...chosen, uid];
  const left = chosen.filter((card) => card !== uid);
  return left.filter((card) => guardChoices(d, left).includes(card));
}

/** Of the same grade as a card already chosen, where only different ones may guard together. */
export const clashes = (d: GuardDecision, board: Board, chosen: number[], uid: number): boolean =>
  d.grades !== undefined &&
  !chosen.includes(uid) &&
  plain(d, board, [uid]).length > 0 &&
  plain(d, board, chosen).some((card) => board.grade(card) === board.grade(uid));

/** Some attacks can only be met with several cards from hand at once. How many there are, as long as that is too few. */
export function tooFew(d: GuardDecision, board: Board, chosen: number[]): { n: number; of: number } | null {
  const fromHand = chosen.filter((uid) => d.hand.includes(uid)).length;
  if (fromHand > 0 && fromHand < d.atLeast) return { n: fromHand, of: d.atLeast };
  const different = plain(d, board, chosen).length;
  return different > 0 && d.grades && different < d.grades ? { n: different, of: d.grades } : null;
}

/** Every target has left the field, so there is nothing to hit. */
const NOBODY: GuardDecision['targets'][number] = { uid: 0, attack: 0, defence: 0, cannotBeHit: true };

/** The part of the sum that needs to know nothing but the target and what guards it. */
function sumFor(board: Board, aim: GuardDecision['targets'][number], chosen: number[]) {
  const { uid, attack, defence, cannotBeHit } = aim;
  const added = board.shieldFor(uid, chosen);
  const total = defence + added;
  const missing = shieldNeeded(attack, total);
  return {
    target: uid,
    attack,
    defence,
    added,
    total,
    missing: missing && board.isPowerSet(uid) ? Number.POSITIVE_INFINITY : missing,
    untouchable: cannotBeHit,
  };
}

/** What a guard comes to: how it stands, and what could still break it. Whoever wants to judge one asks here. */
export function guardSum(d: GuardDecision, board: Board, chosen: number[], target?: number | null): GuardSum {
  const aim = d.targets.find((t) => t.uid === target) ?? d.targets[0] ?? NOBODY;
  const sum = sumFor(board, aim, chosen);
  const { attack, total } = sum;
  const attacker = board.view.battle?.attacker;
  const { triggerPower, unseen, deck } = board.theirs;
  const checks = attacker === undefined ? 0 : Math.min(board.drive(attacker), deck);
  const triggers = attack >= total ? 0 : Math.ceil((total - attack) / triggerPower);
  const untouchable = sum.untouchable || chosen.some((card) => isPerfect(board, card, chosen));
  const brokenBy = untouchable || triggers > Math.min(checks, unseen.triggers) ? null : triggers;
  // No trigger is of any use against a unit that cannot be hit.
  const over = unseen.over && !untouchable ? odds({ cards: unseen.cards, triggers: 1 }, checks, 1) : 0;
  return { ...sum, checks, triggerPower, brokenBy, unseen, over, untouchable };
}
/** Nothing that their checks could still bring gets the attack through. */
export const isSettled = ({ brokenBy, over }: GuardSum): boolean => brokenBy === null && over === 0;

/**
 * How likely at least `k` of `n` unseen cards are triggers, in percent. What can still happen is never 0, and what can
 * still fail to happen is never 100.
 */
export function odds({ cards, triggers }: Pick<Unseen, 'cards' | 'triggers'>, n: number, k: number): number {
  if (k > Math.min(n, triggers)) return 0;
  if (k <= n - (cards - triggers)) return 100;
  /** How likely each number of triggers is after the cards drawn so far. */
  let chances = [1];
  for (let drawn = 0; drawn < n; drawn++) {
    const next = [...chances.map(() => 0), 0];
    for (const [found, chance] of chances.entries()) {
      const hit = (triggers - found) / (cards - drawn);
      next[found]! += chance * (1 - hit);
      next[found + 1]! += chance * hit;
    }
    chances = next;
  }
  const chance = chances.slice(k).reduce((sum, each) => sum + each, 0);
  return Math.min(99, Math.max(1, Math.round(chance * 100)));
}

/**
 * The part of the number line a defence is drawn on: from a little below the smaller number to a little above the
 * highest the attack can get. `at` is how far along it a number lies, from 0 to 1; whatever is beyond an end lies at
 * that end. `spread` is how far apart two marks are. An over trigger is far beyond, and has the end to itself.
 */
export function scaleFor({ attack, total, checks, triggerPower, over }: GuardSum): {
  at: (value: number) => number;
  spread: number;
} {
  const top = Math.max(attack + checks * triggerPower, total) + (over ? triggerPower : 0);
  const least = Math.min(attack, total);
  // Power can fall below zero, but only then is there anything to show down there.
  const low = Math.max(Math.min(0, least), least - 0.75 * triggerPower);
  const length = (top - low) * 1.08 || 1;
  return {
    at: (value) => Math.max(0, Math.min(1, (value - low) / length)),
    spread: triggerPower / length,
  };
}

/** What happens if the attack gets through. */
interface Consequence {
  target: number;
  vanguard: boolean;
  /** Damage dealt, how many damage that makes, and how many are too many. */
  damage: number;
  after: number;
  limit: number;
  loses: boolean;
}
export function consequence(board: Board, target: number): Consequence {
  const { battle } = board.view;
  const vanguard = board.vanguard(board.you) === target;
  const damage = vanguard && battle ? board.critical(battle.attacker) : 0;
  const after = board.mine.damage.length + damage;
  const limit = board.mine.loseAt;
  return { target, vanguard, damage, after, limit, loses: vanguard && after >= limit };
}

/** Early in a match a hit costs little, and damage pays for abilities later on, so the cards are better kept. */
export function isBearable(board: Board, target: number): boolean {
  const { vanguard, after, limit } = consequence(board, target);
  return vanguard && after <= limit / 2;
}

/**
 * How the attack on you stands right now, for watching it: what their checks have added is in there, and what they may
 * still add is not. `null` while nobody attacks you.
 */
export function standing(board: Board): GuardSum | null {
  const { battle, you } = board.view;
  if (!battle || battle.side === you || !battle.targets.length) return null;
  const { attack } = battle;
  const targets = battle.targets.map(({ uid, defence }) => ({
    uid,
    attack,
    defence,
    cannotBeHit: board.isSafe(uid),
  }));
  const open = targets.find((t) => !t.cannotBeHit && t.attack >= t.defence);
  const sum = sumFor(board, open ?? targets[0]!, []);
  return { ...sum, checks: 0, triggerPower: 0, brokenBy: null, unseen: board.theirs.unseen, over: 0 };
}

interface GuardSuggestion {
  cards: number[];
  /** How many triggers it holds out against. */
  withstands: number;
}

/** What a card is worth in hand, or a unit that could intercept, which is about the same. */
const worth = (board: Board, uid: number): number => {
  const def = board.def(uid);
  return def ? printedWorth(def) : 0;
};
/** Every card costs something, so that few large shields beat many small ones. */
const PER_CARD = 0.5;

/** Some cards on the way to a guard: their shield in thousands, how many come from hand, and what they cost. */
interface Way {
  shield: number;
  fromHand: number;
  cost: number;
  cards: number[];
}

/** The least valuable cards that may guard a unit together and give it `need` shield, or `null` when none do. */
function cheapest(d: GuardDecision, board: Board, target: number, need: number): number[] | null {
  if (need <= 0) return [];
  const goal = Math.ceil(need / 1000);
  const least = Math.max(d.atLeast, d.grades ?? 1);
  const hand = plain(d, board, d.hand);
  const grades = [...new Set(hand.map((uid) => board.grade(uid)))];
  /** A unit that intercepts, on its own and with everybody who may come along. */
  const withCompany = (uid: number): number[][] => {
    const ways = [[uid]];
    for (const other of d.company[uid] ?? []) ways.push(...ways.map((cards) => [...cards, other]));
    return ways;
  };
  // At most one entry is taken from each group, which is how grades are kept different.
  const groups: number[][][] = [
    ...(d.grades
      ? grades.map((grade) => hand.filter((uid) => board.grade(uid) === grade).map((uid) => [uid]))
      : hand.map((uid) => [[uid]])),
    ...d.intercept.map(withCompany),
  ];
  // The cheapest way to each shield and each number of cards from hand. More of either than it takes counts as enough.
  let best: (Way | undefined)[] = [{ shield: 0, fromHand: 0, cost: 0, cards: [] }];
  const at = (shield: number, fromHand: number): number => shield * (least + 1) + fromHand;
  for (const group of groups) {
    const next = [...best];
    for (const way of best) {
      if (!way) continue;
      for (const cards of group) {
        if (cards.some((uid) => way.cards.includes(uid))) continue;
        const sum = way.shield + Math.floor(board.shieldFor(target, cards) / 1000);
        const shield = Math.min(goal, sum);
        const calls = cards.filter((uid) => d.hand.includes(uid)).length;
        const fromHand = Math.min(least, way.fromHand + calls);
        const price = cards.reduce((total, uid) => total + PER_CARD + worth(board, uid), way.cost);
        // Of two ways that cost the same, the one with less shield to spare.
        const cost = price + (sum - shield) * 0.005;
        const place = at(shield, fromHand);
        if (cost < (next[place]?.cost ?? Number.POSITIVE_INFINITY))
          next[place] = { shield, fromHand, cost, cards: [...way.cards, ...cards] };
      }
    }
    best = next;
  }
  const ends = [0, least].flatMap((fromHand) => best[at(goal, fromHand)] ?? []);
  return ends.sort((a, b) => a.cost - b.cost)[0]?.cards ?? null;
}

/**
 * Sensible ways to stop an attack, from just enough to completely safe. Empty when it cannot be stopped.
 * If the hit would lose the match, the safest comes first.
 */
export function suggestGuards(d: GuardDecision, board: Board, target?: number | null): GuardSuggestion[] {
  const now = guardSum(d, board, [], target);
  // It is safe already, whatever the checks bring.
  if (now.brokenBy === null) return [];
  const found: GuardSuggestion[] = [];
  for (let triggers = 0; triggers <= now.checks; triggers++) {
    const need = shieldNeeded(now.attack + triggers * now.triggerPower, now.defence);
    const cards = cheapest(d, board, now.target, need);
    if (!cards?.length) continue;
    const { brokenBy, checks } = guardSum(d, board, cards, target);
    const withstands = brokenBy === null ? checks : brokenBy - 1;
    // A wider margin may come for free; then the next suggestion would only repeat this one.
    if (withstands > (found.at(-1)?.withstands ?? -1)) found.push({ cards, withstands });
  }
  // A perfect guard takes a second card with it, so one ordinary card that is just as safe beats it.
  const safest = found.at(-1);
  const isEnough = safest && safest.withstands >= now.checks && safest.cards.length === 1;
  const perfect = d.hand.find((uid) => isPerfect(board, uid, [uid]));
  if (perfect !== undefined && d.atLeast < 2 && !isEnough)
    found.push({ cards: [perfect], withstands: Number.POSITIVE_INFINITY });
  return consequence(board, now.target).loses ? found.reverse() : found;
}
