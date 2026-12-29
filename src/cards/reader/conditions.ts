/** What has to be true: everything that can follow "if". */
import type { Ctx } from '#engine/ctx.ts';
import type { Query } from '#engine/query.ts';
import type { Cause, EventOf } from '#engine/state.ts';
import {
  byVanguard,
  counterCharged,
  isNewName,
  oppRevealedTrigger,
  playedOrder,
  rearStood,
  rearsDrove,
  sameName,
} from '../scripts/phrases.ts';
import { ANY, allOf, unitsOf } from './cards.ts';
import { define, say } from './phrases.ts';
import type { Cards, Counted, EventTest, Place, Scene, Test, Units, Which } from './slots.ts';

/** Marks a condition that asks what the same ability has just done. Without that it means nothing. */
export const followsUp = new WeakSet<Test>();
export const justNow = (test: Test): Test => {
  followsUp.add(test);
  return test;
};
const joined = (one: Test, two: Test, test: Test): Test =>
  followsUp.has(one) || followsUp.has(two) ? justNow(test) : test;

/** A condition on how many there are, which a later one may come back to: "if you have five or more". */
export const counting =
  (count: Counted, enough: (many: number) => boolean): Test =>
  (c, s) => {
    s.counted = count;
    return enough(count(c, s));
  };

/** How many units there are for an ability. One unit counts as two for those of units with "Mythiarq" in their name. */
const tallied = (c: Query, units: number[]): number =>
  c.is(c.self, { has: 'Mythiarq' }) ? c.tally(units) : units.length;

const past = <T extends 'retired' | 'orderPlayed' | 'stood' | 'soulCharged' | 'placed' | 'hit' | 'chosen'>(
  c: Query,
  type: T,
  test: (e: EventOf<T>) => boolean,
): boolean => c.past(type, test).length > 0;

/** What a player has done, and to which cards. */
const DEEDS: [string, Cards][] = [
  ['<choose|chose>', (_, s) => s.taken],
  ['<reveal|revealed>', (c, s) => s.cardsOf(c, 'reveal')],
  ['<call|called>', (c, s) => s.cardsOf(c, 'call')],
  ['<retire|retired>', (c, s) => s.cardsOf(c, 'retire')],
  ['<discard|discarded>', (c, s) => s.cardsOf(c, 'discard')],
  ['<ride|rode>', (c, s) => s.cardsOf(c, 'ride')],
  ['<bind|bound>', (c, s) => s.cardsOf(c, 'bind')],
  ['<[stand]|[stand]ed>', (c, s) => s.cardsOf(c, 'stand')],
  ['<put|returned>', (c, s) => s.cardsOf(c, 'put')],
  ['imprison', (c, s) => s.cardsOf(c, 'put', { to: ['order'] })],
];
const OBJECT =
  '<it|them|a card|a unit|one card|that card|a rear-guard|one or more cards|that unit|this unit|any cards|any rear-guards>';

/** How such units of yours were placed this turn, not counting the vanguard if the text says "on (RC)". */
export const placements = (
  c: Query,
  s: Scene,
  { rank, which }: Units,
  hows: EventTest[],
  said: string,
): EventOf<'placed'>[] => {
  const anywhere = rank === 'units' && !/ on \(rc\)/i.test(said);
  return c.past(
    'placed',
    (e, then) =>
      e.side === c.me &&
      (anywhere || (rank === 'vanguard') === (e.circle === 'V')) &&
      then.is(which(c, s)) &&
      hows.every((how) => how(e, c as Ctx, then.phase)),
  );
};
/** Whether an ability belongs to a card with the name of this one. */
const isNamesake = (c: Query, by: Cause | null): boolean =>
  by !== null && by.side === c.me && c.g.db.def(by.def).name === c.name(c.self);
define('statename', [
  ...['SweetLink', 'UnisonDress'].map((name) => say(`<${name}|[${name}]>`, () => name)),
  say('[malwyrm]', () => 'Malwyrm'),
  say('[mental pollution]', () => 'Mental Pollution'),
]);

