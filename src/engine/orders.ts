/** Playing order cards, including two at once (Alchemagic). */
import type { Cost, PlayAbility, Run } from './abilities.ts';
import { arm, armsOf } from './beside.ts';
import { addUp } from './costs.ts';
import { Ctx } from './ctx.ts';
import type { Game } from './game.ts';
import { payAll, payable, payableTogether } from './paying.ts';
import { ask, type Flow } from './questions.ts';
import { checkTiming, runEffect } from './timing.ts';
import type { OrderKind, Side } from './types.ts';

/** What there is to an order when it is played: when that is allowed, what it costs and what it does. */
interface Play {
  uid: number;
  c: Ctx;
  met: (c: Ctx) => boolean;
  cost: Cost[] | undefined;
  run: Run;
}
/** The same for several orders. A set order may have nothing of the kind. */
const playsOf = (g: Game, side: Side, uids: number[]): Play[] =>
  uids.flatMap((uid) => {
    const { def } = g.card(uid);
    const ability = g.db.script(def).abilities.find((a): a is PlayAbility => a.kind === 'play');
    if (!ability) return [];
    const { key, options, run } = ability;
    return [
      {
        uid,
        c: new Ctx(g, { def, key, uid, side }),
        met: options.if ?? (() => true),
        cost: options.cost,
        run,
      },
    ];
  });

/** "Play the next set order without paying its cost." */
const isFreeSet = (g: Game, side: Side, uid: number): boolean =>
  g.def(uid).order === 'set' && (g.s.players[side].turn.freeSet ?? 0) > 0;

/** Whether an order's own conditions are met. What it costs is another matter. */
function playable(g: Game, side: Side, uid: number): boolean {
  const def = g.def(uid);
  if (g.grade(uid) > g.grade(g.vanguard(side)) && !g.has(uid, 'ignoresGrade')) return false;
  if (def.tags?.includes('regalis piece') && g.s.players[side].fight.regalis) return false;
  const [play] = playsOf(g, side, [uid]);
  return play ? play.met(play.c) : def.order === 'set' || armsOf(def) !== null;
}
/** Whether an order that is being played can be paid for by itself. */
const isAffordable = (g: Game, side: Side, uid: number): boolean =>
  playsOf(g, side, [uid]).every(({ c, cost }) => payable(c, cost));

export function canPlayOrder(g: Game, side: Side, uid: number, kinds: OrderKind[], free = false): boolean {
  const { order, sentinel } = g.def(uid);
  const rules = g.rules(side);
  if (!order || !kinds.includes(order) || rules.noOrders || g.has(uid, 'cannotBePlayed')) return false;
  if (
    rules.noOrderTwice &&
    g.past('orderPlayed', (e, { card }) => e.side === side && card?.name === g.def(uid).name).length
  )
    return false;
  if (sentinel && rules.noSentinelOrders) return false;
  if (rules.ordersOnly && !g.matches(uid, rules.ordersOnly)) return false;
  const more = rules.moreOrdersOf.filter((kind) => g.matches(uid, kind)).length;
  if ((g.s.players[side].turn.orders ?? 0) >= rules.ordersPerTurn + rules.moreOrders + more) return false;
  if (!playable(g, side, uid)) return false;
  const costsNothing = playsOf(g, side, [uid]).every(({ cost }) => !cost?.length);
  if (free || costsNothing || isFreeSet(g, side, uid)) return true;
  return g.asIfPlayed(
    uid,
    () => isAffordable(g, side, uid) || (order === 'normal' && fusionPartners(g, side, uid).length > 0),
  );
}

/** What is so while two orders are played together, which can make them cheaper. */
function asFused<T>(g: Game, side: Side, look: () => T): T {
  g.count(side, 'fusing');
  const seen = look();
  g.count(side, 'fusing', -1);
  return seen;
}

