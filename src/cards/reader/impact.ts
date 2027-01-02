/** Impact orders of Buddyfight: each player uses the ability of one in a fight, from hand and as the turn ends. */
import { saying } from '#engine/costs.ts';
import { define, say } from './phrases.ts';
import type { State } from './slots.ts';
import { on } from './timings.ts';

define('state', [
  say(
    'this card cannot be played, and you can use its ability if you did not resolve the ability of an impact order this fight<!|>',
    (): State => (c) => {
      c.flag(c.self, 'cannotBePlayed');
      if (c.fight('impacts')) c.flag(c.self, 'unusable');
    },
  ),
]);
define('cost', [say('declare <the |>final phase', () => [saying('Declare the final phase')])]);
define('occurrence', [
  say("your opponent uses an impact order's ability during their end phase", () =>
    on(
      'custom',
      false,
      null,
      (e, c) => e.name === 'impact' && e.side === c.opp && c.phase === 'end' && !c.myTurn,
    ),
  ),
]);
