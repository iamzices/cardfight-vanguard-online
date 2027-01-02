/** What stands in the brackets after [COST]. */
import type { Cost } from '#engine/abilities.ts';
import {
  anyNumber,
  counterBlast,
  custom,
  discard,
  either,
  energyBlast,
  type Home,
  howMany,
  move,
  moveSelf,
  rest,
  restSelf,
  restUnits,
  retire,
  retireSelf,
  reveal,
  SENDING,
  saying,
  selfDamage,
  send,
  sending,
  soulBlast,
  soulBlastSome,
} from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Intent, Verb } from '#engine/questions.ts';
import { mayRide } from '#engine/rides.ts';
import type { Zone } from '#engine/types.ts';
import { milling, moveFrom, removeKin, restFrom, spared } from '../scripts/phrases.ts';
import { both } from './cards.ts';
import { define, say, spell } from './phrases.ts';
import { type Place, Scene, type Which } from './slots.ts';

const none = new Scene();
/** A cost for cards whose description may depend on the match. */
function paidWith(which: Which, make: (filter: Filter) => Cost): Cost {
  const { label } = make({});
  const now = (c: Parameters<Cost['can']>[0]): Cost => make(which(c, none));
  return {
    label,
    needs: (c) => now(c).needs?.(c) ?? {},
    can: (c) => now(c).can(c),
    pay: (c) => now(c).pay(c),
    ...(make({}).prices && { prices: (c) => now(c).prices!(c) }),
  };
}

const HOMES: [string, Home][] = [
  ['into <soul|your soul>', 'soul'],
  ['into <drop|drop zone>', 'drop'],
  ['into <bind|bind zone>', 'bind'],
  ['on the bottom of the deck<| in any order>', 'bottom'],
  ['into hand', 'hand'],
  ['into order zone', 'order'],
  ['into damage zone<| face up>', 'damage'],
];
const THIS = '<this card|this unit>';

