/** The turn: phases, riding, and everything a player can do in the main phase. */
import type { AbilityOptions, ActAbility, DressAbility } from './abilities.ts';
import { isActiveIn } from './abilities.ts';
import { battleLoop, mayAttackNow, orderedAttacks } from './battle.ts';
import { detachAll } from './beside.ts';
import { callNormally, normalCalls } from './callCost.ts';
import { either } from './costs.ts';
import { Ctx } from './ctx.ts';
import type { Game } from './game.ts';
import { clearMusic } from './music.ts';
import { canPlayOrder, playOrder } from './orders.ts';
import { costLabel, pricesOf } from './paying.ts';
import { Query } from './query.ts';
import { ask, askBoth, chooseLoss, type Flow, type MainOptions, type Question } from './questions.ts';
import { isPersonaRide, mayRide, rideCard } from './rides.ts';
import { announce, checkTiming, conclude, perform, usable } from './timing.ts';
import { isDeity, isMusic, other, type Phase, REAR_CIRCLES, type RearCircle, type Side } from './types.ts';
import { leastValuable } from './worth.ts';

const OPENING_HAND = 5;

/** Runs a match from whatever moment its state describes, until somebody wins. */
export function* playMatch(g: Game): Flow {
  while (!g.over) {
    const { phase, active: side } = g.s;
    if (phase === 'setup') yield* setup(g);
    else if (phase === 'stand') yield* standPhase(g, side);
    else if (phase === 'draw') yield* drawPhase(g, side);
    else if (phase === 'ride') yield* ridePhase(g, side);
    else if (phase === 'main') yield* mainPhase(g, side);
    else if (phase === 'battle') yield* battlePhase(g);
    else if (phase === 'end') yield* endPhase(g, side);
    else return;
  }
}

/** Opens a phase once: announces it and resolves abilities that wait for its beginning. */
function* begin(g: Game, phase: Phase, side: Side): Flow {
  if (g.s.begun) return;
  g.s.begun = true;
  g.beat({ t: 'phase', side, phase });
  yield* announce(g, { type: 'phase', uid: 0, side, phase });
}

function* setup(g: Game): Flow {
  // Chance only picks who may choose (8.2.1.6). They do so before anybody has seen a card.
  if (g.s.undecided) {
    const side = g.s.first;
    const { first } = yield* ask<'first'>({ side, source: null, body: { kind: 'first' }, check: () => null });
    g.goFirst(first ? side : other(side));
  }
  for (const side of [0, 1] as const) g.draw(side, OPENING_HAND);
  const question = (side: Side): Question<'mulligan'> => {
    const hand = g.s.players[side].hand.slice();
    return {
      side,
      source: null,
      body: { kind: 'mulligan', hand },
      check: ({ cards }) =>
        new Set(cards).size === cards.length && cards.every((u) => hand.includes(u))
          ? null
          : 'Choose cards from your hand.',
    };
  };
  const answers = yield* askBoth(question(0), question(1));
  for (const side of [0, 1] as const) {
    const { cards } = answers[side];
    if (!cards.length) continue;
    g.move(cards, 'deck', { at: 'bottom' });
    g.draw(side, cards.length);
    g.shuffle(side);
  }
  for (const side of [0, 1] as const) g.emit({ type: 'stoodUp', uid: g.vanguard(side), side });
  g.startTurn(g.s.first, 1);
}

/** "You may choose to not [Stand] this unit in your stand phase." */
function* staysRested(g: Game, side: Side, uid: number): Flow<boolean> {
  if (!g.card(uid).rest || !g.has(uid, 'mayStayRested')) return false;
  const c = new Ctx(g, { def: g.card(uid).def, key: '', uid, side });
  return yield* c.confirm('Leave it rested?');
}

