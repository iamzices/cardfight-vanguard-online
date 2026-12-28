/** Cards that wait in the order zone, face up: engaged to a Garden, docked in a Toy Hangar, scouted to a Base. */
import type { Ability } from '#engine/abilities.ts';
import { custom, howMany } from '#engine/costs.ts';
import type { Query } from '#engine/query.ts';
import { FACES } from '../pool.ts';
import { canKeep, type Keeping, keep } from '../scripts/phrases.ts';
import { both } from './cards.ts';
import { justNow } from './conditions.ts';
import { define, say } from './phrases.ts';
import { Scene, type Which } from './slots.ts';
import { done, fate, simply } from './steps.ts';
import { on } from './timings.ts';
import { withoutMarks } from './wording.ts';

const none = new Scene();
/** The words for each of them: what is done, where, and what the cards are called from then on. */
const WAYS: { how: Keeping; verb: string; place: string }[] = [
  { how: 'engaged', verb: 'engage', place: '<to|in|into> your garden' },
  { how: 'docked', verb: 'dock', place: '<to|in|into> your toy hangar' },
  { how: 'scouted', verb: 'scout', place: '<to|in|into> your base' },
];
/** Your cards that are kept that way. */
const kept = (c: Query, how: Keeping, which: Which, s: Scene): number[] =>
  c.orderZone(both(which, () => ({ mark: how }))(c, s));

for (const { how, verb, place } of WAYS) {
  define('step', [
    say(`${verb} {them} ${place}` as '{them}', ({ them }) =>
      done(them, fate('gain', 'harm', 'To order zone'), (c, uids) => void keep(c, uids, how)),
    ),
  ]);
  define('test', [
    say(`you did not ${verb} a card`, () =>
      justNow((c, s) => !s.cardsOf(c, 'put', { to: ['order'] }).length),
    ),
    say(`you ${how} a card`, () => justNow((c, s) => s.cardsOf(c, 'put', { to: ['order'] }).length > 0)),
  ]);
  define('some', [
    say(`{quantity} of your ${how} cards{tails}` as '{quantity}{tails}', ({ quantity, tails }) => ({
      quantity,
      whose: 'me' as const,
      of: (c, s) => kept(c, how, tails, s),
    })),
    say(`{quantity} of your {adjective} ${how} cards{tails}` as '{quantity}{adjective}{tails}', (g) => ({
      quantity: g.quantity,
      whose: 'me' as const,
      of: (c, s) => kept(c, how, both(g.adjective, g.tails), s),
    })),
    say(
      `<up to |>the same number of your ${how} cards with different card name as {number}` as '{number}',
      ({ number }, _, said) => ({
        quantity: { n: 1, times: number, ...(/^up to/i.test(said) && { upTo: true }) },
        distinct: 'name' as const,
        whose: 'me' as const,
        of: (c, s) => kept(c, how, () => ({}), s),
      }),
    ),
  ]);
  define('them', [say(`this ${how} card`, () => ({ whose: 'me' as const, of: (c) => [c.self] }))]);
  define('event', [
    say(`when this card is ${how}`, () => on('custom', true, 'order', (e) => e.name === how)),
  ]);
  define('cost', [
    say(`${verb} {n} {card} from hand ${place}` as '{n}{card}', ({ n, card }) => {
      const prompt = `${withoutMarks(verb)} ${howMany('card', n)} from hand`;
      return [
        custom(
          prompt,
          (c) => canKeep(c, how) && c.hand(card(c, none)).length >= n,
          function* (c) {
            const from = c.hand(card(c, none));
            const cards = yield* c.choose(from, { n, intent: 'lose', verb: 'To order zone', prompt });
            c.paid.other.push(...keep(c, cards, how));
          },
          () => ({ fromHand: n }),
        ),
      ];
    }),
  ]);
}

// ── Set orders that other cards create ───────────────────────────────────────────────────────────

const PLACES = FACES.filter((card) => card.token && card.kind === 'order' && card.order === 'set');
define(
  'step',
  PLACES.flatMap(({ id, name }) =>
    [name, `"${name}"`].map((words) =>
      say(`put <a|an> ${words} token into order zone`, () =>
        simply((c, s) => {
          s.it = [c.create(id, 'order')];
        }),
      ),
    ),
  ),
);

// ── Overdrive ────────────────────────────────────────────────────────────────────────────────────

define('noun', [say('toy hangar', () => () => ({ name: 'Toy Hangar' }))]);
define('entry', [say('<overdrive> - {entry}', ({ entry }): Ability[] => entry)]);
