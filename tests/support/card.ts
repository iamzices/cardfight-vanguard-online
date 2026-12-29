import type { CardDef, RearCircle } from '#engine';
import { type Ability, act, auto, type CardScript, defineCards, when } from '#engine/abilities.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Flow } from '#engine/questions.ts';
import { extraCards } from './scenario.ts';

let made = 0;

/** Declares a made-up card for a single test, for rules that no real one shows by itself. Returns its id. */
export function card(
  abilities: Ability[] | { abilities: Ability[]; grants: Record<string, Ability> },
  stats: Partial<CardDef> = {},
): string {
  const id = `MADE/${++made}`;
  const def: CardDef = {
    id,
    name: id,
    nation: null,
    kind: 'unit',
    grade: 2,
    power: 10_000,
    shield: 5000,
    critical: 1,
    drive: 1,
    text: ['[AUTO] made up'],
    rarity: '',
    lines: [],
    intercept: true,
    ...stats,
  };
  extraCards.set(id, { def, script: defineCards({ [id]: abilities })[id] as CardScript });
  return id;
}

function* recall(c: Ctx): Flow {
  const unit = yield* c.chooseOne(c.rears({ other: true }), { intent: 'help' });
  if (unit === null) return;
  const to = [c.card(unit).circle as RearCircle];
  c.toHand(unit);
  yield* c.call(unit, { to });
}
/** In the main phase and when it attacks, returns another rear-guard to hand and calls it back to where it was. */
export const RECALLER = card([act('RC', {}, recall), auto(when.attacks('RC'), recall)]);
