/**
 * Wordings that cards of several nations share, each written down once. What only one nation says is in its
 * `common.ts`.
 */
import type { CardDef } from '#engine';
import {
  type Ability,
  act,
  auto,
  type ContAbility,
  type Cost,
  cont,
  type Run,
  type When,
  type Where,
  when,
} from '#engine/abilities.ts';
import {
  counterBlast,
  custom,
  discard,
  either,
  energyBlast,
  howMany,
  type move,
  rest,
  SENDING,
  send,
  sending,
} from '#engine/costs.ts';
import type { CallOptions, ChooseOptions, Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Then } from '#engine/game.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import type { AbilityRef, Cause, EventOf, GameEvent } from '#engine/state.ts';
import { hasAbility } from '#engine/text.ts';
import { type Circle, type Phase, REAR_CIRCLES, type RearCircle, type Zone } from '#engine/types.ts';

// ── Conditions ───────────────────────────────────────────────────────────────────────────────────

/** "During your turn", for timings: `when.discarded(duringMyTurn)`. */
export const duringMyTurn = (_: unknown, c: Query): boolean => c.myTurn;
/** "During your ride phase" and so on, for timings: `when.placed('RC', duringMy('main'))`. */
export const duringMy =
  (...phases: Phase[]) =>
  (_: unknown, c: Query): boolean =>
    c.myTurn && phases.includes(c.phase);

/** For "call this card" and the like: it still has to be where the ability found it. */
export const unmoved = (c: Ctx): boolean => c.unmoved;

/** Whether a unit of this battle is still the same unit: it has not left the field, not even for a moment. */
export const tookPart = (c: Query, uid: number): boolean => c.g.tookPart(uid);
/** "During the battle this unit attacked". */
export const attacking = (c: Query): boolean => c.battle?.attacker === c.self;
/** "During the battle this unit boosted". */
export const boosting = (c: Query): boolean => c.battle?.boosters.includes(c.self) ?? false;

/**
 * "By the ability of your vanguard", which may have to be a particular one. Paying the cost of that ability is part of
 * it. What it has done stays that vanguard's doing after another one is ridden.
 */
export const byVanguard = (e: { by: Cause | null }, c: Query, vanguard: Filter = {}): boolean =>
  e.by?.side === c.me && !!e.by.vanguard && c.is(e.by.uid, vanguard);

/** "For the cost of your vanguard's ability", which may have to be a particular one. */
export const paidToVanguard = (e: { by: Cause | null }, c: Query, vanguard: Filter = {}): boolean =>
  e.by?.cost === true && byVanguard(e, c, vanguard);

/** "With <Dragon> in its race", as a <Dinodragon> has as well. */
export const hasInRace =
  (race: string) =>
  (c: Query, uid: number): boolean =>
    c.def(uid).race?.toLowerCase().includes(race.toLowerCase()) ?? false;

/** How many cards with <Dragon> in their races there are in your drop, where some count as two. */
export const dragonsInDrop = (c: Query): number => {
  const dragons = c.drop({ where: (uid) => hasInRace('Dragon')(c, uid) });
  return dragons.length + dragons.filter((uid) => c.g.has(uid, 'countsAsTwoDragons')).length;
};

/** "From (RC)". */
export const fromRear = (e: EventOf<'moved'>): boolean => e.circle !== null && e.circle !== 'V';

/** "… is placed on (VC) by the [RevolDress] ability". Those units never ride through any other ability. */
export const byRevolDress = (e: EventOf<'placed'>, c: Query): boolean =>
  e.circle === 'V' && e.side === c.me && e.by?.side === c.me && c.is(e.by.uid, { tag: 'revoldress' });

/** "If you played an order this turn". `fits` looks at the printed card. */
export const playedOrder = (c: Query, fits: (card: CardDef) => boolean = () => true): boolean =>
  c.past('orderPlayed', (e, { card }) => e.side === c.me && card !== null && fits(card)).length > 0;

/** "If this is part of Alchemagic": whether another order was added to this one as it was played. */
export const isFused = (c: Query, order: number = c.self): boolean =>
  c.past('custom', (e) => e.name === 'alchemagic' && (e.uid === order || c.card(order).zone === 'bind'))
    .length > 0;

