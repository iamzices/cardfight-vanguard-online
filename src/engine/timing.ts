/** Check timing: rule processes first, then waiting automatic abilities, turn player's before the opponent's. */
import type { AbilityOptions, Run } from './abilities.ts';
import { Ctx } from './ctx.ts';
import type { Game } from './game.ts';
import { inAttempts } from './midway.ts';
import { agreeToUse, costOf, payAll, payable } from './paying.ts';
import { ask, type Flow } from './questions.ts';
import type { AbilityRef, CardState, Counter, Delayed, GameEvent, Pending } from './state.ts';
import { isDeity, other, REAR_CIRCLES, type RearCircle } from './types.ts';

const isUnit = ({ zone, locked }: CardState): boolean => zone === 'gc' || (zone === 'circle' && !locked);

/** What the game does by itself at every check timing (13): players lose, and guardians without a purpose leave. */
export function ruleProcesses(g: Game): void {
  const { active, players, battle } = g.s;
  for (const side of [active, other(active)] as const) {
    if (g.over) return;
    const player = players[side];
    if (player.damage.length >= g.rules(side).loseAt) g.finish(other(side), 'damage');
    else if (player.deck.length === 0) g.finish(other(side), 'deckOut');
    else if (player.circles.V === null) g.finish(other(side), 'noVanguard');
  }
  if (g.over) return;
  // Nobody is attacked, or they are on the attacker's side (13.4.1).
  for (const side of [0, 1] as const)
    if (!battle?.targets.length || side === battle.side) g.retire(players[side].gc.slice(), null);
  // An Astral Plane carries nothing but Astral Deities, and they are nowhere else (17.3.1.6).
  for (const side of [0, 1] as const) {
    const { astralPlanes } = g.rules(side);
    g.retire(
      REAR_CIRCLES.flatMap((circle) => g.unitAt(side, circle) ?? []).filter(
        (uid) => isDeity(g.def(uid)) !== astralPlanes.includes(g.card(uid).circle as RearCircle),
      ),
      null,
    );
  }
  // A persona is nothing without the unit it belongs to, and a locked card is no unit (17.19.2.3).
  for (const { gauge } of players) {
    const lone = gauge.filter(
      (uid) => g.def(uid).kind === 'gauge' && !isUnit(g.card(g.card(uid).gauge!.of!)),
    );
    if (lone.length) g.move(lone, 'removed');
  }
}

// ── Limits ─────────────────────────────────────────────────────────────────────────────────────────

const named = ({ def, key, data }: AbilityRef): string => `${def}.${key}${data ? JSON.stringify(data) : ''}`;
/** The limit belongs to the unit that had the ability when it triggered, wherever the card is by now. */
const limitKey = ({ self, life, ref }: Ctx): string => `${self}.${life}.${named(ref)}`;
/** A unit or player can have the same ability several times, each with its own limit. */
function copies(g: Game, { self, me, ref }: Ctx): number {
  const same = (r: AbilityRef): boolean => named(r) === named(ref);
  const own = [...g.abilitiesOf(self)].filter((a) => same(a.ref)).length;
  const gained = g.s.mods.filter((m) => m.side === me && m.source === self && m.grant?.some(same)).length;
  return Math.max(1, own + gained);
}

/** What counts the uses of an ability by all cards with this name. */
const nameKey = ({ ref }: Ctx): Counter => `once:${ref.def}.${ref.key}`;

function limitReached(g: Game, c: Ctx, { limit }: AbilityOptions): boolean {
  const { turn, fight } = g.s.players[c.me];
  const used = g.s.used[limitKey(c)] ?? 0;
  switch (limit) {
    case 'turn':
      return used >= 1 && used >= copies(g, c);
    case 'turn2':
      return used >= 2 && used >= 2 * copies(g, c);
    case 'turnByName':
      return !!turn[nameKey(c)];
    case 'unit':
      return !!fight[`once:${limitKey(c)}`];
    case 'fight':
      return !!fight[nameKey(c)];
    case 'divine':
    case 'unique':
      return !!fight[limit];
    default:
      return false;
  }
}

function recordUse(g: Game, c: Ctx, { limit }: AbilityOptions): void {
  if (limit === 'turn' || limit === 'turn2') {
    const key = limitKey(c);
    g.s.used[key] = (g.s.used[key] ?? 0) + 1;
  } else if (limit === 'turnByName') g.count(c.me, nameKey(c));
  else if (limit === 'unit') g.count(c.me, `once:${limitKey(c)}`, 1, 'fight');
  else if (limit === 'fight') g.count(c.me, nameKey(c), 1, 'fight');
  else if (limit) {
    g.count(c.me, limit, 1, 'fight');
    g.count(c.me, limit);
  }
}

/** The paragraphs of a unit that it cannot use again before the next turn. */
export function usedUp(g: Game, uid: number): number[] {
  const { def, side } = g.card(uid);
  const found = new Set<number>();
  for (const { ref, ability } of g.abilitiesOf(uid)) {
    const { options, text } = ability;
    if (ref.def !== def || text === null || !options.limit?.startsWith('turn')) continue;
    if (limitReached(g, new Ctx(g, { ...ref, uid, side }), options)) found.add(text);
  }
  return [...found];
}

// ── Using abilities ────────────────────────────────────────────────────────────────────────────────

export function* runEffect(c: Ctx, run: Run): Flow {
  yield* inAttempts(c, function* () {
    const flow = run(c);
    if (flow) yield* flow;
  });
  c.assertFinished();
}

