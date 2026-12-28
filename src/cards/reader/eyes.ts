/** Infinity Eyes markers, which can lie on any player's circles. */
import { eyes, eyesBeside, onEye } from '../scripts/infinityEyes.ts';
import { justNow } from './conditions.ts';
import { define, say } from './phrases.ts';
import { on } from './timings.ts';

define('event', [
  say('when this unit is placed on a (rc) with your infinity eyes marker', () =>
    on('placed', true, 'RC', (_, c) => onEye(c, c.self)),
  ),
]);
define('test', [
  say(
    'your infinity eyes marker is in the same column as this unit',
    () => (c) => eyesBeside(c, c.self).length > 0,
  ),
  say(
    'your infinity eyes marker is on your other (rc) in the same column as this unit',
    () => (c) =>
      eyesBeside(c, c.self).some(({ whose, circle }) => whose === 'me' && circle !== c.card(c.self).circle),
  ),
  say(
    'there are {n} or more of your infinity eyes markers',
    ({ n }) =>
      (c) =>
        eyes(c).length >= n,
  ),
  say(
    'there are {n} or more of your infinity eyes markers in the same column as this unit',
    ({ n }) =>
      (c) =>
        eyesBeside(c, c.self).length >= n,
  ),
  say('this unit is on a (rc) with your infinity eyes marker', () => (c) => onEye(c, c.self)),
  say('you moved it to <a |>(rc) with your infinity eyes marker', () =>
    justNow((c, s) => s.cardsOf(c, 'move').some((uid) => onEye(c, uid))),
  ),
]);