/** "Ritual 3": three or more grade 1 cards in the drop zone. */
export const ritual = (c: Query, n: number): boolean => c.drop({ grade: 1 }).length >= n;

/** "If drive checks were performed for the battles your rear-guards attacked this turn". */
export const rearsDrove = (c: Query): boolean => {
  const attackedAsRear = (uid: number): boolean =>
    c.past('attacked', (e) => e.uid === uid && e.circle !== 'V').length > 0;
  return c.past('driveChecked', (e) => e.side === c.me && attackedAsRear(e.attacker)).length > 0;
};

/** How many orders with the name of this card you played this turn, this one included. */
export const timesPlayed = (c: Query): number =>
  c.past('orderPlayed', (e, then) => e.side === c.me && wasNamesake(c, then)).length;

/** "If you [Counter-Charge]d this turn". */
export const counterCharged = (c: Query): boolean =>
  c.past('counterCharged', (e) => e.side === c.me).length > 0;

/** "If this unit was [Stand] this turn", perhaps only by certain abilities. */
export const wasStood = (c: Query, by?: (e: EventOf<'stood'>) => boolean): boolean =>
  c.pastOf(c.self, 'stood', by).length > 0;

/** "If your rear-guard was [Stand] by an ability this turn", or only since the battle phase began. */
export const rearStood = (c: Query, since: 'turn' | 'battle' = 'turn'): boolean =>
  c.past('stood', (e, at) => e.side === c.me && e.uid !== c.vg && (since === 'turn' || at.phase === 'battle'))
    .length > 0;

/** "If your opponent's drive check or damage check revealed a trigger unit this turn". */
export const oppRevealedTrigger = (c: Query): boolean => {
  const fits = (e: EventOf<'driveChecked' | 'damageChecked'>): boolean =>
    e.side === c.opp && e.trigger !== null;
  return c.past('driveChecked', fits).length > 0 || c.past('damageChecked', fits).length > 0;
};

/** "If you have a vanguard with only one clan". Cards of this era have none. */
export const hasClan = (c: Query): boolean => c.g.clan(c.vg) !== undefined;
/** The same, "and your G zone has no cards". */
export const isOldSchool = (c: Query): boolean => hasClan(c) && !c.gzone().length;

/** What has happened in this battle. It can still be asked at the end of the battle. */
export const thisBattle = (c: Query): GameEvent[] => {
  const { history } = c.g.s;
  const attack = history.findLastIndex(({ event }) => event.type === 'attacked');
  return history.slice(attack).map(({ event }) => event);
};

// ── Which cards ──────────────────────────────────────────────────────────────────────────────────

/** Whether two cards have a card name in common, counting those they are also regarded as (12.6.2.2). */
export const sameName = (c: Query, a: number, b: number): boolean =>
  c.known([a, b]).length === 2 && (c.is(a, { name: c.name(b) }) || c.is(b, { name: c.name(a) }));

/** The same for the card of something that happened earlier this turn, or for the one that did it. */
export const wasNamesake = (c: Query, then: Then): boolean =>
  then.is({ name: c.name(c.self) }) || (then.card !== null && c.is(c.self, { name: then.card.name }));
export const wasByNamesake = (c: Query, then: Then): boolean => then.isBy({ name: c.name(c.self) });

/** "… with a different card name from this unit", or from certain other cards, as a filter's `where`. */
export const otherName =
  (c: Query, than: number | number[] = c.self) =>
  (uid: number): boolean =>
    ![than].flat().some((card) => sameName(c, uid, card));

/** "White Wings (Active when bind only has odd grades)", and "Black Wings" with even ones. */
export const hasWings = (c: Query, rest: 0 | 1): boolean => {
  const cards = c.known(c.bind());
  return c.g.rules(c.me).bothWings || (cards.length > 0 && cards.every((uid) => c.grade(uid) % 2 === rest));
};

/** "If you do not have a rear-guard with the same card name as this card". */
export const isNewName = (c: Query): boolean => otherName(c, c.rears())(c.self);

/** "… without [Regalis Piece]", as a filter's `where`. */
export const notRegalis =
  (c: Query) =>
  (uid: number): boolean =>
    !c.is(uid, { tag: 'regalis piece' });

