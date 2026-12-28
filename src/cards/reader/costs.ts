/** What stands in the brackets after [COST]. */
import type { Cost } from '#engine/abilities.ts';
import {
  counterBlast,
  custom,
  discard,
  either,
  energyBlast,
  type Home,
  howMany,
  move,
  moveSelf,
  restSelf,
  restUnits,
  retire,
  retireSelf,
  reveal,
  SENDING,
  send,
  sending,
  soulBlast,
  soulBlastSome,
} from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Intent, Verb } from '#engine/questions.ts';
import type { Zone } from '#engine/types.ts';
import { milling, moveFrom, removeKin, restFrom, spared } from '../scripts/phrases.ts';
import { both } from './cards.ts';
import { define, say } from './phrases.ts';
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
  say('soul-blast {digits} <cards |>with different <grades|grade>', ({ digits }) => [
    soulBlast(digits, undefined, { distinct: 'grade' }),
  ]),
  say('discard {n} {card} from hand', ({ n, card }) => [paidWith(card, (f) => discard(n, f))]),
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
  say('put this unit and another {unit} into soul', ({ unit }) => [
    moveSelf('soul'),
    paidWith(unit.which, (f) => move(1, 'rears', 'soul', { ...f, other: true })),
  ]),
  say('bind {n} <of your |>{unit}', ({ n, unit }) =>
    unit.rank === 'rears' ? [paidWith(unit.which, (f) => move(n, 'rears', 'bind', f))] : undefined,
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
  ...HOMES.map(([words, home]) =>
    say(`put another {unit} ${words}`, ({ unit }) =>
      unit.rank === 'rears' || unit.rank === 'units'
        ? [paidWith(unit.which, (f) => move(1, 'rears', home, { ...f, other: true }))]
        : undefined,
    ),
  ),
  ...HOMES.map(([words, home]) =>
    say(`put {n} <of your |>{unit} ${words}` as '{n}{unit}', ({ n, unit }) =>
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

/** Some cards can only be bound for the cost of a [Fantôme Skill] ability. */
const BINDABLE: Which = (c) => ({
  where: (uid) => !c.g.has(uid, 'cannotBeBound') || uid === c.self || (c as Ctx).isFantomeSkill,
});
/** Cards from a pile, or from any of several places. */
function sent(n: number, card: Which, place: Place, home: Home, faceDown = false): Cost[] | undefined {
  if (place.whose !== 'me' || place.among) return undefined;
  if (home === 'bind') card = both(card, BINDABLE);
  const { pile, zones } = place;
  if (pile === 'hand' && home === 'drop') return [paidWith(card, (f) => discard(n, f))];
  if (pile) return [paidWith(card, (f) => move(n, pile, home, f, { faceDown }))];
  const label = sending(howMany('card', n), home, zones);
  return [moveFrom(label, (c) => place.cards(c, none, card(c, none)), home, { n, faceDown })];
}

/** What is done with cards to pay with them, in the words of the button and of the question which ones. */
interface Payment {
  says: (what: string, from?: readonly Zone[]) => string;
  verb: Verb;
  intent?: Intent;
  pay: (c: Ctx, uids: number[]) => void;
}
const going = (to: Home): Payment => ({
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
const ANY = Number.POSITIVE_INFINITY;
function some(
  what: 'card' | 'rear-guard',
  { min, max }: Amount,
  { says, verb, intent = 'lose', pay }: Payment,
  from: (c: Ctx) => number[],
  zones?: readonly Zone[],
): Cost[] {
  const prompt = says(howMany(what, min, max), zones);
  return [
    custom(
      prompt,
      (c) => from(c).length >= min,
      function* (c) {
        pay(c, yield* c.choose(from(c), { min, n: max, intent, verb, prompt }));
      },
    ),
  ];
}
const someUnits = (amount: Amount, payment: Payment, which: Which): Cost[] =>
  some('rear-guard', amount, payment, (c) => c.rears(which(c, none)));
const someFrom = (place: Place, amount: Amount, payment: Payment, card: Which): Cost[] =>
  some('card', amount, payment, (c) => place.cards(c, none, card(c, none)), place.zones);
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
  say('put up to {n} {card} from {place} on the bottom of the deck<| in any order>', ({ n, card, place }) =>
    someFrom(place, { min: 0, max: n }, going('bottom'), card),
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
  say('reveal any number of {card} from hand', ({ card }) =>
    some('card', { min: 1, max: ANY }, REVEALED, (c) => c.hand(card(c, none))),
  ),
  say('put {n} grade {n2} card on the bottom of the deck from face up damage zone cards', ({ n, n2 }) =>
    some('card', { min: n, max: n }, going('bottom'), (c) => c.damage({ up: true, grade: n2 })),
  ),
  say('counter-blast one or more cards', () => {
    const open = (c: Ctx): number => c.damage({ up: true }).length;
    return [
      custom(
        'Counter-Blast one or more cards',
        (c) => open(c) > 0,
        function* (c) {
          const most = open(c);
          const [n = 0] =
            most > 1
              ? yield* c.option(
                  'Counter-Blast',
                  Array.from({ length: most }, (_x, i) => `${i + 1}`),
                )
              : [0];
          yield* c.pay([counterBlast(n + 1)]);
        },
      ),
    ];
  }),
  say('bind <a|an> {card} from {place} face<-| >down', ({ card, place }) =>
    sent(1, card, place, 'bind', true),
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
    ),
  ]),
  say('[rest] another {unit}', ({ unit }) => [
    paidWith(unit.which, (f) => restUnits(1, { ...f, other: true })),
  ]),
  say('put all {unit} into soul', ({ unit }) => {
    const all = (c: Ctx): number[] => c.rears(unit.which(c, none));
    return [
      custom(
        'Put all those rear-guards into soul',
        (c) => all(c).length > 0,
        (c) => send(c, all(c), 'soul'),
      ),
    ];
  }),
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
define('costlist', [
  say('{cost}', ({ cost }) => cost),
  say('{cost}< & | and |, >{costlist}', ({ cost, costlist }) => [...cost, ...costlist]),
  say('{cost} or {cost2}', ({ cost, cost2 }) => [either(cost, cost2)]),
]);
define('costs', [
  say('[cost][{costlist}]', ({ costlist }) => costlist),
  say('[cost][{costlist}] or [{costlist2}]', ({ costlist, costlist2 }) => [either(costlist, costlist2)]),
]);
