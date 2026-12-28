/** What has happened this turn, and how often: the conditions that look back. */
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { PastTest } from '#engine/game.ts';
import type { Query } from '#engine/query.ts';
import type { EventOf } from '#engine/state.ts';
import { hasAbility } from '#engine/text.ts';
import type { Side } from '#engine/types.ts';
import { byVanguard, fromRear, isFused, rearsDrove, wasByNamesake, wasNamesake } from '../scripts/phrases.ts';
import { unitsOf } from './cards.ts';
import { justNow } from './conditions.ts';
import { define, say } from './phrases.ts';
import type { EventTest } from './slots.ts';
import { printedOn, wasRidden } from './timings.ts';

type Paid = EventOf<'paid'>;
/** How much of something was spent this turn, on whatever is asked about. */
const spent = (c: Query, what: Paid['what'], on: PastTest<'paid'> = () => true): number =>
  c
    .past('paid', (e, then) => e.side === c.me && e.what === what && on(e, then))
    .reduce((sum, e) => sum + e.amount, 0);
/** Whether the attack of this battle has hit something, while the battle lasts or when its end is what happens. */
const hasHit = (c: Query): boolean => {
  const { event } = c as Ctx;
  const { hits = [] } = (event?.type === 'battleEnded' ? event : c.battle) ?? {};
  return hits.length > 0;
};
/** Whether a unit was placed by riding from such a one this turn, whatever has become of that since. */
const rodeFrom = (c: Query, uid: number, which: Filter): boolean => {
  const previous = c.arrival(uid)?.previous;
  return c.past('rodeUpon', (e, then) => e.by === uid && e.uid === previous && then.is(which)).length > 0;
};
export const fits = (
  e: Parameters<EventTest>[0],
  c: Query,
  hows: EventTest[],
  phase?: Parameters<EventTest>[2],
): boolean => hows.every((how) => how(e, c as Ctx, phase));

