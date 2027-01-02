/** The battle phase: choosing attacks and carrying each one through its steps. */
import { legionOf } from './beside.ts';
import { checkDamage, driveCheck } from './checks.ts';
import { Ctx } from './ctx.ts';
import type { Game } from './game.ts';
import { chooseGuarded } from './guarding.ts';
import { canPlayOrder, playOrder } from './orders.ts';
import { type AttackOption, ask, type Flow, type GuardOptions } from './questions.ts';
import type { Battle, OrderedAttack } from './state.ts';
import { staysFor, takesAny } from './staying.ts';
import { announce, checkTiming, conclude } from './timing.ts';
import { canGuard, columnOf, FACING, isFront, other, REAR_CIRCLES, type Side } from './types.ts';

/** How often a unit has attacked this turn. */
const attacksBy = (g: Game, uid: number): number =>
  g.past('attacked', (e, { life }) => e.uid === uid && life === g.card(uid).life).length;
/** How many more units one battles at the same time, if its attack has to go to the vanguard. */
const besidesVanguard = (g: Game, uid: number): number =>
  g.has(uid, 'attacksVanguardAndTwo') ? 2 : g.has(uid, 'attacksVanguardAndFront') ? 1 : 0;

/** Nobody attacks on the first turn of all, apart from the few units that can do so even then (10.3.2). */
export const mayAttackNow = (g: Game, uid: number): boolean =>
  g.s.turn > 1 || g.has(uid, 'attacksOnFirstTurn');

/** The opposing units that an attack from its circle reaches. In the back row, a unit has to be able to attack at all. */
export function reachOf(g: Game, uid: number): number[] {
  const { circle, side } = g.card(uid);
  const opposing = g.unitsOf(other(side));
  const isInFront = (u: number): boolean => isFront(g.card(u).circle!);
  const isFree =
    isFront(circle!) ||
    g.has(uid, 'attacksFromBack') ||
    (circle === 'BC' && g.has(uid, 'attacksFromCenterBack'));
  if (!isFree)
    return opposing.filter((u) => {
      if (u === g.vanguard(other(side))) return g.grade(u) >= 3 && g.has(uid, 'attacksVanguardFromBack');
      return g.has(uid, isInFront(u) ? 'attacksFrontRearsFromBack' : 'attacksBackFromBack');
    });
  if ((['attacksColumn', 'attacksThree', 'attacksIntoBack'] as const).some((flag) => g.has(uid, flag)))
    return opposing;
  const facing = g.has(uid, 'attacksDownColumn') ? FACING[columnOf(circle!)] : null;
  return opposing.filter((u) => isInFront(u) || columnOf(g.card(u).circle!) === facing);
}

function attackOptions(g: Game, side: Side): AttackOption[] {
  const vanguard = g.vanguard(other(side));
  const options: AttackOption[] = [];
  for (const uid of g.unitsOf(side)) {
    if (g.card(uid).rest || g.has(uid, 'cannotAttack') || !mayAttackNow(g, uid)) continue;
    if (g.has(uid, 'attacksForDiscard') && !g.handOf(side).length) continue;
    if (g.has(uid, 'attacksThrice') && attacksBy(g, uid) >= 3) continue;
    const mayBeTarget = (u: number): boolean =>
      g.mayAttack(uid, u) && (!besidesVanguard(g, uid) || u === vanguard);
    const targets = reachOf(g, uid).filter(mayBeTarget);
    if (targets.length) options.push({ uid, targets, booster: g.boosterFor(uid) });
  }
  return options;
}