define('cost', [
  say('counter-blast {digits}', ({ digits }) => [counterBlast(digits)]),
  say('soul-blast {digits}', ({ digits }) => [soulBlast(digits)]),
  say('energy-blast {digits}', ({ digits }) => [energyBlast(digits)]),
  say('counter-blast {digits} or energy-blast {digits2}', ({ digits, digits2 }) => [
    either([counterBlast(digits)], [energyBlast(digits2)]),
  ]),
  say('discard the top card of the deck', () => [milling(1)]),
  say('discard the top {n} cards of the deck', ({ n }) => [milling(n)]),
  say('soul-blast {digits} {card}', ({ digits, card }) => [paidWith(card, (f) => soulBlast(digits, f))]),
  say('soul-blast {digits} {card} with {names} in their different card name', ({ digits, card, names }) => [
    paidWith(
      both(card, () => ({ has: names })),
      (f) => soulBlast(digits, f, { distinct: 'name' }),
    ),
  ]),
  say('soul-blast {digits} <cards |>with different <grades|grade>', ({ digits }) => [
    soulBlast(digits, undefined, { distinct: 'grade' }),
  ]),
  say('discard {n} {card} from hand', ({ n, card }) => [paidWith(card, (f) => discard(n, f))]),
  say('discard {n} {card} from hand{tail}', ({ n, card, tail }) => [
    paidWith(both(card, tail), (f) => discard(n, f)),
  ]),
  say('<[rest]|rest>< this unit| this card|>', () => [restSelf()]),
  say('<[rest]|rest> {n} <of your |>{unit}', ({ n, unit }) =>
    unit.rank === 'vanguard' ? undefined : [paidWith(unit.which, (f) => restUnits(n, f))],
  ),
  say('retire this unit', () => [retireSelf()]),
  say('retire {n} {tokenname} <token|tokens>', ({ n, tokenname }) => [retire(n, { name: tokenname })]),
  say('retire {n} <of your |>{unit}', ({ n, unit }) =>
    unit.rank === 'vanguard' ? undefined : [paidWith(unit.which, (f) => retire(n, f))],
  ),
  say('retire another {unit}', ({ unit }) => [paidWith(unit.which, (f) => retire(1, { ...f, other: true }))]),
  ...HOMES.map(([words, home]) => say(`put ${THIS} ${words}`, () => [moveSelf(home)])),
  say('put {n} {card} from {place} into damage zone face down', ({ n, card }) => [
    paidWith(card, (f) => move(n, 'hand', 'damage', f, { faceDown: true })),
  ]),
  say('put the top card of the deck into damage zone', () => [selfDamage()]),
  say('put this unit and another {unit} into soul', ({ unit }) => [
    moveSelf('soul'),
    paidWith(unit.which, (f) => move(1, 'rears', 'soul', { ...f, other: true })),
  ]),
  say('bind {n} <of your |>{unit}', ({ n, unit }) =>
    unit.rank === 'rears' || unit.rank === 'units'
      ? [paidWith(unit.which, (f) => move(n, 'rears', 'bind', f))]
      : undefined,
  ),
  say(`bind ${THIS}`, () => [moveSelf('bind')]),
  say(`bind ${THIS} face<-| >down`, () => [moveSelf('bind', { faceDown: true })]),
  say(`remove ${THIS}`, () => [moveSelf('removed')]),
  say('discard this card', () => [moveSelf('drop')]),
  say(`return ${THIS} into hand`, () => [moveSelf('hand')]),
  ...HOMES.map(([words, home]) =>
    say(`put {n} {card} from {place} ${words}` as '{n}{card}{place}', ({ n, card, place }) =>
      sent(n, card, place, home),
    ),
  ),
  say(
    'put <a total of |>{n} {card} with {names} in their different card name from {place} into soul',
    ({ n, card, names, place }) =>
      sent(
        n,
        both(card, () => ({ has: names })),
        place,
        'soul',
        { distinct: 'name' },
      ),
  ),
  ...HOMES.map(([words, home]) =>
    say(`put another {unit} ${words}`, ({ unit }) =>
      unit.rank === 'rears' || unit.rank === 'units'
        ? [paidWith(unit.which, (f) => move(1, 'rears', home, { ...f, other: true }))]
        : undefined,
    ),
  ),
  ...HOMES.map(([words, home]) =>
    say(`<put|return> {n} <of your |>{unit} ${words}` as '{n}{unit}', ({ n, unit }) =>
      unit.rank === 'rears' ? [paidWith(unit.which, (f) => move(n, 'rears', home, f))] : undefined,
    ),
  ),
  say('bind <a total of |>{n} {card} from {place}', ({ n, card, place }) => sent(n, card, place, 'bind')),
  say('bind <a total of |>{n} or more {card}<| in total> from {place}', ({ n, card, place }) =>
    binding({ min: n, max: ANY }, card, place),
  ),
  say(
    'bind <a total of |>{n} or more, up to {n2} {card}<| in total> from {place}',
    ({ n, n2, card, place }) => binding({ min: n, max: n2 }, card, place),
  ),
  say(
    'remove a card with {names} in its different card name from this unit from hand, soul, or drop',
    ({ names }) => [removeKin(names[0]!)],
  ),
  say('remove {n} {card} from {place}', ({ n, card, place }) =>
    sent(n, card, place, 'removed')?.map((cost) => (n === 1 ? spared(cost) : cost)),
  ),
  say('reveal {n} {card} from hand', ({ n, card }) => [paidWith(card, (f) => reveal(n, 'hand', f))]),
  say('reveal {n} {card} from ride deck', ({ n, card }) => [paidWith(card, (f) => reveal(n, 'rideDeck', f))]),
]);

const BINDABLE: Which = (c) => ({ where: (uid) => (c as Ctx).mayBind(uid, true) });
/** A card from hand only if so many others are left in it. */
const sparing =
  (n: number): Which =>
  (c) => ({ where: (uid) => c.card(uid).zone !== 'hand' || c.handSize > n });