/** Normal orders that could be fused with the one being played. */
function fusionPartners(g: Game, side: Side, uid: number): number[] {
  const player = g.s.players[side];
  const isOther = (u: number): boolean => g.def(u).name !== g.def(uid).name;
  const candidates = new Set<number>();
  for (const { from } of g.rules(side).alchemagic) {
    if (from === 'drop') for (const u of player.drop) candidates.add(u);
    if (from === 'dropSameName')
      for (const u of player.drop.filter((other) => !isOther(other))) candidates.add(u);
    if (from === 'dropDifferentName') for (const u of player.drop.filter(isOther)) candidates.add(u);
    if (from === 'bindDifferentName') for (const u of player.bind.filter(isOther)) candidates.add(u);
  }
  // The two costs become one, which has to be payable as a whole.
  const together = (u: number): boolean => {
    const both = playsOf(g, side, [uid, u]);
    addUp(both);
    return payableTogether(both);
  };
  return asFused(g, side, () =>
    [...candidates].filter(
      (u) => u !== uid && g.def(u).order === 'normal' && playable(g, side, u) && together(u),
    ),
  );
}

/** Pays for an order, performs it and puts it where it belongs. An ability may play one for `free`. */
export function* playOrder(g: Game, side: Side, uid: number, free = false): Flow {
  const def = g.def(uid);
  const from = g.card(uid).zone;
  const home =
    def.order === 'set'
      ? 'order'
      : g.has(uid, 'bottomAfterPlay')
        ? 'deck'
        : g.has(uid, 'boundAfterPlay')
          ? 'bind'
          : 'drop';
  g.count(side, 'orders');
  if (def.tags?.includes('regalis piece')) g.count(side, 'regalis', 1, 'fight');
  g.move([uid], 'play', { side });

  const parts = [uid];
  const partners = def.order === 'normal' && !free ? fusionPartners(g, side, uid) : [];
  if (partners.length) {
    // Together with another one, an order can cost less than by itself.
    const min = isAffordable(g, side, uid) ? 0 : 1;
    const { cards } = yield* ask<'cards'>({
      side,
      source: g.rules(side).alchemagic[0]!.source,
      body: {
        kind: 'cards',
        prompt: min
          ? 'Alchemagic: choose the order to add to this one'
          : 'Alchemagic: add another order to this one?',
        intent: 'gain',
        verb: 'Alchemagic',
        from: partners,
        among: [],
        min,
        max: 1,
        suggest: [],
      },
      check: ({ cards: c }) =>
        c.length >= min && c.length <= 1 && c.every((u) => partners.includes(u))
          ? null
          : 'Choose one of the orders shown.',
    });
    if (cards.length) {
      parts.push(cards[0]!);
      if (g.card(cards[0]!).zone !== 'bind') g.move(cards, 'bind');
    }
  }

  const plays = playsOf(g, side, parts);
  // Costs are combined and paid together, before any effect.
  const isFused = parts.length > 1;
  if (isFused) {
    g.count(side, 'fusing');
    addUp(plays);
  }
  if (isFreeSet(g, side, uid)) g.count(side, 'freeSet', -1);
  else if (!free) for (const { c, cost } of plays) yield* payAll(c, cost);
  if (isFused) {
    g.count(side, 'fusing', -1);
    g.expire((m) => m.side === side && !!m.discount?.fused);
  }
  // It counts as played once it is paid for; what that sets off waits until the order is done.
  g.emit({ type: 'orderPlayed', uid, side, from });
  if (isFused) g.emit({ type: 'custom', name: 'alchemagic', uid, side });
  for (const { uid: part, c, run } of plays) {
    g.beat({ t: 'ability', side, uid: part, def: g.card(part).def, text: null });
    yield* runEffect(c, run);
  }
  // Only now does it leave the order area (11.8.3.2, 11.8.3.3).
  if (g.card(uid).zone === 'play' && !arm(g, side, uid, null)) g.move([uid], home, { side, at: 'bottom' });
  // Within an ability everything else waits until that is resolved.
  if (!free) yield* checkTiming(g);
}
