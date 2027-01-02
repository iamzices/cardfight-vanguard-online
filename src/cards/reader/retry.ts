/** Retry and Version Up: a unit attacks again, stronger but with a single drive check (17.15.2, 17.15.3). */
import { auto } from '#engine/abilities.ts';
import type { Query } from '#engine/query.ts';
import { define, say } from './phrases.ts';
import type { Group, State } from './slots.ts';
import { done, fate } from './steps.ts';
import { also } from './stride.ts';
import { isOne, on } from './timings.ts';

/** The state of a unit that has retried. It cannot do so again this turn. */
const RETRIED = 'Retried';

define('state', [say('[retry]', (): State => (c) => c.flag(c.self, 'canRetry'))]);
define('tail', [
  say(' with the [retry] ability', () => (c) => ({ where: (uid) => c.g.has(uid, 'canRetry') })),
]);

const mayRetry = (c: Query, uid: number): boolean => c.g.has(uid, 'canRetry') && !c.inState(RETRIED, uid);
define('step', [
  say('retry {them}', ({ them }, text) => {
    // What it gains until the next attack counts for that one: only the difference as it is then goes away.
    const levels = text.grant(
      auto({ on: ['attackStep'], self: false, where: 'VC/RC', test: (e, c) => e.side === c.me }, {}, (c) => {
        c.give(c.self, { critical: 1 - c.critical(c.self), drive: 1 - c.drive(c.self) }, 'turn');
        c.lose();
      }),
    );
    const units: Group = { ...them, of: (c, s) => them.of(c, s).filter((uid) => mayRetry(c, uid)) };
    const retried = done(units, fate('help', 'help', 'Stand'), (c, uids) => {
      c.stand(uids);
      c.enterState(RETRIED, 'turn', uids);
      c.give(uids, { power: 5000 }, 'turn');
      c.grant(uids, levels, 'turn');
    });
    // No price makes a unit able to retry.
    return { ...retried, idle: (c, s) => !units.of(c, s).length };
  }),
]);
define('event', [
  say('when your {unit} retries', ({ unit }) =>
    on('custom', false, null, (e, c) => e.name === `entered ${RETRIED}` && isOne(c, e.uid, unit, 'me')),
  ),
]);
define('test', [say('this unit retried this turn', () => (c) => c.inState(RETRIED, c.self))]);

define('head', [
  say('{head}[version up] (active if you persona rode this turn or have four or more damage)', ({ head }) =>
    also(head, (c) => c.personaRode || c.damageCount >= 4),
  ),
]);