function guardOptions(g: Game, side: Side): GuardOptions {
  const battle = g.s.battle!;
  const rules = g.rules(side);
  // Any unit card may be called to guard, whatever its grade and even without a shield.
  let hand = g.s.players[side].hand.filter((u) => {
    const def = g.def(u);
    return (
      canGuard(def) &&
      g.mayCall(u) &&
      !rules.noGuard.some((kind) => g.asIfGuarding(u, () => g.matches(u, kind))) &&
      !(def.sentinel && rules.noSentinels)
    );
  });
  const ordinary = hand.filter((u) => !g.def(u).sentinel);
  if (new Set(ordinary.map((u) => g.grade(u))).size < rules.guardGrades)
    hand = hand.filter((u) => g.def(u).sentinel);
  const intercept = rules.noIntercept
    ? []
    : g.rearsOf(side).filter((u) => {
        const front = isFront(g.card(u).circle!);
        return (
          !battle.targets.includes(u) &&
          u !== battle.attacker &&
          !g.has(u, 'cannotIntercept') &&
          !g.has(u, 'cannotMoveToGuard') &&
          g.has(u, 'intercept') &&
          (front || g.has(u, 'interceptsFromBack'))
        );
      });
  const company = Object.fromEntries(
    intercept
      .map((u) => [u, g.companyOf(u).filter((other) => !intercept.includes(other))] as const)
      .filter(([, others]) => others.length),
  );
  const blitz = rules.noBlitz
    ? []
    : [...g.s.players[side].hand, ...g.fromPiles(side)].filter((u) => canPlayOrder(g, side, u, ['blitz']));
  const attack = g.attackPower();
  return {
    hand: hand.length >= rules.guardAtLeast ? hand : [],
    intercept,
    company,
    blitz,
    atLeast: rules.guardAtLeast,
    ...(rules.guardGrades > 1 && { grades: rules.guardGrades }),
    targets: battle.targets.map((uid) => ({
      uid,
      attack,
      defence: g.defencePower(uid),
      cannotBeHit: g.has(uid, 'cannotBeHit'),
    })),
  };
}

/** Goes on until the player passes or nobody is attacked any more, even if the attacker has left (10.5.1.2.1.1). */
function* guardStep(g: Game, battle: Battle): Flow {
  const side = other(battle.side);
  while (!g.over && battle.targets.length) {
    // No match goes on from the end of a turn: nobody would know there which abilities have waited for it already.
    if (g.s.phase !== 'end') g.onQuiet();
    const options = guardOptions(g, side);
    const { hand, intercept, company, blitz, atLeast, grades } = options;
    if (!intercept.length && !blitz.length && !g.s.players[side].hand.length) return;
    const answer = yield* ask<'guard'>({
      side,
      source: null,
      body: { kind: 'guard', ...options },
      check: (a) => {
        if (a.do === 'done') return null;
        if (a.do === 'blitz') return blitz.includes(a.uid) ? null : 'That order cannot be played now.';
        const fromHand = a.cards.filter((u) => hand.includes(u));
        if (!a.cards.length || new Set(a.cards).size !== a.cards.length) return 'Choose cards to guard with.';
        const comesAlong = (u: number): boolean => a.cards.some((other) => company[other]?.includes(u));
        if (a.cards.some((u) => !hand.includes(u) && !intercept.includes(u) && !comesAlong(u)))
          return 'One of those cards cannot guard.';
        if (fromHand.length && fromHand.length < atLeast)
          return `Guard with at least ${atLeast} cards from hand at once.`;
        const plain = fromHand.filter((u) => !g.def(u).sentinel);
        const different = new Set(plain.map((u) => g.grade(u))).size;
        if (plain.length && grades && (different < grades || different < plain.length))
          return `Guard with at least ${grades} cards of different grades at once.`;
        if (a.target !== undefined && !battle.targets.includes(a.target))
          return 'That unit is not being attacked.';
        return null;
      },
    });
    if (answer.do === 'done') return;
    if (answer.do === 'blitz') {
      yield* playOrder(g, side, answer.uid);
      continue;
    }
    const guarded = answer.target ?? battle.targets[0]!;
    const calls = answer.cards.filter((u) => hand.includes(u));
    const moved = answer.cards.filter((u) => !hand.includes(u));
    const along = moved.filter((u) => !intercept.includes(u));
    const guarding = new Map<number, number | undefined>(moved.map((u) => [u, guarded]));
    // Whoever comes along may guard another unit than the one that intercepts.
    const attacked = battle.targets.filter((u) => !moved.includes(u));
    for (const uid of along) {
      const source = { uid, def: g.card(uid).def, text: null };
      guarding.set(uid, yield* chooseGuarded(g, uid, attacked, source, [guarded]));
    }
    if (calls.length) g.guard(new Map(calls.map((u) => [u, guarded])), 'guard', null);
    if (moved.length) g.guard(guarding, 'intercept', null, along);
    yield* checkTiming(g);
  }
}

function* driveStep(g: Game, battle: Battle): Flow {
  const { attacker, side } = battle;
  while (!g.over && !battle.attackerLeft && battle.drivesDone < g.drive(attacker)) {
    battle.drivesDone += 1;
    yield* driveCheck(g, side, attacker, battle.drivesDone - 1, g.drive(attacker));
  }
}