/** "With [Divine Skill]", as a filter's `where`. */
export const hasDivineSkill =
  (c: Query) =>
  (uid: number): boolean =>
    hasAbility(c.def(uid), 'Divine Skill');

/** "With the Ritual ability", as a filter's `where`. */
export const hasRitual =
  (c: Query) =>
  (uid: number): boolean =>
    hasAbility(c.def(uid), 'Ritual');

/** "A … or a …": cards that match at least one of several descriptions. */
export const anyOf = (c: Query, ...filters: Filter[]): Filter => ({
  where: (uid) => filters.some((filter) => c.is(uid, filter)),
});

/** The column of a circle as you see it: your opponent's left is your right. */
export const laneOf = (circle: Circle, mine: boolean): 'left' | 'centre' | 'right' => {
  if (circle === 'V' || circle === 'BC') return 'centre';
  return circle.endsWith('L') === mine ? 'left' : 'right';
};

const LEFT: RearCircle[] = ['FL', 'BL'];
const RIGHT: RearCircle[] = ['FR', 'BR'];
const COLUMN: Record<Circle, RearCircle[]> = {
  FL: LEFT,
  BL: LEFT,
  V: ['BC'],
  BC: ['BC'],
  FR: RIGHT,
  BR: RIGHT,
};
/** The (RC) in the same column as a circle, that circle among them. */
export const circlesInColumn = (circle: Circle): RearCircle[] => COLUMN[circle];
/** "(RC) in the same column as that unit", its own among them. */
export const columnWith = (c: Query, uid: number): RearCircle[] => {
  const circle = c.g.lastCircle(uid);
  return circle ? circlesInColumn(circle) : [];
};
export const ownColumn = (c: Query): RearCircle[] => columnWith(c, c.self);

/** Your (RC) with a marker of this name on them. */
export const markedRears = (c: Query, marker: string): RearCircle[] =>
  REAR_CIRCLES.filter((circle) => c.marked(marker).includes(circle));
/** Your (RC) without one. */
export const unmarkedRears = (c: Query, marker: string): RearCircle[] =>
  REAR_CIRCLES.filter((circle) => !c.marked(marker).includes(circle));

// ── Timings ──────────────────────────────────────────────────────────────────────────────────────

/** "When this unit is rode upon by …". */
export const rodeUponBy = (rider: Filter): When => when.rodeUpon((e, c) => c.is(e.by, rider));

/** "If you rode this unit from hand", for an ability of when it was placed. */
export const rodeFromHand = ({ event }: Ctx): boolean =>
  event?.type === 'placed' && event.how === 'ride' && event.from === 'hand';
/** "When this unit is placed by riding on …". */
export const rodeOn = (previous: Filter): When =>
  when.placed('VC', (e, c) => e.previous !== undefined && c.is(e.previous, previous));

/**
 * "When this unit is placed by riding from a unit with … in its different card name from this unit or from a unit in
 * the … state".
 */
export const rodeOnKin = (kin: Filter, state: string): When =>
  when.placed(
    'VC',
    (e, c) =>
      e.previous !== undefined &&
      (e.previousStates?.includes(state) || (c.is(e.previous, kin) && otherName(c)(e.previous))),
  );

/** "When this unit boosts your vanguard", which may have to be a particular one. */
export const boostsVanguard = (vanguard: Filter = {}): When =>
  when.boosts((e, c) => e.attacker === c.vg && c.vgIs(vanguard));

/** "When your vanguard is attacked", which may have to be a particular one. */
export const vanguardAttacked = (where: Where, vanguard: Filter = {}): When =>
  when.event('attacked', where, (e, c) => e.targets.includes(c.vg) && c.vgIs(vanguard));

/** "At the end of the battle this unit attacked a grade 3 or greater unit", for a vanguard. */
export const attackedGrade3: When = when.attackEnds('VC', (e, c) =>
  e.targets.some((uid) => c.grade(uid) >= 3),
);

/** "When your … vanguard is placed", for cards that wait elsewhere. */
export const vanguardPlaced = (
  where: Where,
  vanguard: Filter,
  test: (e: EventOf<'placed'>, c: Query) => boolean = () => true,
): When =>
  when.event(
    'placed',
    where,
    (e, c) => e.side === c.me && e.circle === 'V' && c.is(e.uid, vanguard) && test(e, c),
  );

