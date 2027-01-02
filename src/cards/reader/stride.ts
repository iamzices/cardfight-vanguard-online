/** Stride: G units and what they cost, the G zone, and abilities that wait for either. */
import { type Cost, cont, stride } from '#engine/abilities.ts';
import { custom, discardGrades, howMany, turnUp } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Query } from '#engine/query.ts';
import type { EventOf } from '#engine/state.ts';
import { backToRideDeck, fromRear, ritual, sameName } from '../scripts/phrases.ts';
import { TOKENS } from './effects.ts';
import { define, say } from './phrases.ts';
import { type Head, Scene, type Slots, type State, type Test } from './slots.ts';
import { done, fate, simply, spoken } from './steps.ts';
import { more, on } from './timings.ts';

const none = new Scene();
const STRIDE = '<[stride]|stride>';

// ── What a stride costs ──────────────────────────────────────────────────────────────────────────

define('entry', [
  say(
    `[stride]<- | - |->stride step<-| - >{costs}, and ${STRIDE} this card on your (vc) from face down<.|>` as '{costs}',
    ({ costs }) => [stride(...costs)],
  ),
]);
define('cost', [
  say(
    'choose one or more cards<| from hand> with the sum of their grades being {n} or greater<| from hand>, and discard them',
    ({ n }) => [discardGrades(n)],
  ),
  say('turn {n} <card|cards> from g zone face up', ({ n }) => [turnUp(n)]),
  say('turn {n} <card|cards> with the same card name as this unit from g zone face up', ({ n }) => [
    turnUp(n, (c) => ({ where: (uid) => sameName(c, uid, c.self) })),
  ]),
]);

const isStride = (e: EventOf<'discarded'>, c: Ctx): boolean =>
  e.by !== null && c.g.ability(e.by)?.kind === 'stride';
define('event', [
  say(
    `when this card is discarded from hand <while paying the cost for|for the cost of> ${STRIDE}` as '',
    () => on('discarded', true, 'anywhere', isStride),
  ),
  say(
    `when this card is discarded from hand while riding a grade 3<| card> from <the |>ride deck or paying the cost for ${STRIDE}` as '',
    () => on('discarded', true, 'anywhere', (e, c) => isStride(e, c) || (e.forRide && c.vgGrade === 2)),
  ),
  say(`when your g unit ${STRIDE}<| during your turn>{hows}` as '{hows}', ({ hows }) =>
    more(
      on('placed', false, null, (e, c) => e.how === 'stride' && e.side === c.me),
      hows,
    ),
  ),
]);
define('state', [
  say(
    `while you are paying the cost for ${STRIDE}, this card may be discarded as a grade 3` as '',
    (): State => (c) => c.flag(c.self, 'stridesAsThree'),
  ),
]);

define('entry', [
  say(`[cont]:this card can only be ${STRIDE} if {tests}<.|>` as '{tests}', ({ tests }) => [
    cont('gzone', (c) => {
      if (!tests(c, new Scene())) c.flag(c.self, 'cannotStride');
    }),
  ]),
  say('[cont]:this card can only be ridden if {tests}<.|>', ({ tests }) =>
    (['hand', 'ride'] as const).map((zone) =>
      cont(zone, (c) => {
        if (!tests(c, new Scene())) c.flag(c.self, 'cannotBeRidden');
      }),
    ),
  ),
]);
define('state', [say(`you can ${STRIDE}` as '', (): State => (c) => c.rule('me', { strides: true }))]);

// Cards that go back to the ride deck, where they came from
const WERE_THERE = 'that <was|were> in <the |>ride deck';
const BACK = 'into <the |>ride deck face up';
const backToIt = ({ n, card, place }: Pick<Slots, 'n' | 'card' | 'place'>): Cost[] => {
  const from = (c: Ctx): number[] =>
    place.cards(c, none, card(c, none)).filter((uid) => c.card(uid).home === 'ride');
  const prompt = `Put ${howMany('card', n)} into the ride deck`;
  return [
    custom(
      prompt,
      (c) => from(c).length >= n,
      function* (c) {
        const cards = yield* c.choose(from(c), { n, intent: 'arrange', verb: 'Return', prompt });
        c.g.move(cards, 'ride', { by: c.cause });
      },
    ),
  ];
};
define('cost', [
  say(`put this card ${WERE_THERE} ${BACK}` as '', () => [backToRideDeck]),
  say(`put <a total of |>{n} {card} from {place} ${WERE_THERE} ${BACK}` as '{n}{card}{place}', backToIt),
  say(`put {n} {card} ${WERE_THERE} from {place} ${BACK}` as '{n}{card}{place}', backToIt),
]);

// ── The G zone ───────────────────────────────────────────────────────────────────────────────────

/** Cards that say how many G units have to be face up, and how many grade 1 cards have to be in the drop zone. */
export const also = (head: Head, test: Test): Head => ({
  ...head,
  if: (c, s) => (!head.if || head.if(c, s)) && test(c, s),
});
define('head', [
  say('{head}[generation break {digits}]', ({ head, digits }) =>
    also(head, (c) => c.generationBreak(digits)),
  ),
  say('{head}[ritual {digits}]', ({ head, digits }) => also(head, (c) => ritual(c, digits))),
]);
define('entry', [
  say('[ritual {digits}]:{entry}', ({ digits, entry }) =>
    entry.map((ability) => {
      const { options } = ability;
      return {
        ...ability,
        options: { ...options, if: (c: Ctx) => ritual(c, digits) && (!options.if || options.if(c)) },
      };
    }),
  ),
]);
define('adjective', [say('g', () => (c) => ({ where: (uid) => c.def(uid).stride === true }))]);

