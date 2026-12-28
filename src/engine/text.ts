/** What can be told from a printed text without understanding it: which entries are abilities, and what they quote. */
import type { CardDef } from './types.ts';

/**
 * An ability that an entry quotes in order to give it to something. It may quote a name itself, so not every quotation
 * mark ends it: one that begins something has a space or a bracket before it.
 */
export const QUOTED_ABILITY =
  /"(?:\[(?:AUTO|ACT|CONT)\]|When\b|During\b|At the\b)(?:[\s([/-]"[^"]*"|[^"])*"/g;
/** An entry's own text, without those. */
export const withoutQuoted = (entry: string): string => entry.replace(QUOTED_ABILITY, '');

/** Whether an entry of a card's text is an ability, rather than reminder text or an order's effect. */
export const isAbility = (entry: string): boolean => /\[(AUTO|ACT|CONT)\]/.test(withoutQuoted(entry));

/** Printed abilities, leaving out reminder text and deck-building notes. */
export const printedAbilities = (card: CardDef): string[] => card.text.filter(isAbility);

/**
 * Whether a card has the ability of that name, which stands in front of it: "Friend - [CONT]…", "[DrægDress] - …",
 * "[AUTO]: Hollow (…". A card that only speaks of one has the name further on in its text.
 */
export function hasAbility({ text }: CardDef, name: string): boolean {
  const start = new RegExp(
    `^(?:\\[(?:AUTO|ACT|CONT)\\][^:"]*:? ?)?[[<]?${name}[\\]>]?(?= ?[-—([]| \\d)`,
    'i',
  );
  return text.some((entry) => start.test(entry));
}

/** Whether a card's text names another card, whose name may hold quotation marks of its own. */
export const isNamedIn = (card: CardDef, name: string): boolean =>
  card.text.some((entry) => entry.includes(`"${name}"`));

/**
 * Whether a card stops any attack by guarding, with `left` other cards in hand once it has been called. Some sentinels
 * protect only if one of those is discarded for them. The rest take one as well, but only if there are two.
 */
export const isPerfectGuard = (card: CardDef, left: number): boolean =>
  !!card.sentinel && (left > 0 || !printedAbilities(card).some((ability) => ability.includes('[COST]')));