// ── "Choose a grade 3 … from your ride deck, and you may reveal it" ──────────────────────────────
//
// "… If you revealed a card, or you have a grade 3 or greater … vanguard, …" Revealing without going on achieves
// nothing. Where the rest has a cost, paying it therefore answers both questions: `hasGrade3` is the ability's `if`,
// and `revealGrade3` comes first in its effect.

/** Whether the rest is possible at all. */
export const hasGrade3 =
  (kind: Filter) =>
  (c: Query): boolean =>
    c.vgIs({ ...kind, minGrade: 3 }) || c.rideDeck({ ...kind, grade: 3 }).length > 0;

/** Reveals that card, unless the vanguard makes it unnecessary. */
export function revealGrade3(c: Ctx, kind: Filter): void {
  if (!c.vgIs({ ...kind, minGrade: 3 })) c.reveal(c.rideDeck({ ...kind, grade: 3 }).slice(0, 1));
}

/** The same phrase in front of an effect without a cost: revealing is then a choice of its own. */
export function* mayRevealGrade3(c: Ctx, kind: Filter): Flow<boolean> {
  if (c.vgIs({ ...kind, minGrade: 3 })) return true;
  const [card] = c.rideDeck({ ...kind, grade: 3 });
  if (card === undefined || !(yield* c.confirm(`Reveal ${c.name(card)} from your ride deck?`))) return false;
  c.reveal(card);
  return true;
}

// ── Whole abilities ──────────────────────────────────────────────────────────────────────────────

/**
 * "This card is also regarded as …", wherever it is. DressUp says the same, but is no numbered ability: `text` is 0.
 */
export const alsoRegardedAs = (name: string, text = 1): ContAbility[] => [
  cont('anywhere', (c) => c.alsoNamed(c.self, name), { text }),
];

/** "This card can only be ridden from …". Always a card's first ability. */
export const onlyRiddenFrom = (vanguard: Filter): ContAbility =>
  cont(
    'hand/ride',
    (c) => {
      if (!c.vgIs(vanguard)) c.flag(c.self, 'cannotBeRidden');
    },
    { text: 1 },
  );

/**
 * "When this card is put on (GC) from hand or discarded from hand while riding from the ride deck, [COST][Counter-Blast
 * 1 or Energy-Blast 3], and draw a card." Always a card's first ability.
 */
export const replacesItself = (): Ability[] =>
  [when.guards((e) => e.from === 'hand'), when.discarded((e) => e.forRide)].map((timing) =>
    auto(timing, { text: 1, cost: [either([counterBlast(1)], [energyBlast(3)])] }, (c) => void c.draw()),
  );

/**
 * "If you have a vanguard with … in its card name, and your opponent's vanguard is grade 3 or greater,
 * [COST][Counter-Blast 1], search your deck, soul, or drop for up to one grade 4 unit card with … in its card name,
 * ride it as [Stand], return this unit to deck and shuffle it."
 */
export const ridesGrade4FromDeck = (kind: Filter): Ability =>
  act('RC', { if: (c) => c.vgIs(kind) && c.oppVgGrade >= 3, cost: [counterBlast(1)] }, function* (c) {
    const next: Filter = { ...kind, unit: true, grade: 4 };
    const [card] = yield* chooseAmong(c, [...c.deck(), ...c.soul(next), ...c.drop(next)], next, {
      verb: 'Ride',
      prompt: 'Choose a grade 4 unit to ride',
    });
    if (card !== undefined) c.ride(card);
    c.toBottom(c.self);
    c.shuffle();
  });

/**
 * "When this unit is placed on (RC) from drop, if you have a … vanguard, until end of your opponent's next turn, this
 * unit gets "Intercept", can intercept from the back row, and cannot be retired from (RC) by card effects."
 */
export const standsGuard = (vanguard: Filter): Ability =>
  auto(when.placedFrom('drop'), { if: (c) => c.vgIs(vanguard) }, (c) =>
    c.flag(
      c.self,
      ['intercept', 'interceptsFromBack', 'cannotBeRetired', 'cannotBeRetiredByYou'],
      'opponentTurn',
    ),
  );