/** "By your vanguard's ability", "by the ability of your grade 3 or greater vanguard …" */
define('bywhom', [say("your vanguard's ability", () => (by, c) => byVanguard({ by }, c))]);
define('test', [
  // ── Spent ──
  say(
    'you [{resource}-blast {digits}] or more<| cards> in total this turn',
    ({ resource, digits }) =>
      (c) =>
        spent(c, resource) >= digits,
  ),
  say(
    "you [{resource}-blast {digits}] or more<| cards> in total for the cost of this unit's abilities this turn",
    ({ resource, digits }) =>
      (c) =>
        spent(c, resource, (e) => e.uid === c.self) >= digits,
  ),
  say(
    'you [{resource}-blast {digits}] or more<| cards> in total for the cost of the [act] <ability|abilities> of your {unit}<| this turn>',
    ({ resource, digits, unit }) =>
      (c, s) =>
        spent(c, resource, (e) => byVanguard(e, c, unit.which(c, s)) && printedOn(c, e.by, 'act')) >= digits,
  ),
  say(
    "you did not [{resource}-blast {digits}] or more<| cards> at the same time for the cost of your card's ability this turn",
    ({ resource, digits }) =>
      (c) =>
        !c.past('paid', (e) => e.side === c.me && e.what === resource && e.amount >= digits).length,
  ),
  say(
    'you did not [energy-charge] by the ability of your card with the same card name as this unit this turn',
    () => (c) =>
      !c.past('energyCharged', (e, then) => e.side === c.me && e.by !== null && wasByNamesake(c, then))
        .length,
  ),
  say(
    'you did not put a persona shield ticket into hand by the ability of a card with the same card name as this card this fight',
    () => (c) => !c.fight(`own ticket from ${c.name(c.self)}`),
  ),

  // ── Moved ──
  say(
    "any player's card <is|was> put into {place}{hows} this turn",
    ({ place, hows }) =>
      (c) =>
        c.past('moved', (e, { phase }) => place.zones.includes(e.to) && fits(e, c, hows, phase)).length > 0,
  ),
  say(
    '<a |an |your >{card} was put into {place}{hows} this turn',
    ({ card, place, hows }) =>
      (c, s) =>
        c.past(
          'moved',
          (e, then) =>
            e.side === c.me &&
            place.zones.includes(e.to) &&
            then.is(card(c, s)) &&
            fits(e, c, hows, then.phase),
        ).length > 0,
  ),
  say(
    'your {card} was bound{hows} this turn',
    ({ card, hows }) =>
      (c, s) =>
        c.past(
          'moved',
          (e, then) =>
            e.side === c.me && e.to === 'bind' && then.is(card(c, s)) && fits(e, c, hows, then.phase),
        ).length > 0,
  ),
  say(
    "your opponent's card <was|is> bound{hows} this turn",
    ({ hows }) =>
      (c) =>
        c.past('moved', (e, { phase }) => e.side === c.opp && e.to === 'bind' && fits(e, c, hows, phase))
          .length > 0,
  ),
  say(
    "your opponent's rear-guard was retired{hows} this turn",
    ({ hows }) =>
      (c) =>
        c.past('retired', (e, { phase }) => e.side === c.opp && e.circle !== null && fits(e, c, hows, phase))
          .length > 0,
  ),
  say(
    'your <other |>rear-guard was retired{hows} this turn',
    ({ hows }) =>
      (c) =>
        c.past(
          'retired',
          (e, { phase }) =>
            e.side === c.me && e.circle !== null && e.uid !== c.self && fits(e, c, hows, phase),
        ).length > 0,
  ),

  say(
    "your opponent's rear-guard was not retired{hows} this turn",
    ({ hows }) =>
      (c) =>
        !c.past('retired', (e, { phase }) => e.side === c.opp && e.circle !== null && fits(e, c, hows, phase))
          .length,
  ),
  say(
    '<a |an |your >{card} was not put into {place}{hows} this turn',
    ({ card, place, hows }) =>
      (c, s) =>
        !c.past(
          'moved',
          (e, then) =>
            e.side === c.me &&
            place.zones.includes(e.to) &&
            then.is(card(c, s)) &&
            fits(e, c, hows, then.phase),
        ).length,
  ),
  say(
    'your {card} was removed this turn',
    ({ card }) =>
      (c, s) =>
        c.past('moved', (e, then) => e.side === c.me && e.to === 'removed' && then.is(card(c, s))).length > 0,
  ),
  say('drive checks were performed for the battle your rear-guards attacked this turn', () => rearsDrove),
  say('<it was|this is part of> alchemagic', () => (c) => {
    const { event } = c as Ctx;
    return isFused(c, event?.type === 'orderPlayed' ? event.uid : c.self);
  }),
  say(
    'you <did |>alchemagic<| an order| an order and played it><| this turn>',
    () => (c) => c.past('custom', (e) => e.name === 'alchemagic' && e.side === c.me).length > 0,
  ),
  say('it was placed{hows}', ({ hows }) => (c, s) => {
    const [unit] = s.about.length ? s.about : s.it;
    const e = unit === undefined ? null : c.arrival(unit);
    return e !== null && fits(e, c, hows);
  }),
  say('this unit was placed<| on (rc)>{hows}', ({ hows }) => (c) => {
    const e = c.arrival(c.self);
    return e !== null && fits(e, c, hows);
  }),
  say(
    'your opponent played an order this turn',
    () => (c) => c.past('orderPlayed', (e) => e.side === c.opp).length > 0,
  ),
  say(
    'this card was put into {place} this turn',
    ({ place }) =>
      (c) =>
        c.past('moved', (e) => e.uid === c.self && place.zones.includes(e.to)).length > 0,
  ),
  say(
    'your vanguard has attacked {n} or more times this turn',
    ({ n }) =>
      (c) =>
        c.attacksBy(c.vg) >= n,
  ),
  // The ability is this unit's then, but another card gave it.
  say(
    'this unit [stand] by an ability gotten from your vanguard this turn',
    () => (c) =>
      c.past('stood', (e) => e.uid === c.self && e.by !== null && e.by.def === c.def(c.vg).id).length > 0,
  ),
  say(
    'this unit was not placed this battle phase',
    () => (c) => !c.past('placed', (e, { phase }) => e.uid === c.self && phase === 'battle').length,
  ),
  say('you called a rear-guard only from hand this turn', () => (c) => {
    const called = c.past('placed', (e) => e.side === c.me && e.circle !== 'V');
    return called.length > 0 && called.every((e) => e.from === 'hand');
  }),
  say(
    'this unit was placed this battle phase',
    () => (c) => c.past('placed', (e, { phase }) => e.uid === c.self && phase === 'battle').length > 0,
  ),
  say(
    'your vanguard <is|was> placed this turn by riding from {one}',
    ({ one }) =>
      (c, s) =>
        rodeFrom(c, c.vg, one(c, s)),
  ),
  say(
    '<you |>attacked a total of {n} or more times this turn',
    ({ n }) =>
      (c) =>
        c.past('attacked', (e) => e.side === c.me).length >= n,
  ),
  say(
    'you did not normal ride or persona ride this turn',
    () => (c) =>
      !c.personaRode && !c.past('placed', (e) => e.side === c.me && e.how === 'ride' && e.by === null).length,
  ),

  ...(
    [
      ["any player's", (_c: Query, _side: Side) => true],
      ['your', (c: Query, side: Side) => side === c.me],
    ] as const
  ).map(([whose, isTheirs]) =>
    say(
      `${whose} <unit|rear-guard> was retired{hows} this turn` as '{hows}',
      ({ hows }) =>
        (c: Query) =>
          c.past(
            'retired',
            (e, { phase }) => isTheirs(c, e.side) && e.circle !== null && fits(e, c, hows, phase),
          ).length > 0,
    ),
  ),
  say(
    '<|a total of >{n} or more of your {card} were put into {place}{hows} this turn',
    ({ n, card, place, hows }) =>
      (c, s) =>
        c.past(
          'moved',
          (e, then) =>
            e.side === c.me &&
            place.zones.includes(e.to) &&
            then.is(card(c, s)) &&
            fits(e, c, hows, then.phase),
        ).length >= n,
  ),
  say(
    '{n} or more rear-guards were retired for the cost of your {card} this turn',
    ({ n, card }) =>
      (c, s) =>
        spent(c, 'retire', (_, { isBy }) => isBy(card(c, s))) >= n,
  ),
  say(
    "a total of {n} or more of any player's cards were put into {place}{hows} this turn",
    ({ n, place, hows }) =>
      (c) =>
        c.past('moved', (e, { phase }) => place.zones.includes(e.to) && fits(e, c, hows, phase)).length >= n,
  ),
  say(
    'your unit was returned into hand from (rc){hows} this turn',
    ({ hows }) =>
      (c) =>
        c.past(
          'moved',
          (e, { phase }) => e.side === c.me && fromRear(e) && e.to === 'hand' && fits(e, c, hows, phase),
        ).length > 0,
  ),
  say(
    'no trigger units were put into trigger zone this turn',
    () => (c) => !c.past('driveChecked', (e) => e.side === c.me && e.trigger !== null).length,
  ),
  say(
    'your drive checks did not reveal any trigger units this turn',
    () => (c) => !c.past('driveChecked', (e) => e.side === c.me && e.trigger !== null).length,
  ),
  say(
    "any player's unit was placed<| on (rc)>{hows} this turn",
    ({ hows }) =>
      (c) =>
        c.past('placed', (e, { phase }) => e.circle !== 'V' && fits(e, c, hows, phase)).length > 0,
  ),
  say(
    'you called {n} or more rear-guards this turn',
    ({ n }) =>
      (c) =>
        c.past('placed', (e) => e.side === c.me && e.circle !== 'V').length >= n,
  ),
  say('you [soul-charge] this turn', () => (c) => c.soulCharged > 0),
  say(
    'your vanguard was not attacked this turn',
    () => (c) => !c.past('attacked', (e) => e.targets.includes(c.vg)).length,
  ),
  say(
    'this unit <[stand]|was [stand]> by {bywhom} this turn',
    ({ bywhom }) =>
      (c, s) =>
        c.past('stood', (e) => e.uid === c.self && bywhom(e.by, c, s)).length > 0,
  ),
  say(
    'this unit was placed by riding from {one} this turn',
    ({ one }) =>
      (c, s) =>
        rodeFrom(c, c.self, one(c, s)),
  ),
  say(
    'this unit was chosen by the ability of <the |a |an >{card} <in|into> order zone this turn',
    ({ card }) =>
      (c, s) =>
        c.past('chosen', (e, then) => e.uid === c.self && then.isBy(card(c, s))).length > 0,
  ),

  // ── Placed, ridden, played, revealed ──
  say('this unit was placed{hows} this turn or placed{hows2} this turn', ({ hows, hows2 }) => (c) => {
    const e = c.arrival(c.self);
    return e !== null && (fits(e, c, hows) || fits(e, c, hows2));
  }),
  say(
    'your {unit} was not placed<| on (rc)>{hows} during this battle phase',
    ({ unit, hows }) =>
      (c, s) =>
        !c.past(
          'placed',
          (e, { phase }) =>
            phase === 'battle' &&
            unitsOf(unit.rank, unit.which, 'me')(c, s).includes(e.uid) &&
            fits(e, c, hows, phase),
        ).length,
  ),
  say(
    'you rode <a |an |>{card} this turn',
    ({ card }) =>
      (c, s) =>
        c.past('placed', (e, then) => e.side === c.me && wasRidden(e) && then.is(card(c, s))).length > 0,
  ),
  ...['first', 'second', 'third', 'fourth', 'fifth'].map((nth, i) =>
    say(
      `that is the ${nth} order you played this turn or more`,
      () => (c: Query) => c.past('orderPlayed', (e) => e.side === c.me).length > i,
    ),
  ),
  say(
    'you did not play <a |an |>{card} this turn',
    ({ card }) =>
      (c, s) =>
        !c.past('orderPlayed', (e, then) => e.side === c.me && then.is(card(c, s))).length,
  ),
  say(
    '<a |an |>{card} was revealed during your drive check this turn',
    ({ card }) =>
      (c, s) =>
        c.past('driveChecked', (e, then) => e.side === c.me && then.is(card(c, s))).length > 0,
  ),

  say(
    'you did not call a card with the same card name as this card to (gc) this turn',
    () => (c) => !c.past('guarded', (e, then) => e.side === c.me && wasNamesake(c, then)).length,
  ),
  say(
    'this card was played from {place}',
    ({ place }) =>
      (c) =>
        c.past('orderPlayed', (e) => e.uid === c.self && place.zones.includes(e.from)).length > 0,
  ),
  say(
    'your rear-guard was retired or put into soul during the main phase this turn',
    () => (c) =>
      c.past(
        'moved',
        (e, { phase }) =>
          e.side === c.me && fromRear(e) && phase === 'main' && ['drop', 'soul'].includes(e.to),
      ).length > 0,
  ),
  say(
    'you {spent} {n} <rear-guards|cards|units> for this cost',
    ({ spent, n }) =>
      (c, s) =>
        spent(c, s).length === n,
  ),

  // ── Just now ──
  say('you chose {n} or more cards with different card name', ({ n }) =>
    justNow(
      (c, s) =>
        c.distinct(
          s.taken.filter((uid) => s.from.get(uid) !== 'circle'),
          'name',
        ) >= n,
    ),
  ),
  say('it is on (vc)', () => (c) => c.vg === c.self),
  say('your vanguard is [stand]', () => (c) => c.is(c.vg, { stand: true })),
  say('it is not', () =>
    justNow((c, s) => s.it.some((uid) => !c.onField(uid) && c.card(uid).zone !== 'hand')),
  ),
  say('they <returned|retired|bound|put> <a card|it|a unit>', () =>
    justNow((c, s) => s.cardsOf(c, 'put').length > 0),
  ),
  say('they could not bind {n} cards', ({ n }) => justNow((c, s) => s.cardsOf(c, 'bind').length < n)),
  say('it was not retired', () => justNow((c, s) => s.it.some((uid) => c.onField(uid)))),
  say('an attack hit this battle', () => hasHit),
  say('<the|this> attack did not hit<| this battle>', () => (c) => !hasHit(c)),
  say('you looked at {n} or more cards', ({ n }) => justNow((_, s) => s.seen.length >= n)),
  say(
    'you {spent} {n} or more {card} into {place} for this cost',
    ({ spent, n, card }) =>
      (c, s) =>
        c.tally(spent(c, s).filter((uid) => c.is(uid, card(c, s)))) >= n,
  ),
  say('they did not retire a card', () => justNow((c, s) => !s.cardsOf(c, 'retire').length)),
  say('you [soul-charge] a total of {n} or more cards', ({ n }) =>
    justNow((c, s) => s.cardsOf(c, 'soulCharge').length >= n),
  ),
  say('you put {n} cards into {place}', ({ n, place }) =>
    justNow((c, s) => s.cardsOf(c, 'put', { to: place.zones }).length === n),
  ),
  say('you put a card from {place} into {place2}', ({ place, place2 }) =>
    justNow((c, s) => s.cardsOf(c, 'put', { from: place.zones, to: place2.zones }).length > 0),
  ),
  say('you put {n} {card} into {place}', ({ n, card, place }) =>
    justNow(
      (c, s) => s.cardsOf(c, 'put', { to: place.zones }).filter((uid) => c.is(uid, card(c, s))).length >= n,
    ),
  ),
  say('all of the chosen units have different card name', () =>
    justNow((c, s) => c.distinct(s.chosen, 'name') === s.chosen.length),
  ),
  say("{that} is less than or equal to your vanguard's grade", ({ that }) =>
    justNow((c, s) => that(c, s).some((uid) => c.grade(uid) <= c.vgGrade)),
  ),
  say('that boosted unit is [stand]', () => (c, s) => s.about.some((uid) => c.is(uid, { stand: true }))),

  // ── How things stand ──
  say(
    'the total number of <hydragrum> and {markername} markers on your (rc) is {n} or more',
    ({ markername, n }) =>
      (c) =>
        c.rears({ race: 'Hydragrum' }).length + c.marked(markername).length >= n,
  ),
  say(
    'your <front|back> row has {n} {unit}',
    ({ n, unit }, _, said) =>
      (c, s) =>
        c.units({ ...unit.which(c, s), row: /^your front/i.test(said) ? 'front' : 'back' }).length >= n,
  ),
  say('this unit is [rest]', () => (c) => c.is(c.self, { stand: false })),
  say(
    'your {unit} is attacked',
    ({ unit }) =>
      (c, s) =>
        unitsOf(unit.rank, unit.which, 'me')(c, s).some((uid) => c.battle?.targets.includes(uid)),
  ),
  say(
    'it is the battle this unit is attacking <a|an> {unit}',
    ({ unit }) =>
      (c, s) =>
        c.battle?.attacker === c.self &&
        unitsOf(unit.rank, unit.which, 'opp')(c, s).some((uid) => c.battle!.targets.includes(uid)),
  ),
  say(
    'your world is not {worlds}',
    ({ worlds }) =>
      (c) =>
        !worlds.includes(c.g.rules(c.me).world ?? ''),
  ),
  say(
    "the sum of your units' grades is {n} or greater",
    ({ n }) =>
      (c) =>
        c.units().reduce((sum, uid) => sum + c.grade(uid), 0) >= n,
  ),
  say(
    '{place} has a total of {n} or more {card}',
    ({ place, n, card }) =>
      (c, s) =>
        place.cards(c, s, card(c, s)).length >= n,
  ),
  say(
    'you have {n} or more {markername} markers',
    ({ n, markername }) =>
      (c) =>
        c.marked(markername).length >= n,
  ),
  say(
    'you have {names} on your (rc)',
    ({ names }) =>
      (c) =>
        c.rears({ name: names }).length > 0,
  ),
  say(
    'your vanguard has <the |>{keyword}<| ability>',
    ({ keyword }) =>
      (c) =>
        hasAbility(c.def(c.vg), keyword),
  ),
  say('you have {n} or {n2} or more {unit}', ({ n, n2, unit }) => (c, s) => {
    const have = unitsOf(unit.rank, unit.which, 'me')(c, s).length;
    return have === n || have >= n2;
  }),
  say(
    'you have other {unit}',
    ({ unit }) =>
      (c, s) =>
        unitsOf(unit.rank, unit.which, 'me')(c, s).some((uid) => uid !== c.self),
  ),
  say(
    'you do not have other {unit}',
    ({ unit }) =>
      (c, s) =>
        !unitsOf(unit.rank, unit.which, 'me')(c, s).some((uid) => uid !== c.self),
  ),
  say(
    'you do not have {names} on your (rc)',
    ({ names }) =>
      (c) =>
        !c.rears({ name: names }).length,
  ),
  say(
    'they have {n} or less rear-guards',
    ({ n }) =>
      (c) =>
        c.oppRears().length <= n,
  ),
  say(
    'it is the battle your other unit is attacked',
    () => (c) => !!c.battle?.targets.some((uid) => uid !== c.self),
  ),
  say('your vanguard has only one clan', () => (c) => c.g.clan(c.vg) !== undefined),
  say(
    "your vanguard's [power] is {digits} or <greater|more>",
    ({ digits }) =>
      (c) =>
        c.power(c.vg) >= digits,
  ),
  say(
    "the attacking unit's [power] is {digits} or <greater|more>",
    ({ digits }) =>
      (c) =>
        !!c.battle && c.power(c.battle.attacker) >= digits,
  ),
  say('it boosted <a |an |>{unit}', ({ unit }) => (c, s) => {
    const { event } = c as Ctx;
    const attacker = event?.type === 'boosted' ? event.attacker : (c.battle?.attacker ?? -1);
    return unitsOf(unit.rank, unit.which, 'me')(c, s).includes(attacker);
  }),
  say("your opponent's attacking unit is not boosted", () => (c) => !!c.battle && !c.battle.boosters.length),
  say(
    "{n} or less of your opponent's cards are imprisoned in your prison",
    ({ n }) =>
      (c) =>
        c.prisoners().length <= n,
  ),
  say(
    "your opponent's hand has {n} or more cards",
    ({ n }) =>
      (c) =>
        c.g.s.players[c.opp].hand.length >= n,
  ),
  say(
    '{place} has {n} {tag}',
    // How many Arms the vanguard holds is counted in a way of its own.
    ({ place, n, tag }) => (tag === 'arms' ? undefined : (c, s) => place.cards(c, s, { tag }).length >= n),
  ),
  // Those of the opponent count, as the cards say in brackets.
  say(
    'there are no other {unit}',
    ({ unit }) =>
      (c, s) =>
        !(['me', 'opp'] as const)
          .flatMap((whose) => unitsOf(unit.rank, unit.which, whose)(c, s))
          .some((uid) => uid !== c.self),
  ),
  say(
    'there are no {card} in {place}{tails}',
    ({ card, place, tails }) =>
      (c, s) =>
        !place.cards(c, s, card(c, s)).some((uid) => c.is(uid, tails(c, s))),
  ),
  say(
    "there are a total of {n} or more cards in your and your opponent's bind zones",
    ({ n }) =>
      (c) =>
        c.bind().length + c.oppBind().length >= n,
  ),
  say('this unit is on a (rc) with a marker', () => (c) => {
    const { circle } = c.card(c.self);
    return !!circle && !!c.g.s.players[c.me].markers[circle]?.length;
  }),
  say(
    'there <is|are> a total of {n} or more {card} in {place}',
    ({ n, card, place }) =>
      (c, s) =>
        place.cards(c, s, card(c, s)).length >= n,
  ),
  say(
    "order zone has {n} or more of any player's cards",
    ({ n }) =>
      (c) =>
        c.g.s.players[c.me].order.length >= n,
  ),
  say(
    '{place} has {n} or more of your {card}',
    ({ place, n, card }) =>
      (c, s) =>
        place.cards(c, s, card(c, s)).length >= n,
  ),
  say(
    '{place} has {name} and {name2}',
    ({ place, name, name2 }) =>
      (c, s) =>
        [name, name2].every((each) => place.cards(c, s, { name: each }).length > 0),
  ),
  say(
    'you have {n} or more units with {names} in their different card name',
    ({ n, names }) =>
      (c) =>
        c.distinct(c.units({ has: names }), 'name') >= n,
  ),
  say(
    'you have {n} or more units with different grades',
    ({ n }) =>
      (c) =>
        c.distinct(c.units(), 'grade') >= n,
  ),
  say('this unit is in the back row center (rc)', () => (c) => c.is(c.self, { at: 'BC' })),
  say(
    'this unit is <boosted by|being boosted by> {one}',
    ({ one }) =>
      (c, s) =>
        c.battle?.attacker === c.self && c.battle.boosters.some((uid) => c.is(uid, one(c, s))),
  ),
  say(
    'this unit is boosting {one}',
    ({ one }) =>
      (c, s) =>
        !!c.battle?.boosters.includes(c.self) && c.is(c.battle.attacker, one(c, s)),
  ),
]);