/** The fighters whose icons some cards have. */
define('icon', [
  say('<a|an> <aichi|kai|ren|chrono|shinemon> icon', (_, __, said) =>
    said.replace(/^an? /i, '').toLowerCase(),
  ),
]);
define('tail', [
  say(' with {icon}', ({ icon }) => () => ({ tag: icon })),
]);

const faceUp = (c: Query): number => c.gzone({ up: true }).length;
define('test', [
  say('your g zone has no cards', () => (c) => c.gzone().length === 0),
  say('<you have a face up card in your g zone|your g zone has a face up card>', () => (c) => faceUp(c) > 0),
  say(
    '<your g zone has|you have> {n} or more face up cards<| in your g zone>',
    ({ n }) =>
      (c) =>
        faceUp(c) >= n,
  ),
  say("your opponent's g zone has a card", () => (c) => c.oppGzone().length > 0),
  say("your opponent's g zone has a face up card", () => (c) => c.oppGzone({ up: true }).length > 0),
  say('you have a vanguard with only one clan', () => (c) => c.g.clan(c.vg) !== undefined),
  say(
    'your vanguard has {names} in its card name or {icon}',
    ({ names, icon }) =>
      (c) =>
        c.vgIs({ has: names }) || c.vgIs({ tag: icon }),
  ),
  say(
    'your {unit} has {icon}',
    ({ unit, icon }) =>
      (c, s) =>
        unit.rank === 'vanguard' && c.is(c.vg, { ...unit.which(c, s), tag: icon }),
  ),
  say(
    `you ${STRIDE} this turn` as '',
    () => (c) => c.past('placed', (e) => e.how === 'stride' && e.side === c.me).length > 0,
  ),
  say(
    "any <player's|players'> rear-guard was put on the bottom of their deck this turn",
    () => (c) => c.past('moved', (e) => fromRear(e) && !!e.bottom).length > 0,
  ),
  say(
    'crest zone has no cards other than {name}',
    ({ name }) =>
      (c) =>
        c.g.s.players[c.me].crest.every((uid) => c.def(uid).name === name),
  ),
]);
define('count', [
  say('face up <card|cards> in your g zone', () => faceUp),
  say(
    'face up {name} in your g zone',
    ({ name }) =>
      (c) =>
        c.gzone({ up: true, name }).length,
  ),
]);

define('step', [
  say('put this unit into your g zone face up', () =>
    simply((c) => c.g.move([c.self], 'gzone', { by: c.cause })),
  ),
  say(`you may ${STRIDE} without paying the cost the next time you ${STRIDE}` as '', () =>
    simply((c) => c.count('freeStride')),
  ),
]);
define('test', [
  say(
    `you ${STRIDE} without paying <the |>cost this turn` as '',
    () => (c) => (c.g.s.players[c.me].turn.strodeFree ?? 0) > 0,
  ),
]);

// ── Hearts, and the crests that let their vanguards stride ───────────────────────────────────────

define('some', [
  say('{quantity} of your vanguards or hearts', ({ quantity }) => ({
    quantity,
    whose: 'me' as const,
    of: (c: Query) => [c.vg, ...c.hearts()],
  })),
]);
define('lasting', [
  say(
    `you may ${STRIDE} without paying the cost the next time you ${STRIDE}` as '',
    () => () => simply((c) => c.count('freeStride')),
  ),
]);
define('state', [
  say(
    `you can <perform |>${STRIDE}, and cannot ride <any |>grade 3 or greater <card|cards> without {names} in <its|their> card name` as '{names}',
    ({ names }): State =>
      (c) =>
        c.rule('me', { strides: true, rideOnly: [{ has: names, from: 3 }] }),
  ),
  say(
    'the original [power] of your {card} <becomes|become> {digits}',
    ({ card, digits }): State =>
      (c, s) =>
        c.original([...c.units(card(c, s)), ...c.hearts(card(c, s))], { power: digits }),
  ),
]);
define('step', [
  say('you get <a|an> {name} crest', ({ name }) => {
    const crest = TOKENS.find((token) => token.kind === 'crest' && token.name === name);
    return crest && simply((c) => void c.create(crest.id, 'crest'));
  }),
  say('increase or decrease its grade to 0', () =>
    done(spoken(), fate('help', 'harm'), (c, uids) => c.set(uids, { grade: 0 }, 'turn')),
  ),
]);
define('test', [
  say(
    'you have <a|an|your> {name} crest',
    ({ name }) =>
      (c) =>
        c.g.s.players[c.me].crest.some((uid) => c.def(uid).name === name),
  ),
  say(
    'you have a crest with {names} in its card name',
    ({ names }) =>
      (c) =>
        c.g.s.players[c.me].crest.some((uid) => c.is(uid, { has: names })),
  ),
]);

// ── Cards with an icon ───────────────────────────────────────────────────────────────────────────

define('entry', [
  say(
    '[cont]:the normal ride of this card from a grade 3 card with {icon} and a different card name from this card also becomes a persona ride<.|>',
    ({ icon }) => [cont('VC', (c) => c.personaWith(c.self, { grade: 3, tag: icon }))],
  ),
]);
