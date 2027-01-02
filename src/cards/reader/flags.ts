/** Flags, which say whose cards their player can use, and what makes that player a Buddyfighter (17.16.3, 17.16.4). */
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import { BUDDYFIGHTER } from '#engine/state.ts';
import { isInName } from '#engine/types.ts';
import { define, say } from './phrases.ts';
import type { State, Which } from './slots.ts';
import { partnerAmong } from './steps.ts';

const buddies = (c: Query): string[] => c.g.rules(c.me).buddies;
const isBuddy: Which = (c) => ({ name: buddies(c) });
define('adjective', [say('<buddy monster|buddy monsters>', () => isBuddy)]);
define('noun', [say('<buddy monster|buddy monsters>', () => isBuddy)]);
define('test', [
  say(
    'your buddy monster has {names} in its card name',
    ({ names }) =>
      (c) =>
        buddies(c).some((buddy) => names.some((part) => isInName(part, buddy))),
  ),
]);

define('step', [
  say('you become a buddyfighter<!|>', () => ({
    idle: (c) => !c.rideDeck({ unit: true }).length,
    *run(c): Flow {
      c.enterState(BUDDYFIGHTER, 'fight');
      const units = c.rideDeck({ unit: true });
      const prompt = 'Choose your Buddy Monster';
      const suggest = partnerAmong(units);
      const [buddy] = yield* c.choose(units, { intent: 'gain', verb: 'To order zone', prompt, suggest });
      if (buddy === undefined) return;
      c.toOrderZone(buddy);
      c.rule('me', { buddies: [c.def(buddy).name] }, 'fight');
    },
  })),
]);

const ONLY =
  'when you would ride a card with only {race}, call< it|>, or play its ability, if it is a {races} card';
const MAY = 'you can ride it, call it, or play its ability';
/** What exactly it says about that is read by `isAllowedBy`, for decks have to know it as well. */
const raised: State = (c) => c.rule('me', { raised: [c.def(c.self)] });
define('state', [
  say(
    'this card cannot be affected by other abilities or effects',
    (): State => (c) => c.flag(c.self, 'unaffected'),
  ),
  say(`${ONLY}, ${MAY}` as '{race}{races}', () => raised),
  say(`${ONLY}, or that card has {race2} in its race, ${MAY}` as '{race}{races}{race2}', () => raised),
]);
