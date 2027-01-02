/** When an [AUTO] ability happens. */
import type { Ctx } from '#engine/ctx.ts';
import type { Query } from '#engine/query.ts';
import type { Battle, Cause, EventOf, EventType, GameEvent } from '#engine/state.ts';
import { isFront, type Phase, type Zone } from '#engine/types.ts';
import { byVanguard, fromRear } from '../scripts/phrases.ts';
import { unitsOf } from './cards.ts';
import { define, say } from './phrases.ts';
import { type EventTest, isFrom, Scene, type Time, type Units, type Which } from './slots.ts';

const none = new Scene();
/** A timing about one kind of event, with what has to be true of it. */
export function on<T extends EventType>(
  type: T,
  self: boolean,
  where: Time['where'],
  ...tests: ((e: EventOf<T>, c: Ctx) => boolean)[]
): Time {
  return { on: [type], self, where, tests: tests as EventTest[] };
}
const test = <T extends EventType>(check: (e: EventOf<T>, c: Ctx) => boolean): EventTest =>
  check as EventTest;

/** Whether a card is a unit of that side and of that kind. Vanguards are known by being one. */
export const isOne = (c: Query, uid: number, { rank, which }: Units, whose: 'me' | 'opp'): boolean =>
  unitsOf(rank, which, whose)(c, none).includes(uid);
/** Whether a card that is attacked was such a unit. It may have been retired since. */
export const wasTarget = (c: Query, uid: number, { rank, which }: Units): boolean =>
  (rank === 'units' || (rank === 'vanguard') === (uid === c.oppVg)) && c.is(uid, which(c, none));
/** Whether a unit that attacked this turn was such a unit. It may have left since. */
const wasAttacker = (c: Query, uid: number, { rank, which }: Units, side = c.me): boolean =>
  c.past(
    'attacked',
    (e, then) =>
      e.uid === uid &&
      e.side === side &&
      (rank === 'units' || (rank === 'vanguard') === (e.circle === 'V')) &&
      then.is(which(c, none)),
  ).length > 0;
/** Whether a unit was ridden, by the player or by an ability. */
export const wasRidden = (e: EventOf<'placed'>): boolean => ['ride', 'superiorRide'].includes(e.how);
/** Whether a unit was such a one. It may have left its circle already, as when it was retired. */
export const wasOne = (c: Query, uid: number, which: Which): boolean => c.is(uid, which(c, none));
/** Whether a rear-guard of the opponent was retired from the row that the text names. */
export const leftRow = (e: EventOf<'retired'>, c: Query, said: string): boolean =>
  e.side === c.opp && e.circle !== null && isFront(e.circle) === / front row /i.test(said);

/** The unit an event is about, where the text does not speak of this card. The phases of a turn are about none. */
export const spokenOf = (e: GameEvent): number[] => {
  const uid = e.type === 'boosted' ? e.attacker : e.type === 'rodeUpon' ? e.by : e.uid;
  return uid ? [uid] : [];
};

const attackedIn = (e: GameEvent): number[] =>
  e.type === 'attacked' || e.type === 'guardStep' ? e.targets : [];

const byAbility = ({ by, how }: EventOf<'placed'>): boolean => by !== null && how !== 'ride';
const isCall = ({ how }: EventOf<'placed'>): boolean => !['ride', 'superiorRide', 'stride'].includes(how);
/** Whether a unit came with the first call that its player has made this turn, alone or along with others. */
const isFirstCall = (e: EventOf<'placed'>, c: Query): boolean => {
  const { uid, together = [uid] } = e;
  const isEarlier = (other: number, life: number): boolean =>
    !together.includes(other) || c.card(other).life !== life;
  return (
    isCall(e) &&
    !c.past('placed', (call, { life }) => call.side === c.me && isCall(call) && isEarlier(call.uid, life))
      .length &&
    !c.past('guarded', (call) => call.side === c.me && call.circle === null).length
  );
};

const PHASES: Phase[] = ['stand', 'draw', 'ride', 'main', 'battle', 'end'];
const ZONES: [string, Zone][] = [
  ['hand', 'hand'],
  ['<the deck|deck>', 'deck'],
  ['soul', 'soul'],
  ['drop', 'drop'],
  ['bind', 'bind'],
  ['damage zone', 'damage'],
  ['order zone', 'order'],
];

