/** Forge: all cards and tokens of that name share one use of their [ACT] ability a turn. */
import { usesOfAct } from './past.ts';
import { define, say } from './phrases.ts';
import type { State } from './slots.ts';

define('state', [
  say(
    'the [act] ability of {name} may only be used a total of one time a turn',
    ({ name }): State =>
      (c) => {
        if (usesOfAct(c, { name }).length > 0) c.rule('me', { noAct: [{ name }] });
      },
  ),
]);
