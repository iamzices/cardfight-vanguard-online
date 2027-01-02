/** What abilities do, step by step and sentence by sentence. */
import { cont, later } from '#engine/abilities.ts';
import type { ChooseOptions, Ctx } from '#engine/ctx.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import { isFront, REAR_CIRCLES, type RearCircle, type Until, type Zone } from '#engine/types.ts';
import { FACES } from '../pool.ts';
import {
  callTokensUpTo,
  chooseAmong,
  chooseColumn,
  columnWith,
  intoSoulOrDrop,
  ownColumn,
  topOrSoul,
  whereToSearch,
} from '../scripts/phrases.ts';
import { allOf, both, unitsOf } from './cards.ts';
import { giving, givingAlso, hand, over, replacing, SILENCED } from './gifts.ts';
import { define, say } from './phrases.ts';
import {
  type Bullet,
  type Count,
  forEvery,
  type Group,
  type Place,
  type Quantity,
  Scene,
  type Slots,
  type Step,
  type Which,
} from './slots.ts';
import {
  all,
  amending,
  amendment,
  askedFor,
  askInTurn,
  asOne,
  asSteps,
  atTheEnd,
  comesToNothing,
  done,
  fate,
  idleFor,
  idleIf,
  inOrder,
  oneOf,
  onlyIf,
  perform,
  performing,
  performingEach,
  performingUpTo,
  pricedAt,
  rule,
  SHUFFLING,
  searchingDeck,
  simply,
  simplyOne,
  sized,
  sizedBy,
  spoken,
  staysNothing,
  suiting,
  took,
  unlessAmended,
} from './steps.ts';
import { question, withoutMarks } from './wording.ts';

/** The event that somebody has looked at the other player's deck. */
export const PEEKED = 'peeked';
/** A way to charge, for a choice between two of them. */
function charge(what: Slots['resource'], n: number): [string, (c: Ctx) => void] {
  if (what === 'counter') return [`Counter-Charge ${n}`, (c) => c.counterCharge(n)];
  if (what === 'soul') return [`Soul-Charge ${n}`, (c) => void c.soulCharge(n)];
  return [`Energy-Charge ${n}`, (c) => c.energyCharge(n)];
}

/** "Look at the top card of your deck, and put it on the top or bottom." Of several, each goes where the player likes. */
function* topOrBottom(c: Ctx, cards: number[]): Flow {
  const n = cards.length;
  const prompt =
    n > 1
      ? 'Choose the cards to put on the bottom of your deck. The others stay on top'
      : 'Choose the card to put it on the bottom of your deck, or leave it on top';
  const sunk = yield* c.choose(cards, { n, upTo: true, intent: 'arrange', verb: 'To the bottom', prompt });
  c.toBottom(sunk);
  const kept = cards.filter((uid) => !sunk.includes(uid));
  if (kept.length > 1) c.toTop(yield* c.arrange('The first card ends up on top', kept));
}

/** Where this unit is, or was until just now. */
const ownCircle = (c: Ctx): RearCircle[] =>
  REAR_CIRCLES.filter((circle) => circle === c.g.lastCircle(c.self));
/** The other (RC) in the column of a unit. */
const besideIt = (c: Ctx, uid: number): RearCircle[] =>
  columnWith(c, uid).filter((circle) => circle !== c.g.lastCircle(uid));
type Spot = [words: string, options: (c: Ctx) => Parameters<Ctx['call']>[1]];
/** Where cards can be called to. */
const SPOTS: Spot[] = [
  ['<(rc)|an (rc)>', () => ({})],
  ['<an|your> open (rc)', () => ({ open: true })],
  ['open (rc)', () => ({ open: true })],
  ['<a |>front row (rc)', () => ({ to: 'front' })],
  ['<a back row (rc)|your back row (rc)|back row (rc)|the back row>', () => ({ to: 'back' })],
  ['an open front row (rc)', () => ({ to: 'front', open: true })],
  ['an open back row (rc)', () => ({ to: 'back', open: true })],
  ['(rc) in the same column as this unit', (c) => ({ to: ownColumn(c) })],
  [
    'an open front row (rc) in the same column as this unit',
    (c) => ({ to: ownColumn(c).filter(isFront), open: true }),
  ],
  ['another (rc) in the same column as this unit', (c) => ({ to: besideIt(c, c.self) })],
  // The unit that the event was about
  ['another (rc) in the same column as that unit', (c) => ({ to: besideIt(c, c.event?.uid ?? c.self) })],
  ['an open (rc) in the same column as this unit', (c) => ({ to: ownColumn(c), open: true })],
  [
    'a back row (rc) in the same column as this unit',
    (c) => ({ to: ownColumn(c).filter((circle) => !isFront(circle)) }),
  ],
  ['the (rc) this unit <is|was> on', (c) => ({ to: ownCircle(c) })],
  ["this unit's (rc)", (c) => ({ to: ownCircle(c) })],
];

define('spot', [
  ...SPOTS.flatMap(([words, options]) => [
    say(words, () => options),
    say(`${words} as [rest]`, () => (c: Ctx) => ({ ...options(c), rest: true })),
  ]),
  say('<a |the |your |>{circle} (rc)', ({ circle }) => () => ({ to: [circle] })),
  say('<a |the |your |>{circle} (rc) as [rest]', ({ circle }) => () => ({ to: [circle], rest: true })),
]);
/** Tokens are named by their race, such as "Plant". */
export const TOKENS = FACES.filter((card) => card.token);
define(
  'tokenname',
  TOKENS.map(({ name }) => say(name, () => name)),
);
const calling = (quantity: Quantity, name: string, spot: Slots['spot']): Step | undefined => {
  const token = TOKENS.find((card) => card.name === name);
  if (!token) return undefined;
  return {
    open: ['quantity'],
    *run(c, s, after): Flow {
      const { n = 5, upTo } = yield* sizedBy(after, quantity, c, s);
      const where = spot(c, s);
      s.it = yield* upTo ? callTokensUpTo(c, token.id, n, where) : c.callTokens(token.id, n, where);
    },
  };
};

/** "Call {them} to {spot}." */
export const callingTo = (them: Group, spot: Slots['spot']): Step =>
  unlessAmended({
    fate: fate('call', 'harm', 'Call'),
    idle(c, s, after) {
      const where = spot(c, s);
      const noRoom =
        (where?.open && !c.open().length) ||
        where?.to?.length === 0 ||
        (them.itself && !c.canCall(c.self, where));
      const stays = noRoom && !s.takes('rears', 'itself');
      if (stays) {
        s.it = [];
        s.uncalled = !!them.itself;
      }
      return stays || idleFor(them).idle(c, s, after);
    },
    possible: (c, s) => them.of(c, s).some((uid) => c.canCall(uid, spot(c, s))),
    open: ['stands', 'quietFor'],
    *run(c, s, after): Flow {
      const where = spot(c, s);
      const stands = where?.rest && (yield* amendment(c, s, after, 'stands'));
      const quietFor = yield* amendment(c, s, after, 'quietFor');
      s.it = yield* c.call(them.of(c, s), {
        ...where,
        ...(stands && { rest: false }),
        ...(quietFor && { quietFor }),
      });
    },
  });