// What can follow "is placed on (RC)" and the like
define('how', [
  say(' other than from drop', () => (e) => 'from' in e && e.from !== 'drop'),
  say(
    ' while boosted by {one}',
    ({ one }) =>
      (e, c) =>
        'boosters' in e && e.boosters.some((uid) => wasOne(c, uid, one)),
  ),
  say(' on <another|a|an open> (rc) in the same column as this unit', (_, __, said) => {
    const another = said.startsWith(' on another');
    return (e, c) =>
      'circle' in e &&
      e.circle !== 'V' &&
      c.sameColumn(c.self).includes(e.uid) &&
      !(another && e.circle === c.g.lastCircle(c.self));
  }),
  say(
    ' during the <main|ride|battle> phase',
    (_, __, said) =>
      (_e, c, now = c.phase) =>
        said.includes(now),
  ),

  ...ZONES.map(([words, zone]) =>
    say(` from ${words}`, () => (e: GameEvent) => 'from' in e && e.from === zone),
  ),
  say(
    ' from <the deck or hand|hand or the deck|deck or hand|hand or deck>',
    () => (e) => 'from' in e && ['hand', 'deck'].includes(e.from),
  ),
  say(
    ' from <the deck or drop|drop or the deck|deck or drop|drop or deck>',
    () => (e) => 'from' in e && ['drop', 'deck'].includes(e.from),
  ),
  say(' from (rc)', () => (e) => 'circle' in e && e.circle !== null && e.circle !== 'V'),
  ...PHASES.flatMap((phase) => [
    say(
      ` during your ${phase} phase`,
      () =>
        (_: GameEvent, c: Ctx, now = c.phase) =>
          c.myTurn && now === phase,
    ),
    say(
      ` other than during the ${phase} phase`,
      () =>
        (_: GameEvent, c: Ctx, now = c.phase) =>
          now !== phase,
    ),
  ]),
  say(' during your turn', () => (_, c) => c.myTurn),
  say(" during your opponent's turn", () => (_, c) => !c.myTurn),
  say(" by <a card's ability|a card's effect|the ability of any player's card>", () =>
    test<'placed'>(byAbility),
  ),
  say(" by your card's <ability|effect>", () =>
    test<'placed'>((e, c) => byAbility(e) && e.by?.side === c.me),
  ),
  say(
    " by your opponent's card<'s ability|'s effect|s' effects|s' abilities| effects| effect|'s effects>",
    () => test<'retired'>((e, c) => e.by !== null && e.by.side === c.opp),
  ),
  say(" by <the ability of your|your> vanguard<'s ability|>", () =>
    test<'retired'>((e, c) => byVanguard(e, c)),
  ),
  say(" by your {unit}'s ability", ({ unit }) =>
    test<'retired'>((e, c) =>
      unit.rank === 'vanguard'
        ? byVanguard(e, c, unit.which(c, none))
        : e.by !== null && e.by.side === c.me && c.is(e.by.uid, unit.which(c, none)),
    ),
  ),
  say(' other than from hand', () => (e) => 'from' in e && e.from !== 'hand'),
  say(' for the first call this turn', () => test<'placed'>(isFirstCall)),
  say(
    ' during <the|your> ride phase or main phase',
    () =>
      (_, c, now = c.phase) =>
        c.myTurn && ['ride', 'main'].includes(now),
  ),
  say(
    ' during their main phase',
    () =>
      (_, c, now = c.phase) =>
        !c.myTurn && now === 'main',
  ),
  say(' from the back row', () => (e, c) => c.is(e.uid, { row: 'back' })),
  say(' by the ability of your {unit}', ({ unit }) =>
    test<'retired'>((e, c) =>
      unit.rank === 'vanguard'
        ? byVanguard(e, c, unit.which(c, none))
        : e.by !== null && e.by.side === c.me && c.is(e.by.uid, unit.which(c, none)),
    ),
  ),
  say(" other than by a unit card's ability", () =>
    test<'placed'>((e, c) => e.by === null || c.g.db.def(e.by.def).kind !== 'unit'),
  ),
  say(' in the same column as this unit', () => (e, c) => c.sameColumn(c.self).includes(e.uid)),
  say(' while being boosted', () => test<'battleEnded'>((e) => e.boosters.length > 0)),
  say(
    ' while being boosted by {one}',
    ({ one }) =>
      (e, c) =>
        'boosters' in e && e.boosters.some((uid) => wasOne(c, uid, one)),
  ),
  say(
    ' in the front row of the same column as this unit',
    () => (e, c) => c.sameColumn(c.self).includes(e.uid) && c.is(e.uid, { row: 'front' }),
  ),
  say(' while boosted', () => test<'attacked'>((e) => e.boosters.length > 0)),
  say(' while not boosted', () => test<'attacked'>((e) => e.boosters.length === 0)),
  say(' while riding from ride deck', () => test<'discarded'>((e) => e.forRide)),
]);
/** Whether it was one of the abilities printed on a card, and of which kind. */
export const printedOn = (c: Query, by: Cause | null, kind: string): boolean =>
  by !== null &&
  c.def(by.uid).id === by.def &&
  c.g.db.script(by.def).abilities.some((ability) => ability.key === by.key && ability.kind === kind);
