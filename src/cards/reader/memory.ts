/** Memory: the order zone of a player who has a crest for that. It takes only cards of one kind then. */
import { define, say } from './phrases.ts';
import type { State } from './slots.ts';
import { done, fate, simply, unlessAmended } from './steps.ts';

define('state', [
  say('order zone is also regarded as memory', (): State => (c) => c.rule('me', { memory: true })),
  say(
    'when a card other than {card} would be put into memory, put it into drop instead',
    ({ card }): State =>
      (c, s) =>
        c.rule('me', { memoryOnly: card(c, s) }),
  ),
]);

define('step', [
  say('put {them} into memory', ({ them }) =>
    unlessAmended(done(them, fate('gain', 'harm', 'To memory'), (c, uids) => c.toMemory(uids))),
  ),
  say('put the rest of the revealed cards into memory', () => simply((c, s) => c.toMemory(s.revealed(c)))),
]);

define('test', [
  say(
    'your card was put into memory this turn',
    () => (c) =>
      c.g.rules(c.me).memory && c.past('moved', (e) => e.side === c.me && e.to === 'order').length > 0,
  ),
]);