define('bullet', [
  say('{sentence}', ({ sentence: body }, _, said) => ({ label: withoutMarks(said), body })),
  say('{zone}< - |-| >{sentence}', ({ zone, sentence: body }) => ({ label: '', at: zone, body })),
  say('{sentence}. {sentences}', ({ sentence: first, sentences }, _, said) => ({
    label: withoutMarks(said),
    body: asOne(first, sentences),
  })),
]);
define('bullet', []);
define('level', [
  say('{n} or more<| cards| or more>< - |-|: >{sentence}<.|>', ({ n, sentence: body }) => ({
    from: n,
    body,
  })),
  say(
    '{n} or more<| cards| or more>< - |-|: >{sentence}. {sentences}',
    ({ n, sentence: first, sentences }) => ({
      from: n,
      body: asOne(first, sentences),
    }),
  ),
]);
define('levels', [
  say('<\n• |\n•|\n>{level}', ({ level }) => [level]),
  say('<\n• |\n•|\n>{level}{levels}', ({ level, levels }) => [level, ...levels]),
]);
define('bullets', [
  // As many lines as there are, rather than one that goes on over several of them
  say('<\n• |\n•|\n|\n- >{bullet}<.|>{bullets}', ({ bullet, bullets }) => [bullet, ...bullets]),
  say('<\n• |\n•|\n|\n- >{bullet}<.|>', ({ bullet }) => [bullet]),
]);

define('whose', [
  say("<this unit's|this card's>", () => ({
    whose: 'me' as const,
    of: (c) => [c.self],
    itself: true as const,
  })),
  say('<its|their>', () => ({ whose: 'me' as const, spokenOf: true as const, of: (_, s) => s.it })),
  say("{that}<'s|'>", ({ that }) => ({ whose: 'me' as const, spokenOf: true as const, of: that })),
  say("{that}'s and this unit's", ({ that }) => ({
    whose: 'me' as const,
    of: (c, s) => [...that(c, s), c.self],
  })),
  say("your vanguard's", () => ({ whose: 'me' as const, of: (c) => [c.vg] })),
]);
/** One of these markers does something when it is put down. */
const marking = (name: string): Step => ({
  *run(c): Flow {
    const marked = c.marked(name);
    const free = REAR_CIRCLES.filter((circle) => !marked.includes(circle));
    const circle = yield* c.chooseCircle('me', `Which circle gets the ${name} marker?`, free);
    if (!circle) return;
    c.addMarker('me', circle, name);
    if (name === 'Infinity Lens') c.draw();
  },
});
/** Reveals cards from the top of the deck until so many of them are such cards. */
const revealingUntil = (card: Which, number: Count): Step => ({
  run(c, s) {
    const which = card(c, s);
    let missing = number(c, s);
    s.seen = missing > 0 ? c.revealUntil((uid) => c.is(uid, which) && --missing === 0) : [];
    s.it = s.seen.filter((uid) => c.is(uid, which));
  },
});
/** Whether there is anything to choose, now or when the price has been paid. All of that is "it", and chosen, then. */
function anyOf({ of, whose, wanted, quantity }: Slots['some'], c: Ctx, s: Scene): boolean {
  if (quantity.times && staysNothing(quantity.times, c, s)) {
    s.it = [];
    return false;
  }
  const mayCome = whose === 'me' && (wanted || s.unsure) ? s.payable(c) : [];
  const paid = wanted ? mayCome.filter((uid) => c.is(uid, wanted(c, s))) : mayCome;
  s.it = [...paid, ...of(c, s).filter((uid) => whose === 'me' || !c.g.resists(uid))];
  s.chosen = s.it;
  s.taken = [...s.taken, ...s.it];
  return s.it.length > 0;
}
/** "Perform all of the following": one line after the other. */
const performingAll = (bullets: readonly Bullet[]): Step => ({
  steps: bullets.flatMap(({ body }) => body.steps),
  idle: (c, s) =>
    comesToNothing(
      c,
      s,
      bullets.flatMap(({ body }) => asSteps(body)),
    ),
  *run(c, s): Flow {
    for (const { body } of bullets) yield* perform(c, s, body);
  },
});
/** Units move to another circle, which is for the player to choose, or for the opponent. */
const moving = (them: Group, spot: Slots['spot'], mover = (c: Ctx): Ctx => c): Step => ({
  ...idleFor(them),
  fate: fate('arrange', 'harm', 'Move'),
  *run(c, s): Flow {
    const who = mover(c);
    const { to, open } = spot(who, s) ?? {};
    for (const uid of them.of(c, s)) {
      const whose = who.card(uid).side === who.me ? 'me' : 'opp';
      const free = whose === 'me' ? who.open() : who.oppOpen();
      const circles = REAR_CIRCLES.filter(
        (circle) =>
          circle !== who.card(uid).circle &&
          !who.g.has(uid, 'cannotMove') &&
          (!open || free.includes(circle)) &&
          (Array.isArray(to) ? to.includes(circle) : !to || isFront(circle) === (to === 'front')),
      );
      const circle = circles.length
        ? yield* who.chooseCircle(whose, 'Move it to which circle?', circles)
        : null;
      if (circle) who.shift(uid, circle);
      s.it = [uid];
    }
  },
});
/**
 * "Choose one of your rear-guards": it is what the steps after it are about. Where the player may choose one, choosing
 * none means no, and nobody is asked that before.
 */
export const choosing = (some: Slots['some'], isOptional = false): Step => ({
  open: ['quantity'],
  ...(some.again && { fate: fate('gain', 'harm', 'Choose') }),
  idle(c, s, after) {
    if (some.among) return false;
    const isPossible = anyOf(some, c, s);
    if (isOptional) s.accepted = isPossible;
    return !isPossible || comesToNothing(c, s.copy(), after);
  },
  *run(c, s, after): Flow {
    const { quantity, distinct, together } = some;
    const double = some.whose === 'opp' && quantity.n === 1 && c.turn(`own chooses two: ${c.name(c.self)}`);
    const from = some.of(c, s).filter((uid) => c.is(uid, suiting(c, {}, after)));
    // "Choose a card from drop, and you may put it into soul" is one question as well.
    const vanguard = from.length === 1 && c.card(from[0]!).circle === 'V';
    const optional = after[0]?.may !== undefined && !vanguard;
    const options = {
      ...(yield* sizedBy(after, double ? { ...quantity, n: 2 } : quantity, c, s)),
      ...((isOptional || optional) && { upTo: true }),
      ...(distinct && { distinct }),
      ...(together && { together: (a: number, b: number) => together(c, a, b) }),
      ...askedFor(c, s, from, after, some.whose),
    };
    const cards = some.among
      ? yield* chooseAmong(
          c,
          some.among(c, s),
          { where: (uid) => from.includes(uid) },
          { upTo: false, ...options },
        )
      : yield* c.choose(from, options);
    took(c, s, cards);
    s.agreed = optional;
    if (isOptional) s.accepted = cards.length > 0;
  },
  ...(!isOptional && some.quantity.n === 1 && { optional: choosing(some, true) }),
});
/** "Choose up to one … and up to one … from among them." */
const choosingInTurn = (...wanted: [Quantity, Which][]): Step => ({
  *run(c, s, after): Flow {
    took(c, s, yield* askInTurn(c, s, s.left, wanted, askedFor(c, s, s.left, after)));
  },
});

