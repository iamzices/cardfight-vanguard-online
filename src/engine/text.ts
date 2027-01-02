/** What can be told from a printed text without understanding it: which entries are abilities, and what they quote. */
import { type CardDef, racesOf } from './types.ts';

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

/** The [Skills] of a persona, each with its name and with all that it says: "[Skill] Agi - …". */
export const skillsIn = ({ text }: CardDef): [name: string, words: string][] =>
  [...text.join('\n').matchAll(/^\[Skill\] ((.+?) - .+)$/gm)].map(([, words, name]) => [name!, words!]);

/**
 * What an order does when it is played, without reminder text. An order that is a trigger also says what it does when it
 * is revealed.
 */
export const playEffects = ({ text, trigger }: CardDef): string[] =>
  text.filter(
    (entry) =>
      !isAbility(entry) &&
      !/^\([^)]*\)$/.test(entry) &&
      !(trigger && /^(?:\(|Additional Effect)/.test(entry)),
  );

/**
 * Whether a card has the ability of that name, which stands in front of it: "Friend - [CONT]…", "[DrægDress] - …",
 * "[AUTO]: Hollow (…", "“Thunder Mine” - [AUTO]…". A card that only speaks of one has the name further on in its text.
 */
export function hasAbility({ text }: Pick<CardDef, 'text'>, name: string): boolean {
  const start = new RegExp(
    `^(?:\\[(?:AUTO|ACT|CONT)\\][^:"]*:? ?)?[[<"]?${name}["\\]>]?(?= ?[-—([]| \\d)`,
    'i',
  );
  return text.some((entry) => start.test(entry));
}

/** A line of an Attack, up to what it does: "Skill20 or greater", "Finishing Attack is Hitting" (17.12). */
const SUITED = /^\W*(skill|(?:super )?finishing attack)(?:(\d+) or greater| is "?([^"-]+)"?)-/i;
/** What a unit says about its own Attacks (17.12.1): "Skill30", "Finishing Attack:Hitting". */
const fightingValue = ({ text }: CardDef, what: string): string | undefined =>
  new RegExp(`^${what}:?"?([^"\n]+)"?$`, 'im').exec(text.join('\n'))?.[1]?.toLowerCase();
/** Whether a unit performs this line of an Attack. */
export function isSuited(unit: CardDef, line: string): boolean {
  const [, what, least, word] = SUITED.exec(line) ?? [];
  if (!what) return false;
  const value = fightingValue(unit, what);
  return least ? Number(value) >= Number(least) : value === word!.toLowerCase();
}
/** How many lines of an Attack a unit performs. */
export const suitedLines = (unit: CardDef, attack: CardDef): number =>
  attack.text.flatMap((entry) => entry.split('\n')).filter((line) => isSuited(unit, line)).length;

/** "This unit gets grade +1 for each different <Yakuza> in your soul that was in the ride deck." */
const RISING =
  /^[^:]*\(VC\):This unit gets grade \+1[^.]* for each different (?:grade \d or greater )?(?:<([^>]+)>|(\w+) card)/m;
/**
 * Whether a vanguard is going to rise by itself: it puts such cards from its ride deck into the soul, as long as there
 * are any. That ends when another unit is ridden.
 */
export function risesByItself(vanguard: CardDef, rideDeck: CardDef[]): boolean {
  const [, race, mark] = RISING.exec(vanguard.text.join('\n')) ?? [];
  return rideDeck.some((card) =>
    race ? racesOf(card).includes(race) : mark !== undefined && card.tags?.includes(mark.toLowerCase()),
  );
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