function* standPhase(g: Game, side: Side): Flow {
  // What the vanguards have triggered by standing up waits for the first of these phases (9.2.1).
  yield* checkTiming(g);
  if (g.over) return;
  yield* begin(g, 'stand', side);
  if (g.over) return;
  const units: number[] = [];
  for (const u of g.unitsOf(side))
    if (!g.has(u, 'doesNotStand') && !(yield* staysRested(g, side, u))) units.push(u);
  g.setRest([...units, ...g.s.players[side].order], false);
  // Whose next stand phase it is depends on who has the unit by then (7.39.1.3).
  g.expire((m) => m.until === 'standPhase' && m.on.some((u) => g.card(u).side === side));
  yield* checkTiming(g);
  g.enter('draw');
}

function* drawPhase(g: Game, side: Side): Flow {
  yield* begin(g, 'draw', side);
  if (g.over) return;
  g.draw(side, 1);
  yield* checkTiming(g);
  g.enter('ride');
}

/** What a ride from the ride deck can be paid for with, other than with a card from hand. */
function otherPrice(g: Game, side: Side): { label: string; pay: () => Flow } | null {
  const { ridesWith } = g.rules(side);
  if (!ridesWith) return null;
  const { soul, energy } = g.s.players[side];
  if ('soul' in ridesWith) {
    const fuel = soul.filter((u) => g.matches(u, ridesWith.soul));
    const [least] = leastValuable(g, fuel, 1);
    if (least === undefined) return null;
    const label = 'Soul-Blast 1';
    return {
      label,
      *pay() {
        const isSame = fuel.every((u) => g.card(u).def === g.card(least).def);
        const words = { prompt: label, verb: 'Soul-Blast' } as const;
        g.move([isSame ? least : yield* chooseLoss({ side, source: null }, fuel, words, least)], 'drop');
      },
    };
  }
  if ('energy' in ridesWith) {
    const n = ridesWith.energy;
    if (energy < n) return null;
    return {
      label: `Energy-Blast ${n}`,
      *pay() {
        g.addEnergy(side, -n);
      },
    };
  }
  const { unit } = ridesWith;
  return {
    label: `${g.def(unit).name} into soul`,
    *pay() {
      g.move([unit], 'soul');
    },
  };
}

function* ridePhase(g: Game, side: Side): Flow {
  yield* begin(g, 'ride', side);
  if (g.over || g.s.phase !== 'ride') return;
  // The match may go on in the middle of an attack, which only a unit that has been placed can have ordered.
  if (g.s.battle) yield* orderedAttacks(g);
  else yield* rideStep(g, side);
  yield* strideStep(g, side);
  g.enter('main');
}

function* rideStep(g: Game, side: Side): Flow {
  g.onQuiet();
  const grade = g.grade(g.vanguard(side));
  const { ride, hand } = g.s.players[side];
  const free = g.rules(side).ridesFree;
  const discardable = free ? [] : g.handOf(side);
  const other = free ? null : otherPrice(g, side);
  const ridable = (u: number): boolean =>
    g.def(u).kind === 'unit' && !g.has(u, 'cannotBeRidden') && mayRide(g, side, u);
  const fromDeck =
    discardable.length || free || other
      ? ride.filter((u) => ridable(u) && !g.card(u).up && g.grade(u) === grade + 1)
      : [];
  const fromHand = g.rules(side).noRideFromHand
    ? []
    : hand.filter((u) => ridable(u) && (g.grade(u) === grade || g.grade(u) === grade + 1));
  if (fromDeck.length || fromHand.length) {
    const answer = yield* ask<'ride'>({
      side,
      source: null,
      body: {
        kind: 'ride',
        deck: fromDeck,
        discard: discardable,
        hand: fromHand,
        suggest: fromDeck.length ? leastValuable(g, discardable, 1, grade + 1) : [],
        persona: fromHand.filter((u) => isPersonaRide(g, side, u)),
        ...(other && { instead: other.label }),
      },
      check: ({ uid, discard }) => {
        if (uid === null || fromHand.includes(uid)) return null;
        if (!fromDeck.includes(uid)) return 'You cannot ride that card.';
        if ((free || other) && discard === undefined) return null;
        return discard !== undefined && discardable.includes(discard)
          ? null
          : 'Choose a card to discard for the ride.';
      },
    });
    if (answer.uid !== null) {
      if (fromDeck.includes(answer.uid)) {
        if (answer.discard !== undefined) g.discard([answer.discard], null, true);
        else if (other) yield* other.pay();
      }
      rideCard(g, side, answer.uid, 'ride');
      yield* checkTiming(g);
      yield* orderedAttacks(g);
    }
  }
}