/** What goes on for some time. How long, and how many times over, stands before or after it. */
define('lasting', [
  say(
    '{them} {gifts}',
    ({ them, gifts }) =>
      (until, times) =>
        giving(them, gifts.map(over(times)), until),
  ),
  say('if {tests}, {lasting}', ({ tests, lasting }) => (until, times) => {
    const step = lasting(until, times);
    return {
      idle: (c, s, after) => !tests(c, s) || comesToNothing(c, s, [step], after),
      if: tests,
      steps: [step],
      *run(c, s, after): Flow {
        if (tests(c, s)) yield* inOrder(c, s, [step], after);
      },
    };
  }),
  say(
    '{them} also {gifts}',
    ({ them, gifts }) =>
      (until, times) =>
        givingAlso(them, gifts.map(over(times)), until),
  ),
  say(
    '{whose} drive becomes {digits}',
    ({ whose, digits }) =>
      (until) =>
        done(whose, fate('help', 'harm'), (c, uids, s) => {
          c.set(uids, { drive: digits }, until);
          s.until = until;
        }),
  ),
  say(
    '{whose} [critical] <also |>becomes {digits}',
    ({ whose, digits }) =>
      (until) =>
        done(whose, fate('help', 'harm'), (c, uids) => c.set(uids, { critical: digits }, until)),
  ),
  say(
    '{whose} [shield] becomes {digits}',
    ({ whose, digits }) =>
      (until) =>
        done(whose, fate('help', 'harm'), (c, uids) => c.set(uids, { shield: digits }, until)),
  ),
  say(
    '{whose} original {stat} becomes {digits}',
    ({ whose, stat, digits }) =>
      (until) =>
        done(whose, fate('help', 'harm'), (c, uids) => c.original(uids, { [stat]: digits }, until)),
  ),
  say(
    'the original {stat} of your {unit} becomes {digits}',
    ({ stat, unit, digits }) =>
      (until) =>
        simply((c, s) => c.original(allOf(unit)(c, s), { [stat]: digits }, until)),
  ),
  say(
    'have {them} get {gifts}',
    ({ them, gifts }) =>
      (until, times) =>
        giving(them, gifts.map(over(times)), until),
  ),
  say('{some} {gifts}', ({ some, gifts }) => (until, times) => ({
    idle: (c, s) => !anyOf(some, c, s),
    *run(c, s, after): Flow {
      const bad = gifts.some((gift) => gift.harm);
      s.it = yield* c.choose(some.of(c, s), { ...sized(some.quantity, c, s), intent: bad ? 'harm' : 'help' });
      hand(c, s, after, s.it, gifts.map(over(times)), until);
    },
  })),
  say(
    'you get {promise}',
    ({ promise }) =>
      (until) =>
        simply((c) => c.gain(promise, until)),
  ),
  say(
    "when {them} would attack, <it battles|they battle> all of your opponent's front row units",
    ({ them }) =>
      (until) =>
        giving(them, [{ flags: ['attacksAllFront'] }], until),
  ),
  say(
    "when {them} would attack, it battles all of <the units in one of your opponent's columns|your opponent's units in a column>",
    ({ them }) =>
      (until) =>
        giving(them, [{ flags: ['attacksColumn'] }], until),
  ),
  say(
    'if {them} <is|are> hit, <it does|they do> not retire',
    ({ them }) =>
      (until) =>
        giving(them, [{ flags: ['staysWhenHit'] }], until),
  ),
  // Any that comes later is one of them as well, so this is for the player to keep.
  say('if any of your {unit} is hit, it does not retire', ({ unit }, text) => {
    const stays = text.grant(cont('VC/RC', (c) => c.flag(allOf(unit)(c, new Scene()), 'staysWhenHit')));
    return (until) => simply((c) => c.gain(stays, until));
  }),
  say('your opponent cannot intercept', () => (until) => rule('opp', { noIntercept: true }, until)),
  say(
    'cannot intercept',
    () => (until) => giving(spoken('opp'), [{ flags: ['cannotIntercept'], harm: true }], until),
  ),
  say(
    'your opponent cannot intercept or play blitz orders<| from hand>',
    () => (until) => rule('opp', { noIntercept: true, noBlitz: true }, until),
  ),
  say(
    'your opponent cannot intercept during the battles that units with the {keyword} ability attack',
    ({ keyword }, text) => {
      const name = text.grant(
        cont('VC/RC', (c) => {
          const { battle } = c;
          if (battle?.side === c.me && c.hasAbility(battle.attacker, keyword))
            c.rule('opp', { noIntercept: true });
        }),
      );
      return (until) => simply((c) => c.gain(name, until));
    },
  ),
  say(
    'your opponent cannot call <sentinels|cards with sentinel> from <hand|their hand> to (gc)',
    () => (until) => rule('opp', { noSentinels: true }, until),
  ),
  say(
    'your opponent cannot call grade {n} or greater <cards |units |>from <hand|their hand> to (gc)',
    ({ n }) =>
      (until) =>
        rule('opp', { noGuard: [{ minGrade: n }] }, until),
  ),
  say(
    'when your opponent would call cards from <hand|their hand> to (gc), they must call {n} or more at the same time',
    ({ n }) =>
      (until) =>
        rule('opp', { guardAtLeast: n }, until),
  ),
  ...(['this', 'that'] as const).flatMap((whose) =>
    [
      `when your opponent would call cards from <hand|their hand> to (gc) for the <battle|battles> ${whose} unit attacked, they must call {n} or more at the same time`,
      `during the battle ${whose} unit attacked, when your opponent would call cards from <hand|their hand> to (gc), they must call {n} or more at the same time`,
    ].map((words) =>
      say(words as '{n}', ({ n }, text) => {
        const name = text.grant(
          cont('VC/RC', (c) => c.battle?.attacker === c.self && c.rule('opp', { guardAtLeast: n })),
        );
        return (until: Until) => simply((c, s) => c.grant(whose === 'this' ? c.self : s.it, name, until));
      }),
    ),
  ),
  say('you cannot play orders', () => (until) => rule('me', { noOrders: true }, until)),
  say(
    '<you |>cannot bind cards with the same card name as this card from drop',
    () => (until) => simply((c) => c.rule('me', { staysInDrop: [c.name(c.self)] }, until)),
  ),
  say(
    '<you |>cannot <activate|pay the cost of> <the |>[act] abilities of <a card|cards|units|a unit> with the same card name as this <card|unit>',
    () => (until) => simply((c) => c.rule('me', { noAct: [{ name: c.name(c.self) }] }, until)),
  ),
  say(
    'you cannot call <a card|cards> with the same card name as this <unit|card> from hand to (rc)',
    () => (until) => simply((c) => c.rule('me', { noCall: [c.name(c.self)] }, until)),
  ),
  say(
    'you cannot heal by the ability of a card with the same card name as this card',
    () => (until) => simply((c) => c.rule('me', { noHealBy: [c.name(c.self)] }, until)),
  ),
  say('you can play an additional order<| this turn>', () => (until) => rule('me', { moreOrders: 1 }, until)),
  say(
    'you <can|may> play <up to a total of |>{n} orders',
    ({ n }) =>
      (until) =>
        rule('me', { ordersPerTurn: n }, until),
  ),
  say(
    'you cannot play an order with the same card name as an order you played this turn',
    () => (until) => rule('me', { noOrderTwice: {} }, until),
  ),
  say(
    "when your vanguard would take damage from a card's ability, reduce that damage by {digits}",
    ({ digits }) =>
      (until) =>
        rule('me', { lessDamage: digits }, until),
  ),
  say('you cannot persona ride', () => (until) => rule('me', { noPersonaRide: true }, until)),
]);
// A condition or a price in the middle is for all that follows it, up to the full stop.
define('lastings', [
  say('if {tests}, {lastings}', ({ tests, lastings }) => [
    (until, times) =>
      onlyIf(
        tests,
        lastings.map((lasting) => lasting(until, times)),
      ),
  ]),
  say('{costs}<, and |, >{lastings}', ({ costs, lastings }) => [
    (until, times) => ({
      *run(c, s, after): Flow {
        const steps = lastings.map((lasting) => lasting(until, times));
        if (yield* c.mayPay(costs)) yield* inOrder(c, s, steps, after);
      },
    }),
  ]),
  say('{lasting}', ({ lasting }) => [lasting]),
  say('{lasting}<, and |, >{lastings}', ({ lasting, lastings }) => [lasting, ...lastings]),
  say('choose {some}<, and |, >{lastings}', ({ some, lastings }) => [() => choosing(some), ...lastings]),
]);