function* damageStep(g: Game, battle: Battle): Flow {
  const defender = other(battle.side);
  const targets = battle.attackerLeft ? [] : battle.targets;
  const attack = g.attackPower();
  const shields = g.s.players[defender].gc.reduce((sum, u) => sum + g.shield(u), 0);
  const guards = g.s.players[defender].gc.reduce((sum, u) => sum + g.grade(u), 0);
  const anyway =
    !battle.attackerLeft &&
    ((g.has(battle.attacker, 'hitsBelow15000') && shields < 15_000) ||
      (g.has(battle.attacker, 'hitsBelowGrade3') && guards < 3));
  const hits = targets.filter((u) => !g.has(u, 'cannotBeHit') && (anyway || attack >= g.defencePower(u)));
  const vanguard = g.vanguard(defender);
  const damage = hits.includes(vanguard) ? Math.max(0, g.critical(battle.attacker)) : 0;
  battle.hits = hits;
  g.beat({
    t: 'outcome',
    attacker: battle.attacker,
    hits,
    blocked: targets.filter((u) => !hits.includes(u)),
    damage,
  });
  if (damage) yield* checkDamage(g, defender, damage);
  if (g.over) return;
  for (const target of hits)
    g.emit({
      type: 'hit',
      uid: battle.attacker,
      side: battle.side,
      target,
      vanguard: target === vanguard,
      boosters: battle.boosters,
      together: hits,
      ...(battle.dominated && { dominated: true as const }),
    });
  if (!hits.length)
    g.emit({ type: 'missed', uid: battle.attacker, side: battle.side, boosters: battle.boosters });
  // Abilities that wait for that come before anything is retired.
  yield* checkTiming(g);
  if (g.over) return;
  g.retire(g.s.players[defender].gc.slice(), null);
  const beaten = hits.filter((u) => u !== vanguard && g.tookPart(u) && !g.has(u, 'staysWhenHit'));
  const binds = g.has(battle.attacker, 'bindsWhatItHits');
  const leaving: number[] = [];
  for (const uid of beaten)
    if (!(yield* staysFor(g, uid, { retired: !binds, paid: false }))) leaving.push(uid);
  // Whoever was given up for another is gone by now.
  if (binds) g.move(leaving.filter(g.tookPart, g), 'bind');
  else g.retire(leaving, null);
  yield* checkTiming(g);
}

function* closeStep(g: Game, battle: Battle): Flow {
  const { attacker: uid, side, attacked: targets, boosted: boosters, hits, guards } = battle;
  const ended = { type: 'battleEnded', uid, side, targets, boosters, hits, guards } as const;
  yield* conclude(g, ended, 'battleEnd', function* () {
    g.endAttack();
  });
  if (!g.over) g.setBattle(null);
}

const NEXT = { attack: 'guard', guard: 'drive', drive: 'damage', damage: 'close', close: 'close' } as const;

/** Carries the current battle to its end, from whichever step it is in. */
function* runBattle(g: Game): Flow {
  while (!g.over && g.s.battle) {
    const { battle } = g.s;
    if (battle.step === 'attack') {
      yield* checkTiming(g);
      if (g.over) return;
      yield* announce(g, {
        type: 'guardStep',
        uid: battle.attacker,
        side: battle.side,
        targets: battle.targets,
      });
    }
    if (battle.step === 'guard') {
      yield* guardStep(g, battle);
      if (!g.over) yield* announce(g, { type: 'driveStep', uid: battle.attacker, side: battle.side });
    }
    if (battle.step === 'drive') yield* driveStep(g, battle);
    if (battle.step === 'damage') yield* damageStep(g, battle);
    if (battle.step === 'close') yield* closeStep(g, battle);
    battle.step = NEXT[battle.step];
  }
}

