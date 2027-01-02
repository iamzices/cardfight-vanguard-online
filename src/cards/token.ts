/** How the cards are written down that no booster has. */
import type { CardDef } from '#engine';

export const token = (id: string, name: string, stats: Partial<CardDef>): CardDef => ({
  id,
  name,
  nation: null,
  kind: 'unit',
  token: true,
  grade: 0,
  power: 5000,
  shield: 0,
  critical: 1,
  drive: 1,
  text: [],
  rarity: '',
  lines: [],
  ...stats,
});

export const crest = (id: string, name: string, ...text: string[]): CardDef =>
  token(id, name, { kind: 'crest', power: 0, critical: 0, text });

/** A set order that another card puts into the order zone. */
export const setOrder = (id: string, name: string, ...text: string[]): CardDef =>
  token(id, name, { kind: 'order', order: 'set', grade: 1, power: 0, shield: null, critical: 0, text });

export const marker = (id: string, name: string, ...text: string[]): CardDef =>
  token(id, name, { kind: 'marker', power: 0, critical: 0, text });
