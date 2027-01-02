/** What cards are called. */
import type { CardDef } from '#engine';
import type { TriggerKind } from '#engine/types.ts';
import { capital } from '../ui/text.ts';

/** Units whose own name does not stand at the end, or that have no title. */
const NAMED_OTHERWISE: Record<string, string> = {
  'Mr. Strongest': 'Mr. Strongest',
  'No Matter How Many Times, Always...': 'No Matter How Many Times, Always...',
  'Takahashi Bebebebe, Clinging to Cristianos': 'Takahashi Bebebebe',
  'Takahashi Bebebebe, No Regrets about This Birth': 'Takahashi Bebebebe',
};
/**
 * What players call a card: "Chakrabarthi Divine Dragon, Nirvana" is Nirvana and "Light My Fire! Antuz" is
 * Antuz. For narrow places; two cards can share a short name.
 */
export function shortName({ name, kind }: Pick<CardDef, 'name' | 'kind'>): string {
  if (kind !== 'unit') return name;
  const [, title = '', end = ''] = name.match(/^(.*)(?:, |,(?=\S)|[!?.] )(.+)$/) ?? [];
  // A title in quotation marks can have such a sign in it, as in `"For Real!! Majime-kun!" Majime-kun`.
  const own = title.split('"').length % 2 ? end : end.slice(end.indexOf('" ') + 2);
  // `Boulder Axe Dragon, "Fugen"` is still a Boulder Axe Dragon.
  return NAMED_OTHERWISE[name] ?? (own && !/^"[^"]*"$/.test(own) ? own : name);
}

/** In the order in which they are listed. */
export const TRIGGER_KINDS: readonly TriggerKind[] = ['critical', 'draw', 'front', 'heal', 'over'];

/** What is printed on a card as its kind. */
export function kindOf({ kind, order = 'normal', trigger }: CardDef): string {
  if (kind === 'crest') return 'Ride deck crest';
  if (kind === 'marker') return 'Marker';
  if (kind === 'gauge') return 'Token';
  if (kind === 'order') return capital(`${trigger ? `${trigger} ` : ''}${order} order`);
  return trigger ? `${capital(trigger)} trigger` : 'Normal unit';
}