/**
 * "This unit is also regarded as …. During your turn, this unit gets [Power] +5000 for each … in your soul, and all of
 * their [Divine Skill]." One such skill is enough, because it can only be used once per fight. `skill` says where it is
 * printed.
 */
export const succeeds = (name: string, skill: AbilityRef): Ability =>
  cont('VC', (c) => {
    c.alsoNamed(c.self, name);
    const cards = c.soul({ name }).length;
    if (!c.myTurn || !cards) return;
    c.give(c.self, { power: 5000 * cards });
    c.grant(c.self, skill);
  });

/** A card of every nation puts an order from the deck into the drop zone and lets it be played from there. */
export const sendsOrderAhead = (): Ability =>
  auto(when.placedFrom('hand'), { if: (c) => !playedOrder(c), cost: [discard(1)] }, function* (c) {
    const filter = { order: true, where: notRegalis(c) };
    const found = yield* c.search({ filter, into: 'drop', intent: 'gain' });
    c.flag(found, ['playableFromPile', 'bottomAfterPlay'], 'turn');
  });

// ── Costs ────────────────────────────────────────────────────────────────────────────────────────

/**
 * "[Put …]", "[Bind …]" or "[Remove …]", where `move` cannot say which cards: they come from more than one place, or it
 * depends on the match. `label` is also what the player is asked.
 */
export const moveFrom = (
  label: string,
  cards: (c: Ctx) => number[],
  to: Parameters<typeof move>[2],
  { faceDown = false, ...options }: Partial<ChooseOptions> & { faceDown?: boolean } = {},
): Cost => {
  const least = options.min ?? options.n ?? 1;
  return custom(
    label,
    (c) => c.choosable(cards(c), options.distinct) >= least,
    function* (c) {
      const picked = yield* c.choose(cards(c), {
        intent: 'lose',
        verb: SENDING[to].verb,
        prompt: label,
        ...options,
      });
      send(c, picked, to, faceDown);
    },
    // Units and cards in hand are missed. What is taken from both can as well be taken from elsewhere.
    (c) => {
      const zones = new Set(cards(c).map((uid) => c.card(uid).zone));
      if (zones.size > 1) return {};
      return zones.has('circle') ? { rears: least } : zones.has('hand') ? { fromHand: least } : {};
    },
  );
};

/** "Put this card that was in the ride deck into the ride deck face up". */
export const backToRideDeck: Cost = custom(
  'Put this card into the ride deck',
  (c) => c.unmoved && c.card(c.self).home === 'ride',
  (c) => c.g.move([c.self], 'ride', { by: c.cause }),
);
/** "[Rest …]" for cards other than rear-guards, which have `restUnits`. */
export const restFrom = (
  label: string,
  cards: (c: Ctx) => number[],
  n = 1,
  intent: 'lose' | 'help' = 'lose',
): Cost =>
  custom(
    label,
    (c) => cards(c).length >= n,
    function* (c) {
      rest(c, yield* c.choose(cards(c), { n, intent, verb: 'Rest', prompt: label }));
    },
  );

/** "[Remove a card with … in its different card name from this unit from your hand, soul, or drop]". */
export const removeKin = (name: string): Cost =>
  spared(
    moveFrom(
      `Remove another "${name}"`,
      (c) => {
        const kin: Filter = { has: name, where: otherName(c) };
        return [...c.drop(kin), ...c.soul(kin), ...c.hand(kin)];
      },
      'removed',
    ),
  );
/**
 * The removal of a single card, which Dragontree Wretch, Eleme Daat can spare a vanguard with "Masques" in its name.
 */
export function spared(cost: Cost): Cost {
  const isSpared = (c: Ctx): boolean => c.turn('spared') > 0 && c.self === c.vg && c.vgIs({ has: 'Masques' });
  return {
    ...cost,
    describe: (c) => (isSpared(c) ? '' : (cost.describe?.(c) ?? cost.label)),
    needs: (c) => (isSpared(c) ? {} : (cost.needs?.(c) ?? {})),
    can: (c) => isSpared(c) || cost.can(c),
    *pay(c): Flow {
      if (isSpared(c)) c.count('spared', -1);
      else {
        const flow = cost.pay(c);
        if (flow) yield* flow;
      }
    },
  };
}