/** Everything an attack on `target` battles, asking for more targets where a unit allows that. */
function* chooseTargets(g: Game, side: Side, attacker: number, target: number): Flow<number[]> {
  const targets = yield* attackedWith(g, side, attacker, target);
  if (attacker !== g.vanguard(side)) return targets;
  const also = g
    .rules(side)
    .alsoBattles.filter(({ has }) => !has || legionOf(g, attacker).some((u) => g.matches(u, { has })))
    .flatMap(({ units }) => units.filter((u) => g.unitsOf(other(side)).includes(u)));
  return [...new Set([...targets, ...also])];
}
function* attackedWith(g: Game, side: Side, attacker: number, target: number): Flow<number[]> {
  const opposing = g.unitsOf(other(side));
  if (g.has(attacker, 'attacksAll')) return opposing;
  const sweeps =
    g.has(attacker, 'attacksAllFront') ||
    (yield* takesAny(g, g.values(attacker).sweeps, {
      prompt: 'Battle all of the front row?',
      unit: attacker,
      options: ['Battle all', 'Skip'],
    }));
  if (sweeps) return opposing.filter((u) => isFront(g.card(u).circle!));
  const isRear = target !== g.vanguard(other(side));
  if (isRear && g.has(attacker, 'attacksFrontRears'))
    return [target, ...g.rearsOf(other(side)).filter((u) => u !== target && isFront(g.card(u).circle!))];
  if (g.has(attacker, 'attacksColumn') || (isRear && g.has(attacker, 'attacksColumnOfRear')))
    return [target, ...g.sameColumn(target).filter((u) => opposing.includes(u))];
  if (isRear && g.has(attacker, 'attacksRearColumn'))
    return [target, ...g.sameColumn(target).filter((u) => g.rearsOf(other(side)).includes(u))];
  const vanguard = g.vanguard(other(side));
  const aimed = REAR_CIRCLES.filter((c) => g.has(attacker, `attacksVanguardAnd${c}`)).flatMap(
    (c) => g.unitAt(other(side), c) ?? [],
  );
  if (target === vanguard && aimed.length) return [target, ...aimed];
  const besides = besidesVanguard(g, attacker);
  if (!besides && !g.has(attacker, 'attacksThree')) return [target];
  // Three circles are chosen, and only empty ones allow battling fewer than three units.
  const others = opposing.filter((u) => u !== target && (besides !== 1 || isFront(g.card(u).circle!)));
  const min = besides ? 0 : Math.max(0, Math.max(1, opposing.length - 3) - 1);
  const max = Math.min(besides || 2, others.length);
  if (!others.length) return [target];
  const { cards } = yield* ask<'cards'>({
    side,
    source: { uid: attacker, def: g.card(attacker).def, text: null },
    body: {
      kind: 'cards',
      prompt: `Choose up to ${max === 1 ? 'one more unit' : 'two more units'} to battle`,
      intent: 'harm',
      verb: 'Choose',
      from: others,
      among: [],
      min,
      max,
      suggest: [],
    },
    check: ({ cards: c }) =>
      new Set(c).size === c.length && c.every((u) => others.includes(u)) && c.length >= min && c.length <= max
        ? null
        : 'Choose units of your opponent.',
  });
  return [target, ...cards];
}

function startBattle(
  g: Game,
  side: Side,
  attacker: number,
  targets: number[],
  boosters: number[] = [],
): void {
  const dominated = g.card(attacker).side === side ? {} : { dominated: true as const };
  g.setRest(g.has(attacker, 'attacksThrice') ? boosters : [attacker, ...boosters], true);
  g.setBattle({
    step: 'attack',
    side,
    attacker,
    targets: [],
    boosters: [],
    attacked: [],
    boosted: [],
    lives: { [attacker]: g.card(attacker).life },
    guarding: {},
    guards: 0,
    drivesDone: 0,
    revealed: [],
    hits: [],
    ...dominated,
  });
  g.joinBattle('targets', targets);
  // Some cards ask in the next turn how strong the units were that attacked a vanguard.
  if (targets.includes(g.vanguard(other(side)))) {
    const { fight } = g.s.players[other(side)];
    const before = fight.struckOn === g.s.turn ? (fight.struckBy ?? 0) : 0;
    Object.assign(fight, { struckOn: g.s.turn, struckBy: Math.max(before, g.power(attacker)) });
  }
  g.joinBattle('boosters', boosters);
  const { circle } = g.card(attacker);
  g.emit({ type: 'attacked', uid: attacker, side, circle: circle!, targets, boosters, ...dominated });
  for (const uid of boosters) g.emit({ type: 'boosted', uid, side, attacker });
  // Shown once it is on record: some units are stronger in a later battle.
  g.beat({ t: 'attack', side, attacker, targets, boosters });
}