/** Whether an ability can be used now. */
export function usable(g: Game, c: Ctx, options: AbilityOptions): boolean {
  return (
    g.isAllowed(c.self) &&
    !g.has(c.self, 'unusable') &&
    !limitReached(g, c, options) &&
    (!options.if || options.if(c)) &&
    payable(c, costOf(c, options))
  );
}

/** Pays for and performs an ability the player has already decided to use, with the `c` that it was `usable` with. */
export function* perform(g: Game, c: Ctx, options: AbilityOptions, run: Run): Flow {
  recordUse(g, c, options);
  g.beat({ t: 'ability', side: c.me, uid: c.self, def: c.ref.def, text: c.source.text });
  yield* payAll(c, costOf(c, options));
  // Other cards ask whose it was, or wait for it.
  if (c.isFantomeSkill) c.raise('fantômeSkill');
  if (c.isOfImpact) {
    g.count(c.me, 'impacts', 1, 'fight');
    c.raise('impact');
  }
  yield* runEffect(c, run);
}

const contextFor = (g: Game, p: Pending): Ctx => new Ctx(g, { ...p }, p.event);

/** The cards an effect was set up for, without those that have since become new objects. */
const targetsOf = (g: Game, { cards = [] }: Pending): number[] =>
  cards.filter(({ uid, life }) => g.card(uid).life === life).map(({ uid }) => uid);

/** Abilities that nobody needs to put in order: copies of the same one, or what a single paragraph set up. */
const paragraphOf = (p: Pending): string => (p.cards ? `${p.uid}.${p.def}.${p.text}` : `${p.def}.${p.key}`);

/** Whether a waiting ability can be used now. */
function isReady(g: Game, p: Pending): boolean {
  const ability = g.ability(p);
  if (ability?.kind === 'later') return ability.regardless || !p.cards?.length || targetsOf(g, p).length > 0;
  return ability?.kind === 'auto' && usable(g, contextFor(g, p), ability.options);
}
const isIdle = (g: Game, p: Pending): boolean => !!g.ability(p)?.options.idle?.(contextFor(g, p));

function* resolve(g: Game, p: Pending): Flow {
  const ability = g.ability(p);
  if (ability?.kind === 'later') {
    yield* runEffect(new Ctx(g, { ...p }, null, targetsOf(g, p)), ability.run);
    return;
  }
  if (ability?.kind !== 'auto') return;
  const c = contextFor(g, p);
  if (!usable(g, c, ability.options)) return;
  const { options } = ability;
  const { may, limit } = options;
  const cost = costOf(c, options);
  const due = cost.some((x) => !x.free?.(c));
  // What an icon limits can be saved for later even when it costs nothing (12.3.5).
  const isSaved = limit !== undefined && limit !== 'turnByName';
  if ((due || may || isSaved) && !(yield* agreeToUse(c, cost, options.idle?.(c)))) return;
  yield* perform(g, c, options, ability.run);
}

/** Resolves everything that is waiting. Runs after every action in the match. */
export function* checkTiming(g: Game): Flow {
  for (;;) {
    ruleProcesses(g);
    if (g.over || !g.s.pending.length) return;
    const side = g.s.pending.some((p) => p.side === g.s.active) ? g.s.active : other(g.s.active);
    const mine = g.s.pending.filter((p) => p.side === side);
    // What cannot be used yet waits in case that changes. What would come to nothing is last for the same reason.
    const ready = mine
      .filter((p) => isReady(g, p))
      .sort((a, b) => Number(isIdle(g, a)) - Number(isIdle(g, b)));
    if (!ready.length) {
      g.s.pending = g.s.pending.filter((p) => p.side !== side);
      continue;
    }
    const ahead = ready.find((p) => g.ability(p)?.options.ahead);
    let next = ahead ?? ready[0]!;
    if (!ahead && new Set(ready.map(paragraphOf)).size > 1) {
      const { pick } = yield* ask<'stack'>({
        side,
        source: null,
        body: {
          kind: 'stack',
          items: ready.map((p) => ({ uid: p.uid, def: p.def, text: g.ability(p)?.text ?? p.text ?? null })),
        },
        check: ({ pick: i }) => (i in ready ? null : 'Pick one of the waiting abilities.'),
      });
      next = ready[pick]!;
    }
    g.s.pending = g.s.pending.filter((p) => p.id !== next.id);
    yield* resolve(g, next);
  }
}

/**
 * Ends a battle or a turn. Effects set up earlier for this moment wait together with the printed abilities, so
 * their player puts all of them in order (11.9.7). Then `end` ends whatever lasted until now. It goes on until
 * nothing new is due, as units that arrive meanwhile may wait for this moment, too (9.11.10, 10.8.1.3).
 */
export function* conclude(g: Game, event: GameEvent, at: Delayed['at'], end: () => Flow): Flow {
  const done = new Map<string, number>();
  const isDue = (d: Delayed): boolean =>
    d.at === at &&
    (!d.attacker ||
      (event.type === 'battleEnded' &&
        d.attacker.uid === event.uid &&
        d.attacker.life === g.card(event.uid).life));
  g.emit(event, done);
  do {
    for (const { at: _, attacker: __, ...effect } of g.s.delayed.filter(isDue))
      g.s.pending.push({ ...effect, event });
    g.s.delayed = g.s.delayed.filter((d) => !isDue(d));
    yield* checkTiming(g);
    if (g.over) return;
    yield* end();
    ruleProcesses(g);
    if (g.over) return;
  } while (g.standBy(event, done) || g.s.pending.length || g.s.delayed.some(isDue));
}

/** Announces an event and resolves whatever it sets off. */
export function* announce(g: Game, event: GameEvent): Flow {
  g.emit(event);
  yield* checkTiming(g);
}