/** G units that a player can place on their vanguard now, one of each (6.6.2, 9.8.2). */
function strideOptions(g: Game, side: Side): { uid: number; c: Ctx; options: AbilityOptions }[] {
  const { gzone, turn } = g.s.players[side];
  const isThree = (whose: Side): boolean => g.grade(g.vanguard(whose)) >= 3;
  const inTime = (turn.startGrade ?? 0) >= 3 || (isThree(side) && isThree(other(side)));
  if (!inTime || !g.rules(side).strides || g.rules(side).noStride || g.def(g.vanguard(side)).stride)
    return [];
  const seen = new Set<string>();
  return gzone.flatMap((uid) => {
    const { up, def } = g.card(uid);
    if (up || seen.has(def) || g.has(uid, 'cannotStride')) return [];
    seen.add(def);
    const ability = g.db.script(def).abilities.find(({ kind }) => kind === 'stride');
    if (!ability) return [];
    const c = new Ctx(g, { def, key: ability.key, uid, side });
    const options = turn.freeStride ? {} : ability.options;
    return usable(g, c, options) ? [{ uid, c, options }] : [];
  });
}

function* strideStep(g: Game, side: Side): Flow {
  if (g.over) return;
  const units = strideOptions(g, side);
  if (!units.length) return;
  const { uid } = yield* ask<'stride'>({
    side,
    source: null,
    body: { kind: 'stride', units: units.map((u) => u.uid) },
    check: (a) =>
      a.uid === null || units.some((u) => u.uid === a.uid) ? null : 'You cannot stride with that card.',
  });
  const chosen = units.find((u) => u.uid === uid);
  if (!chosen) return;
  if (g.s.players[side].turn.freeStride) {
    g.count(side, 'freeStride', -1);
    g.count(side, 'strodeFree');
  }
  yield* perform(g, chosen.c, chosen.options, () => g.stride(chosen.uid));
  yield* checkTiming(g);
  yield* orderedAttacks(g);
}

// ── Main phase ─────────────────────────────────────────────────────────────────────────────────────

interface Activatable {
  /** What it has been found usable with, and is carried out with. */
  c: Ctx;
  ability: ActAbility;
}

function* activatable(g: Game, side: Side): Generator<Activatable> {
  for (const card of g.s.cards) {
    if (card.zone === 'deck' || card.zone === 'removed' || card.owner !== card.side) continue;
    if (card.zone === 'circle' && g.has(card.uid, 'noAct')) continue;
    const { noAct, noActInHand } = g.rules(side);
    const banned = card.zone === 'hand' ? [...noAct, ...noActInHand] : noAct;
    if (banned.some((cards) => g.matches(card.uid, cards))) continue;
    for (const { ref, ability } of g.abilitiesOf(card.uid)) {
      if (ability.kind !== 'act' || !isActiveIn(card, ability.where)) continue;
      // Prisons offer their release to the other player.
      if ((ability.options.foreign ? other(card.side) : card.side) !== side) continue;
      const c = new Ctx(g, { ...ref, uid: card.uid, side }, null, [], card.side);
      const { cost } = ability.options;
      const ways = cost?.length ? g.values(card.uid).actsPaidWith : [];
      const options = { ...ability.options, ...(cost && ways.length && { cost: [either(cost, ...ways)] }) };
      if (usable(g, c, options)) yield { c, ability: { ...ability, options } };
    }
  }
}

