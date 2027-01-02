/** Timings that only a few cards have. */
import type { Query } from '#engine/query.ts';
import type { Cause, EventOf, GameEvent } from '#engine/state.ts';
import { hasAbility } from '#engine/text.ts';
import { columnOf, isFront } from '#engine/types.ts';
import { byRevolDress, byVanguard, fromRear, sameName } from '../scripts/phrases.ts';
import { isAct } from './cards.ts';
import { PEEKED } from './effects.ts';
import { define, say } from './phrases.ts';
import { type EventTest, Scene, type Slots, type Time, type Units } from './slots.ts';
import {
  eitherOf,
  isOne,
  more,
  on,
  playedFromHand,
  printedOn,
  wasOne,
  wasRidden,
  wasTarget,
} from './timings.ts';

const none = new Scene();

/** Whether an ability belongs to such a unit of yours. */
export const isBy = (c: Query, by: Cause | null, { rank, which }: Units): boolean =>
  rank === 'vanguard'
    ? byVanguard({ by }, c, which(c, none))
    : by !== null && by.side === c.me && c.is(by.uid, which(c, none));

const CHARGED = { soul: 'soulCharged', energy: 'energyCharged', counter: 'counterCharged' } as const;
/** When a player charges something, or exactly so much of it. */
const charging = (resource: Slots['resource'], hows: EventTest[], digits?: number): Time =>
  more(
    on(
      CHARGED[resource],
      false,
      null,
      (e, c) =>
        e.side === c.me &&
        (digits === undefined || digits === (e.type === 'soulCharged' ? e.cards.length : e.amount)),
    ),
    hows,
  );

/** The unit that is now on the circle where something happened. */
const nowThere = (e: GameEvent, c: Query): number[] => {
  const unit = 'circle' in e && e.circle ? c.g.unitAt(e.side, e.circle) : null;
  return unit === null ? [] : [unit];
};

/** The ability that something happened by. */
const causeOf = (e: GameEvent): Cause | null => ('by' in e && typeof e.by === 'object' ? e.by : null);
/** Whether something happened by the ability of that name. */
const byAbility = (c: Query, e: GameEvent, name: string): boolean => {
  const by = causeOf(e);
  return by !== null && hasAbility(c.g.db.def(by.def), name);
};

/** Whether another unit of yours went to (GC) from the column of this one. */
const leftColumn = (e: EventOf<'guarded'>, c: Query): boolean => {
  const { circle } = c.card(c.self);
  return (
    e.side === c.me && e.uid !== c.self && !!circle && !!e.circle && columnOf(e.circle) === columnOf(circle)
  );
};