define('how', [
  ...(['act', 'auto'] as const).map((kind) =>
    say(` by the <original |>[${kind}] ability of your {unit}` as ' {unit}', ({ unit }) =>
      test<'moved'>(
        (e, c) =>
          printedOn(c, e.by, kind) &&
          (unit.rank === 'vanguard'
            ? byVanguard(e, c, unit.which(c, none))
            : e.by!.side === c.me && c.is(e.by!.uid, unit.which(c, none))),
      ),
    ),
  ),
]);
define('how', [
  say(" by <a|the> {card}'s ability", ({ card }) =>
    test<'placed'>((e, c) => e.by !== null && c.is(e.by.uid, card(c, none))),
  ),
  say(" by your {card}'s ability", ({ card }) =>
    test<'placed'>((e, c) => e.by !== null && e.by.side === c.me && c.is(e.by.uid, card(c, none))),
  ),
  say(' by the <ability|effects> of {one}', ({ one }) =>
    test<'placed'>((e, c) => e.by !== null && e.by.side === c.me && c.is(e.by.uid, one(c, none))),
  ),
]);
define('hows', [say('', () => []), say('{how}{hows}', ({ how, hows }) => [how, ...hows])]);

export const more = (time: Time, tests: EventTest[]): Time => ({ ...time, tests: [...time.tests, ...tests] });

/** Some set orders can also be played from the drop zone. */
export const playedFromHand = (which: Which): Time =>
  on(
    'moved',
    false,
    null,
    (e, c) => e.side === c.me && e.from === 'play' && e.to === 'order' && wasOne(c, e.uid, which),
    (e, c) => c.past('orderPlayed', ({ uid }) => uid === e.uid).at(-1)?.from === 'hand',
  );

