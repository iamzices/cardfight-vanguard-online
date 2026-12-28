/** The options that say which cards a command is about. */
import { RIDE_LINES } from '#cards/lines.ts';
import { type CardDef, NATIONS } from '#engine';

/** A ride line, a nation, or `--nation any` for cards without one. */
export const SELECTION = { line: { type: 'string' }, nation: { type: 'string' } } as const;

/** Refuses what does not exist, because a slip would look as if everything were in order. */
export function isSelected({ line, nation }: { line?: string; nation?: string }): (card: CardDef) => boolean {
  if (line && !RIDE_LINES.some(({ id }) => id === line)) throw new Error(`There is no ride line "${line}".`);
  const nations = [...NATIONS, 'any'];
  if (nation && !nations.includes(nation)) throw new Error(`Nations are ${nations.join(', ')}.`);
  return (card) => (!line || card.lines.includes(line)) && (!nation || (card.nation ?? 'any') === nation);
}