define('event', [
  say('when this unit is placed by riding', () => on('placed', true, 'VC', wasRidden)),
  say('when this <card|unit> is alchemix', () =>
    on('custom', true, 'under/RC', (e) => e.name === 'alchemix'),
  ),
  say('when you alchemix', () =>
    on('custom', false, null, (e, c) => e.name === 'alchemixed' && e.side === c.me),
  ),
  say('when this unit is moved <from (rc) to (gc)|to (gc) from (rc)>', () =>
    on('guarded', true, 'GC', (e) => e.circle !== null),
  ),
  say('when this unit is moved to another (rc){hows}', ({ hows }) =>
    more(
      on('custom', true, 'RC', (e) => e.name === 'moved'),
      hows,
    ),
  ),
  say("when {one} is placed on your opponent's <(vc) or (rc)|(vc)|(rc)>{hows}", ({ one, hows }, _, said) =>
    more(
      on('placed', false, null, (e, c) => {
        const at = e.circle === 'V' ? '(vc)' : '(rc)';
        return e.side === c.opp && said.toLowerCase().includes(at) && wasOne(c, e.uid, one);
      }),
      hows,
    ),
  ),
  say("when your opponent's unit is retired from (rc) or (gc)", () =>
    on('retired', false, null, (e, c) => e.side === c.opp),
  ),
  say("when your opponent's {unit} [stand]{hows}", ({ unit, hows }) =>
    more(
      on('stood', false, null, (e, c) => isOne(c, e.uid, unit, 'opp')),
      hows,
    ),
  ),
  say('when your vanguard is placed by riding from {one}', ({ one }) =>
    on(
      'placed',
      false,
      null,
      (e, c) =>
        e.side === c.me &&
        e.circle === 'V' &&
        wasRidden(e) &&
        e.previous !== undefined &&
        wasOne(c, e.previous, one),
    ),
  ),
  say("at the end of the battle this unit's attack hit", () =>
    on('battleEnded', true, null, (e) => e.hits.length > 0),
  ),
  say("at the end of the battle this unit's attack hit a {unit}", ({ unit }) =>
    on('battleEnded', true, null, (e, c) => e.hits.some((uid) => wasTarget(c, uid, unit))),
  ),
  say('at the end of the battle your {unit} attacked a {unit2}', ({ unit, unit2 }) =>
    on(
      'battleEnded',
      false,
      null,
      (e, c) => isOne(c, e.uid, unit, 'me') && e.targets.some((uid) => wasTarget(c, uid, unit2)),
    ),
  ),
  say('when your unit intercepts from another (rc) in the same column as this unit', () =>
    on('guarded', false, 'RC', (e, c) => e.how === 'intercept' && leftColumn(e, c)),
  ),
  say('when your {unit} is moved from a (rc) in the same column as this unit to (gc)', ({ unit }) =>
    on('guarded', false, 'RC', (e, c) => leftColumn(e, c) && wasOne(c, e.uid, unit.which)),
  ),
  say('when this unit intercepts from the back row', () =>
    on('guarded', true, 'GC', (e) => e.how === 'intercept' && !!e.circle && !isFront(e.circle)),
  ),
  say('when your {unit} intercepts from the back row', ({ unit }) =>
    on(
      'guarded',
      false,
      null,
      (e, c) =>
        e.side === c.me &&
        e.how === 'intercept' &&
        !!e.circle &&
        !isFront(e.circle) &&
        wasOne(c, e.uid, unit.which),
    ),
  ),
  say('when an attack by your {unit} hits', ({ unit }) =>
    on('hit', false, null, (e, c) => isOne(c, e.uid, unit, 'me')),
  ),
  say('when an attack hits your vanguard', () => on('hit', false, null, (e, c) => e.target === c.vg)),
  say('when this unit boosts a unit attacking a {unit}', ({ unit }) =>
    on('boosted', true, 'RC', (_, c) => !!c.battle?.targets.some((uid) => wasTarget(c, uid, unit))),
  ),
  say('when this unit is placed by riding on {one}', ({ one }) =>
    on('placed', true, 'VC', (e, c) => e.previous !== undefined && wasOne(c, e.previous, one)),
  ),
  say('when your rear-guard is put on the bottom of the deck{hows}', ({ hows }) =>
    more(
      on('moved', false, null, (e, c) => e.side === c.me && fromRear(e) && !!e.bottom),
      hows,
    ),
  ),
  say('when you get this crest', () => on('moved', true, 'crest', (e) => e.to === 'crest')),
  say("when any player's card is put into {place}{hows}", ({ place, hows }) =>
    more(
      on('moved', false, null, (e) => place.zones.includes(e.to)),
      hows,
    ),
  ),

  say('when your {unit} attacks or is attacked', ({ unit }) => ({
    on: ['attacked'],
    self: false,
    where: null,
    tests: [
      (e, c) => e.type === 'attacked' && [e.uid, ...e.targets].some((uid) => isOne(c, uid, unit, 'me')),
    ],
    about: (e) => [e.uid],
  })),
  say('when your {unit} is placed{hows} or [stand]{hows3}', ({ unit, hows, hows3 }) => ({
    on: ['placed', 'stood'],
    self: false,
    where: null,
    tests: [
      (e, c, phase) =>
        isOne(c, e.uid, unit, 'me') && (e.type === 'placed' ? hows : hows3).every((how) => how(e, c, phase)),
    ],
  })),
  say("when this unit attacks or [stand] by a card's ability", () => ({
    on: ['attacked', 'stood'],
    self: true,
    where: null,
    tests: [(e) => e.type === 'attacked' || (e.type === 'stood' && e.by !== null)],
  })),
  say('when {one} is placed on the (rc) this unit is on{hows}', ({ one, hows }) =>
    more(
      on('placed', false, 'RC', (e, c) => e.previous === c.self && wasOne(c, e.uid, one)),
      hows,
    ),
  ),
  say('when this card is rode upon', () => on('rodeUpon', true, 'anywhere')),
  say('when you play an order with alchemagic', () =>
    on('custom', false, null, (e, c) => e.name === 'alchemagic' && e.side === c.me),
  ),
  say('at the end of the battle <a |an |your |>{unit} attacked', ({ unit }) =>
    on('battleEnded', false, null, (e, c) => isOne(c, e.uid, unit, 'me')),
  ),
  say('at the end of the battle this unit was boosted by {one}', ({ one }) =>
    on('battleEnded', true, null, (e, c) => e.boosters.some((uid) => wasOne(c, uid, one))),
  ),
  say("when this unit's attack boosted by <a |>{unit} hits", ({ unit }) =>
    on('hit', true, null, (e, c) => e.boosters.some((uid) => wasOne(c, uid, unit.which))),
  ),
  say("when this unit's attack boosted by <a |>{unit} hits a vanguard", ({ unit }) =>
    on('hit', true, null, (e, c) => e.vanguard && e.boosters.some((uid) => wasOne(c, uid, unit.which))),
  ),
  say('when you [{resource}-charge]{hows}', ({ resource, hows }) => charging(resource, hows)),
  say('when you [{resource}-charge {digits}]{hows}', ({ resource, digits, hows }) =>
    charging(resource, hows, digits),
  ),
  say('when you [{resource}-blast]', ({ resource }) =>
    on('paid', false, null, (e, c) => e.side === c.me && e.what === resource),
  ),
  say('when you [{resource}-blast {digits}]{hows}', ({ resource, digits, hows }) =>
    more(
      on('paid', false, null, (e, c) => e.side === c.me && e.what === resource && e.amount === digits),
      hows,
    ),
  ),
  say('when you put a card into {place}{hows}', ({ place, hows }) =>
    more(
      on('moved', false, null, (e, c) => e.side === c.me && place.zones.includes(e.to)),
      hows,
    ),
  ),
  say("when you look at your opponent's deck by this unit's [auto] ability", () =>
    on('custom', true, null, (e) => e.name === PEEKED),
  ),
  say('when <any|your> card is bound{hows}', ({ hows }, _, said) =>
    more(
      on('moved', false, null, (e, c) => e.to === 'bind' && (/any card/i.test(said) || e.side === c.me)),
      hows,
    ),
  ),
  say('when <a|an> {card} is bound{hows}', ({ card, hows }) =>
    more(
      on('moved', false, null, (e, c) => e.side === c.me && e.to === 'bind' && wasOne(c, e.uid, card)),
      hows,
    ),
  ),
  say("when your opponent's rear-guard is bound{hows}", ({ hows }) =>
    more(
      on('moved', false, null, (e, c) => e.to === 'bind' && e.side === c.opp && fromRear(e)),
      hows,
    ),
  ),
  say('when this unit boosts {one}', ({ one }) =>
    on('boosted', true, 'RC', (e, c) => wasOne(c, e.attacker, one)),
  ),
  ...['from order zone into {place}', 'into {place} from order zone'].map((ways) =>
    say(`when your {card} is put ${ways as 'into {place}'}{hows}`, ({ card, place, hows }) =>
      more(
        on(
          'moved',
          false,
          null,
          (e, c) =>
            e.side === c.me && e.from === 'order' && place.zones.includes(e.to) && wasOne(c, e.uid, card),
        ),
        hows,
      ),
    ),
  ),
  say('when the attack this unit boosted hits <a |>{unit}', ({ unit }) =>
    on('hit', false, 'RC', (e, c) => e.boosters.includes(c.self) && wasTarget(c, e.target, unit)),
  ),
  say('when the attack this unit boosted <a |>{unit} hits', ({ unit }) =>
    on('hit', false, 'RC', (e, c) => e.boosters.includes(c.self) && isOne(c, e.uid, unit, 'me')),
  ),
  say('when you play <a|an> {card}{hows}', ({ card, hows }) =>
    more(
      on('orderPlayed', false, null, (e, c) => e.side === c.me && wasOne(c, e.uid, card)),
      hows,
    ),
  ),
  say('when your other {card} is played', ({ card }) =>
    on('orderPlayed', false, null, (e, c) => e.side === c.me && e.uid !== c.self && wasOne(c, e.uid, card)),
  ),
  say(
    'when your {unit} is chosen by the ability of <the |a |an |>{card} <in|into> order zone{hows}',
    ({ unit, card, hows }) =>
      more(
        on(
          'chosen',
          false,
          null,
          (e, c) => e.side === c.me && isOne(c, e.uid, unit, 'me') && c.is(e.by.uid, card(c, none)),
        ),
        hows,
      ),
  ),
  say('when your {unit} is chosen{hows}', ({ unit, hows }) =>
    more(
      on('chosen', false, null, (e, c) => isOne(c, e.uid, unit, 'me')),
      hows,
    ),
  ),
  say(
    'when this unit is chosen by the ability of <the |a |an |your |>{card} <in|into> order zone{hows}',
    ({ card, hows }) =>
      more(
        on('chosen', true, null, (e, c) => c.is(e.by.uid, card(c, none))),
        hows,
      ),
  ),
  say('when this <unit|card> is placed on a (rc) with {one}{hows}', ({ one, hows }) =>
    more(
      on('placed', true, 'RC', (e, c) => e.previous !== undefined && wasOne(c, e.previous, one)),
      hows,
    ),
  ),
  // It makes room for that unit, which is there already.
  say('when this unit is retired from a (rc) with {one}{hows}', ({ one, hows }) => ({
    ...more(
      on('retired', true, 'anywhere', (e, c) =>
        nowThere(e, c).some((uid) => uid !== c.self && c.is(uid, one(c, none))),
      ),
      hows,
    ),
    about: nowThere,
  })),
  say('when this unit is called at the same time as other cards and put on (gc){hows}', ({ hows }) =>
    more(
      on('guarded', true, 'GC', (e) => e.together.length > 1),
      hows,
    ),
  ),
  say('when your {unit} boosts <a |your |>{unit2}{hows}', ({ unit, unit2, hows }) =>
    more(
      on('boosted', false, null, (e, c) => isOne(c, e.uid, unit, 'me') && isOne(c, e.attacker, unit2, 'me')),
      hows,
    ),
  ),
  say('when <a|your> {card} is revealed by the ability of your {unit}{hows}', ({ card, unit, hows }) =>
    more(
      on('revealed', false, null, (e, c) => e.side === c.me && wasOne(c, e.uid, card) && isBy(c, e.by, unit)),
      hows,
    ),
  ),
  say('when your <other |>rear-guard is returned into hand{hows}', ({ hows }, _, said) =>
    more(
      on(
        'moved',
        false,
        null,
        (e, c) =>
          e.side === c.me &&
          e.to === 'hand' &&
          fromRear(e) &&
          !(/^when your other/i.test(said) && e.uid === c.self),
      ),
      hows,
    ),
  ),
  say("when your opponent's unit is placed on (rc){hows}", ({ hows }) =>
    more(
      on(
        'placed',
        false,
        null,
        (e, c) =>
          e.side === c.opp &&
          e.circle !== 'V' &&
          (e.from !== 'order' || (e.by !== null && c.card(e.by.uid).side === c.me)),
      ),
      hows,
    ),
  ),
  say(
    "when any player's unit is retired from a front row (rc) in the same column as this unit{hows}",
    ({ hows }) =>
      more(
        on(
          'retired',
          false,
          'RC',
          (e, c) => !!e.circle && isFront(e.circle) && c.sharesColumn(e.uid, c.self),
        ),
        hows,
      ),
  ),
  say('when your card with the same card name as this unit is [soul-charge]{hows}', ({ hows }) =>
    more(
      on(
        'soulCharged',
        false,
        null,
        (e, c) => e.side === c.me && e.cards.some((uid) => sameName(c, uid, c.self)),
      ),
      hows,
    ),
  ),
  say("when your rear-guard is put into soul for the cost of a vanguard's ability", () =>
    on(
      'moved',
      false,
      null,
      (e, c) => e.side === c.me && e.to === 'soul' && fromRear(e) && !!e.by?.cost && byVanguard(e, c),
    ),
  ),
  // What is not called a unit can come from any zone (2.9.3.1.1).
  say('when your {race} is put into soul{hows}', ({ race, hows }) =>
    more(
      on('moved', false, null, (e, c) => e.side === c.me && e.to === 'soul' && c.is(e.uid, { race })),
      hows,
    ),
  ),
  say('when your {unit} is put into soul{hows}', ({ unit, hows }) =>
    more(
      on(
        'moved',
        false,
        null,
        (e, c) => e.side === c.me && e.to === 'soul' && fromRear(e) && wasOne(c, e.uid, unit.which),
      ),
      hows,
    ),
  ),
  say('when {n} or more of your {unit} are put into soul at the same time{hows}', ({ n, unit, hows }) =>
    more(
      on(
        'moved',
        false,
        null,
        (e, c) =>
          e.side === c.me &&
          e.to === 'soul' &&
          fromRear(e) &&
          e.together[0] === e.uid &&
          e.together.filter((uid) => wasOne(c, uid, unit.which)).length >= n,
      ),
      hows,
    ),
  ),
  say("when <your vanguard|this unit> is attacked by your opponent's {unit}", ({ unit }, _, said) =>
    on(
      'attacked',
      false,
      null,
      (e, c) =>
        e.targets.includes(/^when this unit/i.test(said) ? c.self : c.vg) && isOne(c, e.uid, unit, 'opp'),
    ),
  ),
  say("when your opponent's unit is retired from (rc) or (gc) during the battle this unit attacked", () =>
    on('retired', false, null, (e, c) => e.side === c.opp && c.battle?.attacker === c.self),
  ),
  say(
    "when you [{resource}-blast {digits}] or more at the same time for <your card's|the|a> cost",
    ({ resource, digits }) =>
      on('paid', false, null, (e, c) => e.side === c.me && e.what === resource && e.amount >= digits),
  ),
  say("when the vanguard's attack this unit boosted hits", () =>
    on('hit', false, 'RC', (e, c) => e.uid === c.vg && e.boosters.includes(c.self)),
  ),
  say("when your opponent's card imprisoned in your prison is placed on (rc)", () =>
    on(
      'placed',
      false,
      null,
      (e, c) => e.side === c.opp && e.from === 'order' && e.by !== null && c.card(e.by.uid).side === c.me,
    ),
  ),
  say('when your {card} is played from hand and put into order zone', ({ card }) => playedFromHand(card)),
  say('when {one} is placed on your (rc)', ({ one }) =>
    on('placed', false, null, (e, c) => e.side === c.me && e.circle !== 'V' && wasOne(c, e.uid, one)),
  ),
  say('when your {unit} is placed on the (rc) this unit is on{hows}', ({ unit, hows }) =>
    more(
      on('placed', false, 'RC', (e, c) => e.previous === c.self && wasOne(c, e.uid, unit.which)),
      hows,
    ),
  ),
  say('when this unit is [rest] for the cost of the ability of {name}', ({ name }) =>
    on('custom', true, 'RC', (e, c) => e.name === 'restedFor' && c.is(e.data?.by ?? -1, { name })),
  ),
  say("when this unit is [rest] by a card's cost", () =>
    on('custom', true, 'RC', (e) => e.name === 'restedFor'),
  ),
  say("when any player's unit is retired{hows} or [stand]{hows2}", ({ hows, hows2 }) => ({
    on: ['retired', 'stood'],
    self: false,
    where: null,
    tests: [
      (e, c, phase) =>
        (e.type === 'retired' ? e.circle !== null : e.type === 'stood') &&
        [...hows, ...hows2].every((how) => how(e, c, phase)),
    ],
  })),
  say(
    'when your {unit} is placed on (rc){hows} or your {unit2} [stand]{hows2}',
    ({ unit, hows, unit2, hows2 }) => ({
      on: ['placed', 'stood'],
      self: false,
      where: null,
      tests: [
        (e, c, phase) =>
          e.type === 'placed'
            ? e.circle !== 'V' && isOne(c, e.uid, unit, 'me') && hows.every((how) => how(e, c, phase))
            : isOne(c, e.uid, unit2, 'me') && hows2.every((how) => how(e, c, phase)),
      ],
    }),
  ),
  say('when <the |>{one} [stand]{hows}', ({ one, hows }) =>
    more(
      on('stood', false, null, (e, c) => c.card(e.uid).side === c.me && wasOne(c, e.uid, one)),
      hows,
    ),
  ),
  say("when <a |your >{unit} [stand] by that unit's original ability", ({ unit }) =>
    on(
      'stood',
      false,
      null,
      (e, c) => isOne(c, e.uid, unit, 'me') && e.by?.uid === e.uid && e.by.def === c.def(e.uid).id,
    ),
  ),
  say('when a rear-guard in the {statename} state is retired during your end phase', ({ statename }) =>
    on('retired', false, null, (e, c) => e.side === c.me && c.phase === 'end' && c.inState(statename, e.uid)),
  ),
  say('when this unit becomes {statename} state{hows}', ({ statename, hows }) =>
    more(
      on('custom', true, null, (e) => e.name === `entered ${statename}`),
      hows,
    ),
  ),
  say("when this unit is put on deck or into bind from (rc) by your card's ability", () =>
    on(
      'moved',
      true,
      'anywhere',
      (e, c) => ['deck', 'bind'].includes(e.to) && fromRear(e) && e.by?.side === c.me,
    ),
  ),
  say("when this card's outerdress is retired from (rc) or (gc){hows}", ({ hows }) =>
    more(
      on('moved', true, 'anywhere', (e) => !!e.outerRetired),
      hows,
    ),
  ),
  say('when your other unit is placed on a (rc) with a unit in the same column as this unit', () =>
    on(
      'placed',
      false,
      'RC',
      (e, c) =>
        e.side === c.me &&
        e.uid !== c.self &&
        e.circle !== 'V' &&
        e.previous !== undefined &&
        c.sharesColumn(e.uid, c.self),
    ),
  ),
  say('when the {name} on your (vc) attacks', ({ name }) =>
    on('attacked', false, null, (e, c) => c.vanguards.includes(e.uid) && c.is(e.uid, { name })),
  ),
  say("when a unit placed by this unit's ability this turn attacks", () =>
    on('attacked', false, null, (e, c) => c.arrival(e.uid)?.by?.uid === c.self),
  ),
  say(
    'when your unit [stand] or is placed on (rc) and it is by the ability of your {unit}{hows}',
    ({ unit, hows }) => ({
      on: ['placed', 'stood'],
      self: false,
      where: null,
      tests: [
        (e, c, phase) => {
          const by = causeOf(e);
          const placed = e.type === 'placed' && e.side === c.me && e.circle !== 'V';
          const stood = e.type === 'stood' && c.card(e.uid).side === c.me;
          return (
            (placed || stood) &&
            by?.side === c.me &&
            c.is(by.uid, unit.which(c, new Scene())) &&
            hows.every((how) => how(e, c, phase))
          );
        },
      ],
    }),
  ),
  say('when this unit is placed by riding from {one}{hows}', ({ one, hows }) =>
    more(
      on(
        'placed',
        true,
        'VC',
        (e, c) => wasRidden(e) && e.previous !== undefined && wasOne(c, e.previous, one),
      ),
      hows,
    ),
  ),
  say(
    "when this unit attacks during your turn, or a unit on your opponent's (rc) attacks during your turn",
    () =>
      on(
        'attacked',
        false,
        'RC',
        (e, c) =>
          c.myTurn && (e.uid === c.self || (c.card(e.uid).side === c.opp && c.card(e.uid).circle !== 'V')),
      ),
  ),
  say('when {one} is put into soul from hand{hows}', ({ one, hows }) =>
    more(
      on(
        'moved',
        false,
        null,
        (e, c) => e.side === c.me && e.from === 'hand' && e.to === 'soul' && wasOne(c, e.uid, one),
      ),
      hows,
    ),
  ),
  say("when your {card} is discarded by this unit's ability{hows}", ({ card, hows }) =>
    more(
      on(
        'discarded',
        false,
        null,
        (e, c) => e.side === c.me && e.by?.uid === c.self && wasOne(c, e.uid, card),
      ),
      hows,
    ),
  ),
  say("when your card is discarded from hand by a card's ability{hows}", ({ hows }) =>
    more(
      on('discarded', false, null, (e, c) => e.side === c.me && e.by !== null),
      hows,
    ),
  ),
  say(
    'at the end of the battle this <card|unit> attacked during your turn or when this card was discarded from hand during your turn',
    () => ({
      on: ['battleEnded', 'discarded'],
      self: true,
      where: 'anywhere',
      tests: [(_, c) => c.myTurn],
    }),
  ),
  say("when this unit is moved to the back row by your vanguard's ability", () =>
    on(
      'custom',
      true,
      'RC',
      (e, c) => e.name === 'moved' && c.phase !== 'main' && c.is(c.self, { row: 'back' }),
    ),
  ),
  say('when this <card|unit> is placed on a (rc) with your {unit}', ({ unit }) =>
    on('placed', true, 'RC', (e, c) => e.previous !== undefined && wasOne(c, e.previous, unit.which)),
  ),
  say('when this card is put into {place}, or your {unit} is placed{hows}', ({ place, unit, hows }) => ({
    on: ['moved', 'placed'],
    self: false,
    where: null,
    tests: [
      (e, c, phase) =>
        e.type === 'placed'
          ? isOne(c, e.uid, unit, 'me') && hows.every((how) => how(e, c, phase))
          : e.type === 'moved' && e.uid === c.self && place.zones.includes(e.to),
    ],
  })),
  say('when your {unit} is placed{hows}, or your {unit2} is placed{hows2}', ({ unit, hows, unit2, hows2 }) =>
    on(
      'placed',
      false,
      null,
      (e, c) =>
        (isOne(c, e.uid, unit, 'me') && hows.every((how) => how(e, c))) ||
        (isOne(c, e.uid, unit2, 'me') && hows2.every((how) => how(e, c))),
    ),
  ),
  say(
    "when your {unit} is placed{hows}, or your opponent discards from hand by your card's ability{hows2}",
    ({ unit, hows, hows2 }) => ({
      on: ['placed', 'discarded'],
      self: false,
      where: null,
      tests: [
        (e, c, phase) =>
          e.type === 'placed'
            ? isOne(c, e.uid, unit, 'me') && hows.every((how) => how(e, c, phase))
            : e.type === 'discarded' &&
              e.side === c.opp &&
              e.by?.side === c.me &&
              hows2.every((how) => how(e, c, phase)),
      ],
    }),
  ),
  say(
    "when your opponent's front row unit [stand], or your opponent's unit is placed on front row (rc)",
    () => ({
      on: ['placed', 'stood'],
      self: false,
      where: null,
      tests: [
        (e, c) =>
          (e.type === 'placed' || e.type === 'stood') &&
          c.card(e.uid).side === c.opp &&
          !(e.type === 'placed' && e.circle === 'V') &&
          c.is(e.uid, { row: 'front' }),
      ],
    }),
  ),
  say("when this unit's [power] is increased by the [act] ability of your {unit}", ({ unit }) =>
    on('strengthened', true, 'RC', (e, c) => isAct(c, e.by) && isBy(c, e.by, unit)),
  ),
  say("when this unit's [power] is increased by a card's ability", () => on('strengthened', true, 'RC')),
  ...[
    "when your opponent's unit is put on (gc), if that was the first guardian put during the battle that this unit attacked",
    "during the battle that this unit attacked, when your opponent's guardian is first put",
  ].map((words) =>
    say(words, () => ({
      ...on('guarded', false, null, (e, c) => {
        const { history } = c.g.s;
        const from = history.findLastIndex(({ event }) => event.type === 'attacked');
        const guards = history
          .slice(from)
          .filter(({ event }) => event.type === 'guarded')
          .map(({ event }) => event.uid);
        return (
          e.side === c.opp && c.battle?.attacker === c.self && guards.every((uid) => e.together.includes(uid))
        );
      }),
      about: (e: GameEvent) => (e.type === 'guarded' ? e.together : []),
    })),
  ),
]);

