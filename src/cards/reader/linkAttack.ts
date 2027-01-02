/** Units that add their [Power] to an attack of another (17.16.11), and a [Power] of ∞ (17.16.12). */
import { LINK_ATTACK } from '#engine/state.ts';
import { INFINITE } from '#engine/types.ts';
import { unitsOf } from './cards.ts';
import { define, say } from './phrases.ts';
import { done, fate } from './steps.ts';
import { on } from './timings.ts';

define('statename', [say('link attack', () => LINK_ATTACK)]);

define('occurrence', [
  say('<this unit|it> becomes in the link attack state', () =>
    on('custom', true, 'RC', (e) => e.name === `entered ${LINK_ATTACK}`),
  ),
]);
define('test', [
  say(
    '<a|an> {unit} is in the {statename} state',
    ({ unit, statename }) =>
      (c, s) =>
        unitsOf(unit.rank, unit.which, 'me')(c, s).some((uid) => c.inState(statename, uid)),
  ),
]);
define('lasting', [
  say(
    '{whose} [power] becomes ∞',
    ({ whose }) =>
      (until) =>
        done(whose, fate('help', 'harm'), (c, uids) => c.setPower(uids, INFINITE, until)),
  ),
]);