/**
 * Cards that do something when they are discarded, or from the drop zone afterwards. Paying with one of them can be
 * worth it by itself, so a cost that takes it is offered even if the effect would then find nothing.
 */
export const gladlyGiven = (c: Query): Filter => ({
  where: (u) =>
    c.g.db
      .script(c.card(u).def)
      .abilities.some(
        (a) =>
          (a.kind === 'act' && a.where === 'drop') ||
          (a.kind === 'auto' && (a.when.where === 'drop' || a.when.on.includes('discarded'))),
      ),
});

export const milling = (n: number): Cost =>
  custom(
    `Discard the top ${n === 1 ? 'card' : `${n} cards`} of your deck`,
    (c) => c.deckSize >= n,
    (c) => void c.paid.discard.push(...c.mill(n)),
  );

const CRIMSON_MOON: Filter = { tag: 'crimson moon' };
/** "Bind one or more, up to two Crimson Moon cards in total from hand, soul, or drop". */
export const bindMoons = (min = 1, max = min): Cost => {
  const from = (c: Ctx): number[] =>
    [...c.hand(CRIMSON_MOON), ...c.soul(CRIMSON_MOON), ...c.drop(CRIMSON_MOON)].filter((uid) =>
      c.mayBind(uid, true),
    );
  return custom(
    sending(howMany('card', min, max), 'bind', ['hand', 'soul', 'drop']),
    (c) => from(c).length >= min,
    function* (c) {
      const cards = yield* c.choose(from(c), { min, n: max, intent: 'arrange', verb: 'Bind' });
      send(c, cards, 'bind');
    },
  );
};

/** The end of a [Soul-Blast N] whose cards were chosen in a way of its own. */
export function spendSoul(c: Ctx, cards: number[], amount: number): void {
  c.paid.soul.push(...cards);
  c.g.move(cards, 'drop', { by: c.cause });
  c.g.emit({ type: 'paid', uid: c.self, side: c.me, what: 'soul', amount, cards, by: c.cause });
}

// ── Effects ──────────────────────────────────────────────────────────────────────────────────────

/** What becomes of cards that wait face up in the order zone: for a Garden, a Toy Hangar or a Base. */
export type Keeping = 'engaged' | 'docked' | 'scouted';
const KEEPERS: Record<Keeping, Filter> = {
  engaged: { name: 'Blodeuwedd Garden' },
  docked: { name: 'Toy Hangar' },
  scouted: { tag: 'base' },
};
export const canKeep = (c: Query, how: Keeping): boolean => c.orderZone(KEEPERS[how]).length > 0;
/** "Engage it to your Garden", "dock it in your Toy Hangar", "scout it to your Base", if there is one. */
export function keep(c: Ctx, uids: number[], how: Keeping): number[] {
  if (!canKeep(c, how)) return [];
  c.toOrderZone(uids);
  for (const uid of uids) {
    c.setMark(uid, how);
    c.raise(how, uid);
  }
  return uids;
}

export type Effects = Record<string, false | (() => ReturnType<Run>)>;
/** "Perform one of the following", or two, or all. */
export function* perform(c: Ctx, effects: Effects, n = 1): Flow {
  const open = Object.entries(effects).flatMap(([label, run]) => (run ? [{ label, run }] : []));
  if (!open.length) return;
  const picks = yield* c.option(
    null,
    open.map(({ label }) => label),
    n,
  );
  for (const pick of picks) {
    const flow = open[pick]!.run();
    if (flow) yield* flow;
  }
}

/** "Choose one of your opponent's rear-guards, and retire it." Returns what was retired. */
export function* retireOne(c: Ctx, filter?: Filter): Flow<number[]> {
  const prompt = 'Choose a rear-guard to retire';
  return c.retire(yield* c.choose(c.oppRears(filter), { intent: 'harm', verb: 'Retire', prompt }));
}

/** "Choose one of your rear-guards, and [Stand] it." Returns the chosen units. */
export function* standRears(c: Ctx, from: number[] = c.rears(), n = 1): Flow<number[]> {
  const prompt = n === 1 ? 'Choose a rear-guard to stand' : `Choose ${n} rear-guards to stand`;
  const chosen = yield* c.choose(from, { n, intent: 'help', verb: 'Stand', prompt });
  c.stand(chosen);
  return chosen;
}

