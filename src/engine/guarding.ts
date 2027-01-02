/** What players decide on when cards are put on the guardian circle. */
import type { Game } from './game.ts';
import { ask, type Flow, type Source } from './questions.ts';

/** Which of the units being attacked a card guards. Its own player chooses if there are several (10.4.1.10). */
export function* chooseGuarded(
  g: Game,
  uid: number,
  attacked: number[],
  source: Source,
  suggest: number[] = [],
): Flow<number | undefined> {
  if (attacked.length < 2) return attacked[0];
  const { cards } = yield* ask<'cards'>({
    side: g.card(uid).owner,
    source,
    body: {
      kind: 'cards',
      prompt: `Choose the unit ${g.def(uid).name} guards`,
      intent: 'help',
      verb: 'Guard',
      from: attacked,
      among: [],
      min: 1,
      max: 1,
      suggest,
    },
    check: ({ cards: c }) =>
      c.length === 1 && attacked.includes(c[0]!) ? null : 'Choose one of the units being attacked.',
  });
  return cards[0];
}

/** Who moves along with a unit that an effect moves to the guardian circle, of those that may do so. */
export function* chooseCompany(g: Game, uid: number, company: number[]): Flow<number[]> {
  if (!company.length) return [];
  const { side, def } = g.card(uid);
  const { cards } = yield* ask<'cards'>({
    side,
    source: { uid, def, text: null },
    body: {
      kind: 'cards',
      prompt: `Choose who moves along with ${g.def(uid).name}`,
      intent: 'call',
      verb: 'Guard',
      from: company,
      among: [],
      min: 0,
      max: company.length,
      suggest: [],
    },
    check: ({ cards: c }) =>
      new Set(c).size === c.length && c.every((u) => company.includes(u))
        ? null
        : 'Choose units that may move along.',
  });
  return cards;
}
