/** What abilities do, step by step and sentence by sentence. */
import { cont, later } from '#engine/abilities.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Flow } from '#engine/questions.ts';
import { isFront, REAR_CIRCLES, type RearCircle, type Until } from '#engine/types.ts';
import { FACES } from '../pool.ts';
import {
  callTokensUpTo,
  chooseAmong,
  chooseColumn,
  intoSoulOrDrop,
  ownColumn,
  topOrSoul,
} from '../scripts/phrases.ts';
import { both, either, unitsOf } from './cards.ts';
import { giving, givingAlso, hand, over, replacing } from './gifts.ts';
import { define, say } from './phrases.ts';
import {
  forEvery,
  type Place,
  type Quantity,
  type Scene,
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
  asSteps,
  atTheEnd,
  comesToNothing,
  done,
  fate,
  idleFor,
  inOrder,
  oneOf,
  onlyIf,
  perform,
  performing,
  performingUpTo,
  pricedAt,
  rule,
  searchingDeck,
  simply,
  simplyOne,
  sized,
  sizedBy,
  spoken,
  staysNothing,
  took,
  unlessAmended,
} from './steps.ts';
import { question, withoutMarks } from './wording.ts';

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
/** Where cards can be called to. */
const SPOTS: [string, (c: Ctx) => Parameters<Ctx['call']>[1]][] = [
  ['<(rc)|an (rc)>', () => ({})],
  ['<an|your> open (rc)', () => ({ open: true })],
  ['open (rc)', () => ({ open: true })],
  ['<a |>front row (rc)', () => ({ to: 'front' })],
  ['<a |your |>back row (rc)', () => ({ to: 'back' })],
  ['<a |the |your |>back row center (rc)', () => ({ to: ['BC'] })],
  ['an open front row (rc)', () => ({ to: 'front', open: true })],
  ['an open back row (rc)', () => ({ to: 'back', open: true })],
  ['(rc) in the same column as this unit', (c) => ({ to: ownColumn(c) })],
  [
    'an open front row (rc) in the same column as this unit',
    (c) => ({ to: ownColumn(c).filter(isFront), open: true }),
  ],
  [
    'another (rc) in the same column as this unit',
    (c) => ({ to: ownColumn(c).filter((circle) => !ownCircle(c).includes(circle)) }),
  ],
  ['an open (rc) in the same column as this unit', (c) => ({ to: ownColumn(c), open: true })],
  [
    'a back row (rc) in the same column as this unit',
    (c) => ({ to: ownColumn(c).filter((circle) => !isFront(circle)) }),
  ],
  ['the (rc) this unit <is|was> on', (c) => ({ to: ownCircle(c) })],
  ["this unit's (rc)", (c) => ({ to: ownCircle(c) })],
];

define(
  'spot',
  SPOTS.flatMap(([words, options]) => [
    say(words, () => options),
    say(`${words} as [rest]`, () => (c: Ctx) => ({ ...options(c), rest: true })),
  ]),
);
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
      s.it = yield* upTo ? callTokensUpTo(c, token.id, n, spot(c)) : c.callTokens(token.id, n, spot(c));
    },
  };
};

