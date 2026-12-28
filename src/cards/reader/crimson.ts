/** The Crimson Moon: its cards come to the bind zone, and [Fantôme Skill] abilities grow with them. */
import { cont } from '#engine/abilities.ts';
import type { Query } from '#engine/query.ts';
import type { Cause } from '#engine/state.ts';
import { unitsOf } from './cards.ts';
import { define, say } from './phrases.ts';
import { Scene, type State } from './slots.ts';
import { on } from './timings.ts';

/** What the engine calls it when a player has used one. */
const SKILL = 'fantômeSkill';
define('entry', [say('[fantôme skill] - {ability}', ({ ability }) => [ability])]);
define('test', [
  say(
    'you used <a|the> [fantôme skill] ability this turn',
    () => (c) => c.past('custom', (e) => e.side === c.me && e.name === SKILL).length > 0,
  ),
  say(
    'you used the [fantôme skill] ability of <a|your> {card} this turn',
    ({ card }) =>
      (c, s) =>
        c.past('custom', (e, then) => e.side === c.me && e.name === SKILL && then.is(card(c, s))).length > 0,
  ),
]);
define('event', [
  say('when you use the [fantôme skill] ability of your {unit}', ({ unit }) =>
    on(
      'custom',
      false,
      null,
      (e, c) =>
        e.side === c.me &&
        e.name === SKILL &&
        unitsOf(unit.rank, unit.which, 'me')(c, new Scene()).includes(e.uid),
    ),
  ),
]);

/** Whether this card moves by the ability of a Crimson Moon card that has revealed it. That card may also draw one. */
const isRevealedBy = (c: Query, by: Cause | null): boolean =>
  by !== null &&
  c.is(by.uid, { tag: 'crimson moon' }) &&
  c.past('revealed', (e) => e.uid === c.self && e.by.uid === by.uid).length > 0;

const REVEALED =
  "while this card is revealed<| from the deck> by a crimson moon card's ability, this card is regarded as a crimson moon card";
define('state', [
  say(
    "<this card |>cannot be bound other than <for the cost of your [fantôme skill] ability|by this card's ability>",
    (): State => (c) => c.flag(c.self, 'cannotBeBound'),
  ),
  say(
    "this card cannot be chosen or moved to other zones by any player's card abilities",
    (): State => (c) => c.flag(c.self, 'staysBound'),
  ),
  say(REVEALED, (): State => (c) => c.flag(c.self, 'moonlit')),
  // "While" goes for this as well: drawn or searched for, the card stays in hand.
  say(
    `${REVEALED}, and when it would be put into hand, put it into order zone instead` as '',
    (): State => (c) => {
      c.flag(c.self, 'moonlit');
      c.reroute(c.self, (to, by) => (to === 'hand' && isRevealedBy(c, by) ? { to: 'order' } : null));
    },
  ),
]);

// Orders that are played from the drop zone, with what else they ask for
define('entry', [
  say('this card can be played from drop<|!|.><|, and |\n>{entry}', ({ entry }) => [
    cont('drop', (c) => c.flag(c.self, 'playableFromPile'), { text: 0 }),
    ...entry,
  ]),
]);
