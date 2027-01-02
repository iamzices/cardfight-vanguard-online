/** Training in the order zone, and the crests of those that have come to the end of it (17.13.4, 17.13.5). */
import { note } from '#engine/abilities.ts';
import { move } from '#engine/costs.ts';
import { crestOf } from '../tokens.ts';
import { define, say } from './phrases.ts';
import type { State } from './slots.ts';
import { done, fate, partnerAmong, simply } from './steps.ts';

define('step', [
  say('put {them} into order zone face up, and it conducts training', ({ them }) =>
    done(them, { ...fate('gain', 'harm', 'Train'), suggest: partnerAmong }, (c, uids) => {
      c.toOrderZone(uids);
      for (const uid of uids) c.setMark(uid, 'training');
    }),
  ),
  say("you get a crest corresponding to your vanguard's race", () =>
    simply((c) => {
      const crest = crestOf(c.def(c.vg));
      if (crest) c.create(crest.id, 'crest');
    }),
  ),
]);
define('cost', [
  say('put a card conducting training into soul', () => [move(1, 'order', 'soul', { mark: 'training' })]),
]);

define('entry', [
  // The engine does this when the crest comes, and then the cards have these abilities themselves.
  say(
    '[cont]:all of your cards with the same card name as your vanguard become grade {digits}/[power] {digits2}/[critical] {digits3} units with "twin drive", "persona ride", and all of the following.\n{entry}\n{entry2}',
    () => [note()],
  ),
]);
define('state', [
  say(
    'you cannot ride a unit with a different card name from your vanguard',
    (): State => (c) => c.rule('me', { rideOnly: [{ name: c.g.names(c.vg) }] }),
  ),
]);
