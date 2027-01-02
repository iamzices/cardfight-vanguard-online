/** Music orders while they lie on their circle, and how often they can be played (17.4). */
import { cont } from '#engine/abilities.ts';
import type { Cont } from '#engine/board.ts';
import { define, say } from './phrases.ts';
import type { State } from './slots.ts';
import { simply } from './steps.ts';

/** In the end phase it goes into soul instead of drop. */
const intoSoul = (c: Cont): void =>
  c.reroute(c.self, (to) => (to === 'drop' && c.myTurn && c.phase === 'end' ? { to: 'soul' } : null));

define('state', [
  say(
    'you cannot put a unit card on the {circle} (rc)',
    ({ circle }): State =>
      (c) =>
        c.rule('me', { closed: [circle] }),
  ),
  say(
    'when this card would be put from (rc) into drop during your end phase, put it into soul instead',
    (): State => intoSoul,
  ),
  say(
    'when your {race} music would be put from (rc) into drop, you may bind it instead',
    ({ race }): State =>
      (c) =>
        c.rule('me', { bindsMusic: [{ race }] }),
  ),
  say(
    'cannot play music orders with the same card name as a music order you played this turn',
    (): State => (c) => c.rule('me', { noOrderTwice: { tag: 'music' } }),
  ),
]);
define('step', [
  say(
    "during that turn's end phase, when a music that was played and put on (rc) by this ability would be put from (rc) into drop, put it into soul instead",
    (_, text) => {
      const name = text.grant(cont('RC', intoSoul));
      return simply((c, s) => c.grant(s.it, name, 'turn'));
    },
  ),
]);
