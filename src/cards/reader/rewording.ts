/**
 * Abilities that change what an [AUTO] of the same card says: "when you would [Energy-Charge 1] by this unit's [AUTO]
 * ability, [Energy-Charge 2] instead". They put other words in the place of some of its own, and what comes of that is
 * read like any other text.
 */
import type { AutoAbility } from '#engine/abilities.ts';
import type { Ctx } from '#engine/ctx.ts';
import { define, say, spell } from './phrases.ts';

define('passage', [
  spell(/\[(?:Soul|Counter|Energy)-Charge \d+\]/iy, ([words]) => words),
  // It can quote something itself, which begins behind a space.
  spell(/"((?:[^"]|(?<= )"[^"]*")*)"/y, ([, words]) => words),
]);

/** What a player who pays need not do. */
const PUTS_INTO_SOUL = 'choose a card from hand, and put it into soul';
define('rewording', [
  say("change this unit's <original |>[auto] ability's {passage} to {passage2}", ({ passage, passage2 }) => ({
    from: passage,
    to: passage2,
  })),
  say(
    "when you would {passage} by this unit's [auto] ability, {passage2} instead",
    ({ passage, passage2 }) => ({
      from: passage,
      to: passage2,
    }),
  ),
  say(
    "when you would {passage} by this unit's [auto] ability, you may {passage2} instead",
    ({ passage, passage2 }) => ({ from: passage, to: `${passage} or ${passage2}` }),
  ),
  spell(
    /when you would choose [^,]+ (?:by|for) this unit's \[auto\] ability, choose (up to \w+) instead of one/iy,
    ([, many]) => ({ from: 'choose one of', to: `choose ${many} of` }),
  ),
  say(
    "when your opponent would choose cards from hand for this unit's [auto] ability, your opponent chooses all of their cards instead of one",
    () => ({ from: 'chooses a card from hand', to: 'chooses all cards from hand' }),
  ),
  say(
    "when you would choose a card from hand for this unit's [auto] ability, you may choose a card from drop instead",
    () => ({ from: 'choose a card from hand', to: 'choose a card from hand or drop' }),
  ),
  say(
    "when you would discard a card from hand by this unit's [auto] ability, bind this unit instead",
    () => ({ from: 'choose a card from hand, and discard it', to: 'bind this unit' }),
  ),
  spell(
    /when you would search the deck for a card by this unit's \[auto\] ability, you may search for an? (.+?) instead of an? ([^.]+)/iy,
    ([, other, card]) => ({ from: card!, to: `${card} or ${other}` }),
  ),
  spell(
    /when you would (?:put a card into hand|draw a card) by this unit's \[auto\] ability, (?:after drawing the card, )?you may (\[\w+-Blast \d\])\. if you do, the number of cards (?:you )?put into soul (?:from hand )?for that ability becomes zero/iy,
    ([, cost]) => ({
      from: PUTS_INTO_SOUL,
      to: `perform "you may ${cost}. If you did not ${cost}, ${PUTS_INTO_SOUL}"`,
    }),
  ),
]);
define('state', [
  say('{rewording}', ({ rewording }, text) => {
    text.rewording = rewording;
    return (c) => c.flag(c.self, 'reworded');
  }),
]);

/** An ability that reads like the other one while something on its card says so. That is settled when it resolves. */
export function orReworded(printed: AutoAbility, other: AutoAbility): AutoAbility {
  const now = (c: Ctx): AutoAbility => (c.g.has(c.self, 'reworded') ? other : printed);
  return {
    ...printed,
    options: {
      ...printed.options,
      if: (c) => now(c).options.if?.(c) ?? true,
      idle: (c) => now(c).options.idle?.(c) ?? false,
    },
    run: (c) => now(c).run(c),
  };
}