define('step', [
  say('{lasting} {until}', ({ lasting, until }) => lasting(until)),
  say(
    "when {them} would attack this turn, <it battles|they battle> all of your opponent's units",
    ({ them }) =>
      // Once is enough, and a vanguard without rear-guards would be attacked in any case.
      idleIf(
        (c, s) => !c.oppRears().length || s.it.every((uid) => c.g.has(uid, 'attacksAll')),
        giving(them, [{ flags: ['attacksAll'] }], 'turn'),
      ),
  ),
  say('{until}, {lastings}', ({ until, lastings }) => all(lastings.map((lasting) => lasting(until)))),
  say('{lasting}, and {lasting2} {until}', ({ lasting, lasting2, until }) =>
    all([lasting(until), lasting2(until)]),
  ),
  say('{them} {gifts} {until}, and {gifts2}', ({ them, gifts, until, gifts2 }) =>
    giving(them, [...gifts, ...gifts2], until),
  ),
  say('{lasting} {until} for <each|every> {count}', ({ lasting, until, count }) => lasting(until, count)),
  say('{lasting} {until} for every {n} {count}', ({ lasting, until, n, count }) =>
    lasting(until, forEvery(n, count)),
  ),
  say('for <each|every> {count}, {lasting} {until}', ({ lasting, until, count }) => lasting(until, count)),
  say('{steps} at the end of that <turn|battle>', ({ steps }, text, said) =>
    atTheEnd(/battle$/i.test(said) ? 'battleEnd' : 'turnEnd', steps, text),
  ),
  say(
    '<it |this unit |that unit |>gets {stat} +{digits} instead of +{digits2}',
    ({ stat, digits, digits2 }) => replacing(stat, digits2, digits),
  ),
  say('{stat} +{digits} instead of +{digits2}', ({ stat, digits, digits2 }) =>
    replacing(stat, digits2, digits),
  ),
  say('boost the unit that attacked', () => simply((c) => c.boostWith(c.self))),
  say('boost this unit with them', () => simply((c, s) => c.boostWith(s.it))),
  say("{them} cannot [stand] during <the|their|its|your|your opponent's> next stand phase", ({ them }) =>
    done(them, fate('lose', 'harm'), (c, uids) => c.flag(uids, 'doesNotStand', 'standPhase')),
  ),
  say('choose a column', () => ({
    open: ['quantity'],
    *run(c, s, after): Flow {
      const units = after[0]?.them?.whose === 'me' ? c.rears() : c.oppRears();
      const { n = 1 } = yield* sizedBy(after, { n: 1 }, c, s);
      const chosen: number[] = [];
      for (let i = 0; i < n; i++) {
        const left = units.filter((uid) => !chosen.includes(uid));
        chosen.push(...(yield* chooseColumn(c, left)));
      }
      s.it = chosen;
    },
  })),
  say('move {them} to {spot}', ({ them, spot }) => moving(them, spot)),
  say('your opponent moves {them} to {spot}', ({ them, spot }) => moving(them, spot, (c) => c.asOpponent())),

  say('look at the same number of cards from the top of the deck as {number}', ({ number }) => ({
    run(c, s) {
      s.seen = c.look(number(c, s));
      s.it = s.seen;
    },
  })),
  say('look at cards from the top of the deck equal to {number}', ({ number }) => ({
    run(c, s) {
      s.seen = c.look(number(c, s));
      s.it = s.seen;
    },
  })),
  say(
    '<you |>cannot pay the cost of the [act] abilities of a card in hand with the same card name as this card until end of turn',
    () => simply((c) => c.rule('me', { noActInHand: [{ name: c.name(c.self) }] }, 'turn')),
  ),
  say('put {them} into damage zone', ({ them }) =>
    done(them, fate('lose', 'harm', 'Choose'), (c, uids) => c.g.move(uids, 'damage', { by: c.cause })),
  ),

  // ── Choosing and looking ──
  // Before any other choice: nobody is asked for a card when nothing can be healed.
  say('choose a card from damage zone, <and |>heal it', () => ({
    idle: (c) => !c.mayHeal || !c.damageCount,
    run: (c) => c.heal(),
  })),
  say('choose {some}', ({ some }) => choosing(some)),
  say('look at the top {n} <card|cards> of the deck', ({ n }) => ({
    open: ['looks'],
    *run(c, s, after): Flow {
      s.seen = c.look((yield* amendment(c, s, after, 'looks')) ?? n);
      s.it = s.seen;
    },
  })),
  say('look at the top card of the deck', () => ({
    *run(c, s, [next]): Flow {
      s.seen = c.look(1);
      s.it = s.seen;
      // Unless a question about it follows, this is when the player sees it.
      if (!next?.shows) yield* c.show(s.seen, 'The top card of your deck');
    },
  })),
  say("look at the top card of your opponent's deck", () => ({
    *run(c, s): Flow {
      s.seen = c.g.s.players[c.opp].deck.slice(0, 1);
      s.it = s.seen;
      yield* c.show(s.seen, "The top card of your opponent's deck");
      c.raise(PEEKED);
    },
  })),
  say("put the top card of your opponent's deck on the bottom of the deck", () =>
    simply((c) => c.toBottom(c.g.s.players[c.opp].deck.slice(0, 1))),
  ),
  say('reveal the top {n} <card|cards> of the deck', ({ n }) => ({
    run(c, s) {
      s.seen = c.reveal(c.top(n));
      s.it = s.seen;
    },
  })),
  say('reveal the top card of the deck', () => ({
    run(c, s) {
      s.seen = c.reveal(c.top(1));
      s.it = s.seen;
    },
  })),
  say('reveal cards from the top of the deck until you reveal {one}', ({ one }) =>
    revealingUntil(one, () => 1),
  ),
  say('reveal cards from the top of the deck until <a|an> {card} is revealed', ({ card }) =>
    revealingUntil(card, () => 1),
  ),
  say(
    'reveal cards from the top of the deck until the same number of {card} as {number} <is|are> revealed',
    ({ card, number }) => revealingUntil(card, number),
  ),
  // The deck is searched in any case, so nobody has to say where to look.
  say(
    'search the deck or {place} for {quantity} {card} and search the deck for {quantity2} {card2}',
    ({ place, quantity, card, quantity2, card2 }) => ({
      *run(c, s, after): Flow {
        s.seen = [...place.cards(c, s, card(c, s)), ...c.look(c.deck().length)];
        s.searched = true;
        const inDeck: Which = () => ({ where: (uid) => c.card(uid).zone === 'deck' });
        const found = yield* askInTurn(
          c,
          s,
          s.seen,
          [
            [quantity, card],
            [quantity2, both(card2, inDeck)],
          ],
          askedFor(c, s, s.seen, after),
        );
        took(c, s, found);
      },
    }),
  ),
  say('search the deck for {quantity} {card}', ({ quantity, card }) => searchingDeck(quantity, card)),
  say('search the deck for {quantity} {card} with different card name', ({ quantity, card }) =>
    searchingDeck(quantity, card, 'name'),
  ),
  say(
    'search the deck for {quantity} {card} <each |>with {names} in their different card name',
    ({ quantity, card, names }) =>
      searchingDeck(
        quantity,
        both(card, () => ({ has: names })),
        'name',
      ),
  ),
  say(
    'search the deck or {place} for {quantity} {card} with different card name',
    ({ place, quantity, card }, _, said) =>
      searching(place, quantity, card, said, () => ({ distinct: 'name' })),
  ),
  say(
    'search the deck or {place} for up to one {tag}, {tag2}, and {tag3} each with different grades',
    ({ place, tag, tag2, tag3 }, _, said) => {
      const kinds = [tag, tag2, tag3];
      const kindOf = (c: Query, uid: number): number => kinds.findIndex((kind) => c.is(uid, { tag: kind }));
      const card: Which = (c) => ({ where: (uid) => kindOf(c, uid) >= 0 });
      return searching(place, { n: 3, upTo: true }, card, said, (c) => ({
        distinct: 'grade',
        together: (a, b) => kindOf(c, a) !== kindOf(c, b),
      }));
    },
  ),
  say(
    'search the deck for {quantity} {card} and {quantity2} {card2}',
    ({ quantity, card, quantity2, card2 }) => ({
      *run(c, s, after): Flow {
        s.seen = c.look(c.deck().length);
        s.searched = true;
        const found = yield* askInTurn(
          c,
          s,
          s.seen,
          [
            [quantity, card],
            [quantity2, card2],
          ],
          askedFor(c, s, s.seen, after),
        );
        took(c, s, found);
      },
    }),
  ),
  say(
    'search the deck or {place} for {quantity} {card} for <each|every> {count}',
    ({ place, quantity, card, count }, _, said) =>
      searching(place, { ...quantity, times: count }, card, said),
  ),
  say('search the deck or {place} for {quantity} {card}', ({ place, quantity, card }, _, said) =>
    searching(place, quantity, card, said),
  ),
  say('shuffle <the deck|it>', () => SHUFFLING),
  say('put the rest on the bottom of the deck<| in any order>', () => simply((c, s) => c.toBottom(s.left))),
  say('shuffle the rest and put them on the bottom of the deck', () =>
    simply((c, s) => {
      const rest = s.left;
      c.toBottom(rest);
      c.g.shuffle(c.me, rest);
    }),
  ),
  say('<discard the rest|put the rest into drop>', () => simply((c, s) => c.toDrop(s.left))),
  say('put the rest into soul', () => simply((c, s) => c.toSoul(s.left))),
  say('put {them} on the top or bottom of the deck', ({ them }) => ({
    ...idleFor(them),
    shows: true,
    fate: fate('arrange', 'arrange'),
    *run(c, s): Flow {
      yield* topOrBottom(c, them.of(c, s));
    },
  })),
  say('put {them} on the top of the deck or into soul', ({ them }) => ({
    ...idleFor(them),
    shows: true,
    fate: fate('arrange', 'arrange'),
    *run(c, s): Flow {
      yield* topOrSoul(c, them.of(c, s));
    },
  })),

  // ── Moving cards ──
  say('draw {n} <card|cards>', ({ n }) =>
    unlessAmended(
      simply((c, s) => {
        s.it = c.draw(n);
      }),
      'draw',
    ),
  ),
  say('reveal {them}', ({ them }) =>
    done(them, fate('arrange', 'harm', 'Reveal'), (c, uids) => void c.reveal(uids)),
  ),
  say('retire {them}', ({ them }) =>
    unlessAmended(done(them, fate('lose', 'harm', 'Retire'), (c, uids) => void c.retire(uids))),
  ),
  say('discard {them}', ({ them }) =>
    done(them, fate('lose', 'harm', 'Discard'), (c, uids) => c.toDrop(uids)),
  ),
  say('bind {them}', ({ them }) => done(them, fate('lose', 'harm', 'Bind'), (c, uids) => c.toBind(uids))),
  say('bind {them} face<-| >down', ({ them }) =>
    done(them, fate('lose', 'harm', 'Bind'), (c, uids) => c.toBind(uids, { faceDown: true })),
  ),
  say('turn {them} face down', ({ them }) =>
    done(them, fate('lose', 'harm'), (c, uids) => c.g.turnFace(uids, false)),
  ),
  say('remove {them}', ({ them }) => done(them, fate('lose', 'harm', 'Remove'), (c, uids) => c.remove(uids))),
  say('put {them}<| from drop> into hand', ({ them }) =>
    unlessAmended(
      done(them, fate('gain', 'harm', 'Take'), (c, uids) => c.toHand(uids)),
      'hand',
    ),
  ),
  say(
    "return {them} into <hand|your opponent's hand|their owner's hand|its owner's hand|their hand>",
    ({ them }) => done(them, fate('arrange', 'harm', 'Return'), (c, uids) => c.toHand(uids)),
  ),
  say('put {them} into soul', ({ them }) =>
    unlessAmended(done(them, fate('lose', 'harm', 'To soul'), (c, uids) => c.toSoul(uids))),
  ),
  say('put {them} into drop', ({ them }) =>
    done(them, fate('lose', 'harm', 'To drop'), (c, uids) => c.toDrop(uids)),
  ),
  say('put {them} into order zone<| face up>', ({ them }) => ({
    ...done(them, fate('gain', 'harm', 'To order zone'), (c, uids) => c.toOrderZone(uids)),
    possible: (c, s) => them.of(c, s).some((uid) => c.g.hasRoomFor(uid, c.me)),
  })),
  say('put {them} into crest zone', ({ them }) =>
    done(them, fate('gain', 'harm', 'Choose'), (c, uids) => c.g.move(uids, 'crest', { by: c.cause })),
  ),
  say('<put|return> {them} on the bottom of <the deck|the deck in any order>', ({ them }) =>
    done(them, fate('lose', 'harm', 'To the bottom'), (c, uids) => c.toBottom(uids)),
  ),
  say('put {them} on the top of the deck<| in any order>', ({ them }) => ({
    ...idleFor(them),
    shows: true,
    fate: fate('arrange', 'harm', 'To the top'),
    *run(c, s): Flow {
      const uids = them.of(c, s);
      c.toTop(uids.length > 1 ? yield* c.arrange('The first card ends up on top', uids) : uids);
    },
  })),
  // Of what has been revealed one part is chosen; the rest of it is not the rest of what was looked at.
  say('discard the remaining revealed <card|cards>', () =>
    simply((c, s) => c.toDrop(s.cardsOf(c, 'reveal').filter((uid) => !s.chosen.includes(uid)))),
  ),
  say('<discard|put> the rest of the revealed cards<| into drop>', () =>
    simply((c, s) => c.toDrop(s.cardsOf(c, 'reveal').filter((uid) => !s.chosen.includes(uid)))),
  ),
  say('put the rest of the revealed cards into soul', () =>
    simply((c, s) => c.toSoul(s.cardsOf(c, 'reveal').filter((uid) => !s.chosen.includes(uid)))),
  ),
  say('put the rest of the revealed cards into hand', () =>
    simply((c, s) => c.toHand(s.cardsOf(c, 'reveal').filter((uid) => !s.chosen.includes(uid)))),
  ),
  say('<discard the top card of the deck|put the top card of the deck into drop>', () =>
    simply((c) => void c.mill(1)),
  ),
  say('<discard|put> the top {n} cards of the deck<| into drop>', ({ n }) => simply((c) => void c.mill(n))),

  // ── Calling and riding ──
  say('call {them} to {spot}', ({ them, spot }) => callingTo(them, spot)),
  say('call {them} to (gc)', ({ them }) => ({
    ...idleFor(them),
    possible: (c, s) => them.of(c, s).some((uid) => c.def(uid).kind === 'unit'),
    fate: fate('call', 'harm', 'Guard'),
    *run(c, s): Flow {
      s.it = them.of(c, s);
      yield* c.toGuard(s.it);
    },
  })),
  say('move {them} to <your |>(gc)', ({ them }) => ({
    ...idleFor(them),
    fate: fate('arrange', 'harm', 'Guard'),
    *run(c, s): Flow {
      s.it = them.of(c, s);
      yield* c.toGuard(s.it);
    },
  })),
  say('ride {them}< as [stand]| as [rest]|>', ({ them }, _, said) =>
    done(them, fate('gain', 'harm', 'Ride'), (c, uids) => {
      if (uids.length) c.ride(uids[0]!, /\[rest\]/i.test(said) ? { rest: true } : {});
    }),
  ),
  say('activate persona ride', () => simply((c) => c.personaRide())),
  say('you win <the game|this fight>', () => simply((c) => c.endFight('me'))),
  say('you lose <the game|this fight>', () => simply((c) => c.endFight('opp'))),
  say('nothing happens', () => ({ idle: () => true, run: () => {} })),

  // ── Units ──
  say('[stand] {them}', ({ them }) => ({
    ...done(them, fate('help', 'help', 'Stand'), (c, uids) => void c.stand(uids)),
    idle(c, s) {
      s.it = them.of(c, s);
      return !s.takes('rested') && !s.it.some((uid) => c.card(uid).rest && c.g.mayStand(uid, c.cause));
    },
  })),
  say('[rest] {them}', ({ them }) =>
    done(them, fate('lose', 'harm', 'Rest'), (c, uids) => void c.rest(uids)),
  ),
  // The number of the sentence before is another one.
  say('{them} <gets|get> {stat} -{digits} instead of -{digits2}', ({ stat, digits, digits2 }) =>
    replacing(stat, -digits2, -digits),
  ),
  say('{them} <gets|get> {stat} +{digits} instead of +{digits2}', ({ stat, digits, digits2 }) =>
    replacing(stat, digits2, digits),
  ),
  // What says no time lasts for the fight (11.3.1.2).
  say('have {them} get {gifts}', ({ them, gifts }) => giving(them, gifts, 'fight')),
  // As long as what it got before
  say('{them} also {gifts}', ({ them, gifts }) => ({
    fate: fate('help', 'help'),
    run: (c, s, after) => givingAlso(them, gifts, s.until).run(c, s, after),
  })),

  say('it gets +{digits} instead of +{digits2}', ({ digits, digits2 }) =>
    replacing('power', digits2, digits),
  ),
  say('its {stat} is {digits} instead of {digits2}', ({ stat, digits, digits2 }) =>
    replacing(stat, digits2, digits),
  ),
  // The later word counts, for as long as the first one would have.
  say('{whose} drive becomes {digits} instead of {digits2}', ({ whose, digits }) => ({
    ...done(whose, fate('help', 'harm'), (c, uids, s) => c.set(uids, { drive: digits }, s.until)),
    adds: true,
  })),

  // ── One of several things ──
  say('perform {n} of the following.{bullets}', ({ n, bullets }) => performing(n, bullets)),
  // What comes after the line that was chosen needs its cost to be paid as well (11.2.5.1).
  say('perform one of the following. then, {sentence}.{bullets}', ({ sentence, bullets }) =>
    performing(
      1,
      bullets.map(({ body, ...bullet }) => ({ ...bullet, body: asOne(body, [sentence]) })),
    ),
  ),
  say('{lasting} {until} if {tests}', ({ lasting, until, tests }) => onlyIf(tests, [lasting(until)])),
  say('draw {n} <card|cards> if {tests}', ({ n, tests }) => onlyIf(tests, [simply((c) => void c.draw(n))])),
  say(
    'choose {quantity} {card}<| from among them><|,> and {quantity2} {card2}<| each> from among them',
    ({ quantity, card, quantity2, card2 }) => choosingInTurn([quantity, card], [quantity2, card2]),
  ),
  say('choose {quantity} {race} and {race2} <card|cards> each from among them', ({ quantity, race, race2 }) =>
    choosingInTurn(...[race, race2].map((one): [Quantity, Which] => [quantity, () => ({ race: one })])),
  ),
  say(
    'call {quantity} {tokenname} <token|tokens> to {spot} for <each|every> {count}',
    ({ quantity, tokenname, spot, count }) => calling({ ...quantity, times: count }, tokenname, spot),
  ),
  say(
    'call up to the same number of {tokenname} tokens to {spot} as {number}',
    ({ tokenname, spot, number }) => calling({ n: 1, upTo: true, times: number }, tokenname, spot),
  ),
  say('perform {n} of the following, and {steps}.{bullets}', ({ n, steps, bullets }) => {
    const step = performing(n, bullets);
    return step && all([step, ...steps]);
  }),
  say(
    'choose one of the following effects that were not chosen for this ability this turn, and perform it.{bullets}',
    ({ bullets }) => performing(1, bullets, 1, { once: true }),
  ),
  say('perform one of the following for <each|every> {count}.{bullets}', ({ count, bullets }) =>
    performingEach(count, bullets),
  ),
  // What stands between the number and the list comes after it.
  say('perform {n} of the following. {sentence}.{bullets}', ({ n, sentence, bullets }) => {
    const step = performing(n, bullets);
    return step && { ...step, aside: sentence };
  }),
  say('perform all of the following.{bullets}', ({ bullets }) => performingAll(bullets)),
  say('perform all of the following, and shuffle the deck.{bullets}', ({ bullets }) =>
    all([performingAll(bullets), SHUFFLING]),
  ),
  say('put it into soul or discard it', () => ({
    ...idleFor(spoken()),
    fate: fate('lose', 'harm', 'Choose'),
    *run(c, s): Flow {
      for (const uid of s.it) yield* intoSoulOrDrop(c, uid);
    },
  })),
  say('call it to (rc) or discard it', () => ({
    ...idleFor(spoken()),
    fate: fate('call', 'harm', 'Choose'),
    *run(c, s): Flow {
      const [card] = s.it;
      if (card === undefined) return;
      const [pick] = c.is(card, { unit: true })
        ? yield* c.option(c.name(card), ['Call it', 'Discard it'])
        : [1];
      if (pick === 0) yield* c.call(card);
      else c.toDrop(card);
    },
  })),
  say('perform <one of |>the following according to the circle this unit is on.{bullets}', ({ bullets }) =>
    simplyOne(bullets),
  ),
  say('perform either of the following according to the circle this unit is on.{bullets}', ({ bullets }) =>
    simplyOne(bullets),
  ),
  say('perform all of the following according to the number of {count}.{levels}', ({ count, levels }) =>
    performingUpTo(levels, count),
  ),
  say('[{resource}-charge {digits}] or [{resource2}-charge {digits2}]', (g) =>
    oneOf(charge(g.resource, g.digits), charge(g.resource2, g.digits2)),
  ),
  say('[{resource}-charge] the same number as {number}', ({ resource, number }) =>
    simply((c, s) => charge(resource, number(c, s))[1](c)),
  ),
  say('[soul-charge {digits}]/[energy-charge {digits2}]', ({ digits, digits2 }) =>
    simply((c) => {
      c.soulCharge(digits);
      c.energyCharge(digits2);
    }),
  ),
  say('[counter-charge {digits}]/[soul-charge {digits2}]', ({ digits, digits2 }) =>
    simply((c) => {
      c.counterCharge(digits);
      c.soulCharge(digits2);
    }),
  ),
  say('put it on the bottom of the deck or into soul', () => ({
    ...idleFor(spoken()),
    fate: fate('arrange', 'harm'),
    *run(c, s): Flow {
      yield* oneOf(
        ['Into soul', () => c.toSoul(s.it)],
        ['On the bottom of the deck', () => c.toBottom(s.it)],
      ).run(c, s, []) as Flow;
    },
  })),
  say(
    'put <the rest|any number of the remaining cards> on the top or bottom of the deck<| in any order>',
    () => ({
      *run(c, s): Flow {
        yield* topOrBottom(c, s.left);
      },
    }),
  ),
  say('put the rest on the top of the deck<| in any order>', () => ({
    *run(c, s): Flow {
      c.toTop(yield* c.arrange('The first card ends up on top', s.left));
    },
  })),
  // Where only one was chosen, the other is the unit that the ability is about.
  say('swap their positions', () => ({
    ...idleFor(spoken()),
    fate: fate('arrange', 'harm', 'Swap'),
    run: (c, s) => {
      const two = s.it.length === 1 ? [...s.about, ...s.it] : s.it;
      if (two.length === 2) c.swap(two[0]!, two[1]!);
    },
  })),
  say('deal {n} damage', ({ n }) => ({ fate: fate('lose', 'harm'), run: (c) => c.dealDamage('opp', n) })),
  say("choose one of your opponent's vanguards, and deal {n} damage", ({ n }) =>
    simply((c) => c.dealDamage('opp', n)),
  ),
  say('you draw {n} <card|cards>', ({ n }) =>
    simply((c, s) => {
      s.it = c.draw(n);
    }),
  ),

  // ── The opponent chooses ──
  say('your opponent chooses {quantity} {card} from <hand|their hand>', ({ quantity, card }) => ({
    *run(c, s, after): Flow {
      const from = c.g.s.players[c.opp].hand.filter((uid) => c.is(uid, card(c, s)));
      // "…, and they may discard it" is one question, as it is for the player.
      const optional = after[0]?.may !== undefined;
      s.it = yield* c.choose(from, {
        ...sized(quantity, c, s),
        ...(optional && { upTo: true }),
        by: 'opp',
        ...askedFor(c, s, from, after),
      });
      s.agreed = optional;
    },
  })),
  say('your opponent chooses {quantity} of their {unit}', ({ quantity, unit }) => ({
    *run(c, s, after): Flow {
      const from = unitsOf(unit.rank, unit.which, 'opp')(c, s);
      s.it = yield* c.choose(from, { ...sized(quantity, c, s), by: 'opp', ...askedFor(c, s, from, after) });
    },
  })),
  say("<you |>choose a random card from your opponent's hand", () => ({
    idle: (c) => !c.g.handOf(c.opp).length,
    run(c, s) {
      s.it = c.random(c.g.handOf(c.opp));
    },
  })),
  say('<your opponent |>chooses {quantity} {card} from <drop|their drop>', ({ quantity, card }) => ({
    *run(c, s, after): Flow {
      const from = c.oppDrop(card(c, s));
      s.it = yield* c.choose(from, { ...sized(quantity, c, s), by: 'opp', ...askedFor(c, s, from, after) });
    },
  })),
  // It covers those that come later in the phase as well (11.11.5).
  say(
    "during the main phase of that turn, all of your opponent's rear-guard abilities are nullified",
    (_, text) => {
      const name = text.grant(
        cont('VC/RC', (c) => {
          if (c.phase === 'main') c.flag(c.oppRears(), ...SILENCED);
        }),
      );
      return simply((c, s) => {
        c.gain(name, 'turn');
        s.it = c.oppRears();
      });
    },
  ),
  say('retires {them}', ({ them }) =>
    done(them, fate('lose', 'harm', 'Retire'), (c, uids) => void c.retire(uids)),
  ),
  say('discards {them}', ({ them }) =>
    done(them, fate('lose', 'harm', 'Discard'), (c, uids) => c.toDrop(uids)),
  ),
  say('put {them} on the bottom of their deck', ({ them }) =>
    done(them, fate('lose', 'harm', 'To the bottom'), (c, uids) => c.toBottom(uids)),
  ),
  say('put the top card of the deck into damage zone', () =>
    simply((c) => c.g.move(c.top(1), 'damage', { by: c.cause })),
  ),
  say('put a persona shield ticket into hand', () =>
    simply((c, s) => {
      s.it = [c.create('TOKEN/persona-shield', 'hand')];
      c.count(`own ticket from ${c.name(c.self)}`, 1, 'fight');
    }),
  ),
  say('return {them} <to|into> the deck<, and| and> shuffle it', ({ them }) =>
    done(them, fate('lose', 'harm', 'Return'), (c, uids) => {
      c.toBottom(uids);
      c.shuffle();
    }),
  ),

  say('call <each of them|them each> to (rc) in the same column', () => ({
    ...idleFor(spoken()),
    fate: fate('call', 'harm', 'Call'),
    *run(c, s): Flow {
      s.it = yield* c.call(s.it, { sameColumn: true });
    },
  })),

  // ── "… instead of …" ──
  say(
    'choose <a total of |>{quantity}<| of them| of your units| of your rear-guards| rear-guards> instead of one',
    ({ quantity }) => amending({ quantity }),
  ),
  say('choose {quantity} {card} instead of one', ({ quantity }) => amending({ quantity })),
  say('choose {quantity} {card} with different card name instead of one', ({ quantity }) =>
    amending({ quantity: { ...quantity, distinct: 'name' } }),
  ),
  say('search for {quantity} {card} in total instead of one', ({ quantity }) => amending({ quantity })),
  say("choose {quantity} of your opponent's {unit} instead of one", ({ quantity }) => amending({ quantity })),
  say('search for {quantity} cards each with different card name instead of one', ({ quantity }) =>
    amending({ quantity: { ...quantity, distinct: 'name' } }),
  ),
  say('choose all of your <rear-guards instead|units instead of three>', () =>
    amending({ quantity: { n: 99 } }),
  ),
  say('call {quantity} tokens instead of one', ({ quantity }) => amending({ quantity })),
  say('look at <the top |>{n} cards instead of {n2}<| cards>', ({ n }) => amending({ looks: n })),
  say('look at all of the deck instead of the top {n} cards', () => amending({ looks: 99 })),
  say('you may search for {one} instead of {name}', ({ one }) => amending({ card: one })),
  say('when you would search the deck by this effect, you may search for {one} instead', ({ one }) =>
    amending({ card: one }),
  ),
  say('when you would call<| this card to (rc)>, you <may|can> call it as [stand] instead of [rest]', () =>
    amending({ stands: true }),
  ),
  say("your card's [auto] abilities do not activate from this call", () => amending({ quietFor: 'me' })),

  // ── Later ──
  say('your opponent calls {them} to (rc)', ({ them }) =>
    simply(function* (c, s) {
      yield* c.call(them.of(c, s), { by: 'opp' });
    }),
  ),
  say('at the end of that turn, ride {paidcards} as [rest]', ({ paidcards }, text) => {
    const name = text.grant(
      later((c) => {
        for (const uid of c.targets) c.ride(uid, { rest: true });
      }),
    );
    return simply((c, s) => c.later('turnEnd', name, paidcards(c, s)));
  }),
  say('at the end of that <turn|battle>, {steps}', ({ steps }, text, said) =>
    atTheEnd(/^at the end of that turn/i.test(said) ? 'turnEnd' : 'battleEnd', steps, text),
  ),
  // What has no end of its own goes on for the rest of the fight (11.3.1.2).
  say('{lasting}, and at the end of that turn, {steps}', ({ lasting, steps }, text) =>
    all([lasting('fight'), atTheEnd('turnEnd', steps, text)]),
  ),

  // ── Tokens and markers ──
  say('call {quantity} {tokenname} <token|tokens> to {spot}', ({ quantity, tokenname, spot }) =>
    calling(quantity, tokenname, spot),
  ),
  say(
    'choose one of your (rc) without any {markername} markers, and put <a|an> {markername2} marker< on it|>',
    ({ markername2 }) => marking(markername2),
  ),
  say('choose one of your (rc), and put <a|an> {markername} marker< on it|>', ({ markername }) =>
    marking(markername),
  ),

  // ── Prisons ──
  say('<imprison|imprisons> {them}', ({ them }) => {
    const step = done(them, fate('lose', 'harm', 'Imprison'), (c, uids) => void c.imprison(uids));
    return {
      ...step,
      idle(c, s, after) {
        // Then nobody is imprisoned whom a later sentence could speak of.
        if (!c.hasPrison) s.it = [];
        return !c.hasPrison || !!step.idle?.(c, s, after);
      },
    };
  }),

  // ── Supplies ──
  say('[soul-charge {digits}]', ({ digits }) =>
    simply((c, s) => {
      s.it = c.soulCharge(digits);
    }),
  ),
  say('[counter-charge {digits}]', ({ digits }) => ({
    idle: (c, s) => !s.takes('counter') && !c.damage({ up: false }).length,
    run: (c) => c.counterCharge(digits),
  })),
  say('[energy-charge {digits}]', ({ digits }) => simply((c) => c.energyCharge(digits))),
  say('heal {them}', ({ them }) => {
    const healing = done(them, fate('gain', 'harm', 'Heal'), (c, uids) => c.healChosen(uids));
    return { ...healing, idle: (c, s, after) => !c.mayHeal || !!healing.idle?.(c, s, after) };
  }),

  // ── Steps around others ──
  say('<you|they> may {steps}', ({ steps }, _, said) => {
    const by = /^they/i.test(said) ? 'opp' : 'me';
    const [only, more] = steps;
    if (by === 'me' && only?.optional && !more) return only.optional;
    return {
      idle: (c, s, after) => comesToNothing(c, s, steps, after),
      may: { run: (c, s, after) => inOrder(c, s, steps, after), steps },
      *run(c, s, after): Flow {
        const asked = s.agreed;
        s.agreed = false;
        if (asked ? !s.it.length : !(yield* c.confirm(question(said), by))) return;
        s.accepted = true;
        yield* inOrder(c, s, steps, after);
      },
    };
  }),
  // A price in the middle of a sentence is for all that follows it.
  say('{costs}<, and |, >{steps}', ({ costs, steps }) => pricedAt(costs, steps)),
  say('if {tests}, {steps}', ({ tests, steps }) => onlyIf(tests, steps)),
]);
define('steps', [
  say('{step}', ({ step }) => [step]),
  say('{step}<, and |, | and >{steps}', ({ step, steps }) => [step, ...steps]),
]);

