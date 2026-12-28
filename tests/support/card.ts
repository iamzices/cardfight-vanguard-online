import type { CardDef } from '#engine';
import { type Ability, type CardScript, defineCards } from '#engine/abilities.ts';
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
