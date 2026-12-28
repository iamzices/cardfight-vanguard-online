/** The playable card pool: printed cards joined with the scripts that make each one work. */
import type { CardDb, CardDef } from '#engine';
import type { CardScript } from '#engine/abilities.ts';
import { FACES, findCard } from './pool.ts';
import { isRead, readCard } from './reader/index.ts';
import { MARKERS } from './scripts/any-nation.ts';
import { SCRIPTS } from './scripts/index.ts';

export { CARDS, cardNamed, findCard } from './pool.ts';

const BLANK: CardScript = { abilities: [], grants: {} };
const printed = new Map(FACES.map((card) => [card.id, card]));
const known = new Map<string, CardScript>();
/**
 * Most cards are read from their text. A script is for those whose text the reader does not understand, and for a few
 * that it would ask about in a clumsier way: twice where one question is enough, or in vain.
 */
function scriptOf(id: string): CardScript {
  let script = known.get(id);
  if (!script) {
    const card = printed.get(id);
    const own = SCRIPTS[id];
    const read = own && !own.partly ? own : card && readCard(card, own);
    script = read && isRead(read) ? read : BLANK;
    known.set(id, script);
  }
  return script;
}

export const cardDb: CardDb = {
  def(id) {
    const card = findCard(id);
    if (!card) throw new Error(`Unknown card ${id}`);
    return card;
  },
  script: scriptOf,
  marker: (name) => MARKERS[name],
};

/** Whether a card does everything it says. The tests make sure that every card in the pool does. */
export const isUnderstood = (card: CardDef): boolean => scriptOf(card.id) !== BLANK;
