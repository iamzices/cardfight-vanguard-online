/** Gauges: cards that are kept only to be counted, by a player or by one of their cards. */
import { custom } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Query } from '#engine/query.ts';
import { otherName, sameName, wasNamesake } from '../scripts/phrases.ts';
import { TOKENS } from './effects.ts';
import { define, say } from './phrases.ts';
import type { Group, Step } from './slots.ts';
import { done, fate, simply } from './steps.ts';
import { more, on, wasOne } from './timings.ts';

define(
  'gaugename',
  ['regress', 'AutoMOD', 'plant', 'undercover', 'Astral Plane'].map((name) => say(name, () => name)),
);
const GAUGE = '<a|an|your> {gaugename} gauge';

define('place', [
  say('<your |>{gaugename} <gauge|gauges>', ({ gaugename }) => ({
    whose: 'me',
    zones: ['gauge'],
    cards: (c, _, filter) => c.gauges(gaugename, filter),
  })),
]);
define('count', [
  say(
    'of your {gaugename} gauges',
    ({ gaugename }) =>
      (c) =>
        c.gauges(gaugename).length,
  ),
  say(
    'of your {names} {gaugename} gauges',
    ({ names, gaugename }) =>
      (c) =>
        c.gauges(gaugename, { name: names }).length,
  ),
]);

/** Whether a card of yours became such a gauge this turn. */
const wasPut = (c: Query, name: string): boolean =>
  c.past('moved', (e) => e.side === c.me && e.to === 'gauge' && e.gauge === name).length > 0;
define('test', [
  say(
    `you have ${GAUGE}`,
    ({ gaugename }) =>
      (c) =>
        c.gauges(gaugename).length > 0,
  ),
  say(
    'you have {n} or more {gaugename} gauges',
    ({ n, gaugename }) =>
      (c) =>
        c.gauges(gaugename).length >= n,
  ),
  say(
    `you have ${GAUGE} with {names} in its different card name from this unit` as '{gaugename}{names}',
    ({ gaugename, names }) =>
      (c) =>
        c.gauges(gaugename, { has: names, where: otherName(c, [c.self]) }).length > 0,
  ),
  say(
    'you have {n} or more other {gaugename} gauges with the same card name as this card',
    ({ n, gaugename }) =>
      (c) =>
        c.gauges(gaugename, { where: (uid) => uid !== c.self && sameName(c, uid, c.self) }).length >= n,
  ),
  say(
    `this card is ${GAUGE}`,
    ({ gaugename }) =>
      (c) =>
        c.card(c.self).gauge?.name === gaugename,
  ),
  say(
    `your card was put as ${GAUGE} this turn`,
    ({ gaugename }) =>
      (c) =>
        wasPut(c, gaugename),
  ),
  say(
    `your other card with the same card name as this card was not put as ${GAUGE} this turn`,
    ({ gaugename }) =>
      (c) =>
        !c.past(
          'moved',
          (e, then) => e.gauge === gaugename && e.to === 'gauge' && e.uid !== c.self && wasNamesake(c, then),
        ).length,
  ),
]);

// Whatever puts a card as a gauge says so itself, so there is nothing to allow.
define('state', [say('you can have {gaugename} gauges', () => () => {})]);

define('happening', [
  say(`put as ${GAUGE}{hows}` as '{gaugename}{hows}', ({ gaugename, hows }) =>
    more(
      on('moved', true, 'anywhere', (e) => e.to === 'gauge' && e.gauge === gaugename),
      hows,
    ),
  ),
]);
define('event', [
  say('when your {gaugename} gauge is put{hows}', ({ gaugename, hows }) =>
    more(
      on('moved', false, null, (e, c) => e.side === c.me && e.to === 'gauge' && e.gauge === gaugename),
      hows,
    ),
  ),
  say(`when your {unit} is put as ${GAUGE}{hows}` as '{unit}{gaugename}{hows}', ({ unit, gaugename, hows }) =>
    more(
      on(
        'moved',
        false,
        null,
        (e, c) =>
          e.side === c.me &&
          e.circle !== null &&
          e.to === 'gauge' &&
          e.gauge === gaugename &&
          wasOne(c, e.uid, unit.which),
      ),
      hows,
    ),
  ),
]);

const keep = (them: Group, name: string, said: string, of?: (c: Ctx) => number | undefined): Step =>
  done(them, fate('arrange', 'harm', 'Choose'), (c, uids) => {
    const host = of?.(c);
    if (of && host === undefined) return;
    c.toGauge(uids, name, {
      faceDown: /face-? ?down/i.test(said),
      ...(host !== undefined && { of: host }),
    });
  });
define('step', [
  say(`put {them} face <up|down> as ${GAUGE}` as '{them}{gaugename}', ({ them, gaugename }, _, said) =>
    keep(them, gaugename, said),
  ),
  say(`put {them} as ${GAUGE} face <up|down>` as '{them}{gaugename}', ({ them, gaugename }, _, said) =>
    keep(them, gaugename, said),
  ),
  say(
    "put {them} face up as your {tokenname} token's {gaugename} gauge",
    ({ them, tokenname, gaugename }, _, said) =>
      keep(them, gaugename, said, (c) => c.units({ name: tokenname })[0]),
  ),
  say(`put the top card of the deck face up as ${GAUGE}`, ({ gaugename }) =>
    simply((c) => c.toGauge(c.top(1), gaugename)),
  ),
  say('put <a|an> {tokenname}<| token> into order zone', ({ tokenname }) =>
    simply((c) => void c.create(TOKENS.find(({ name }) => name === tokenname)!.id, 'order')),
  ),
]);
define('cost', [
  say(`put a card from hand face up as ${GAUGE}`, ({ gaugename }) => [
    custom(
      'Put a card from hand into the gauge zone',
      (c) => c.hand().length > 0,
      function* (c) {
        c.toGauge(yield* c.choose(c.hand(), { intent: 'lose' }), gaugename);
      },
    ),
  ]),
  say('discard {n} {gaugename} gauges', ({ n, gaugename }) => [
    custom(
      `Discard ${n} ${gaugename} gauges`,
      (c) => c.gauges(gaugename).length >= n,
      function* (c) {
        c.toDrop(yield* c.choose(c.gauges(gaugename), { n, intent: 'lose' }));
      },
    ),
  ]),
]);