define('bullet', [
  say('{sentence}', ({ sentence: body }, _, said) => ({ label: withoutMarks(said), body })),
  say('{zone}< - |-| >{sentence}', ({ zone, sentence: body }) => ({ label: '', at: zone, body })),
  say('{sentence}. {sentences}', ({ sentence: first, sentences }, _, said) => ({
    label: withoutMarks(said),
    body: { ...first, steps: [...first.steps, ...sentences.flatMap(asSteps)] },
  })),
]);
define('bullet', []);
define('level', [
  say('{n} or more<| cards| or more>< - |-|: >{sentence}<.|>', ({ n, sentence: body }) => ({
    from: n,
    body,
  })),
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
  say("<this unit's|this card's>", () => ({ whose: 'me' as const, of: (c) => [c.self] })),
  say('<its|their>', () => ({ whose: 'me' as const, spokenOf: true as const, of: (_, s) => s.it })),
  say("{that}<'s|'>", ({ that }) => ({ whose: 'me' as const, spokenOf: true as const, of: that })),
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
/** Whether there is anything to choose, now or when the price has been paid. "It" is any of that then. */
function anyOf({ of, whose, wanted, quantity }: Slots['some'], c: Ctx, s: Scene): boolean {
  if (quantity.times && staysNothing(quantity.times, c, s)) return false;
  const mayCome = whose === 'me' && (wanted || s.unsure) ? s.payable(c) : [];
  const paid = wanted ? mayCome.filter((uid) => c.is(uid, wanted(c, s))) : mayCome;
  s.it = [...paid, ...of(c, s).filter((uid) => whose === 'me' || !c.g.has(uid, 'resist'))];
  return s.it.length > 0;
}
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
        done(whose, fate('help', 'harm'), (c, uids) => c.set(uids, { drive: digits }, until)),
  ),
  say(
    '{whose} [critical] <also |>becomes {digits}',
    ({ whose, digits }) =>
      (until) =>
        done(whose, fate('help', 'harm'), (c, uids) => c.set(uids, { critical: digits }, until)),
  ),
  say(
    '{whose} original [power] becomes {digits}',
    ({ whose, digits }) =>
      (until) =>
        done(whose, fate('help', 'harm'), (c, uids) => c.original(uids, { power: digits }, until)),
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
  say('your opponent cannot intercept', () => (until) => rule('opp', { noIntercept: true }, until)),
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
  ...(['this', 'that'] as const).map((whose) =>
    say(
      `when your opponent would call cards from <hand|their hand> to (gc) for the battle ${whose} unit attacked, they must call {n} or more at the same time`,
      ({ n }, text) => {
        const name = text.grant(
          cont('VC/RC', (c) => c.battle?.attacker === c.self && c.rule('opp', { guardAtLeast: n })),
        );
        return (until: Until) => simply((c, s) => c.grant(whose === 'this' ? c.self : s.it, name, until));
      },
    ),
  ),
  say('you cannot play orders', () => (until) => rule('me', { noOrders: true }, until)),
  say(
    '<you |>cannot bind cards with the same card name as this card from drop',
    () => (until) => simply((c) => c.rule('me', { staysInDrop: [c.name(c.self)] }, until)),
  ),
  say(
    'you cannot call <a card|cards> with the same card name as this <unit|card> from hand to (rc)',
    () => (until) => simply((c) => c.rule('me', { noCall: [c.name(c.self)] }, until)),
  ),
  say('you can play an additional order<| this turn>', () => (until) => rule('me', { moreOrders: 1 }, until)),
  say(
    'you can play {n} orders',
    ({ n }) =>
      (until) =>
        rule('me', { ordersPerTurn: n }, until),
  ),
  say(
    'you cannot play an order with the same card name as an order you played this turn',
    () => (until) => rule('me', { noOrderTwice: true }, until),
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
]);

define('step', [
  say('{lasting} {until}', ({ lasting, until }) => lasting(until)),
  say('{until}, {lastings}', ({ until, lastings }) => all(lastings.map((lasting) => lasting(until)))),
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
  say("{them} cannot [stand] during <the|their|its|your opponent's> next stand phase", ({ them }) =>
    done(them, fate('lose', 'harm'), (c, uids) => c.flag(uids, 'doesNotStand', 'opponentTurn')),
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
  say('move {them} to {spot}', ({ them, spot }) => ({
    ...idleFor(them),
    fate: fate('arrange', 'harm', 'Move'),
    *run(c, s): Flow {
      const { to, open } = spot(c) ?? {};
      for (const uid of them.of(c, s)) {
        const whose = c.card(uid).side === c.me ? 'me' : 'opp';
        const free = whose === 'me' ? c.open() : c.oppOpen();
        const circles = REAR_CIRCLES.filter(
          (circle) =>
            circle !== c.card(uid).circle &&
            (!open || free.includes(circle)) &&
            (Array.isArray(to) ? to.includes(circle) : !to || isFront(circle) === (to === 'front')),
        );
        const circle = circles.length
          ? yield* c.chooseCircle(whose, 'Move it to which circle?', circles)
          : null;
        if (circle) c.shift(uid, circle);
        s.it = [uid];
      }
    },
  })),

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
    '<you |>cannot <activate|pay the cost of> <the |>[act] abilities of <a card|cards|units|a unit> with the same card name as this <card|unit> until end of turn',
    () => simply((c) => c.rule('me', { noAct: [c.name(c.self)] }, 'turn')),
  ),
  say('put {them} into damage zone', ({ them }) =>
    done(them, fate('lose', 'harm', 'Choose'), (c, uids) => c.g.move(uids, 'damage', { by: c.cause })),
  ),

  // ── Choosing and looking ──
  say('choose {some}', ({ some }) => ({
    open: ['quantity'],
    idle: (c, s, after) => !some.among && (!anyOf(some, c, s) || comesToNothing(c, s.ahead(), after)),
    *run(c, s, after): Flow {
      const { quantity, distinct, together } = some;
      // "Choose a card from drop, and you may put it into soul" is one question: choosing none means no.
      const from = some.of(c, s);
      const vanguard = from.length === 1 && c.card(from[0]!).circle === 'V';
      const optional = after[0]?.may !== undefined && !vanguard;
      const options = {
        ...(yield* sizedBy(after, quantity, c, s)),
        ...(optional && { upTo: true }),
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
    },
  })),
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
  say('search the deck for {quantity} {card}', ({ quantity, card }) => searchingDeck(quantity, card)),
  say('search the deck for up to one {card}<, or | or |, >up to one {card2}', ({ card, card2 }) =>
    searchingDeck({ n: 1, upTo: true }, either(card, card2)),
  ),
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
    ({ place, quantity, card }, _, said) => searching(place, quantity, card, said, 'name'),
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
  say(
    'search the deck or {place} for up to one {card}<, or | or |, >up to one {card2}',
    ({ place, card, card2 }, _, said) => searching(place, { n: 1, upTo: true }, either(card, card2), said),
  ),
  say('search the deck or {place} for {quantity} {card}', ({ place, quantity, card }, _, said) =>
    searching(place, quantity, card, said),
  ),
  say('shuffle <the deck|it>', () => simply((c) => c.shuffle())),
  say('put the rest on the bottom of the deck<| in any order>', () => simply((c, s) => c.toBottom(s.left))),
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
    simply((c, s) => {
      s.it = c.draw(n);
    }),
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
  say('remove {them}', ({ them }) => done(them, fate('lose', 'harm', 'Remove'), (c, uids) => c.remove(uids))),
  say('put {them} into hand', ({ them }) =>
    done(them, fate('gain', 'harm', 'Take'), (c, uids) => c.toHand(uids)),
  ),
  say(
    "return {them} into <hand|your opponent's hand|their owner's hand|its owner's hand|their hand>",
    ({ them }) => done(them, fate('arrange', 'harm', 'Return'), (c, uids) => c.toHand(uids)),
  ),
  say('put {them} into soul', ({ them }) =>
    done(them, fate('lose', 'harm', 'To soul'), (c, uids) => c.toSoul(uids)),
  ),
  say('put {them} into drop', ({ them }) =>
    done(them, fate('lose', 'harm', 'To drop'), (c, uids) => c.toDrop(uids)),
  ),
  say('put {them} into order zone', ({ them }) =>
    done(them, fate('gain', 'harm', 'To order zone'), (c, uids) => c.toOrderZone(uids)),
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
  say('<discard the top card of the deck|put the top card of the deck into drop>', () =>
    simply((c) => void c.mill(1)),
  ),
  say('<discard|put> the top {n} cards of the deck<| into drop>', ({ n }) => simply((c) => void c.mill(n))),

  // ── Calling and riding ──
  say('call {them} to {spot}', ({ them, spot }) =>
    unlessAmended({
      fate: fate('call', 'harm', 'Call'),
      idle(c, s, after) {
        const isFull = spot(c)?.open && !c.open().length && !s.takes('rears', 'itself');
        if (isFull) s.it = [];
        return isFull || idleFor(them).idle(c, s, after);
      },
      possible: (c, s) => them.of(c, s).some((uid) => c.canCall(uid, spot(c))),
      open: ['stands'],
      *run(c, s, after): Flow {
        const where = spot(c);
        const stands = where?.rest && (yield* amendment(c, s, after, 'stands'));
        s.it = yield* c.call(them.of(c, s), { ...where, ...(stands && { rest: false }) });
      },
    }),
  ),
  say('call {them} to (gc)', ({ them }) => ({
    ...idleFor(them),
    possible: (c, s) => them.of(c, s).some((uid) => c.def(uid).kind === 'unit'),
    fate: fate('call', 'harm', 'Guard'),
    *run(c, s): Flow {
      s.it = them.of(c, s);
      yield* c.toGuard(s.it);
    },
  })),
  say('move {them} to (gc)', ({ them }) => ({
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

  // ── Units ──
  say('[stand] {them}', ({ them }) => ({
    ...done(them, fate('help', 'help', 'Stand'), (c, uids) => void c.stand(uids)),
    idle(c, s) {
      s.it = them.of(c, s);
      return !s.takes('rested') && !s.it.some((uid) => c.card(uid).rest);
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
  // As long as what it got before
  say('{them} also {gifts}', ({ them, gifts }) => ({
    fate: fate('help', 'help'),
    run: (c, s, after) => givingAlso(them, gifts, s.until).run(c, s, after),
  })),

  say('it gets +{digits} instead of +{digits2}', ({ digits, digits2 }) =>
    replacing('power', digits2, digits),
  ),

  // ── One of several things ──
  say('perform {n} of the following.{bullets}', ({ n, bullets }) => performing(n, bullets)),
  say('{lasting} {until} if {tests}', ({ lasting, until, tests }) => onlyIf(tests, [lasting(until)])),
  say('draw {n} <card|cards> if {tests}', ({ n, tests }) => onlyIf(tests, [simply((c) => void c.draw(n))])),
  say(
    'choose {quantity} {card} and {quantity2} {card2}<| each> from among them',
    ({ quantity, card, quantity2, card2 }) => ({
      *run(c, s, after): Flow {
        took(
          c,
          s,
          yield* askInTurn(
            c,
            s,
            s.left,
            [
              [quantity, card],
              [quantity2, card2],
            ],
            askedFor(c, s, s.left, after),
          ),
        );
      },
    }),
  ),
  say(
    'call {quantity} {tokenname} <token|tokens> to {spot} for <each|every> {count}',
    ({ quantity, tokenname, spot, count }) => calling({ ...quantity, times: count }, tokenname, spot),
  ),
  say('perform {n} of the following, and shuffle the deck.{bullets}', ({ n, bullets }) => {
    const step = performing(n, bullets);
    return step && all([step, simply((c) => c.shuffle())]);
  }),
  say('perform all of the following.{bullets}', ({ bullets }) => ({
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
  })),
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
  say('[counter-charge {digits}] or [energy-charge {digits2}]', ({ digits, digits2 }) =>
    oneOf(
      [`Counter-Charge ${digits}`, (c) => c.counterCharge(digits)],
      [`Energy-Charge ${digits2}`, (c) => c.energyCharge(digits2)],
    ),
  ),
  say('[soul-charge {digits}] or [energy-charge {digits2}]', ({ digits, digits2 }) =>
    oneOf(
      [`Soul-Charge ${digits}`, (c) => void c.soulCharge(digits)],
      [`Energy-Charge ${digits2}`, (c) => c.energyCharge(digits2)],
    ),
  ),
  say('[counter-charge {digits}] or [soul-charge {digits2}]', ({ digits, digits2 }) =>
    oneOf(
      [`Counter-Charge ${digits}`, (c) => c.counterCharge(digits)],
      [`Soul-Charge ${digits2}`, (c) => void c.soulCharge(digits2)],
    ),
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
  say('put the rest on the top or bottom of the deck<| in any order>', () => ({
    *run(c, s): Flow {
      yield* topOrBottom(c, s.left);
    },
  })),
  say('put the rest on the top of the deck<| in any order>', () => ({
    *run(c, s): Flow {
      c.toTop(yield* c.arrange('The first card ends up on top', s.left));
    },
  })),
  say('swap their positions', () => ({
    ...idleFor(spoken()),
    fate: fate('arrange', 'harm', 'Swap'),
    run: (c, s) => {
      if (s.it.length === 2) c.swap(s.it[0]!, s.it[1]!);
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
      s.it = yield* c.choose(from, { ...sized(quantity, c, s), by: 'opp', ...askedFor(c, s, from, after) });
    },
  })),
  say('your opponent chooses {quantity} of their {unit}', ({ quantity, unit }) => ({
    *run(c, s, after): Flow {
      const from = unitsOf(unit.rank, unit.which, 'opp')(c, s);
      s.it = yield* c.choose(from, { ...sized(quantity, c, s), by: 'opp', ...askedFor(c, s, from, after) });
    },
  })),
  say('<your opponent |>chooses {quantity} {card} from <drop|their drop>', ({ quantity, card }) => ({
    *run(c, s, after): Flow {
      const from = c.oppDrop(card(c, s));
      s.it = yield* c.choose(from, { ...sized(quantity, c, s), by: 'opp', ...askedFor(c, s, from, after) });
    },
  })),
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
    'choose <a total of |>{quantity}<| of them| of your units| of your rear-guards> instead of one',
    ({ quantity }) => amending({ quantity }),
  ),
  say('choose {quantity} {card} instead of one', ({ quantity }) => amending({ quantity })),
  say('choose all of your <rear-guards instead|units instead of three>', () =>
    amending({ quantity: { n: 99 } }),
  ),
  say('call {quantity} tokens instead of one', ({ quantity }) => amending({ quantity })),
  say('look at <the top |>{n} cards instead of {n2}<| cards>', ({ n }) => amending({ looks: n })),
  say('look at all of the deck instead of the top {n} cards', () => amending({ looks: 99 })),
  say('when you would call<| this card to (rc)>, you <may|can> call it as [stand] instead of [rest]', () =>
    amending({ stands: true }),
  ),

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
  say('choose a card from damage zone, and heal it', () => simply((c) => c.heal())),

  // ── Steps around others ──
  say('you may {steps}', ({ steps }, _, said) => ({
    idle: (c, s, after) => comesToNothing(c, s, steps, after),
    may: { run: (c, s, after) => inOrder(c, s, steps, after), steps },
    *run(c, s, after): Flow {
      const asked = s.agreed;
      s.agreed = false;
      if (asked ? !s.it.length : !(yield* c.confirm(question(said)))) return;
      s.accepted = true;
      yield* inOrder(c, s, steps, after);
    },
  })),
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
const searching = (place: Place, quantity: Quantity, card: Which, said: string, distinct?: 'name'): Step => ({
  open: ['quantity'],
  *run(c, s, after): Flow {
    const filter = card(c, s);
    const size = yield* sizedBy(after, quantity, c, s);
    const elsewhere = place.cards(c, s, filter);
    const zone = `Your ${/or (.*?) for /i.exec(said)![1]!}`;
    const several = size.n !== 1 && elsewhere.length > 0;
    const zones = [...(elsewhere.length ? [zone] : []), several ? `${zone} and deck` : 'Your deck'];
    const [pick] = yield* c.option('Where do you search?', zones);
    const deck = pick === zones.length - 1;
    s.seen = deck ? [...(several ? elsewhere : []), ...c.deck()] : elsewhere;
    if (deck) s.searched = true;
    took(
      c,
      s,
      yield* chooseAmong(c, s.seen, filter, {
        ...size,
        ...askedFor(c, s, s.seen, after),
        ...(distinct && { distinct }),
      }),
    );
  },
});
