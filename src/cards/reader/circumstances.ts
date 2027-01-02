/** Conditions that only a few cards have. */
import type { Ctx } from '#engine/ctx.ts';
import type { Query } from '#engine/query.ts';
import { columnOf } from '#engine/types.ts';
import {
  byVanguard,
  fromRear,
  hasWings,
  isNewName,
  otherName,
  sameName,
  wasStood,
} from '../scripts/phrases.ts';
import { allOf, both, PARTICIPLES, unitsOf } from './cards.ts';
import { counting, justNow, lying, placements } from './conditions.ts';
import { isBy } from './events.ts';
import { fits } from './past.ts';
import { define, say } from './phrases.ts';

/** The units in front of one in the back row: every unit in the front row of any player, in its column. */
const inFront = (c: Query): number =>
  c.sameColumn(c.self).filter((uid) => c.is(uid, { row: 'front' })).length + c.oppColumn(c.self).length;

/** How many of your opponent's rear-guards your cards have retired this turn. */
const byYou = (c: Query): number =>
  c
    .past('retired', (e) => e.side === c.opp && e.circle !== null && e.by?.side === c.me)
    .findLastIndex((e) => e.uid === (c as Ctx).event?.uid) + 1;

/** Whether there is a card for every one of these names. */
const eachNamed = (c: Query, cards: number[], names: string[]): boolean =>
  names.every((has) => cards.some((uid) => c.is(uid, { has })));

define('bywhom', []);