/** "Choose a unit being attacked, and it gets [Power] +N until end of that battle." */
export function* helpAttacked(c: Ctx, power: number): Flow {
  c.give(yield* c.choose(c.battle?.targets ?? [], { intent: 'help' }), { power }, 'battle');
}

/** "You may call this card to (RC)", in the middle of what it does when it is rode upon. Returns the called unit. */
export function* mayCallThis(c: Ctx): Flow<number[]> {
  const wanted = c.unmoved && (yield* c.confirm(`Call ${c.name(c.self)} from your soul?`));
  return wanted ? yield* c.call(c.self) : [];
}

/** "Call up to N … tokens to (RC)." */
export function* callTokensUpTo(c: Ctx, id: string, max: number, options?: CallOptions): Flow<number[]> {
  if (max < 1) return [];
  const amounts = Array.from({ length: max + 1 }, (_, i) => max - i);
  const [pick] = yield* c.option(
    'How many tokens do you call?',
    amounts.map((n) => (n ? `${n}` : 'None')),
  );
  return yield* c.callTokens(id, amounts[pick!]!, options);
}

/** "Choose a column": pointing at one of these units means all of them that are in its column. Nothing gets chosen. */
export function* chooseColumn(c: Ctx, units: number[]): Flow<number[]> {
  const at = (uid: number): Circle | null => c.card(uid).circle;
  const side = units.some((uid) => c.card(uid).side === c.me) ? 'me' : 'opp';
  const occupied = REAR_CIRCLES.filter((circle) => units.some((uid) => at(uid) === circle));
  // With units in a single column there is nothing to ask.
  if (new Set(occupied.map((circle) => laneOf(circle, true))).size < 2) return units;
  const circle = yield* c.chooseCircle(side, 'Choose a column', occupied);
  return circle ? units.filter((uid) => circlesInColumn(circle).some((other) => other === at(uid))) : [];
}

/** "Choose a … from your drop, and put it into your hand." */
export function* takeFromDrop(c: Ctx, filter: Filter, upTo = false): Flow {
  c.toHand(yield* c.choose(c.drop(filter), { upTo, intent: 'gain' }));
}

/** "Put it into soul or discard it." */
export function* intoSoulOrDrop(c: Ctx, card: number): Flow {
  const [pick] = yield* c.option(c.name(card), ['Put it into soul', 'Discard it']);
  if (pick === 0) c.toSoul(card);
  else c.toDrop(card);
}

/** "If you did not [Counter-Charge] this turn, [Counter-Charge 1]." */
export function chargeOnce(c: Ctx): void {
  if (!counterCharged(c)) c.counterCharge(1);
}

/** "Reveal it, call it to (RC) if it is …, and put it into hand if it is not." */
export function* callOrTake(c: Ctx, card: number, callable: Filter): Flow {
  c.reveal(card);
  if (c.is(card, callable)) yield* c.call(card);
  else c.toHand(card);
}

/**
 * "Choose a card from your hand, reveal it, call it to (RC) if it is a unit card with grade less than or equal to your
 * vanguard, and discard it if it is not." Returns the called unit.
 */
export function* callIfPossible(c: Ctx): Flow<number[]> {
  const prompt = 'Choose a card to call, or to discard if it cannot be called';
  const card = yield* c.chooseOne(c.hand(), { intent: 'call', prompt });
  if (card === null) return [];
  c.reveal(card);
  if (c.is(card, { unit: true, maxGrade: c.vgGrade })) return yield* c.call(card);
  c.toDrop(card);
  return [];
}

/**
 * "Choose up to two cards from your drop with different grades and a total grade less than or equal to the number of
 * cards in your damage zone, and call them to (RC)."
 */
export function callByDamage(c: Ctx, from: number[] = c.drop()): Flow<number[]> {
  const most = c.damageCount;
  const light = from.filter((uid) => c.grade(uid) <= most);
  return c.callFrom(light, {
    n: 2,
    upTo: true,
    distinct: 'grade',
    together: (a, b) => c.grade(a) + c.grade(b) <= most,
    prompt: `Choose up to two units of different grades, adding up to ${most} or less`,
  });
}

