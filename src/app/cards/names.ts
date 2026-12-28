/** What cards are called. */
import type { CardDef } from '#engine';
import type { TriggerKind } from '#engine/types.ts';
import { capital } from '../ui/text.ts';

/**
 * What players call a card: "Chakrabarthi Divine Dragon, Nirvana" is Nirvana and "Light My Fire! Antuz" is
 * Antuz. For narrow places; two cards can share a short name.
 */
export function shortName({ name, kind }: Pick<CardDef, 'name' | 'kind'>): string {
  if (kind !== 'unit') return name;
  const [, own] = name.match(/^.*(?:, |,(?=\S)|[!?.] )(.+)$/) ?? [];
  // `Boulder Axe Dragon, "Fugen"` is still a Boulder Axe Dragon.
  return own && !/^"[^"]*"$/.test(own) ? own : name;
}

/** In the order in which they are listed. */
export const TRIGGER_KINDS: readonly TriggerKind[] = ['critical', 'draw', 'front', 'heal', 'over'];

const ORDERS = { normal: 'Normal order', set: 'Set order', blitz: 'Blitz order' };
/** What is printed on a card as its kind. */
export function kindOf({ kind, order = 'normal', trigger }: CardDef): string {
  if (kind === 'crest') return 'Ride deck crest';
  if (kind === 'order') return ORDERS[order];
  return trigger ? `${capital(trigger)} trigger` : 'Normal unit';
}
