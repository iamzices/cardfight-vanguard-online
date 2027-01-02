/** Cards that become something else for the rest of the match, because a crest says so. */
import type { Game } from './game.ts';
import type { CardDef, Side } from './types.ts';

const BECOME =
  /^\[CONT\]:All of your cards with the same card name as your vanguard become Grade (\d+)\/\[Power\] (\d+)\/\[Critical\] (\d+) units with "Twin Drive", "Persona Ride", and all of the following\./;

/** What a crest makes of a card, if it makes anything of cards. The card keeps its name, its race, and its nation. */
export function changedBy(crest: CardDef, card: CardDef): CardDef | undefined {
  for (const entry of crest.text) {
    const [grade, power, critical] = entry.match(BECOME)?.slice(1).map(Number) ?? [];
    if (grade === undefined || power === undefined || critical === undefined) continue;
    const { boost, intercept, sentinel, ...kept } = card;
    return {
      ...kept,
      id: `${card.id}/changed`,
      printed: card.id,
      grade,
      power,
      shield: null,
      critical,
      drive: 2,
      persona: true,
      text: entry.split('\n•').slice(1),
    };
  }
  return undefined;
}

/**
 * Makes the cards of a player what a crest says, in every zone. Once is enough: with such a crest no unit of another
 * name can be ridden. The printed names count, because they come before any that an ability adds (11.11.1).
 */
export function changeCards(g: Game, side: Side, crest: CardDef): void {
  const { name } = g.def(g.vanguard(side));
  const changed = new Map<number, string>();
  for (const { uid, def, owner } of g.s.cards) {
    const isNamed = def !== '' && owner === side && g.def(uid).name === name;
    const then = isNamed ? changedBy(crest, g.def(uid)) : undefined;
    if (then) changed.set(uid, then.id);
  }
  if (changed.size) g.deal([...changed.keys()], [...changed.values()]);
}