const COLUMNS: [RearCircle, RearCircle][] = [
  ['BL', 'FL'],
  ['BR', 'FR'],
];
/** The ways within a row, which only a few cards open. */
const ROWS: [RearCircle, RearCircle][] = [
  ['FL', 'FR'],
  ['BL', 'BC'],
  ['BC', 'BR'],
  ['BL', 'BR'],
];

function mainOptions(g: Game, side: Side): MainOptions & { abilities: Activatable[] } {
  const { hand, circles } = g.s.players[side];
  const limit = g.grade(g.vanguard(side));
  const { noCall } = g.rules(side);
  const calls = hand.flatMap((u) => {
    const mayBeCalled =
      g.def(u).kind === 'unit' &&
      (g.grade(u) <= limit ||
        g.has(u, 'ignoresGrade') ||
        (isDeity(g.def(u)) && g.rules(side).astralPlanes.length > 0)) &&
      !g.names(u).some((name) => noCall.includes(name));
    const circles = mayBeCalled ? normalCalls(g, side, u) : [];
    return circles.length ? [[u, circles] as const] : [];
  });
  /** Cards that cannot go to every circle that is not locked. */
  const free = REAR_CIRCLES.filter((circle) => !g.isLocked(side, circle)).length;
  const only = Object.fromEntries(calls.filter(([, circles]) => circles.length < free));
  const growsFrom = Object.fromEntries(
    calls
      .map(([u]) => [u, g.rearsOf(side).filter((unit) => g.growsFrom(u, unit))] as const)
      .filter(([, units]) => units.length > 0),
  );
  const abilities = [...activatable(g, side)];
  const dress: MainOptions['dress'] = [];
  for (const uid of hand) {
    if (g.def(uid).kind !== 'unit' || g.grade(uid) > limit) continue;
    const ability = g.db.script(g.card(uid).def).abilities.find((a): a is DressAbility => a.kind === 'dress');
    const onto = ability?.onto(new Query(g, uid, side)) ?? [];
    if (ability && onto.length) dress.push({ uid, onto, anywhere: ability.anywhere });
  }
  return {
    call: calls.map(([u]) => u),
    ...(Object.keys(only).length > 0 && { only }),
    ...(Object.keys(growsFrom).length > 0 && { growsFrom }),
    move: [...COLUMNS, ...(g.rules(side).movesSideways ? ROWS : [])].filter(([a, b]) => {
      const ways = [
        [circles[a], b],
        [circles[b], a],
      ] as const;
      const units = ways.flatMap(([uid, to]) => (uid === null || isMusic(g.def(uid)) ? [] : [{ uid, to }]));
      return (
        units.length > 0 &&
        units.every(
          ({ uid, to }) => !g.has(uid, 'cannotMove') && !g.card(uid).locked && g.mayStandOn(uid, side, to),
        )
      );
    }),
    act: abilities
      // A unit can have the same ability several times; using it uses one of them.
      .filter(
        ({ c }, i) => i === abilities.findIndex((a) => a.c.self === c.self && a.c.ref.key === c.ref.key),
      )
      .map(({ c, ability: { text, options } }) => ({
        uid: c.self,
        key: c.ref.key,
        text,
        def: c.ref.def,
        cost: costLabel(c, options.cost),
        prices: pricesOf(c, options.cost),
        ...(options.idle?.(c) && { idle: true as const }),
      })),
    order: [...hand, ...g.fromPiles(side)].filter((u) =>
      canPlayOrder(g, side, u, ['normal', 'set', 'trigger']),
    ),
    dress,
    abilities,
  };
}