/** What the World cards of the order zone make of your World. */
const WORLDS = ['Dark Night', 'Abyssal Dark Night', 'Stray Garden'];
/** Those of them that are in the row a condition speaks of. */
const inRow = (uids: number[], c: Query, said: string): number[] =>
  uids.filter((uid) => c.is(uid, { row: /^your front/i.test(said) ? 'front' : 'back' }));
define('worlds', [
  ...WORLDS.map((world) => say(world, () => [world])),
  ...WORLDS.map((world) => say(`${world} or {worlds}`, ({ worlds }) => [world, ...worlds])),
]);
define(
  'phase',
  (['ride', 'main', 'battle', 'end'] as const).map((phase) => say(phase, () => phase)),
);
define(
  'resource',
  (['counter', 'soul', 'energy'] as const).map((resource) => say(resource, () => resource)),
);

/** How many such cards there are in a place. */
const lying = (place: Place, card: Which, enough: (many: number) => boolean): Test =>
  counting((c, s, which = card) => place.cards(c, s, which(c, s)).length, enough);
define('test', [
  say('you have <a|an> {card} in {place}', ({ card, place }) => lying(place, card, (many) => many > 0)),
  say('you have {n} or more {card} <in|into> {place}', ({ n, card, place }) =>
    lying(place, card, (many) => many >= n),
  ),
  say(
    'your vanguard was placed{hows} this turn',
    ({ hows }, _, said) =>
      (c, s) =>
        placements(c, s, { rank: 'vanguard', which: ANY }, hows, said).length > 0,
  ),
  say("your rear-guard did not [stand] by a card's ability this turn", () => (c) => !rearStood(c)),
  say('your rear-guard did not [stand] this battle phase', () => (c) => !rearStood(c, 'battle')),
  say(
    "the number of your rear-guards is greater than your opponent's by {n} or more",
    ({ n }) =>
      (c) =>
        c.rears().length - c.oppRears().length >= n,
  ),
  say(
    "the number of your rear-guards is <greater|more> than your opponent's",
    () => (c) => c.rears().length > c.oppRears().length,
  ),
  say(
    'your vanguard attacked {n} or more times this turn',
    ({ n }) =>
      (c) =>
        c.attacksBy(c.vg) >= n,
  ),
  say(
    'this unit attacked {n} or more times this turn',
    ({ n }) =>
      (c) =>
        c.attacksBy(c.self) >= n,
  ),
  say('the sum of <the |>grades of {card} in {place} is {n} or greater', ({ card, place, n }) =>
    counting(
      (c, s) => place.cards(c, s, card(c, s)).reduce((sum, uid) => sum + c.grade(uid), 0),
      (sum) => sum >= n,
    ),
  ),
  say(
    '{place} does not have {one}, has {one2}',
    ({ place, one, one2 }) =>
      (c, s) =>
        !place.cards(c, s, one(c, s)).length && place.cards(c, s, one2(c, s)).length > 0,
  ),
  say(
    'a card was not put into order zone this turn',
    () => (c) => !c.past('moved', (e) => e.side === c.me && e.to === 'order').length,
  ),
  say(
    "your opponent's vanguard is grade {n} or greater and they have no rear-guards",
    ({ n }) =>
      (c) =>
        c.oppVgGrade >= n && !c.oppRears().length,
  ),
  say(
    'it is {worlds} instead of {worlds2}',
    ({ worlds }) =>
      (c) =>
        worlds.includes(c.g.rules(c.me).world ?? ''),
  ),
  say(
    'it is {worlds}',
    ({ worlds }) =>
      (c) =>
        worlds.includes(c.g.rules(c.me).world ?? ''),
  ),

  say(
    'your {unit} attacked this turn',
    ({ unit }) =>
      (c, s) =>
        c.past(
          'attacked',
          (e) => e.side === c.me && unitsOf(unit.rank, unit.which, 'me')(c, s).includes(e.uid),
        ).length > 0,
  ),
  say(
    'your {unit} was placed<| on (rc)>{hows} this turn',
    ({ unit, hows }, _, said) =>
      (c, s) =>
        placements(c, s, unit, hows, said).length > 0,
  ),
  say(
    'your {unit} was not placed<| on (rc)>{hows} this turn',
    ({ unit, hows }, _, said) =>
      (c, s) =>
        !placements(c, s, unit, hows, said).length,
  ),
  say('this unit was placed<| on (rc)>{hows} this turn', ({ hows }) => (c) => {
    const e = c.arrival(c.self);
    return e !== null && hows.every((how) => how(e, c as Ctx));
  }),
  say(
    "your unit did not [stand] by a card's ability this turn",
    () => (c) => !c.past('stood', (e) => e.side === c.me && e.by !== null).length,
  ),
  say(
    "your <unit|units|rear-guard> <[stand]|was [stand]> by a card's ability this turn",
    () => (c) => c.past('stood', (e) => e.side === c.me && e.by !== null).length > 0,
  ),
  ...(
    [
      ['put', 'put'],
      ['discarded', 'discard'],
      ['called', 'call'],
    ] as const
  ).map(([word, deed]) =>
    say(`<you|they> ${word} <a card |>from {place}`, ({ place }) =>
      justNow((c, s) => s.cardsOf(c, deed, { from: place.zones }).length > 0),
    ),
  ),
  say('<you|they> chose <a card |>from {place}', ({ place }) =>
    justNow((_, s) => s.taken.some((uid) => place.zones.some((zone) => zone === s.from.get(uid)))),
  ),
  say(
    'a {card} was {spent} for this cost',
    ({ card, spent }) =>
      (c, s) =>
        spent(c, s).some((uid) => c.is(uid, card(c, s))),
  ),
  say(
    'you did not put a card into hand by the ability of a card with the same card name as this <unit|card> this turn',
    () => (c) => !c.past('moved', (e) => e.side === c.me && e.to === 'hand' && isNamesake(c, e.by)).length,
  ),
  say('bind only has <even|odd> grades', (_, __, said) => (c) => {
    const odd = /odd/i.test(said) ? 1 : 0;
    if (c.g.rules(c.me).bothWings) return true;
    return c.bind().length > 0 && c.bind().every((uid) => c.grade(uid) % 2 === odd);
  }),
  say(
    'you do not have another rear-guard with the same card name as this unit',
    () => (c) => !c.rears({ other: true }).some((uid) => sameName(c, uid, c.self)),
  ),
  say(
    'this unit is in the {statename} state',
    ({ statename }) =>
      (c) =>
        c.inState(statename, c.self),
  ),
  say(
    'your vanguard is in the {statename} state',
    ({ statename }) =>
      (c) =>
        c.inState(statename, c.vg),
  ),
  say(
    'soul has another card with the same card name as this card',
    () => (c) => c.soul({ other: true }).some((uid) => sameName(c, uid, c.self)),
  ),

  say(
    'your world is {worlds}',
    ({ worlds }) =>
      (c) =>
        worlds.includes(c.g.rules(c.me).world ?? ''),
  ),
  say(
    'order zone only has world cards',
    () => (c) => c.orderZone().every((uid) => c.is(uid, { tag: 'world' })),
  ),

  // ── Your vanguard and your opponent's ──
  say(
    'your vanguard is <a |an |>{card}',
    ({ card }) =>
      (c, s) =>
        c.vgIs(card(c, s)),
  ),
  say('you have a vanguard with persona ride', () => (c) => c.vgIs({ persona: true })),
  say('have a vanguard with persona ride', () => (c) => c.vgIs({ persona: true })),
  say(
    "your opponent's vanguard is grade {n} or greater",
    ({ n }) =>
      (c) =>
        c.oppVgGrade >= n,
  ),
  say(
    "your opponent's vanguard is grade {n}",
    ({ n }) =>
      (c) =>
        c.oppVgGrade === n,
  ),
  say(
    "your vanguard's grade is less than your opponent's vanguard<'s grade|>",
    () => (c) => c.vgGrade < c.oppVgGrade,
  ),
  say(
    "your vanguard's grade is less than or equal to your opponent's vanguard<'s grade|>",
    () => (c) => c.vgGrade <= c.oppVgGrade,
  ),
  say(
    "your opponent's vanguard's grade is greater than your vanguard<'s grade|>",
    () => (c) => c.vgGrade < c.oppVgGrade,
  ),
  say('you have a vanguard with only one clan', () => (c) => c.g.clan(c.vg) !== undefined),
  say(
    'you are in {name}',
    ({ name }) =>
      (c) =>
        c.inState(name),
  ),
  say(
    '{name} is on your (vc)',
    ({ name }) =>
      (c) =>
        c.vgIs({ name }),
  ),
  say(
    "{n} or more of your opponent's cards are imprisoned in your prison",
    ({ n }) =>
      (c) =>
        c.prisoners().length >= n,
  ),
  say(
    'you have {n} or more {markername} markers on your (rc)',
    ({ n, markername }) =>
      (c) =>
        c.marked(markername).length >= n,
  ),
  say(
    'your (rc) has <a|an> {markername} marker',
    ({ markername }) =>
      (c) =>
        c.marked(markername).length > 0,
  ),
  say('all of your rear-guards have different card name from this <card|unit>', () => isNewName),
  say(
    "your and your opponent's vanguards are grade {n} or greater",
    ({ n }) =>
      (c) =>
        c.vgGrade >= n && c.oppVgGrade >= n,
  ),
  say('your opponent persona rode this turn', () => (c) => c.g.personaRides(c.opp) > 0),
  say('you have more rear-guards than your opponent', () => (c) => c.rears().length > c.oppRears().length),
  say(
    'your <back|front> row has no rear-guards',
    (_, __, said) => (c) => !c.rears({ row: /back/i.test(said) ? 'back' : 'front' }).length,
  ),
  say(
    'an attack hit your vanguard this turn',
    () => (c) => c.past('hit', (e) => e.side === c.opp && e.vanguard).length > 0,
  ),
  say(
    'your <front|back> row has {n} or more {unit}',
    ({ n, unit }, _, said) =>
      (c, s) =>
        inRow(allOf(unit)(c, s), c, said).length >= n,
  ),
  say(
    'your <front|back> row has no other rear-guards',
    (_, __, said) => (c) => !inRow(c.rears({ other: true }), c, said).length,
  ),
  say(
    'you have {n} or more open (rc)',
    ({ n }) =>
      (c) =>
        c.open().length >= n,
  ),
  say(
    "this unit's [power] is {n} or greater",
    ({ n }) =>
      (c) =>
        c.power(c.self) >= n,
  ),
  say('this unit was boosted', () => (c) => {
    const e = (c as Ctx).event;
    return e?.type === 'battleEnded' || e?.type === 'attacked'
      ? e.boosters.length > 0
      : !!c.battle?.boosters.length;
  }),
  say('you used a [divine skill] <this|during this> fight', () => (c) => c.fight('divine') > 0),
  say('you did not use a [divine skill] during this fight', () => (c) => !c.fight('divine')),
  say(
    "your opponent's drive check revealed a trigger <card|unit> this turn",
    () => (c) => c.past('driveChecked', (e) => e.side === c.opp && e.trigger !== null).length > 0,
  ),
  say(
    'your drive check revealed a trigger <card|unit> this turn',
    () => (c) => c.past('driveChecked', (e) => e.side === c.me && e.trigger !== null).length > 0,
  ),
  say("damage zone has more cards than your opponent's", () => (c) => c.damageCount > c.oppDamageCount),
  say('you {spent} a card from {place} for this cost', ({ spent, place }) => (c, s) => {
    const cameFrom = (uid: number) => c.past('moved', (e) => e.uid === uid).at(-1)?.from;
    return spent(c, s).some((uid) => place.zones.some((zone) => zone === cameFrom(uid)));
  }),
  say('you chose {n} cards', ({ n }) => justNow((_, s) => s.chosen.length >= n)),
  say('you called this card', () => justNow((c, s) => s.cardsOf(c, 'call').includes(c.self))),
  say('it is not the battle phase', () => (c) => c.phase !== 'battle'),
  say(
    'it is the {phase} phase',
    ({ phase }) =>
      (c) =>
        c.phase === phase,
  ),
  say(
    'it is your {phase} phase',
    ({ phase }) =>
      (c) =>
        c.myTurn && c.phase === phase,
  ),
  say(
    'you played {n} or more orders this turn',
    ({ n }) =>
      (c) =>
        c.past('orderPlayed', (e) => e.side === c.me).length >= n,
  ),
  say("your opponent's vanguard was placed by a card's ability this turn", () => (c) => {
    const arrival = c.arrival(c.oppVg);
    return arrival !== null && arrival.by !== null;
  }),
  say("your vanguard's attack hit this turn", () => (c) => c.past('hit', (e) => e.uid === c.vg).length > 0),
  say(
    'no drive checks were performed for the battles your <rear-guard|rear-guards> attacked this turn',
    () => (c) => !rearsDrove(c),
  ),
  say(
    'you have <a|an> {unit} and <a|an> {unit2}',
    ({ unit, unit2 }) =>
      (c, s) =>
        [unit, unit2].every(({ rank, which }) => unitsOf(rank, which, 'me')(c, s).length > 0),
  ),
  say(
    'you did not put a persona shield ticket into hand this turn',
    () => (c) =>
      !c.past(
        'moved',
        (e, { card }) => e.side === c.me && e.to === 'hand' && card?.id === 'TOKEN/persona-shield',
      ).length,
  ),
  say(
    "you [{resource}-blast {digits}] or more<| cards> at the same time for the cost of your <card|vanguard>'s ability this turn",
    ({ resource, digits }, _, said) =>
      (c) =>
        c.past(
          'paid',
          (e) =>
            e.side === c.me &&
            e.what === resource &&
            e.amount >= digits &&
            (!/vanguard's ability this turn$/i.test(said) || byVanguard(e, c)),
        ).length > 0,
  ),
  // ── The battle ──
  say(
    "the attacking unit's [critical] is {n} or greater",
    ({ n }) =>
      (c) =>
        c.battle !== null && c.critical(c.battle.attacker) >= n,
  ),
  say(
    'its [critical] is increased by a non-trigger effect ability or its original [critical] is {n} or greater',
    ({ n }) =>
      (c) =>
        c.battle !== null && c.criticalWithoutTriggers(c.battle.attacker) >= n,
  ),
  say(
    "your opponent's drive check or damage check revealed a trigger unit this turn",
    () => oppRevealedTrigger,
  ),
  // ── Units ──
  say(
    'you have <a|an> {unit}',
    ({ unit }) =>
      (c, s) =>
        allOf(unit)(c, s).length > 0,
  ),
  say(
    'you have another {unit}',
    ({ unit }) =>
      (c, s) =>
        allOf(unit)(c, s).some((uid) => uid !== c.self),
  ),
  say(
    'you do not have <a|an|any> {unit}',
    ({ unit }) =>
      (c, s) =>
        !allOf(unit)(c, s).length,
  ),
  say(
    'you have no {unit}',
    ({ unit }) =>
      (c, s) =>
        !allOf(unit)(c, s).length,
  ),
  ...(
    [
      [
        'you have',
        (unit): Counted =>
          (c, s) =>
            tallied(c, allOf(unit)(c, s)),
      ],
      [
        'your opponent has',
        ({ rank, which }): Counted =>
          (c, s) =>
            unitsOf(rank, which, 'opp')(c, s).length,
      ],
    ] satisfies [string, (unit: Units) => Counted][]
  ).flatMap(([who, count]) => [
    say(`${who} {n} or more {unit}` as '{n}{unit}', ({ n, unit }) =>
      counting(count(unit), (many) => many >= n),
    ),
    say(`${who} {n} or less {unit}` as '{n}{unit}', ({ n, unit }) =>
      counting(count(unit), (many) => many <= n),
    ),
  ]),
  say(
    'your opponent has no {unit}',
    ({ unit }) =>
      (c, s) =>
        !unitsOf(unit.rank, unit.which, 'opp')(c, s).length,
  ),
  say('this unit is <in the|on the> back row', () => (c) => c.is(c.self, { row: 'back' })),
  say(
    'this unit is on a (rc) with <a|an> {markername} marker',
    ({ markername }) =>
      (c) =>
        c.is(c.self, { marked: markername }),
  ),
  // ── Zones ──
  say('{place} has {n} or more {card}', ({ place, n, card }) => lying(place, card, (many) => many >= n)),
  // What the condition before has counted: "if your bind zone has …. If it has three or more …"
  ...[
    'you have {n} or more',
    'it has <a total of |>{n} or more',
    'it is {n} or greater',
    '{n} or more <were|was> <retired|placed>',
  ].map((words) => say(words as '{n}', ({ n }) => justNow((c, s) => s.counted(c, s) >= n))),
  say(
    '<it has|there are|they have a total of> {n} or more {card}<| with different card name>',
    ({ n, card }) => justNow((c, s) => s.counted(c, s, card) >= n),
  ),
  say('{place} has {n} or less {card}', ({ place, n, card }) => lying(place, card, (many) => many <= n)),
  say('{place} has <a|an> {card}', ({ place, card }) => lying(place, card, (many) => many > 0)),
  say('{place} has {name}', ({ place, name }) =>
    lying(
      place,
      () => ({ name }),
      (many) => many > 0,
    ),
  ),
  say('{place} has no {card}', ({ place, card }) => lying(place, card, (many) => many === 0)),
  say(
    '{place} does not have <a|an|any> {card}',
    ({ place, card }) =>
      (c, s) =>
        !place.cards(c, s, card(c, s)).length,
  ),
  ...(['name', 'grade'] as const).map((by) =>
    say(
      `{place} has {n} or more {card} with different ${by === 'name' ? '<card name|card names>' : 'grades'}` as '{place}{n}{card}',
      ({ place, n, card }) =>
        counting(
          (c, s, which = card) => c.distinct(place.cards(c, s, which(c, s)), by),
          (many) => many >= n,
        ),
    ),
  ),
  say("your opponent's front row has no rear-guards", () => (c) => !c.oppRears({ row: 'front' }).length),
  say(
    "your opponent's damage zone has {n} or more cards",
    ({ n }) =>
      (c) =>
        c.oppDamageCount >= n,
  ),
  say(
    "your opponent's damage zone has {n} or less cards",
    ({ n }) =>
      (c) =>
        c.oppDamageCount <= n,
  ),
  // ── What has happened this turn ──
  say('you went second', () => (c) => c.wentSecond),
  say('it is your turn', () => (c) => c.myTurn),
  say("it is your opponent's turn", () => (c) => !c.myTurn),
  say(
    '<you persona rode this turn|you persona rode|you activated persona ride this turn>',
    () => (c) => c.personaRode,
  ),
  say('you did not ride this turn', () => (c) => !c.rodeThisTurn),
  say('you played <a|an> {order} this turn', ({ order }) => (c, s) => {
    const { order: kind } = order(c, s);
    return playedOrder(c, (card) => typeof kind !== 'string' || card.order === kind);
  }),
  say('you did not play <any orders|an order> this turn', () => (c) => !playedOrder(c)),
  say('you did not [counter-charge] this turn', () => (c) => !counterCharged(c)),
  say('you did not [soul-charge] this turn', () => (c) => c.soulCharged === 0),
  say("your opponent's rear-guard was retired this turn", () =>
    counting(
      (c) => c.retiredThisTurn(c.opp),
      (many) => many > 0,
    ),
  ),
  say('your <other |>rear-guard was retired this turn', () => (c) => c.retiredThisTurn() > 0),
  say(
    'this unit was chosen by the ability of your {unit} this turn',
    ({ unit }) =>
      (c, s) =>
        c.pastOf(c.self, 'chosen', (e, then) => e.by.side === c.me && then.isBy(unit.which(c, s))).length > 0,
  ),
  ...['first', 'second', 'third', 'fourth', 'fifth', 'sixth'].flatMap((nth, i) => [
    say(`it is the ${nth} battle of <this|the> turn or more`, (): Test => (c) => c.battleNumber >= i + 1),
    say(`it is the ${nth} battle of <this|the> turn`, (): Test => (c) => c.battleNumber === i + 1),
  ]),
  say(
    "your opponent's attacking unit has attacked {n} or more times this turn",
    ({ n }) =>
      (c) =>
        c.battle !== null && c.attacksBy(c.battle.attacker) >= n,
  ),
  // ── What this ability has just done ──
  say('<you do|you did>', () => justNow((_, s) => s.accepted)),
  say('you <searched|searched your deck|searched the deck>', () => justNow((_, s) => s.searched)),
  ...DEEDS.flatMap(([words, done]) => [
    say(`you ${words} {n} or less cards` as '{n}', ({ n }) => justNow((c, s) => done(c, s).length <= n)),
    say(`you did not ${words} <a |an |>{card}` as '{card}', ({ card }) =>
      justNow((c, s) => !anyIs(c, done(c, s), card, s)),
    ),
    say(`you ${words} {n} <cards|units>` as '{n}', ({ n }) => justNow((c, s) => done(c, s).length === n)),
    say(`you ${words} ${OBJECT}`, () => justNow((c, s) => done(c, s).length > 0)),
    say(`you ${words}`, () => justNow((c, s) => done(c, s).length > 0)),
    say(`you did not ${words}`, () => justNow((c, s) => !done(c, s).length)),
    say(`you <did not|do not> ${words} ${OBJECT}`, () => justNow((c, s) => !done(c, s).length)),
    say(`you ${words} {n} <cards|units> or more`, ({ n }) => justNow((c, s) => done(c, s).length >= n)),
    say(`you ${words} {n} or more <cards|units|rear-guards>`, ({ n }) =>
      justNow((c, s) => done(c, s).length >= n),
    ),
    say(`you ${words} <a |an |>{card}`, ({ card }) => justNow((c, s) => anyIs(c, done(c, s), card, s))),
  ]),
  say('you chose {n} or more <rear-guards|units|cards>{tail}', ({ n, tail }) =>
    justNow((c, s) => s.chosen.filter((uid) => c.is(uid, tail(c, s))).length >= n),
  ),
  say('you put {n} or more cards from {place}', ({ n, place }) =>
    justNow((c, s) => s.cardsOf(c, 'put', { from: place.zones }).length >= n),
  ),
  say(
    'your {card} was not bound this turn',
    ({ card }) =>
      (c, s) =>
        !c.past('moved', (e, then) => e.side === c.me && e.to === 'bind' && then.is(card(c, s))).length,
  ),
  say(
    "the attacking unit's [critical] is 2 or greater and its [critical] was increased by abilities other than trigger effects or its original [critical] is 2 or greater",
    () => (c) =>
      c.battle !== null &&
      c.critical(c.battle.attacker) >= 2 &&
      c.criticalWithoutTriggers(c.battle.attacker) >= 2,
  ),
  say('you put <it|them|this unit|this card|a card> into {place}', ({ place }) =>
    justNow((c, s) => s.cardsOf(c, 'put', { to: place.zones }).length > 0),
  ),
  say('you did not put <it|a card> into {place}', ({ place }) =>
    justNow((c, s) => !s.cardsOf(c, 'put', { to: place.zones }).length),
  ),
  say('you put it on the bottom of the deck', () =>
    justNow((c, s) => s.cardsOf(c, 'put', { to: ['deck'] }).length > 0),
  ),
  say(
    "this unit's [critical] is {n} or greater",
    ({ n }) =>
      (c) =>
        c.critical(c.self) >= n,
  ),
  say(
    'your <rear-guard|rear-guards> did not [stand] by the ability of your card with the same card name as this unit this turn',
    () => (c) => !c.past('stood', (e) => e.side === c.me && isNamesake(c, e.by)).length,
  ),
  say('<it is |>other than during the battle phase', () => (c) => c.phase !== 'battle'),
  say(
    '{n} or more of your cards were put into {place} during the end phase this turn',
    ({ n, place }) =>
      (c) =>
        c.past('moved', (e, { phase }) => e.side === c.me && place.zones.includes(e.to) && phase === 'end')
          .length >= n,
  ),
  say('this unit was placed{hows}', ({ hows }) => (c) => {
    const { event } = c as Ctx;
    return event?.type === 'placed' && event.uid === c.self && hows.every((how) => how(event, c as Ctx));
  }),
  say('this unit was placed on (vc)', () => (c) => {
    const { event } = c as Ctx;
    return event?.type === 'placed' && event.uid === c.self && event.circle === 'V';
  }),
  say(
    'you played <a |an |>{name} this turn',
    ({ name }) =>
      (c) =>
        past(c, 'orderPlayed', (e) => e.side === c.me && c.is(e.uid, { name })),
  ),
  say(
    "your opponent's attacking unit is a rear-guard",
    () => (c) => !!c.battle && c.battle.attacker !== c.oppVg,
  ),
  say(
    'you played {name} and {name2} this turn',
    ({ name, name2 }) =>
      (c) =>
        [name, name2].every((one) =>
          past(c, 'orderPlayed', (e) => e.side === c.me && c.is(e.uid, { name: one })),
        ),
  ),
  say('it got {stat} +{digits} by this effect', () => justNow((_, s) => s.amended.size > 0)),
  say('you drew<| a card| cards>', () => justNow((c, s) => s.cardsOf(c, 'draw').length > 0)),
  say('{that} <is|was> <a |an |>{card}', ({ that, card }) =>
    justNow((c, s) => anyIs(c, that(c, s), card, s)),
  ),
]);
define('tests', [
  say('{test}', ({ test }) => test),
  // "If A, B, and C"
  say('{test}, {test2}, and {tests}', ({ test, test2, tests }) =>
    joined(
      joined(test, test2, (c, s) => test(c, s) && test2(c, s)),
      tests,
      (c, s) => test(c, s) && test2(c, s) && tests(c, s),
    ),
  ),
  say('{test} and {tests}', ({ test, tests }) => joined(test, tests, (c, s) => test(c, s) && tests(c, s))),
  say('{test}, {tests}', ({ test, tests }) => joined(test, tests, (c, s) => test(c, s) && tests(c, s))),
  say('{test}, and <if |>{tests}', ({ test, tests }) =>
    joined(test, tests, (c, s) => test(c, s) && tests(c, s)),
  ),
  say('{test}<, or | or ><if |>{tests}', ({ test, tests }) =>
    joined(test, tests, (c, s) => test(c, s) || tests(c, s)),
  ),
]);

function anyIs(c: Query, cards: number[], card: Which, s: Scene): boolean {
  const filter = card === ANY ? {} : card(c, s);
  return cards.some((uid) => c.is(uid, filter));
}
