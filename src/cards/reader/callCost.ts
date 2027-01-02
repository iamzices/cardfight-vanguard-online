/** What some units cost whenever they are called to (RC) (17.16.8), and the cards that go beneath them for it. */
import { callCost } from '#engine/abilities.ts';
import { custom, either, payGauge } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import { BUDDY_SOUL } from '#engine/state.ts';
import { both } from './cards.ts';
import { type Payment, someFrom, someUnits } from './costs.ts';
import { callingTo } from './effects.ts';
import { define, say } from './phrases.ts';
import { Scene, type Which } from './slots.ts';

const none = new Scene();

const PAY = 'pay {n} <gauge|gauges>';
const ON_TOP = 'put this card on top of <a|an> {unit}';
const rears =
  (which: Which) =>
  (c: Parameters<Which>[0]): number[] =>
    c.rears(which(c, none));
define('callcost', [
  // What goes into the Buddy Soul comes first, and gauge is paid last (17.16.8.2).
  say(`[call cost][${PAY} & {costlist}]` as '{n}{costlist}', ({ n, costlist }) =>
    callCost([...costlist, payGauge(n)]),
  ),
  say('[call cost][{costlist}]', ({ costlist }) => callCost(costlist)),
  say(`[call cost][${ON_TOP}]` as '{unit}', ({ unit }) => callCost([], rears(unit.which))),
  say(`[call cost][${PAY} & ${ON_TOP}]` as '{n}{unit}', ({ n, unit }) =>
    callCost([payGauge(n)], rears(unit.which)),
  ),
]);
define('entry', [
  say('{callcost}', ({ callcost }) => [callcost]),
  say('{entry}\n{callcost}', ({ entry, callcost }) => [...entry, callcost]),
]);

define('spot', [
  say('{spot} without paying its [call cost]', ({ spot }) => (c, s) => ({ ...spot(c, s), costless: true })),
]);
define('step', [
  say('call {them} on top of this unit without paying its [call cost]', ({ them }) =>
    callingTo(them, (c) => ({ onTopOf: c.self, costless: true })),
  ),
]);
define('test', [
  say("this <card's|unit's> [call cost] was paid", () => (c) => {
    const { event } = c as Ctx;
    return event?.type === 'placed' && event.uid === c.self && !!event.paid;
  }),
]);

const beneath = (faceDown = false): Payment => ({
  says: (what, from) => `Put ${what}${from ? ` from ${from.join(' or ')}` : ''} into its Buddy Soul`,
  verb: 'To Buddy Soul',
  intent: 'arrange',
  // The unit is not on its circle yet. They arrive there together (17.16.8.5.3).
  pay(c, uids) {
    c.paid.other.push(...uids);
    c.g.move(uids, 'gauge', { by: c.cause, up: !faceDown, gauge: { name: BUDDY_SOUL, of: c.self } });
  },
});
const BENEATH = beneath();
const ITS = "into <this card's|this unit's> buddy soul";
const topCard = custom(
  'Put the top card into its Buddy Soul',
  (c) => c.deck({ other: true }).length > 0,
  (c) => BENEATH.pay(c, c.top(1)),
);
/** The unit itself is no longer where it was. */
const another = (card: Which): Which => both(card, () => ({ other: true }));
define('cost', [
  say(`put the top card of the deck ${ITS}` as '', () => [topCard]),
  say(
    `put {n} {card} from {place} ${ITS}<| face down>` as '{n}{card}{place}',
    ({ n, card, place }, _, said) =>
      someFrom(place, { min: n, max: n }, beneath(/face down$/i.test(said)), another(card)),
  ),
  say(
    `put the top card of the deck or {n} {card} from {place} ${ITS}` as '{n}{card}{place}',
    ({ n, card, place }) => [either([topCard], someFrom(place, { min: n, max: n }, BENEATH, another(card)))],
  ),
  say(`put {n} or more, up to {n2} {unit} ${ITS}` as '{n}{n2}{unit}', ({ n, n2, unit }) =>
    someUnits({ min: n, max: n2 }, BENEATH, unit.which),
  ),
  say(
    `put {n} {unit} and {n2} {unit2} each from your (rc) ${ITS}` as '{n}{unit}{n2}{unit2}',
    ({ n, unit, n2, unit2 }) => [
      ...someUnits({ min: n, max: n }, BENEATH, unit.which),
      ...someUnits({ min: n2, max: n2 }, BENEATH, unit2.which),
    ],
  ),
]);