define('happening', [
  say('returned into hand{hows}', ({ hows }) =>
    more(
      on('moved', true, 'anywhere', (e) => e.to === 'hand'),
      hows,
    ),
  ),
  say('returned from (rc) into hand{hows}', ({ hows }) =>
    more(
      on('moved', true, 'anywhere', (e) => fromRear(e) && e.to === 'hand'),
      hows,
    ),
  ),
  say('put into <the |>trigger zone{hows}', ({ hows }) =>
    more(
      on('moved', true, 'anywhere', (e) => e.to === 'trigger'),
      hows,
    ),
  ),
  say('bound{hows}', ({ hows }) =>
    more(
      on('moved', true, 'anywhere', (e) => e.to === 'bind'),
      hows,
    ),
  ),
  say('chosen{hows}', ({ hows }) => more(on('chosen', true, null), hows)),
  say('a {gaugename} gauge and is discarded{hows}', ({ gaugename, hows }) =>
    more(
      on('moved', true, 'anywhere', (e) => e.from === 'gauge' && e.gauge === gaugename && e.to === 'drop'),
      hows,
    ),
  ),
  say('placed{hows}', ({ hows }) => more(on('placed', true, 'VC/RC'), hows)),
  say('placed on (rc){hows}', ({ hows }) => more(on('placed', true, 'RC'), hows)),
  say('placed on <a |the |>{circle} (rc){hows}', ({ circle, hows }) =>
    more(
      on('placed', true, 'RC', (e) => e.circle === circle),
      hows,
    ),
  ),
  say('put on (gc){hows}', ({ hows }) => more(on('guarded', true, 'GC'), hows)),
  say('discarded from hand{hows}', ({ hows }) => more(on('discarded', true, 'anywhere'), hows)),
  say('retired from (gc)', () => on('retired', true, 'anywhere', (e) => e.circle === null)),
  say('retired<| from (rc)>{hows}', ({ hows }) =>
    more(
      on('retired', true, 'anywhere', (e) => e.circle !== null),
      hows,
    ),
  ),
  say('put into {place}{hows}', ({ place, hows }) =>
    more(
      on('moved', true, 'anywhere', (e) => place.zones.includes(e.to)),
      hows,
    ),
  ),
  say('discarded from the deck{hows}', ({ hows }) =>
    more(
      on('moved', true, 'anywhere', (e) => e.from === 'deck' && e.to === 'drop'),
      hows,
    ),
  ),
]);
/** Whether a drive check of this battle showed such a card. */
const revealedIn = (c: Query, fits: (card: Battle['revealed'][number]) => boolean): boolean =>
  c.battle?.revealed.some(fits) ?? false;
/** Any of several things that happen, each of them where it can happen. */
export const eitherOf = (...times: Time[]): Time => {
  const any = times.flatMap((time) => time.any ?? [time]);
  const on = [...new Set(any.flatMap((time) => time.on))];
  return { on, self: any.every((time) => time.self), where: 'anywhere', tests: [], any };
};