define('how', [
  say(
    " by this unit's <ability|effect>",
    () => (e, c) => 'by' in e && typeof e.by === 'object' && e.by?.uid === c.self,
  ),
  say(" <by|for> this unit's [auto] ability", () => (e, c) => {
    const by = causeOf(e);
    return by?.uid === c.self && printedOn(c, by, 'auto');
  }),
  say(
    " for the cost of your {unit}'s ability",
    ({ unit }) =>
      (e, c) =>
        'by' in e &&
        !!(e.by as Cause | null)?.cost &&
        byVanguard(e as { by: Cause | null }, c, unit.which(c, none)),
  ),
  say(" for the cost of <a|an> {card}'s ability", ({ card }) => (e, c) => {
    const by = causeOf(e);
    return !!by?.cost && c.is(by.uid, card(c, none));
  }),
  say(" for your card's cost", () => (e, c) => {
    const by = causeOf(e);
    return !!by?.cost && by.side === c.me;
  }),
  say(" for your vanguard's ability", () => (e, c) => 'by' in e && byVanguard(e as { by: Cause | null }, c)),
  say(
    ' for the battle a unit with [critical] {n} or more is attacking',
    ({ n }) =>
      (_, c) =>
        !!c.battle && c.critical(c.battle.attacker) >= n,
  ),
  say(' from <the |>front row<| (rc)>', () => (e) => 'circle' in e && e.circle !== null && isFront(e.circle)),
  say(
    ' by the {keyword} ability',
    ({ keyword }) =>
      (e, c) =>
        byAbility(c, e, keyword),
  ),
  say(
    ' during the battle your vanguard is attacked',
    () => (_, c) => c.battle?.targets.includes(c.vg) ?? false,
  ),
  say(" <by|from> a card's <effect|ability>", () => (e) => 'by' in e && e.by !== null),
  say(
    ' from a (rc) with <a|an|your> {markername} marker',
    ({ markername }) =>
      (e, c) =>
        c.is(e.uid, { marked: markername }),
  ),
  say(
    ' by the ability of {name} <in|into> order zone',
    ({ name }) =>
      (e, c) =>
        'by' in e && typeof e.by === 'object' && e.by !== null && c.is(e.by.uid, { name }),
  ),
  say(' from the back row center<| column| (rc)>', () => (e, c) => c.is(e.uid, { at: 'BC' })),
  say(
    ' during their battle phase',
    () =>
      (_, c, now = c.phase) =>
        !c.myTurn && now === 'battle',
  ),
  say(' by the [revoldress] ability', () => (e, c) => e.type === 'placed' && byRevolDress(e, c)),
  say(
    ' on <a |your |><front|back> row (rc)',
    (_, __, said) => (e, c) => c.is(e.uid, { row: /front/i.test(said) ? 'front' : 'back' }),
  ),
  say(
    ' from order zone',
    () => (e, c) =>
      'from' in e &&
      e.from === 'order' &&
      (e.type !== 'placed' || (e.by !== null && c.card(e.by.uid).side === c.me)),
  ),
  say(' by the ability of your card', () => (e, c) => causeOf(e)?.side === c.me),
  say(' by the ability of your {card}', ({ card }) => (e, c) => {
    const by = causeOf(e);
    return by?.side === c.me && c.is(by.uid, card(c, new Scene()));
  }),
  say(' other than by the ability of a card with the same card name as this card', () => (e, c) => {
    const by = causeOf(e);
    return !by || !sameName(c, by.uid, c.self);
  }),
  say(' other than by the ability of {name}', ({ name }) => (e, c) => {
    const by = causeOf(e);
    return !by || !c.is(by.uid, { name });
  }),
  say(' in the [overdress] state', () => (e, c) => c.is(e.uid, { tag: 'overdress', dressed: true })),
]);