define('test', [
  say(
    'there are a total of {n} or more {unit}',
    ({ n, unit }) =>
      (c, s) =>
        unitsOf(unit.rank, unit.which, 'me')(c, s).length >= n,
  ),
  say(
    'the total number of attacks this turn is {n} or more',
    ({ n }) =>
      (c) =>
        c.battleNumber >= n,
  ),
  say(
    "any player's rear-guard was bound this turn",
    () => (c) => c.past('moved', (e) => e.to === 'bind' && fromRear(e)).length > 0,
  ),
  say('{n} or more of your {unit} were placed<| on (rc)>{hows} this turn', ({ n, unit, hows }, _, said) =>
    counting(
      (c, s) => placements(c, s, unit, hows, said).length,
      (many) => many >= n,
    ),
  ),
  say(
    'your rear-guard <was|is> returned into hand{hows} this turn',
    ({ hows }) =>
      (c) =>
        c.past(
          'moved',
          (e, { phase }) => e.side === c.me && e.to === 'hand' && fromRear(e) && fits(e, c, hows, phase),
        ).length > 0,
  ),
  say(
    'none of your rear-guards were returned into hand this turn',
    () => (c) => !c.past('moved', (e) => e.side === c.me && e.to === 'hand' && fromRear(e)).length,
  ),
  say(
    'your rear-guard was put into soul{hows} this turn',
    ({ hows }) =>
      (c) =>
        c.past(
          'moved',
          (e, { phase }) => e.side === c.me && e.to === 'soul' && fromRear(e) && fits(e, c, hows, phase),
        ).length > 0,
  ),
  say(
    'your rear-guard was put on the bottom of the deck this turn',
    () => (c) => c.past('moved', (e) => e.side === c.me && !!e.bottom && fromRear(e)).length > 0,
  ),
  say(
    '{n} or more of your {unit} were put into soul at the same time{hows} this turn',
    ({ n, unit, hows }) =>
      (c, s) =>
        c.past(
          'moved',
          (e, { phase }) =>
            e.side === c.me &&
            e.to === 'soul' &&
            (unit.rank === 'units' || fromRear(e)) &&
            e.together.filter((uid) => c.is(uid, unit.which(c, s))).length >= n &&
            fits(e, c, hows, phase),
        ).length > 0,
  ),
  say(
    '{n} or more of your cards were put into soul at the same time{hows} this turn',
    ({ n, hows }) =>
      (c) =>
        c.past(
          'moved',
          (e, { phase }) =>
            e.side === c.me && e.to === 'soul' && e.together.length >= n && fits(e, c, hows, phase),
        ).length > 0,
  ),
  say(
    'all of your units are <grade|with grade> {n} or greater',
    ({ n }) =>
      (c) =>
        c.units().every((uid) => c.grade(uid) >= n),
  ),
  say(
    'all of your {unit} are [rest]',
    ({ unit }) =>
      (c, s) =>
        unitsOf(unit.rank, unit.which, 'me')(c, s).every((uid) => c.is(uid, { stand: false })),
  ),
  say('all of your {unit} have different card name', ({ unit }) => (c, s) => {
    const units = unitsOf(unit.rank, unit.which, 'me')(c, s);
    return c.distinct(units, 'name') === units.length;
  }),
  say('you have six units', () => (c) => c.units().length >= 6),
  say('you have five rear-guards', () => (c) => c.rears().length >= 5),
  say(
    'you have one or more of each {unit} with {names} in their card name',
    ({ unit, names }) =>
      (c, s) =>
        eachNamed(c, unitsOf(unit.rank, unit.which, 'me')(c, s), names),
  ),
  say(
    'your <front|back> row has one of each {unit} with {names} in their card name',
    ({ unit, names }, _, said) => {
      const row = /^your front/i.test(said) ? 'front' : 'back';
      const which = both(unit.which, () => ({ row }));
      return (c, s) => eachNamed(c, unitsOf(unit.rank, which, 'me')(c, s), names);
    },
  ),
  say(
    '<you have |>one of each {unit} with {names} in their card name',
    ({ unit, names }) =>
      (c, s) =>
        eachNamed(c, unitsOf(unit.rank, unit.which, 'me')(c, s), names),
  ),
  say(
    '{place} has {card} with {names}, and {name} each in their card name',
    ({ place, card, names, name }) =>
      (c, s) =>
        eachNamed(c, place.cards(c, s, card(c, s)), [...names, name]),
  ),
  say(
    'the boosting unit has {names} in its card name',
    ({ names }) =>
      (c) =>
        !!c.battle?.boosted.some((uid) => c.is(uid, { has: names })),
  ),
  say(
    "the boosted unit's [critical] is {n} or more",
    ({ n }) =>
      (c) =>
        !!c.battle && c.critical(c.battle.attacker) >= n,
  ),
  say(
    'you boosted <a |an |your |>{unit}',
    ({ unit }) =>
      (c, s) =>
        !!c.battle && unitsOf(unit.rank, unit.which, 'me')(c, s).includes(c.battle.attacker),
  ),
  say(
    'your {unit} attacked {n} or more times<| in total> this turn',
    ({ unit, n }) =>
      (c, s) =>
        c.past(
          'attacked',
          (e, then) =>
            e.side === c.me &&
            (unit.rank === 'units' || (unit.rank === 'vanguard') === (e.uid === c.vg)) &&
            then.is(unit.which(c, s)),
        ).length >= n,
  ),
  say(
    "your vanguard's attack hit {n} or more times this turn",
    ({ n }) =>
      (c) =>
        c.past('hit', (e) => e.uid === c.vg).length >= n,
  ),
  say(
    "your vanguard <rode|was placed> this turn by a card's ability",
    () => (c) => c.past('placed', (e) => e.side === c.me && e.circle === 'V' && e.by !== null).length > 0,
  ),
  say(
    "your opponent's vanguard <is|was> placed by a card's ability this turn",
    () => (c) => c.past('placed', (e) => e.side === c.opp && e.circle === 'V' && e.by !== null).length > 0,
  ),
  say(
    '{place} has {n} or more types of trigger icons',
    ({ place, n }) =>
      (c, s) =>
        c.triggerIcons(place.cards(c, s, {})) >= n,
  ),
  say(
    "your vanguard's grade is <the same as|equal to> your opponent's vanguard<'s grade| grade|>",
    () => (c) => c.vgGrade === c.oppVgGrade,
  ),
  say(
    "a card was not put into your opponent's damage zone this turn",
    () => (c) => !c.past('moved', (e) => e.side === c.opp && e.to === 'damage').length,
  ),
  say("you looked at the deck by a card's ability this turn", () => (c) => c.turn('looked') > 0),
  say(
    'you have a rear-guard with {n} or more originaldress',
    ({ n }) =>
      (c) =>
        c.rears({ where: (uid) => c.under(uid).length >= n }).length > 0,
  ),
  say(
    'there are {n} or more of your {markername} markers',
    ({ n, markername }) =>
      (c) =>
        c.marked(markername).length >= n,
  ),
  say(
    '<this unit is on a (rc) with|the (rc) this unit is on has> <a|an> {markername} marker',
    ({ markername }) =>
      (c) =>
        c.is(c.self, { marked: markername }),
  ),
  say("an opponent's card is imprisoned in your prison", () => (c) => c.prisoners().length > 0),
  say('the attacking unit was placed other than from hand this turn', () => (c) => {
    const arrival = c.battle && c.arrival(c.battle.attacker);
    return !!arrival && arrival.from !== 'hand';
  }),
  say('there are {n} or more units in front of this unit', ({ n }) => counting(inFront, (many) => many >= n)),
  say(
    "this unit's [power] was increased or decreased by a trigger effect this turn",
    () => (c) => c.g.s.mods.some((m) => m.trigger && m.on.includes(c.self)),
  ),
  say(
    "your other unit's [power] was increased by trigger effects this turn",
    () => (c) =>
      c.past('strengthened', (e) => e.by === null && e.side === c.me && e.uid !== c.self).length > 0,
  ),
  say(
    "the [power] of the unit being attacked was increased or decreased by your card's ability this turn",
    () => (c) =>
      c.battle?.targets.some((uid) =>
        (['strengthened', 'weakened'] as const).some(
          (type) => c.pastOf(uid, type, (e) => e.by?.side === c.me).length > 0,
        ),
      ) ?? false,
  ),
  say(
    'it is {worlds} instead',
    ({ worlds }) =>
      (c) =>
        c.myTurn && worlds.includes(c.g.rules(c.me).world ?? ''),
  ),
  say(
    'it was put{hows}',
    ({ hows }) =>
      (c) =>
        (c as Ctx).event?.uid === c.self && fits((c as Ctx).event!, c, hows),
  ),
  say(
    'this ability was activated for the third time this turn',
    () => (c) => c.pastOf(c.self, 'custom', (e) => e.name === 'activated').length === 3,
  ),
  say(
    'you have a vanguard with {names} in its card name or {tag} with {names2} in its card name on your (vc)',
    ({ names, tag, names2 }) =>
      (c) =>
        c.vgIs({ has: names }) || c.vgIs({ tag, has: names2 }),
  ),
  say(
    "the number of your opponent's cards imprisoned in your prison is {n} or less",
    ({ n }) =>
      (c) =>
        c.prisoners().length <= n,
  ),
  say('you [stand] {n} or more {card} by this effect', ({ n }) =>
    justNow((c, s) => s.cardsOf(c, 'stand').length >= n),
  ),
  say(
    "your opponent's vanguard is grade {n} or greater instead of grade {n2} or greater",
    ({ n, n2 }) =>
      (c) =>
        c.oppVgGrade >= n && c.oppVgGrade < n2,
  ),
  say('you [{resource}-blast {digits}] or more at the same time', ({ resource, digits }) => (c) => {
    const { event } = c as Ctx;
    return event?.type === 'paid' && event.what === resource && event.amount >= digits;
  }),
  say('<a |an |>{unit} was put into soul by this effect', ({ unit }) =>
    justNow((c, s) => s.cardsOf(c, 'put', { to: ['soul'] }).some((uid) => c.is(uid, unit.which(c, s)))),
  ),
  say(
    'there are {n} or more types of trigger icons in {place}',
    ({ n, place }) =>
      (c, s) =>
        c.triggerIcons(place.cards(c, s, {})) >= n,
  ),
  say(
    'you have no other units in the same column<| as this unit>',
    () => (c) => !c.sameColumn(c.self).length,
  ),
  say(
    "it is your opponent's first rear-guard retired by your card's ability this turn",
    () => (c) => byYou(c) === 1,
  ),
  say('it is their second rear-guard this turn', () => (c) => byYou(c) === 2),
  say('{place} has a total of {n} or more {card} and {card2}', ({ place, n, card, card2 }) =>
    counting(
      (c, s) => new Set([...place.cards(c, s, card(c, s)), ...place.cards(c, s, card2(c, s))]).size,
      (many) => many >= n,
    ),
  ),
  say(
    'you {spent} {n} or more',
    ({ spent, n }) =>
      (c, s) =>
        c.tally(spent(c, s)) >= n,
  ),
  say(
    '{n} or more {card} were {spent} for this cost',
    ({ n, card, spent }) =>
      (c, s) =>
        c.tally(spent(c, s).filter((uid) => c.is(uid, card(c, s)))) >= n,
  ),
  say('it gets {stat} +{digits} or more', ({ stat, digits }) =>
    justNow((_, s) => (s.given[stat] ?? 0) >= digits),
  ),
  say(
    'all of your other rear-guards have different card name from this unit',
    () => (c) => !c.rears({ other: true, where: (uid) => sameName(c, uid, c.self) }).length,
  ),
  say(
    'your {unit} is <a |an |>{card}',
    ({ unit, card }) =>
      (c, s) =>
        unit.rank === 'vanguard' && c.vgIs(unit.which(c, s)) && c.vgIs(card(c, s)),
  ),
  say('it <was|is> rode upon by {one}', ({ one }) => (c, s) => {
    const { event } = c as Ctx;
    return event?.type === 'rodeUpon' && c.is(event.by, one(c, s));
  }),
  say(
    'your back row has no other rear-guards with the same card name as this unit',
    () => (c) => !c.rears({ row: 'back', other: true, where: (uid) => sameName(c, uid, c.self) }).length,
  ),
  say(
    "their rear-guard left the (rc) by your card's ability this turn",
    () => (c) =>
      c.past('moved', (e) => e.side === c.opp && fromRear(e) && e.by?.side === c.me).length > 0 ||
      c.past('retired', (e) => e.side === c.opp && e.circle !== null && e.by?.side === c.me).length > 0,
  ),
  say('this unit is [stand]', () => (c) => c.is(c.self, { stand: true })),
  say(
    'this unit was placed<| on (rc)>{hows} this turn or [stand] by {bywhom} this turn',
    ({ hows, bywhom }) =>
      (c, s) =>
        c.pastOf(c.self, 'placed', (e, { phase }) => fits(e, c, hows, phase)).length > 0 ||
        wasStood(c, (e) => bywhom(e.by, c, s)),
  ),
  say(
    'this unit was placed<| on (rc)>{hows} this battle phase',
    ({ hows }) =>
      (c) =>
        c.pastOf(c.self, 'placed', (e, { phase }) => phase === 'battle' && fits(e, c, hows, phase)).length >
        0,
  ),
  say(
    'the boosted unit is on a (rc) with <a|an> {markername} marker',
    ({ markername }) =>
      (c) =>
        !!c.battle && c.is(c.battle.attacker, { marked: markername }),
  ),
  say('an order card was revealed by this effect', () =>
    justNow((c, s) => s.cardsOf(c, 'reveal').some((uid) => c.is(uid, { order: true }))),
  ),
  say(
    'the total number of cards in soul and face up cards in damage zone is zero',
    () => (c) => !c.soul().length && !c.damage({ up: true }).length,
  ),
  say(
    '{place} has {n} or more {card} with {names} in their different card name',
    ({ place, n, card, names }) =>
      (c, s) =>
        c.distinct(place.cards(c, s, both(card, () => ({ has: names }))(c, s)), 'name') >= n,
  ),
  say('this unit is on (rc)', () => (c) => c.onField(c.self) && c.card(c.self).circle !== 'V'),
  say('this unit is on (vc)', () => (c) => c.card(c.self).circle === 'V'),
  say(
    "your rear-guards were put other than on (rc) by your opponent's card effect this turn",
    () => (c) =>
      c.past('retired', (e) => e.side === c.me && e.circle !== null && e.by?.side === c.opp).length > 0 ||
      c.past('moved', (e) => e.side === c.me && fromRear(e) && e.by?.side === c.opp).length > 0,
  ),
  say('you have {n} or more {unit} with different card name', ({ n, unit }) =>
    counting(
      (c, s) => c.distinct(unitsOf(unit.rank, unit.which, 'me')(c, s), 'name'),
      (many) => many >= n,
    ),
  ),
  say(
    'you have an {names} vanguard and only <odd|even> grades bound',
    ({ names }, _, said) =>
      (c) =>
        c.vgIs({ has: names }) && hasWings(c, / odd /i.test(said) ? 1 : 0),
  ),
  say(
    'this card is in the {statename} state',
    ({ statename }) =>
      (c) =>
        c.inState(statename, c.self),
  ),
  say('your (rc) and drop have a total of {n} or more other {card}', ({ n, card }) =>
    counting(
      (c, s, which = card) =>
        c.rears(both(which, () => ({ other: true }))(c, s)).length + c.drop(which(c, s)).length,
      (many) => many >= n,
    ),
  ),
  say(
    'your (rc) and drop have a total of {n} or more {card} with {names} in their different card name',
    ({ n, card, names }) =>
      counting(
        (c, s, which = both(card, () => ({ has: names }))) =>
          c.distinct([...c.rears(which(c, s)), ...c.drop(which(c, s))], 'name'),
        (many) => many >= n,
      ),
  ),
  say('<an|another> arena <in|from> order zone was <|not >[rest] this battle', (_, __, said) => (c) => {
    const { history } = c.g.s;
    const from = history.findLastIndex(({ event }) => event.type === 'attacked');
    const rested = history
      .slice(from)
      .some(
        ({ event }) =>
          event.type === 'custom' &&
          event.name === 'rested' &&
          event.side === c.me &&
          event.uid !== c.self &&
          c.is(event.uid, { tag: 'arena' }),
      );
    return rested !== / was not /i.test(said);
  }),
  say('it was imprisoned', () => justNow((c, s) => s.cardsOf(c, 'put', { to: ['order'] }).length > 0)),
  say('{that} has {names} in its card name', ({ that, names }) =>
    justNow((c, s) => that(c, s).some((uid) => c.is(uid, { has: names }))),
  ),
  say('{that} has the same card name as your vanguard', ({ that }) =>
    justNow((c, s) => that(c, s).some((uid) => sameName(c, uid, c.vg))),
  ),
  say(
    "you [{resource}-blast] for the cost of your <card|vanguard>'s ability this turn",
    ({ resource }, _, said) =>
      (c) =>
        c.past(
          'paid',
          (e) => e.side === c.me && e.what === resource && (!/vanguard's/i.test(said) || byVanguard(e, c)),
        ).length > 0,
  ),
  say(
    'you {spent} <a |an |>{card} for this cost',
    ({ spent, card }) =>
      (c, s) =>
        spent(c, s).some((uid) => c.is(uid, card(c, s))),
  ),
  say(
    'this unit is attacking from <the |>back row center<| (rc)>',
    () => (c) => c.battle?.attacker === c.self && c.is(c.self, { at: 'BC' }),
  ),
  say(
    'you did not call a unit from {place} this battle phase',
    ({ place }) =>
      (c) =>
        !c.past(
          'placed',
          (e, { phase }) => e.side === c.me && phase === 'battle' && place.zones.includes(e.from),
        ).length,
  ),
  say(
    '{place} has {n} or more {card} and no other {card2}',
    ({ place, n, card, card2 }) =>
      (c, s) =>
        place.cards(c, s, card(c, s)).length >= n &&
        !place.cards(c, s, card2(c, s)).some((uid) => uid !== c.self),
  ),
  say(
    "any player's drive check or damage check revealed {one} this turn",
    ({ one }) =>
      (c, s) =>
        (['driveChecked', 'damageChecked'] as const).some(
          (check) => c.past(check, (_, then) => then.is(one(c, s))).length > 0,
        ),
  ),
  say("your and your opponent's vanguards have the same grade", () => (c) => c.vgGrade === c.oppVgGrade),
  say('you have <a|an> {markername} marker in the same column as this unit', ({ markername }) => (c) => {
    const circle = c.g.lastCircle(c.self);
    return !!circle && c.marked(markername).some((marked) => columnOf(marked) === columnOf(circle));
  }),
  say('this unit is a "friend"', () => (c) => c.inState('Friends', c.self)),
  say(
    'you played <a|an> {card} this turn',
    ({ card }) =>
      (c, s) =>
        c.past('orderPlayed', (e, then) => e.side === c.me && then.is(card(c, s))).length > 0,
  ),
  // What a step just before has done
  ...[...PARTICIPLES, ['<[soul-charge]|[soul-charged]>', 'soulCharge'] as const].map(([word, deed]) =>
    say(`a {card} was ${word}<| by this effect>` as '{card}', ({ card }) =>
      justNow((c, s) => s.cardsOf(c, deed).some((uid) => c.is(uid, card(c, s)))),
    ),
  ),
  say('you did not [soul-charge {digits}]', () => justNow((c, s) => !s.cardsOf(c, 'soulCharge').length)),
  say(
    'you [energy-charge {digits}] or more in total this turn',
    ({ digits }) =>
      (c) =>
        c.past('energyCharged', (e) => e.side === c.me).reduce((sum, e) => sum + e.amount, 0) >= digits,
  ),
  ...(
    [
      ['unit', 'units'],
      ['vanguard', 'vanguard'],
    ] as const
  ).map(([word, rank]) =>
    say(
      `your ${word} <did not |>[stand] <this battle phase|by a card's ability this battle phase|by a card's ability during the battle phase this turn>`,
      (_, __, said) => (c: Query) => {
        const stood = c.past(
          'stood',
          (e, { phase }) => e.side === c.me && phase === 'battle' && (rank === 'units' || e.uid === c.vg),
        );
        return stood.length > 0 !== / did not /i.test(said);
      },
    ),
  ),
  say(
    'it was the first battle this battle phase',
    () => (c) =>
      c.phase === 'battle' && c.past('attacked', (_, { phase }) => phase === 'battle').length === 1,
  ),
  say(
    "your vanguard did not [stand] by a card's ability this turn",
    () => (c) => !c.past('stood', (e) => e.uid === c.vg && e.by !== null).length,
  ),
  say(
    "this unit did not [stand] by a card's ability this turn",
    () => (c) => !wasStood(c, (e) => e.by !== null),
  ),
  say(
    'your opponent does not have a <rear-guard|rear-guards> in the same column as this unit',
    () => (c) => !c.oppRears({ where: (uid) => c.sharesColumn(uid, c.self) }).length,
  ),
  say(
    "the number of cards in damage zone is <more|greater> than your opponent's",
    () => (c) => c.damageCount > c.oppDamageCount,
  ),
  say('{place} has {n} {card}', ({ place, n, card }) => lying(place, card, (many) => many === n)),
  say(
    "any player's rear-guard was put on the bottom of the deck or bound this turn",
    () => (c) => c.past('moved', (e) => fromRear(e) && (!!e.bottom || e.to === 'bind')).length > 0,
  ),
  say('it was an [overdress]', () => (c) => {
    const { event } = c as Ctx;
    return event?.type === 'placed' && event.how === 'dress';
  }),
  say(
    'your unit was chosen by the ability of <the |a |an |>{card} <in|into> order zone {n} or more times this turn',
    ({ card, n }) =>
      (c, s) =>
        c.past('chosen', (e, then) => e.side === c.me && then.isBy(card(c, s))).length >= n,
  ),
  say('all of your rear-guards have a different card name from this <card|unit>', () => isNewName),
  say('it has a different card name from all of your {unit}', ({ unit }) =>
    justNow((c, s) => s.it.some(otherName(c, allOf(unit)(c, s)))),
  ),
  say(
    'all <other |of the |>cards in {place} have different card name from this <card|unit>',
    ({ place }) =>
      (c, s) =>
        place.cards(c, s, { other: true }).every(otherName(c)),
  ),
  say(
    '{n} or more are imprisoned',
    ({ n }) =>
      (c) =>
        c.prisoners().length >= n,
  ),
  say(
    '<a|your> {card} was revealed by the ability of your {unit} this turn',
    ({ card, unit }) =>
      (c, s) =>
        c.past('revealed', (e, then) => e.side === c.me && then.is(card(c, s)) && isBy(c, e.by, unit))
          .length > 0,
  ),
  say(
    'this unit was chosen by the ability of {name} <in|into> order zone this turn',
    ({ name }) =>
      (c) =>
        c.pastOf(c.self, 'chosen', (_, then) => then.isBy({ name })).length > 0,
  ),
  say(
    "your vanguard's grade is greater than your opponent's vanguard<'s grade|>",
    () => (c) => c.vgGrade > c.oppVgGrade,
  ),
  say(
    "your vanguard was not attacked by a unit with [power] {digits} or greater during your opponent's preceding turn" as '{digits}',
    ({ digits }) =>
      (c) => {
        const { struckOn, struckBy = 0 } = c.g.s.players[c.me].fight;
        return struckOn !== c.g.s.turn - 1 || struckBy < digits;
      },
  ),
  say(
    'your (rc) has {n} or more {markername} markers',
    ({ n, markername }) =>
      (c) =>
        c.marked(markername).length >= n,
  ),
  say('this unit is "friends"', () => (c) => c.inState('Friends', c.self)),
]);