/**
 * "Search the deck or drop for …": the player says whether to search the deck, which would have to be shuffled. Several
 * cards may come from both.
 */
const searching = (
  place: Place,
  quantity: Quantity,
  card: Which,
  said: string,
  apart: (c: Ctx) => Partial<ChooseOptions> = () => ({}),
): Step => ({
  open: ['quantity'],
  *run(c, s, after): Flow {
    const filter = suiting(c, card(c, s), after);
    const size = yield* sizedBy(after, quantity, c, s);
    const elsewhere = place.cards(c, s, filter);
    const several = size.n !== 1 && elsewhere.length > 0;
    const name = /or (.*?) for /i.exec(said)![1]!;
    const { zones } = yield* whereToSearch<{ name: string; zones: readonly Zone[] }>(c, [
      ...(elsewhere.length ? [{ name, zones: place.zones }] : []),
      several
        ? { name: `${name} and deck`, zones: [...place.zones, 'deck'] }
        : { name: 'deck', zones: ['deck'] },
    ]);
    const deck = zones.includes('deck');
    s.seen = deck ? [...(several ? elsewhere : []), ...c.deck()] : elsewhere;
    if (deck) s.searched = true;
    took(
      c,
      s,
      yield* chooseAmong(c, s.seen, filter, {
        ...size,
        ...askedFor(c, s, s.seen, after),
        ...apart(c),
      }),
    );
  },
});