/** Begins an attack that an ability has ordered, unless one of its units is no longer there. */
function* orderedAttack(g: Game, { side, attacker: { uid, life }, on, source }: OrderedAttack): Flow {
  const { zone, rest, life: now } = g.card(uid);
  if (zone !== 'circle' || rest || life !== now || g.has(uid, 'cannotAttack')) return;
  const vanguard = g.vanguard(other(side));
  const targets = g
    .unitsOf(other(side))
    .filter((u) => u !== uid && (on === 'others' || (u === vanguard) === (on === 'vanguard')));
  let target = targets[0];
  if (target === undefined) return;
  if (targets.length > 1) {
    const { cards } = yield* ask<'cards'>({
      side,
      source,
      body: {
        kind: 'cards',
        prompt: 'Choose a unit to attack',
        intent: 'harm',
        verb: 'Attack',
        from: targets,
        among: [],
        min: 1,
        max: 1,
        suggest: [],
      },
      check: ({ cards: c }) =>
        c.length === 1 && targets.includes(c[0]!) ? null : 'Choose one of those units.',
    });
    target = cards[0]!;
  }
  startBattle(g, side, uid, [target]);
}
/** Carries out attacks that abilities have ordered, and a battle that is going on already. */
export function* orderedAttacks(g: Game): Flow {
  while (!g.over && (g.s.battle || g.s.ordered.length)) {
    if (g.s.battle) yield* runBattle(g);
    else {
      const [next, ...others] = g.s.ordered;
      g.s.ordered = others;
      yield* orderedAttack(g, next!);
      // Without a battle there is no end of it either.
      if (!g.s.battle) {
        g.s.delayed = g.s.delayed.filter(({ at }) => at !== 'battleEnd');
        g.endWithAttack(next!.attacker);
      }
    }
  }
}

/**
 * Whether nothing has happened since the attack step began. A match that goes on from there must not begin it again.
 */
const attackStepBegan = (g: Game): boolean =>
  g.s.history.findLast(({ event }) => ['phase', 'attackStep', 'attacked'].includes(event.type))?.event
    .type === 'attackStep';

/** "It cannot attack unless you discard a card from hand." */
function* payWithCard(g: Game, side: Side, attacker: number): Flow {
  const c = new Ctx(g, { def: g.card(attacker).def, key: '', uid: attacker, side });
  yield* c.discard(1);
}

/** Only one unit boosts an attack, which the player chooses if another column can lend one (10.4.1.12). */
function* chooseBooster(g: Game, side: Side, attacker: number): Flow<number[]> {
  const from = g.boostersFor(attacker);
  if (from.length < 2) return from;
  const { cards } = yield* ask<'cards'>({
    side,
    source: null,
    body: {
      kind: 'cards',
      prompt: 'Choose a unit to boost with',
      intent: 'help',
      verb: 'Boost',
      from,
      among: [],
      min: 1,
      max: 1,
      suggest: [],
    },
    check: ({ cards: c }) => (c.length === 1 && from.includes(c[0]!) ? null : 'Choose one of those units.'),
  });
  return cards;
}

/** Asks for attacks until the turn player stops or nothing can attack. */
export function* battleLoop(g: Game): Flow {
  const side = g.s.active;
  while (!g.over) {
    yield* orderedAttacks(g);
    if (g.over) return;
    if (!attackStepBegan(g)) yield* announce(g, { type: 'attackStep', uid: g.vanguard(side), side });
    if (g.over) return;
    g.onQuiet();
    const attackers = attackOptions(g, side);
    if (!attackers.length) return;
    const answer = yield* ask<'battle'>({
      side,
      source: null,
      body: { kind: 'battle', attackers },
      check: (a) => {
        if (a.attacker === null) return null;
        const option = attackers.find((o) => o.uid === a.attacker);
        if (!option) return 'That unit cannot attack.';
        if (a.target === undefined || !option.targets.includes(a.target))
          return 'That unit cannot be attacked.';
        return a.boost && option.booster === null ? 'Nothing can boost that unit.' : null;
      },
    });
    if (answer.attacker === null) return;
    if (g.has(answer.attacker, 'attacksForDiscard')) yield* payWithCard(g, side, answer.attacker);
    const boosters = answer.boost ? yield* chooseBooster(g, side, answer.attacker) : [];
    const targets = yield* chooseTargets(g, side, answer.attacker, answer.target!);
    startBattle(g, side, answer.attacker, targets, boosters);
  }
}
