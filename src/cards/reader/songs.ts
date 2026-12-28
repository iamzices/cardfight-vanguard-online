/** Songs in the order zone, and what happens when they are sung (17.6). */
import type { Query } from '#engine/query.ts';
import { automatic } from './abilities.ts';
import { define, say } from './phrases.ts';
import { done, fate, simply } from './steps.ts';
import { on } from './timings.ts';

/** The songs that were sung this turn. */
const songs = (c: Query): number[] =>
  c.past('custom', (e) => e.name === 'sung' && e.side === c.me).map(({ uid }) => uid);

define('step', [
  say('sing {them}', ({ them }) =>
    done(them, fate('gain', 'harm', 'Choose'), (c, uids) => {
      for (const uid of uids) c.raise('sung', uid);
    }),
  ),
]);
define('event', [
  say('when your vanguard sings a song', () =>
    on('custom', false, null, (e, c) => e.name === 'sung' && e.side === c.me),
  ),
]);
define('test', [
  say('your vanguard sung a song this turn', () => (c) => songs(c).length > 0),
  say(
    'your {name} was sung this turn',
    ({ name }) =>
      (c) =>
        // They lie face down by now, where nothing on them counts, but everybody has seen them.
        songs(c).some((uid) => c.def(uid).name === name),
  ),
]);
/** Once it has been sung, it is turned face down. */
const silence = simply((c) => c.g.turnFace([c.self], false));
define('ability', [
  say('[auto]order zone<:|: >when this song is sung, {sentences}', ({ sentences }) =>
    automatic(
      { where: 'order' },
      on('custom', true, 'order', (e) => e.name === 'sung'),
      [...sentences, { steps: [silence] }],
    ),
  ),
]);