function* mainPhase(g: Game, side: Side): Flow {
  yield* begin(g, 'main', side);
  while (!g.over) {
    yield* orderedAttacks(g);
    if (g.over) return;
    g.onQuiet();
    const { abilities, ...options } = mainOptions(g, side);
    const answer = yield* ask<'main'>({
      side,
      source: null,
      body: { kind: 'main', ...options },
      check: (a) => {
        const sameSet = (x: number[], y: number[]): boolean =>
          x.length === y.length && x.every((u) => y.includes(u));
        switch (a.do) {
          case 'call':
            return options.call.includes(a.uid) && normalCalls(g, side, a.uid).includes(a.circle)
              ? null
              : 'You cannot call that card.';
          case 'move':
            return a.from !== a.to && options.move.some((m) => m.includes(a.from) && m.includes(a.to))
              ? null
              : 'Those units cannot move.';
          case 'act':
            return abilities.some(({ c }) => c.self === a.uid && c.ref.key === a.key)
              ? null
              : 'That ability cannot be used now.';
          case 'order':
            return options.order.includes(a.uid) ? null : 'That order cannot be played now.';
          case 'dress':
            return options.dress.some(
              (d) =>
                d.uid === a.uid &&
                d.onto.some((o) => sameSet(o, a.onto)) &&
                (d.anywhere
                  ? g.mayStandOn(a.uid, side, a.circle)
                  : a.onto.some((u) => g.card(u).circle === a.circle)),
            )
              ? null
              : 'It cannot be placed there.';
          case 'end':
            return null;
        }
      },
    });
    if (answer.do === 'end') break;
    if (answer.do === 'call') yield* callNormally(g, side, answer.uid, answer.circle);
    // Music makes way for units (17.4.4).
    if (answer.do === 'dress') yield* clearMusic(g, side, [answer.circle]);
    if (answer.do === 'move') yield* clearMusic(g, side, [answer.from, answer.to]);
    if (answer.do === 'move') {
      const [one, two] = options.move.find((m) => m.includes(answer.from) && m.includes(answer.to))!;
      g.swap(side, one, two);
    }
    if (answer.do === 'dress') g.place(answer.uid, side, answer.circle, 'dress', { onto: answer.onto });
    if (answer.do === 'order') yield* playOrder(g, side, answer.uid);
    if (answer.do === 'act') {
      const { uid, key } = answer;
      const { c, ability } = abilities.find((a) => a.c.self === uid && a.c.ref.key === key)!;
      g.emit({ type: 'custom', name: 'activated', uid, side });
      yield* perform(g, c, ability.options, ability.run);
    }
    yield* checkTiming(g);
  }
  g.enter(g.unitsOf(side).some((uid) => mayAttackNow(g, uid)) ? 'battle' : 'end');
}

function* battlePhase(g: Game): Flow {
  yield* begin(g, 'battle', g.s.active);
  yield* battleLoop(g);
  const { turn } = g.s.players[g.s.active];
  const more = turn.battlePhases ?? 0;
  if (more) turn.battlePhases = more - 1;
  g.enter(more ? 'battle' : 'end');
}

function* endPhase(g: Game, side: Side): Flow {
  if (!g.s.begun) {
    // G units go back first, then the turn player's locked cards are turned face up, and Music leaves (9.11.1, 9.11.3,
    // 9.11.4).
    g.move(
      ([0, 1] as const).map((s) => g.vanguard(s)).filter((u) => g.def(u).stride),
      'gzone',
      { why: 'strideEnd' },
    );
    g.unlock(g.lockedOf(side), null);
    for (const s of [side, other(side)]) yield* clearMusic(g, s);
  }
  yield* begin(g, 'end', side);
  for (const s of [0, 1] as const)
    g.move(
      g.rules(s).astralPlanes.flatMap((circle) => g.unitAt(s, circle) ?? []),
      'deck',
      { at: 'bottom', why: null },
    );
  yield* conclude(g, { type: 'turnEnding', uid: 0, side }, 'turnEnd', function* () {
    // An attack that an ability has ordered is over before anything is that lasts until end of turn.
    yield* orderedAttacks(g);
    if (g.over) return;
    // The next turn of somebody's opponent is a later one than that in which the effect began (it can be further off
    // than the next turn of all, if that is an additional one).
    g.expire(
      (m) => m.until === 'turn' || (m.until === 'opponentTurn' && m.by !== side && m.since < g.s.turn),
    );
    yield* detachAll(g, side);
  });
  if (!g.over) g.endTurn();
}