define('happening', [
  say('put on the deck from (rc){hows}', ({ hows }) =>
    more(
      on('moved', true, 'anywhere', (e) => fromRear(e) && e.to === 'deck'),
      hows,
    ),
  ),
  say("[soul-blast] for the cost of your <card|vanguard>'s ability{hows}", ({ hows }, _, said) =>
    more(
      on(
        'moved',
        true,
        'anywhere',
        (e, c) =>
          e.from === 'soul' &&
          e.to === 'drop' &&
          !!e.by?.cost &&
          (/vanguard's/i.test(said) ? byVanguard(e, c) : e.by.side === c.me),
      ),
      hows,
    ),
  ),
  say('placed on a (rc) with <a|an|your> {markername} marker{hows}', ({ markername, hows }) =>
    more(
      on('placed', true, 'RC', (_, c) => c.is(c.self, { marked: markername })),
      hows,
    ),
  ),
  say('put from (rc) on the bottom of the deck{hows}', ({ hows }) =>
    more(
      on('moved', true, 'anywhere', (e) => fromRear(e) && !!e.bottom),
      hows,
    ),
  ),
  say('revealed from the deck and put into hand{hows}', ({ hows }) =>
    more(
      on('moved', true, 'anywhere', (e) => e.from === 'deck' && e.to === 'hand' && !e.drawn),
      hows,
    ),
  ),
  say('bound face up{hows}', ({ hows }) =>
    more(
      on('moved', true, 'anywhere', (e, c) => e.to === 'bind' && c.card(c.self).up),
      hows,
    ),
  ),
  say('discarded from the deck or hand{hows}', ({ hows }) =>
    more(
      on('moved', true, 'anywhere', (e) => (e.from === 'deck' || e.from === 'hand') && e.to === 'drop'),
      hows,
    ),
  ),
]);

// What is said without "when" if it is not the only thing that an ability waits for
define('occurrence', [
  ...(['me', 'opp'] as const).map((whose) =>
    say(
      `your ${whose === 'opp' ? "opponent's " : ''}{unit} is retired{hows}` as '{unit}{hows}',
      ({ unit, hows }) =>
        more(
          on(
            'retired',
            false,
            null,
            (e, c) =>
              e.side === c[whose] &&
              e.circle !== null &&
              (unit.rank === 'units' || (unit.rank === 'rears' && e.circle !== 'V')) &&
              wasOne(c, e.uid, unit.which),
          ),
          hows,
        ),
    ),
  ),
  say('your opponent plays {one}', ({ one }) =>
    on('orderPlayed', false, null, (e, c) => e.side === c.opp && wasOne(c, e.uid, one)),
  ),
  say("your opponent's {unit} attacks{hows}", ({ unit, hows }) =>
    more(
      on('attacked', false, null, (e, c) => isOne(c, e.uid, unit, 'opp')),
      hows,
    ),
  ),
  say('your opponent intercepts', () =>
    on('guarded', false, null, (e, c) => e.side === c.opp && e.how === 'intercept'),
  ),
  say("your opponent's {unit}'s [power] is reduced by your card's {keyword} ability", ({ unit, keyword }) =>
    on(
      'weakened',
      false,
      null,
      (e, c) => isOne(c, e.uid, unit, 'opp') && e.by?.side === c.me && byAbility(c, e, keyword),
    ),
  ),
  say('this unit leaves <a |>(rc)', () => ({
    on: ['moved', 'guarded'],
    self: true,
    where: 'anywhere',
    tests: [
      (e) => 'circle' in e && e.circle !== null && e.circle !== 'V' && !('to' in e && e.to === 'circle'),
    ],
  })),
  ...['your damage check reveals {one}{hows}', '{one} is revealed for your damage check{hows}'].map((words) =>
    say(words as '{one}{hows}', ({ one, hows }) =>
      more(
        on('damageChecked', false, null, (e, c) => e.side === c.me && wasOne(c, e.uid, one)),
        hows,
      ),
    ),
  ),
  say('your {unit} is placed on <(rc)|(vc)>{hows}', ({ unit, hows }, _, said) =>
    more(
      on(
        'placed',
        false,
        null,
        (e, c) => (e.circle === 'V') === /on \(vc\)/i.test(said) && isOne(c, e.uid, unit, 'me'),
      ),
      hows,
    ),
  ),
  say('your {unit} is put on (gc){hows}', ({ unit, hows }) =>
    more(
      on('guarded', false, null, (e, c) => e.side === c.me && wasOne(c, e.uid, unit.which)),
      hows,
    ),
  ),
]);
define('event', [
  say('when {occurrence}', ({ occurrence }) => occurrence),
  say('{event}<, |, or | or >{occurrence}', ({ event, occurrence }) => eitherOf(event, occurrence)),
  say('{event}, or {event2}', ({ event, event2 }) => eitherOf(event, event2)),
]);
