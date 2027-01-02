/** The answers worth trying out, most promising first. */
import { type Answer, type Decision, type DecisionOf, type Match, other, type Side } from '#engine';
import { normalCalls } from '#engine/callCost.ts';
import type { Game } from '#engine/game.ts';
import { possibleAttacks, threats } from './habits/battle.ts';
import { bestTogether, rank } from './habits/choices.ts';
import { Formation, isForCalling } from './habits/formation.ts';
import { guardOptions } from './habits/guard.ts';
import { deedOf, type Habits } from './habits/index.ts';
import { dressCircle } from './habits/main.ts';
import { canLead, handWorth, isPersonaCopy, isRising } from './worth.ts';

/** Something to try: an answer, and the habits with which the player means to go on. */
export interface Plan {
  answer: Answer;
  habits: Habits;
  /** How much better than the others it has to be, where that is not the same for every plan. */
  handicap?: number;
}

/** Paying for an ability has to be worth it; when it changes nothing, leave it. */
const EFFORT = 0.002;
/** Drive checks and criticals are made for the opposing vanguard, more than a look at one turn shows. */
const SIDETRACK = 0.03;

/**
 * Moves that pay off over the rest of the match, further ahead than anybody looks: set orders, which most
 * decks that have them are built around, and persona rides. They are made whenever possible.
 */
export function paysOffLater(g: Game, side: Side, answer: Answer): boolean {
  if (answer.kind === 'ride') return answer.uid !== null && isPersonaCopy(g, side, answer.uid);
  return answer.kind === 'main' && answer.do === 'order' && g.def(answer.uid).order === 'set';
}

const sameAnswer = (a: Plan, b: Plan): boolean => JSON.stringify(a.answer) === JSON.stringify(b.answer);

/** What `habits` would do comes first. */
export function plansFor(world: Match, side: Side, habits: Habits, most: number): Plan[] {
  const d = world.decisionFor(side)!;
  const plan = (then: Habits): Plan => ({ answer: then.answer(world, d), habits: then });
  // Lines may start with the same answer and still go on differently.
  const plans = habits.intentions(world.game, d).map(plan);
  const [usual] = plans as [Plan];
  if (d.kind === 'option' && d.idle) return [usual];
  if (d.kind === 'option' && d.confirm)
    return [0, 1]
      .map(
        (pick): Plan => ({
          answer: { kind: 'option', picks: [pick] },
          habits,
          handicap: pick === 0 ? EFFORT : 0,
        }),
      )
      .sort((a, b) => Number(sameAnswer(b, usual)) - Number(sameAnswer(a, usual)));
  if (deedOf(usual.answer)) plans.push(plan(habits.without(usual.answer)));
  plans.splice(most);
  const seen = new Set(plans.map((x) => JSON.stringify(x.answer)));
  for (const answer of others(world.game, d)) {
    if (plans.length >= most) break;
    const key = JSON.stringify(answer);
    if (seen.has(key) || world.whyIllegal(side, answer) !== null) continue;
    seen.add(key);
    plans.push({
      answer,
      habits: habits.without(answer),
      ...(isSidetrack(world.game, side, answer) && { handicap: SIDETRACK }),
    });
  }
  return plans;
}

/** The vanguard attacks a rear-guard. */
const isSidetrack = (g: Game, side: Side, answer: Answer): boolean =>
  answer.kind === 'battle' &&
  answer.attacker === g.vanguard(side) &&
  answer.target !== g.vanguard(other(side));

function others(g: Game, d: Decision): Answer[] {
  switch (d.kind) {
    case 'ride':
      return rides(g, d);
    case 'stride':
      return [...d.units, null].map((uid): Answer => ({ kind: 'stride', uid }));
    case 'main':
      return actions(g, d);
    case 'battle':
      return [...possibleAttacks(g, d), { kind: 'battle', attacker: null }];
    case 'guard':
      return [
        ...guardOptions(g, d)
          .toSorted((a, b) => b.value - a.value)
          .map((o) => o.answer),
        ...d.blitz.map((uid): Answer => ({ kind: 'guard', do: 'blitz', uid })),
      ];
    case 'cards':
      return selections(g, d);
    case 'circle':
      return d.circles.map((circle): Answer => ({ kind: 'circle', circle }));
    case 'option':
      return [...d.options.flatMap((_, i) => (d.offers?.[i]?.idle ? [] : [[i]])), ...(d.min ? [] : [[]])].map(
        (picks): Answer => ({ kind: 'option', picks }),
      );
    case 'trigger':
      return gifts(g, d);
    case 'stack':
      return d.items.map((_, pick): Answer => ({ kind: 'stack', pick }));
    case 'arrange':
      return d.cards.length <= 3 ? orders(d.cards).map((cards) => ({ kind: 'arrange', cards })) : [];
    case 'first':
    case 'mulligan':
      return [];
  }
}

