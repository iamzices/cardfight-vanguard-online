/** What cards change about triggers: the [Power] that they give, and what else they do. */
import { additionalEffect } from '#engine/abilities.ts';
import { compile } from './abilities.ts';
import { define, say } from './phrases.ts';
import type { State } from './slots.ts';

define('state', [
  say(
    'the [power] increase of the trigger effects of {card} revealed by your drive check gets +{digits}',
    ({ card, digits }): State =>
      (c, s) =>
        c.rule('me', { triggerBonusOf: [{ cards: card(c, s), by: digits, drive: true }] }),
  ),
  say(
    'change the trigger effects of {card} revealed by your vanguard\'s drive check other than the [power] increase effect to "{sentences}"',
    ({ card, sentences }, text): State => {
      // What it gives is a trigger effect, as with the additional effect of an over trigger (11.10.4).
      const key = text.grant(additionalEffect(compile(sentences, () => [], 'play')[1]));
      return (c, s) =>
        c.rule('me', { triggersChanged: [{ def: c.def(c.self).id, key, uid: c.self, cards: card(c, s) }] });
    },
  ),
]);