/** Cards from a pile, or from any of several places. */
function sent(
  n: number,
  card: Which,
  place: Place,
  home: Home,
  options: { faceDown?: boolean; distinct?: 'name' } = {},
): Cost[] | undefined {
  if (place.whose !== 'me' || place.among) return undefined;
  if (home === 'bind') card = both(card, BINDABLE);
  const { pile, zones } = place;
  // The Buddy Soul of a card has words of its own.
  if (zones.includes('gauge')) return undefined;
  if (pile === 'hand' && home === 'drop') return [paidWith(card, (f) => discard(n, f))];
  if (pile) return [paidWith(card, (f) => move(n, pile, home, f, options))];
  const label = sending(howMany('card', n), home, zones);
  return [moveFrom(label, (c) => place.cards(c, none, card(c, none)), home, { n, ...options })];
}

/** What is done with cards to pay with them, in the words of the button and of the question which ones. */
export interface Payment {
  says: (what: string, from?: readonly Zone[]) => string;
  verb: Verb;
  intent?: Intent;
  /** There is something to gain for each of them. */
  each?: true;
  pay: (c: Ctx, uids: number[]) => void;
}
export const going = (to: Home): Payment => ({
  says: (what, from) => sending(what, to, from),
  verb: SENDING[to].verb,
  pay: (c, uids) => send(c, uids, to),
});
const RETIRED: Payment = {
  says: (what) => `Retire ${what}`,
  verb: 'Retire',
  pay: (c, uids) => {
    c.paid.retire.push(...uids);
    c.retire(uids);
  },
};
const DISCARDED: Payment = {
  says: (what) => `Discard ${what}`,
  verb: 'Discard',
  pay: (c, uids) => {
    c.paid.discard.push(...uids);
    c.toDrop(uids);
  },
};
/** The whole hand. How many cards that has to be is for the text to say. */
const wholeHand = (isEnough: (c: Ctx) => boolean): Cost =>
  custom(
    'Discard your hand',
    isEnough,
    (c) => DISCARDED.pay(c, c.hand()),
    (c) => ({ fromHand: c.hand().length }),
  );
const RESTED: Payment = { says: (what) => `Rest ${what}`, verb: 'Rest', each: true, pay: rest };
/** What becomes of the unit then is for the effect to say. */
const CHOSEN: Payment = {
  says: (what) => `Choose ${what}`,
  verb: 'Choose',
  pay: (c, uids) => void c.paid.other.push(...uids),
};
const REVEALED: Payment = {
  says: (what) => `Reveal ${what}`,
  verb: 'Reveal',
  pay: (c, uids) => {
    c.paid.reveal.push(...uids);
    c.reveal(uids);
  },
};
/** "One or more", "up to three" or "two or more, up to four": as many as the player wants. */
type Amount = { min: number; max: number };
export const ANY = Number.POSITIVE_INFINITY;
export function some(
  what: 'card' | 'rear-guard',
  { min, max }: Amount,
  { says, verb, intent = 'lose', each, pay }: Payment,
  from: (c: Ctx) => number[],
  zones?: readonly Zone[],
): Cost[] {
  const prompt = says(howMany(what, min, max), zones);
  return [
    custom(
      prompt,
      (c) => from(c).length >= min,
      function* (c) {
        pay(c, yield* c.choose(from(c), { min, n: max, intent, verb, prompt, ...(each && { each }) }));
      },
    ),
  ];
}
export const someUnits = (amount: Amount, payment: Payment, which: Which): Cost[] =>
  some('rear-guard', amount, payment, (c) => c.rears(which(c, none)));
export const someFrom = (place: Place, amount: Amount, payment: Payment, card: Which): Cost[] =>
  some('card', amount, payment, (c) => place.cards(c, none, card(c, none)), place.zones);
/** "[put all rear-guards in the same column as this unit into soul]" */
const allUnits = ({ says, pay }: Payment, which: Which): Cost[] => {
  const all = (c: Ctx): number[] => c.rears(which(c, none));
  return [
    custom(
      says('all those rear-guards'),
      (c) => all(c).length > 0,
      (c) => pay(c, all(c)),
      (c) => ({ rears: all(c).length }),
    ),
  ];
};
/** Cards that are bound in any number are often what the effect counts, so to give up few of them is no aim. */
const binding = (amount: Amount, card: Which, place: Place): Cost[] =>
  someFrom(place, amount, { ...going('bind'), intent: 'arrange' }, both(card, BINDABLE));
