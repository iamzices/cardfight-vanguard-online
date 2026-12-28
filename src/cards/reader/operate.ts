/** Abilities that another card sets off by name: Products are operated, a fleet unmoors. */
import type { Ctx } from '#engine/ctx.ts';
import type { Flow, Verb } from '#engine/questions.ts';
import type { Flag } from '#engine/state.ts';
import { define, say } from './phrases.ts';
import type { Scene } from './slots.ts';
import { done, fate } from './steps.ts';
import { more, on, wasOne } from './timings.ts';

/** "This card cannot be operated other than by the ability of a <Fantôme>." */
const isOperable = (c: Ctx, uid: number): boolean =>
  c.is(c.self, { race: 'Fantôme' }) ||
  !c.def(uid).text.some((entry) => entry.includes('cannot be operated other than by'));

define('step', [
  say('operate {them}', ({ them }) =>
    done(them, fate('help', 'harm', 'Operate' satisfies Verb), (c, uids) => {
      for (const uid of uids) if (isOperable(c, uid)) c.raise('operated', uid, { by: c.self });
    }),
  ),
  ...(['', 'boost', 'intercept'] as const).map((skill) =>
    say(
      `call this card to (rc) as a [power] {digits}/[shield] {digits2}/[critical] {digits3} normal unit${skill && ` with <"${skill}"|[${skill}]|${skill}>`}` as 'call {digits}/{digits2}/{digits3}',
      ({ digits: power, digits2: shield, digits3: critical }) => ({
        *run(c: Ctx, s: Scene): Flow {
          // It may have been operated twice at once, and be a unit already.
          if (c.card(c.self).zone !== 'order') return;
          s.it = yield* c.call(c.self, { asUnit: true, give: { power, shield, critical }, until: 'fight' });
          if (skill) c.flag(s.it, skill satisfies Flag, 'fight');
        },
      }),
    ),
  ),
]);

const happened = (name: string) =>
  ['when this card is operated', 'when this unit unmoors'][name === 'operated' ? 0 : 1]!;
define('event', [
  ...['operated', 'unmoored'].map((name) =>
    say(happened(name), () => on('custom', true, null, (e) => e.name === name)),
  ),
  say('when you operate {one}{hows}', ({ one, hows }) =>
    more(
      on('custom', false, null, (e, c) => e.name === 'operated' && e.side === c.me && wasOne(c, e.uid, one)),
      hows,
    ),
  ),
  say('when your {card} is operated', ({ card }) =>
    on('custom', false, null, (e, c) => e.name === 'operated' && e.side === c.me && wasOne(c, e.uid, card)),
  ),
]);
define('test', [
  say(
    'you did not operate a product this turn',
    () => (c) => !c.past('custom', (e) => e.name === 'operated' && e.side === c.me).length,
  ),
  say(
    'you <operate|operated> a product this turn',
    () => (c) => c.past('custom', (e) => e.name === 'operated' && e.side === c.me).length > 0,
  ),
  say(
    'your {card} was operated this turn',
    ({ card }) =>
      (c, s) =>
        c.past('custom', (e, then) => e.name === 'operated' && e.side === c.me && then.is(card(c, s)))
          .length > 0,
  ),
]);
define('state', [
  // See `isOperable`.
  say('this card cannot be operated other than by <the ability of |>a {race}<| ability>', () => () => {}),
]);