define('event', [
  // The grade is the one the card had in the trigger zone.
  say('at the end of the battle your drive check revealed a grade {n} or greater card', ({ n }) =>
    on('battleEnded', false, null, (e, c) => e.side === c.me && revealedIn(c, ({ grade }) => grade >= n)),
  ),
  say('at the end of the battle your drive check revealed a trigger <card|unit>', () =>
    on(
      'battleEnded',
      false,
      null,
      (e, c) => e.side === c.me && revealedIn(c, ({ trigger }) => trigger !== null),
    ),
  ),

  say('when <your |>{one} is placed on (vc){hows}', ({ one, hows }) =>
    more(
      on('placed', false, null, (e, c) => e.side === c.me && e.circle === 'V' && wasOne(c, e.uid, one)),
      hows,
    ),
  ),
  say("when your card is put into soul by your card's ability", () =>
    on('moved', false, null, (e, c) => e.side === c.me && e.to === 'soul' && e.by?.side === c.me),
  ),
  say('when {one} with this card in its buddy soul attacks', ({ one }) =>
    on('attacked', false, 'gauge', (e, c) => c.buddySoul(e.uid).includes(c.self) && wasOne(c, e.uid, one)),
  ),
  say('when {one} attacks', ({ one }) =>
    on('attacked', false, null, (e, c) => e.side === c.me && wasOne(c, e.uid, one)),
  ),
  say('when your other unit is placed on the (rc) this unit is on{hows}', ({ hows }) =>
    more(
      on('placed', false, 'RC', (e, c) => e.previous === c.self),
      hows,
    ),
  ),
  say('when <a|your> {card} is put into order zone{hows}', ({ card, hows }) =>
    more(
      on('moved', false, null, (e, c) => e.side === c.me && e.to === 'order' && wasOne(c, e.uid, card)),
      hows,
    ),
  ),
  say('when <a|the> set order you played from hand is put into order zone', () =>
    playedFromHand(() => ({ order: 'set' })),
  ),
  say('when your other rear-guard is put on the bottom of the deck{hows}', ({ hows }) =>
    more(
      on('moved', false, null, (e, c) => e.side === c.me && e.uid !== c.self && fromRear(e) && !!e.bottom),
      hows,
    ),
  ),
  say(
    'when you [{resource}-blast {digits}] or more<| cards> at the same time for the cost of the ability of your {unit}',
    ({ resource, digits, unit }) =>
      on(
        'paid',
        false,
        null,
        (e, c) =>
          e.side === c.me &&
          e.what === resource &&
          e.amount >= digits &&
          byVanguard(e, c, unit.which(c, none)),
      ),
  ),

  say(
    "when your opponent's rear-guard is retired{hows}, or your opponent discards a card from hand{hows2}",
    (g) => ({
      on: ['retired', 'discarded'],
      self: false,
      where: null,
      tests: [
        (e, c, phase) => {
          const hows =
            e.type === 'retired' && e.circle !== null ? g.hows : e.type === 'discarded' ? g.hows2 : null;
          return hows !== null && 'side' in e && e.side === c.opp && hows.every((how) => how(e, c, phase));
        },
      ],
    }),
  ),
  say('when a unit on <a |>(rc) with your {markername} marker attacks or boosts', ({ markername }) => ({
    on: ['attacked', 'boosted'],
    self: false,
    where: null,
    about: (e) => [e.uid],
    tests: [(e, c) => 'side' in e && e.side === c.me && c.is(e.uid, { marked: markername })],
  })),
  say('when this unit intercepts from <a |the |>{circle} (rc)', ({ circle }) =>
    on('guarded', true, 'GC', (e) => e.how === 'intercept' && e.circle === circle),
  ),
  // ── This card ──
  say('when this <unit|card> is {happening}', ({ happening }) => happening),
  say('when this <unit|card> is {happening}< or is | or |, or >{happening2}', ({ happening, happening2 }) =>
    eitherOf(happening, happening2),
  ),
  say(
    'when this <unit|card> is {happening}, {happening2}, or {happening3}',
    ({ happening, happening2, happening3 }) => eitherOf(happening, happening2, happening3),
  ),
  say('when this unit is placed on (vc) by riding <on|from> {one}', ({ one }) =>
    on('placed', true, 'VC', (e, c) => e.previous !== undefined && wasOne(c, e.previous, one)),
  ),
  say('when this unit is boosted by {one}', ({ one }) =>
    on('attacked', true, null, (e, c) => e.boosters.some((uid) => wasOne(c, uid, one))),
  ),
  say('when this unit attacks while boosted by {one}', ({ one }) =>
    on('attacked', true, null, (e, c) => e.boosters.some((uid) => wasOne(c, uid, one))),
  ),
  say("when this unit's attack hits a {unit}", ({ unit }) =>
    on('hit', true, null, (e, c) => wasTarget(c, e.target, unit)),
  ),
  say('at the beginning of the guard step of the battle your {unit} <was|is> attacked', ({ unit }) => ({
    ...on('guardStep', false, null, (e, c) => e.targets.some((uid) => isOne(c, uid, unit, 'me'))),
    about: attackedIn,
  })),
  say('at the end of each turn', () => on('turnEnding', false, null)),
  say("when your opponent's unit is put on (gc)", () =>
    on('guarded', false, null, (e, c) => e.side === c.opp),
  ),
  say('when you play <a|the> persona shield ticket', () =>
    on('orderPlayed', false, null, (e, c) => e.side === c.me && c.def(e.uid).id === 'TOKEN/persona-shield'),
  ),
  say('when you play an order during your turn', () =>
    on('orderPlayed', false, null, (e, c) => e.side === c.me && c.myTurn),
  ),
  say('when you stand up!!', () => on('stoodUp', false, null, (e, c) => e.side === c.me)),
  say('when you ride', () =>
    on('placed', false, null, (e, c) => e.side === c.me && e.circle === 'V' && wasRidden(e)),
  ),
  say('when this card is put into crest zone, or at the beginning of your ride phase', () => ({
    on: ['moved', 'phase'],
    self: false,
    where: 'crest',
    tests: [
      (e, c) =>
        e.type === 'moved'
          ? e.uid === c.self && e.to === 'crest'
          : e.type === 'phase' && e.phase === 'ride' && e.side === c.me,
    ],
  })),
  say(
    'when this unit is placed on <(rc)|(rc) or put on (gc)|(vc)|(vc) or (rc)|(vc/rc)>{hows}',
    ({ hows }, _, said) => {
      const placed = on('placed', true, /\(vc/i.test(said) ? (/rc/i.test(said) ? 'VC/RC' : 'VC') : 'RC');
      const time = /\(gc\)/i.test(said)
        ? { ...placed, on: ['placed', 'guarded'] as EventType[], where: 'RC/GC' as const }
        : placed;
      return more(time, hows);
    },
  ),
  // Music (17.4). Units are placed.
  say('when this card is put on (rc)', () => on('custom', true, 'RC', (e) => e.name === 'laid')),
  say('when this unit is placed by riding from {one}', ({ one: card }) =>
    on('placed', true, 'VC', (e, c) => e.previous !== undefined && wasOne(c, e.previous, card)),
  ),
  say('when this unit is rode upon{hows}', ({ hows }) => more(on('rodeUpon', true, 'anywhere'), hows)),
  say('when this unit is rode upon by {one}{hows}', ({ one: card, hows }) =>
    more(
      on('rodeUpon', true, 'anywhere', (e, c) => wasOne(c, e.by, card)),
      hows,
    ),
  ),
  say('when this unit intercepts', () => on('guarded', true, 'GC', (e) => e.how === 'intercept')),
  say('when this unit attacks{hows}', ({ hows }) => more(on('attacked', true, null), hows)),
  say("when this unit attacks <a|your opponent's> {unit}{hows}", ({ unit, hows }) =>
    more(
      on('attacked', true, null, (e, c) => e.targets.some((uid) => wasTarget(c, uid, unit))),
      hows,
    ),
  ),
  say('when this unit in the {statename} state attacks{hows}', ({ statename, hows }) =>
    more(
      on('attacked', true, null, (_, c) => c.inState(statename, c.self)),
      hows,
    ),
  ),
  say(
    "when this unit in the {statename} state attacks <a|your opponent's> {unit}{hows}",
    ({ statename, unit, hows }) =>
      more(
        on(
          'attacked',
          true,
          null,
          (e, c) => c.inState(statename, c.self) && e.targets.some((uid) => wasTarget(c, uid, unit)),
        ),
        hows,
      ),
  ),
  say('when this unit in the {statename} state boosts{hows}', ({ statename, hows }) =>
    more(
      on('boosted', true, 'RC', (_, c) => c.inState(statename, c.self)),
      hows,
    ),
  ),
  say('when this unit attacks or boosts', () => ({
    on: ['attacked', 'boosted'],
    self: true,
    where: 'RC',
    tests: [],
  })),
  say('when this unit boosts{hows}', ({ hows }) => more(on('boosted', true, 'RC'), hows)),
  say('when this unit boosts <a |your |>{unit}', ({ unit }) =>
    on('boosted', true, 'RC', (e, c) => isOne(c, e.attacker, unit, 'me')),
  ),
  say("when <this unit's attack|the attack of this unit> hits{hows}", ({ hows }) =>
    more(on('hit', true, null), hows),
  ),
  say("when <this unit's attack|the attack of this unit> does not hit{hows}", ({ hows }) =>
    more(on('missed', true, null), hows),
  ),
  say('when the attack this unit boosted hits', () =>
    on('hit', false, 'RC', (e, c) => e.boosters.includes(c.self)),
  ),
  say('when the attack this unit boosted hits a vanguard', () =>
    on('hit', false, 'RC', (e, c) => e.vanguard && e.boosters.includes(c.self)),
  ),
  say('at the end of the battle this unit attacked{hows}', ({ hows }) =>
    more(on('battleEnded', true, null), hows),
  ),
  ...['first', 'second', 'third', 'fourth', 'fifth'].map((nth, i) =>
    say(`at the end of the ${nth} battle this unit attacked this turn`, () =>
      on('battleEnded', true, null, (_, c) => c.attacksBy(c.self) === i + 1),
    ),
  ),
  say('at the end of the battle this unit attacked a {unit}{hows}', ({ unit, hows }) =>
    more(
      on('battleEnded', true, null, (e, c) => e.targets.some((uid) => wasTarget(c, uid, unit))),
      hows,
    ),
  ),
  say('when your {unit} is bound{hows}', ({ unit, hows }) =>
    more(
      on(
        'moved',
        false,
        null,
        (e, c) => e.side === c.me && e.circle !== null && e.to === 'bind' && wasOne(c, e.uid, unit.which),
      ),
      hows,
    ),
  ),
  say('at the end of the battle this unit boosted', () =>
    on('battleEnded', false, 'RC', (e, c) => e.boosters.includes(c.self) && c.g.tookPart(c.self)),
  ),
  say('at the end of the battle this unit boosted <a |your |>{unit}', ({ unit }) =>
    on(
      'battleEnded',
      false,
      'RC',
      (e, c) => e.boosters.includes(c.self) && c.g.tookPart(c.self) && wasAttacker(c, e.uid, unit),
    ),
  ),
  say('at the end of the battle this unit was attacked by a {unit}', ({ unit }) =>
    on(
      'battleEnded',
      false,
      null,
      (e, c) => e.targets.includes(c.self) && c.g.tookPart(c.self) && wasAttacker(c, e.uid, unit, c.opp),
    ),
  ),
  say('at the end of the battle this unit attacked or boosted', () =>
    on('battleEnded', false, 'RC', (e, c) => [e.uid, ...e.boosters].includes(c.self) && c.g.tookPart(c.self)),
  ),
  say('at the end of the battle your {unit} attacked or boosted', ({ unit }) => {
    const tookPart = ({ uid, boosters }: EventOf<'battleEnded'>, c: Ctx): number[] =>
      [uid, ...boosters].filter((u) => c.g.tookPart(u) && isOne(c, u, unit, 'me'));
    return {
      ...on('battleEnded', false, null, (e, c) => tookPart(e, c).length > 0),
      about: (e, c) => tookPart(e as EventOf<'battleEnded'>, c),
    };
  }),
  say('when this unit is attacked', () => on('attacked', false, null, (e, c) => e.targets.includes(c.self))),
  say('when this unit is boosted', () => on('attacked', true, null, (e) => e.boosters.length > 0)),
  say('when this unit <[stand]|is [stand]|becomes [stand]>{hows}', ({ hows }) =>
    more(on('stood', true, null), hows),
  ),
  ...ZONES.map(([words, zone]) =>
    say(`when this <card|unit> is put into ${words}{hows}` as '{hows}', ({ hows }) =>
      more(
        on('moved', true, 'anywhere', (e) => e.to === zone),
        hows,
      ),
    ),
  ),
  say('when this <card|unit> is put from (rc) into {place}{hows}', ({ place, hows }) =>
    more(
      on(
        'moved',
        true,
        'anywhere',
        (e) => e.circle !== null && e.circle !== 'V' && place.zones.includes(e.to),
      ),
      hows,
    ),
  ),
  say('when this <card|unit> is put from {place} into {place2}{hows}', ({ place, place2, hows }) =>
    more(
      on('moved', true, 'anywhere', (e) => isFrom(place, e) && place2.zones.includes(e.to)),
      hows,
    ),
  ),
  say('when this unit is retired from (rc) or (gc)', () => on('retired', true, 'anywhere')),
  say('when this card becomes an originaldress', () =>
    on('placed', false, 'under', (e, c) => e.how === 'dress' && c.under(e.uid).includes(c.self)),
  ),
  say('when this card is revealed during your drive check', () => on('driveChecked', true, 'anywhere')),
  say('when your damage check reveals this card', () => on('damageChecked', true, 'anywhere')),
  // ── Another card ──
  say('when your {unit} <[stand]|is [stand]>{hows}', ({ unit, hows }) =>
    more(
      on('stood', false, null, (e, c) => isOne(c, e.uid, unit, 'me')),
      hows,
    ),
  ),
  say(
    "when you [{resource}-blast {digits}] or more<| cards> at the same time for the cost of your <card|vanguard>'s ability",
    ({ resource, digits }, _, said) =>
      on(
        'paid',
        false,
        null,
        (e, c) =>
          e.side === c.me &&
          e.what === resource &&
          e.amount >= digits &&
          (!/vanguard's ability$/i.test(said) || byVanguard(e, c)),
      ),
  ),
  say('when your {unit} attacks{hows}', ({ unit, hows }) =>
    more(
      on('attacked', false, null, (e, c) => isOne(c, e.uid, unit, 'me')),
      hows,
    ),
  ),
  say('when your {unit} attacks a {unit2}', ({ unit, unit2 }) =>
    on(
      'attacked',
      false,
      null,
      (e, c) => isOne(c, e.uid, unit, 'me') && e.targets.some((uid) => wasTarget(c, uid, unit2)),
    ),
  ),
  say('when your {unit} is attacked', ({ unit }) => ({
    ...on('attacked', false, null, (e, c) => e.targets.some((uid) => isOne(c, uid, unit, 'me'))),
    about: attackedIn,
  })),
  say("when your {unit}'s attack hits{hows}", ({ unit, hows }) =>
    more(
      on('hit', false, null, (e, c) => isOne(c, e.uid, unit, 'me')),
      hows,
    ),
  ),
  say("when your {unit}'s attack hits a vanguard", ({ unit }) =>
    on('hit', false, null, (e, c) => e.vanguard && isOne(c, e.uid, unit, 'me')),
  ),
  say("when your {unit}'s attack does not hit{hows}", ({ unit, hows }) =>
    more(
      on('missed', false, null, (e, c) => wasAttacker(c, e.uid, unit)),
      hows,
    ),
  ),
  say('at the end of the battle your {unit} attacked', ({ unit }) =>
    on('battleEnded', false, null, (e, c) => isOne(c, e.uid, unit, 'me')),
  ),
  say('when your {unit} is placed{hows}', ({ unit, hows }) =>
    more(
      on('placed', false, null, (e, c) => isOne(c, e.uid, unit, 'me')),
      hows,
    ),
  ),
  say("when your opponent's {unit} is placed{hows}", ({ unit, hows }) =>
    more(
      on('placed', false, null, (e, c) => isOne(c, e.uid, unit, 'opp')),
      hows,
    ),
  ),
  say("when your opponent's <rear-guard|unit> is retired{hows}", ({ hows }) =>
    more(
      on('retired', false, null, (e, c) => e.side === c.opp && e.circle !== null),
      hows,
    ),
  ),
  say("when your opponent's <front|back> row rear-guard is retired{hows}", ({ hows }, _, said) =>
    more(
      on('retired', false, null, (e, c) => leftRow(e, c, said)),
      hows,
    ),
  ),
  say('when your <other |>rear-guard is retired{hows}', ({ hows }) =>
    more(
      on('retired', false, null, (e, c) => e.side === c.me && e.circle !== null && e.uid !== c.self),
      hows,
    ),
  ),
  say('when your other card is discarded from hand{hows}', ({ hows }) =>
    more(
      on('discarded', false, null, (e, c) => e.side === c.me && e.uid !== c.self),
      hows,
    ),
  ),
  say('when your drive check reveals {one}', ({ one: card }) =>
    on('driveChecked', false, null, (e, c) => e.side === c.me && wasOne(c, e.uid, card)),
  ),
  say("when your {unit}'s drive check reveals {one}", ({ unit, one: card }) =>
    on('driveChecked', false, null, (e, c) => isOne(c, e.attacker, unit, 'me') && wasOne(c, e.uid, card)),
  ),
  say("when your opponent's damage check reveals {one}", ({ one: card }) =>
    on('damageChecked', false, null, (e, c) => e.side === c.opp && wasOne(c, e.uid, card)),
  ),
  say('when you play <a|an> {order}', ({ order }) =>
    on('orderPlayed', false, null, (e, c) => e.side === c.me && wasOne(c, e.uid, order)),
  ),
  say('when you play {name}', ({ name }) =>
    on('orderPlayed', false, null, (e, c) => e.side === c.me && c.is(e.uid, { name })),
  ),
  // ── The turn ──
  // Its first phase begins along with it (9.2.2).
  say('at the beginning of your turn', () =>
    on('phase', false, null, (e, c) => e.phase === 'stand' && e.side === c.me),
  ),
  say('at the beginning of your attack step', () => on('attackStep', false, null, (e, c) => e.side === c.me)),
  say('at the end of your turn', () => on('turnEnding', false, null, (e, c) => e.side === c.me)),
  say("at the end of your opponent's turn", () => on('turnEnding', false, null, (e, c) => e.side === c.opp)),
  ...PHASES.map((phase) =>
    say(`at the beginning of your ${phase} phase`, () =>
      on('phase', false, null, (e, c) => e.phase === phase && e.side === c.me),
    ),
  ),
]);