// ── Looking at the deck ──────────────────────────────────────────────────────────────────────────

/**
 * Shows cards and lets you choose up to one that fits, or only look if none does. That is how `c.search` and `c.dig`
 * begin; this is for effects that go on in a way of their own. The cards stay where they are.
 */
export function* chooseAmong(
  c: Ctx,
  seen: number[],
  filter: Filter,
  options: Partial<ChooseOptions> = {},
): Flow<number[]> {
  const fits = seen.filter((uid) => c.is(uid, filter));
  if (!fits.length) {
    yield* c.show(seen, 'Nothing here can be chosen.');
    return [];
  }
  return yield* c.choose(fits, { upTo: true, intent: 'gain', among: seen, ...options });
}

/** "One … and one …": whether two cards are that. One that is both can be either of them. */
export const pairOf =
  (c: Query, x: Filter, y: Filter) =>
  (a: number, b: number): boolean =>
    (c.is(a, x) && c.is(b, y)) || (c.is(b, x) && c.is(a, y));

/** "Choose up to one … and up to one … from among them, reveal them". What happens to them is up to the caller. */
export function* oneOfEach(
  c: Ctx,
  seen: number[],
  kinds: [Filter, Filter],
  options: Pick<ChooseOptions, 'prompt' | 'verb'>,
): Flow<number[]> {
  const chosen = yield* chooseAmong(c, seen, anyOf(c, ...kinds), {
    ...options,
    n: 2,
    together: pairOf(c, ...kinds),
  });
  return c.reveal(chosen);
}

/** "Look at the top N cards of your deck, choose a card from among them, put it into hand". Returns the others. */
export function* takeOneOf(c: Ctx, look: number): Flow<number[]> {
  const seen = c.top(look);
  const taken = yield* c.choose(seen, { intent: 'gain', prompt: 'Choose a card for your hand' });
  c.toHand(taken);
  return seen.filter((uid) => !taken.includes(uid));
}

/** "Look at the top card of your deck, and put it on the top or into soul." True if it went into the soul. */
export function* topOrSoul(c: Ctx, cards: number[] = c.top(1)): Flow<boolean> {
  const prompt = 'Choose the card to put it into your soul, or leave it on top of your deck';
  const charged = yield* c.choose(cards, { upTo: true, intent: 'arrange', verb: 'To soul', prompt });
  c.toSoul(charged);
  return charged.length > 0;
}

/** "Search your deck or drop": the player says in which of these places. Returns that one. */
export function* whereToSearch<P extends { name: string; zones: readonly Zone[] }>(
  c: Ctx,
  places: P[],
): Flow<P> {
  const options = places.map(({ name }) => `Your ${name}`);
  const searches = places.map(({ zones }) => zones);
  const [pick] = yield* c.option('Where do you search?', options, 1, 'me', { searches });
  return places[pick!]!;
}

/** What the player is asked, in short and in full, and what happens to the card. */
const INTO = {
  hand: ['Take', 'Choose a card to put into your hand', 'toHand'],
  order: ['To order zone', 'Choose a card to put into the order zone', 'toOrderZone'],
  soul: ['To soul', 'Choose a card to put into your soul', 'toSoul'],
  ride: ['Ride', 'Choose a card to ride', 'ride'],
} as const;
/**
 * "Search your deck or drop for up to one …, and put it into …, and if you searched the deck, shuffle the deck." You
 * say where you search if there is something to find outside the deck. Returns the zone the card came from, or `null`.
 */
export function* searchDeckOr(
  c: Ctx,
  also: ('hand' | 'drop')[],
  filter: Filter,
  into: keyof typeof INTO,
): Flow<Zone | null> {
  const zones = [...also.filter((zone) => c[zone](filter).length > 0), 'deck' as const];
  const { name: zone } = yield* whereToSearch(
    c,
    zones.map((zone) => ({ name: zone, zones: [zone] })),
  );
  const [verb, prompt, put] = INTO[into];
  const [found] = yield* chooseAmong(c, zone === 'deck' ? c.deck() : c[zone](filter), filter, {
    verb,
    prompt,
  });
  if (found !== undefined) {
    c.reveal(found);
    c[put](found);
  }
  if (zone === 'deck') c.shuffle();
  return found === undefined ? null : zone;
}