define('cost', [
  say('put {n} or more {unit} into soul', ({ n, unit }) =>
    someUnits({ min: n, max: ANY }, going('soul'), unit.which),
  ),
  say('retire {n} or more, up to {n2} {unit}', ({ n, n2, unit }) =>
    someUnits({ min: n, max: n2 }, RETIRED, unit.which),
  ),
  say('retire {n} or more <of your |>{unit}', ({ n, unit }) =>
    someUnits({ min: n, max: ANY }, RETIRED, unit.which),
  ),
  say('[rest] any number of <your |of your |>{unit}', ({ unit }) =>
    someUnits(
      { min: 1, max: ANY },
      RESTED,
      both(unit.which, () => ({ stand: true })),
    ),
  ),
  say('put up to {n} {card} from {place} on the bottom of the deck<| in any order>', ({ n, card, place }) =>
    someFrom(place, { min: 0, max: n }, going('bottom'), card),
  ),
  say('choose {n} <of your |>{unit}', ({ n, unit }) =>
    unit.rank === 'vanguard' ? undefined : someUnits({ min: n, max: n }, CHOSEN, unit.which),
  ),
  say('[rest] {n} {card} from order zone', ({ n, card }) => [
    restFrom(`Rest ${howMany('order', n)}`, (c) => c.orderZone({ ...card(c, none), stand: true }), n),
  ]),
]);
/** "[Reveal a normal unit from hand, and put it on the bottom of the deck]" */
const returned = (n: number, card: Which, onTop: boolean): Cost[] => {
  const what = howMany('card', n);
  const prompt = onTop ? `Put ${what} on the top of the deck` : sending(what, 'bottom', ['hand']);
  return [
    custom(
      prompt,
      (c) => c.hand(card(c, none)).length >= n,
      function* (c) {
        const verb = onTop ? 'To the top' : 'To the bottom';
        const cards = yield* c.choose(c.hand(card(c, none)), { n, intent: 'lose', verb, prompt });
        c.reveal(cards);
        if (onTop) c.toTop(cards);
        else c.toBottom(cards);
        c.paid.other.push(...cards);
      },
    ),
  ];
};
define('cost', [
  say('soul-blast up to {n} cards', ({ n }) => [soulBlastSome(0, n)]),
  say('call a {card} from hand to (rc)', ({ card }) => [
    custom(
      'Call a card from hand',
      (c) => c.hand(both(card, () => ({ unit: true }))(c, none)).length > 0,
      function* (c) {
        c.paid.other.push(...(yield* c.callFrom(c.hand(both(card, () => ({ unit: true }))(c, none)))));
      },
    ),
  ]),
  say('discard up to {n} {card} from hand', ({ card, n }) =>
    some('card', { min: 1, max: n }, DISCARDED, (c) => c.hand(card(c, none))),
  ),
  // All of them may also be none (11.7.3).
  say('discard all cards from hand', () => [wholeHand(() => true)]),
  say(
    '<hand has one or more cards, and discard all of the cards in hand|discard all cards from hand with one or more cards>',
    () => [wholeHand((c) => c.hand().length > 0)],
  ),
  // Both parts may take a card from hand, and so the one that asks for a particular card comes first.
  say('discard {n} {card} from hand & put {n2} {card2} from {place} into soul', (g) => {
    const others = sent(g.n2, both(g.card2, sparing(g.n)), g.place, 'soul');
    return others && [...others, paidWith(g.card, (f) => discard(g.n, f))];
  }),
  say('reveal any number of {card} from hand', ({ card }) =>
    some('card', { min: 1, max: ANY }, REVEALED, (c) => c.hand(card(c, none))),
  ),
  say('put {n} grade {n2} card on the bottom of the deck from face up damage zone cards', ({ n, n2 }) =>
    some('card', { min: n, max: n }, going('bottom'), (c) => c.damage({ up: true, grade: n2 })),
  ),
  say('counter-blast one or more cards', () => [anyNumber('Counter-Blast one or more cards', counterBlast)]),
  say('energy-blast any number', () => [anyNumber('Energy-Blast any number', energyBlast)]),
  say('bind <a|an> {card} from {place} face<-| >down', ({ card, place }) =>
    sent(1, card, place, 'bind', { faceDown: true }),
  ),
  say('put {n} {unit} with {names} in their different card name into soul', ({ n, unit, names }) => [
    paidWith(
      both(unit.which, () => ({ has: names })),
      (f) => move(n, 'rears', 'soul', f, { distinct: 'name' }),
    ),
  ]),
  say('reveal this card from hand', () => [
    custom(
      'Reveal this card',
      (c) => c.unmoved && c.card(c.self).zone === 'hand',
      (c) => void c.reveal(c.self),
      () => ({}),
    ),
  ]),
  say('put any number of {card} from {place} into drop', ({ card, place }) =>
    someFrom(place, { min: 1, max: ANY }, going('drop'), card),
  ),
  say(
    'choose up to {n} {card} from {place} & put them on the bottom of the deck<| in any order>',
    ({ n, card, place }) => someFrom(place, { min: 1, max: n }, going('bottom'), card),
  ),
  say('reveal this card', () => [
    custom(
      'Reveal this card',
      (c) => c.unmoved,
      (c) => void c.reveal(c.self),
      () => ({}),
    ),
  ]),
  say('ride this card', () => [
    custom(
      'Ride this card',
      (c) => c.unmoved && mayRide(c.g, c.me, c.self, c.cause),
      (c) => c.ride(c.self),
    ),
  ]),
  say('[rest] another {unit}', ({ unit }) => [
    paidWith(unit.which, (f) => restUnits(1, { ...f, other: true })),
  ]),
  say('[rest] this unit and {n} of your {unit}', ({ n, unit }) =>
    unit.rank === 'rears' ? [restSelf(), paidWith(unit.which, (f) => restUnits(n, f))] : undefined,
  ),
  say('put all {unit} into soul', ({ unit }) => allUnits(going('soul'), unit.which)),
  say('you have one or more {unit}, and put all of them into soul', ({ unit }) =>
    allUnits(going('soul'), unit.which),
  ),
  say('retire all {unit}', ({ unit }) => allUnits(RETIRED, unit.which)),
  say('put {n} or more {card} from {place} into drop', ({ n, card, place }) =>
    someFrom(place, { min: n, max: ANY }, going('drop'), card),
  ),
  say('soul-blast {digits}< cards|> other than this card', ({ digits }) => [
    soulBlast(digits, { other: true }),
  ]),
  say('bind another {card} from {place}', ({ card, place }) =>
    sent(
      1,
      both(card, () => ({ other: true })),
      place,
      'bind',
    ),
  ),
  say('bind another {unit}', ({ unit }) => [
    paidWith(unit.which, (f) => move(1, 'rears', 'bind', { ...f, other: true })),
  ]),
  say(
    'reveal {n} {card} from hand, and put <it|them> on the <bottom|top> of the deck<| in any order>',
    ({ n, card }, _, said) => returned(n, card, /top of the deck/i.test(said)),
  ),
  say('[rest] {n} <of your |>{unit} with {names} in their different card name', ({ n, unit, names }) => [
    paidWith(
      both(unit.which, () => ({ has: names })),
      (f) => restUnits(n, f, { distinct: 'name' }),
    ),
  ]),
]);
define('cost', [spell(/say ([^\][]+)(?=\])/iy, ([, words]) => [saying(`Say "${words}"`)])]);
define('costlist', [
  say('{cost}', ({ cost }) => cost),
  say('{cost}< & | and |, >{costlist}', ({ cost, costlist }) => [...cost, ...costlist]),
  say('{cost} or {cost2}', ({ cost, cost2 }) => [either(cost, cost2)]),
  say('{cost} or {cost2}, & {costlist}', ({ cost, cost2, costlist }) => [either(cost, cost2), ...costlist]),
]);
define('costs', [
  say('[cost][{costlist}]', ({ costlist }) => costlist),
  say('[cost][{costlist}] or [{costlist2}]', ({ costlist, costlist2 }) => [either(costlist, costlist2)]),
]);
