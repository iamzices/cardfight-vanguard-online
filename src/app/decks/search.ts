/** Finding a deck or its vanguard by what players call it. */
import type { Nation } from '#engine/types.ts';
import { type Deck, isOwn, vanguardOf } from '../state/decks.ts';
import { type Line, linesOf, lineTitle } from '../state/pool.ts';
import { begins, plain, wordsOf } from '../ui/text.ts';
import { NATION_INFO } from '../world/nations.ts';

/** Whether every word that was typed begins one of these. */
function fits(typed: string, ...said: string[]): boolean {
  const words = said.flatMap(wordsOf);
  return plain(typed)
    .split(' ')
    .every((word) => words.some((other) => begins(other, word)));
}
const titleOf = (nation: Nation | null): string => (nation ? NATION_INFO[nation].title : '');

/** What is being looked for: any nation while it is `null`. */
export interface Wanted {
  text: string;
  nation: Nation | null;
}
export const ANYTHING: Wanted = { text: '', nation: null };

/** By nation, and by name, vanguard, ride line, or how it plays. */
export const findDecks = <D extends Deck>(decks: readonly D[], { text, nation }: Wanted): D[] =>
  decks.filter((deck) => {
    if (nation && deck.nation !== nation) return false;
    const ace = vanguardOf(deck);
    const line = isOwn(deck) ? ace?.lines[0] : deck.line;
    return fits(
      text,
      deck.name,
      ace?.name ?? '',
      line ? lineTitle(line) : '',
      isOwn(deck) ? '' : deck.style,
      titleOf(deck.nation),
    );
  });
/** The ride lines that a nation can play, by title or by nation. */
export const findLines = (nation: Nation, { text, nation: only }: Wanted): Line[] =>
  only && only !== nation
    ? []
    : linesOf(nation).filter((line) => fits(text, line.title, titleOf(line.nation)));