/** Ways to hand out a trigger, thinking first of units that attack now or can still do so. */
function gifts(g: Game, d: DecisionOf<'trigger'>): Answer[] {
  const attacking =
    g.s.active === d.side ? [g.s.battle?.attacker, ...threats(g, d.side).map((t) => t.uid)] : [];
  const units = [...new Set([...attacking, ...d.units])].filter((u): u is number => d.units.includes(u ?? 0));
  if (!d.critical) return units.map((power) => ({ kind: 'trigger', power }));
  const all = units.flatMap((power, i) => units.map((critical, j) => ({ power, critical, rank: i + j })));
  return all
    .sort((a, b) => a.rank - b.rank)
    .map(({ power, critical }) => ({ kind: 'trigger', power, critical }));
}

/** Every way to order a few cards. */
const orders = (cards: number[]): number[][] =>
  cards.length < 2
    ? [cards]
    : cards.flatMap((card) => orders(cards.filter((u) => u !== card)).map((rest) => [card, ...rest]));

function rides(g: Game, d: DecisionOf<'ride'>): Answer[] {
  // What the vanguard takes from its ride deck is worth more than a look at one turn shows.
  if (isRising(g, d.side)) return [];
  const known = new Set<string>();
  const discards = d.discard
    .filter((u) => !known.has(g.card(u).def) && known.add(g.card(u).def))
    .sort((a, b) => handWorth(g, d.side, a) - handWorth(g, d.side, b))
    .slice(0, 5);
  return [
    ...d.deck.flatMap((uid): Answer[] =>
      discards.length ? discards.map((discard) => ({ kind: 'ride', uid, discard })) : [{ kind: 'ride', uid }],
    ),
    ...d.hand.filter((u) => canLead(g, d.side, u)).map((uid): Answer => ({ kind: 'ride', uid })),
    { kind: 'ride', uid: null },
  ];
}

function actions(g: Game, d: DecisionOf<'main'>): Answer[] {
  const formation = new Formation(g, d.side);
  const known = new Set<string>();
  const calls = d.call
    .filter((u) => isForCalling(g, u))
    .filter((u) => !known.has(g.card(u).def) && known.add(g.card(u).def))
    .flatMap((uid) =>
      normalCalls(g, d.side, uid)
        .map((circle) => ({ uid, circle, value: formation.call(uid, circle) }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 2),
    )
    .sort((a, b) => b.value - a.value);
  return [
    { kind: 'main', do: 'end' },
    ...d.act.filter((x) => !x.idle).map(({ uid, key }): Answer => ({ kind: 'main', do: 'act', uid, key })),
    ...d.order.map((uid): Answer => ({ kind: 'main', do: 'order', uid })),
    ...d.dress.flatMap(({ uid, onto }) =>
      onto
        .slice(0, 3)
        .map((o): Answer => ({ kind: 'main', do: 'dress', uid, onto: o, circle: dressCircle(g, o) })),
    ),
    ...calls.map(({ uid, circle }): Answer => ({ kind: 'main', do: 'call', uid, circle })),
    ...d.move.map(([from, to]): Answer => ({ kind: 'main', do: 'move', from, to })),
  ];
}

/** Selections of every allowed size from the best cards, and the same with one card exchanged. */
function selections(g: Game, d: DecisionOf<'cards'>): Answer[] {
  const ranked = rank(g, d);
  const best = bestTogether(d, ranked).map((x) => x.uid);
  const look = (u: number): string => {
    const { zone, circle, def } = g.card(u);
    return `${zone}/${circle}/${def}`;
  };
  const clash = (a: number, b: number): boolean =>
    d.apart?.some((pair) => pair.includes(a) && pair.includes(b)) ?? false;
  const out: number[][] = [];
  for (let n = Math.min(d.max, best.length); n >= Math.max(1, d.min); n--) {
    const picked = best.slice(0, n);
    out.push(picked);
    // Cards that look alike are as good as each other.
    const looks = new Set(picked.map(look));
    const others = ranked.map((x) => x.uid).filter((u) => !looks.has(look(u)) && looks.add(look(u)));
    // One makes room for the other: the one it does not go with, or else the least of them.
    for (const u of others.slice(0, 6)) {
      const rivals = picked.filter((x) => clash(x, u));
      const [least] = rivals.length ? rivals : picked.slice(-1);
      out.push(picked.map((x) => (x === least ? u : x)));
    }
  }
  if (d.min === 0) out.splice(1, 0, []);
  return out.map((cards): Answer => ({ kind: 'cards', cards }));
}
