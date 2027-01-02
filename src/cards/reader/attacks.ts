/** The Attacks of Mushiking: what a <Mushi> says about how it fights, and the orders that it fights with (17.12). */
import type { Ctx } from '#engine/ctx.ts';
import { hasAbility, isSuited, suitedLines } from '#engine/text.ts';
import { restFrom } from '../scripts/phrases.ts';
import { automatic } from './abilities.ts';
import { attacking } from './cards.ts';
import { define, say } from './phrases.ts';
import { whatFits } from './placing.ts';
import { type Bullet, type Case, Scene } from './slots.ts';
import { atTheEnd, pricedAt } from './steps.ts';
import { on } from './timings.ts';

define('noun', [
  say('attack <card|cards>', () => (c) => ({ where: (uid) => hasAbility(c.def(uid), 'Attack') })),
]);
define('entry', [
  // These say nothing by themselves. Attacks ask about them.
  say('power{digits}', () => []),
  say('skill{digits}', () => []),
  say('finishing attack:<hitting|pinching|throwing>', () => []),
  say('super finishing attack:{name}', () => []),
]);

/** A line of an Attack, which is for the units that it suits. */
const suited = ({ body }: Bullet, said: string): Case => ({
  fits: (_, c) => attacking(c).some((uid) => isSuited(c.def(uid), said)),
  body,
});
define('case', [
  say('skill{digits} or greater-{bullet}<.|>', ({ bullet }, _, said) => suited(bullet, said)),
  say('finishing attack is <hitting|pinching|throwing>-{bullet}<.|>', ({ bullet }, _, said) =>
    suited(bullet, said),
  ),
  say('super finishing attack is {name}-{bullet}<.|>', ({ bullet }, _, said) => suited(bullet, said)),
]);
define('step', [
  say('perform all of the following according to the attacking unit.{cases}', ({ cases }) =>
    whatFits(cases, () => 0),
  ),
  say('at the end of the battle this attack was used, {steps}', ({ steps }, text) =>
    atTheEnd('battleEnd', steps, text),
  ),
]);
define('ability', [
  say('attack - [auto]order zone<:|: >when this attack is used, {sentences}', ({ sentences }) =>
    automatic(
      { where: 'order' },
      { ...on('custom', true, 'order', (e) => e.name === 'used'), about: (_, c) => attacking(c) },
      sentences,
    ),
  ),
]);
define('sentence', [
  say(
    '{costs}, and perform "{steps}<.|>". then, {costs2}, and perform that one more time',
    ({ costs, steps, costs2 }) => ({ cost: costs, steps: [...steps, pricedAt(costs2, steps)] }),
  ),
  // The card that is rested says what happens, so its player has to choose it with that in mind.
  say("[cost][[rest] {one} from order zone], and use that card's attack", ({ one }) => {
    const attacks = (c: Ctx): number[] => c.orderZone({ ...one(c, new Scene()), stand: true });
    return {
      cost: [restFrom('Rest an Attack card', attacks, 1, 'help')],
      steps: [
        {
          idle: (c) =>
            !attacks(c).some((uid) => attacking(c).some((unit) => suitedLines(c.def(unit), c.def(uid)) > 0)),
          run: (c) => {
            for (const uid of c.paid.rest) c.raise('used', uid);
          },
        },
      ],
    };
  }),
]);
