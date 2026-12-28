/**
 * Reads a card. Its printed text says what it does, in a language that is regular enough to be read as it stands, so
 * most cards need no code of their own. The reader is strict: if there is a single word it does not know, it gives the
 * card up, and somebody writes a script for it.
 */
import type { CardDef } from '#engine';
import { type Ability, type CardScript, defineCards, note } from '#engine/abilities.ts';
import { isAbility } from '#engine/text.ts';
import './beside.ts';
import './cards.ts';
import './timings.ts';
import './conditions.ts';
import './costs.ts';
import './gifts.ts';
import './effects.ts';
import './gauges.ts';
import './crimson.ts';
import './operate.ts';
import './stride.ts';
import './lock.ts';
import './hollow.ts';
import './keeping.ts';
import './limits.ts';
import './past.ts';
import './circumstances.ts';
import './placing.ts';
import './deeds.ts';
import './events.ts';
import './eyes.ts';
import './songs.ts';
import { given } from './abilities.ts';
import { explain, readAll, Text } from './phrases.ts';
import type { Test } from './slots.ts';
import { plainWords } from './wording.ts';

/** Where the reader got stuck: the entry in its own wording, and how far it came. */
interface Stuck {
  words: string;
  at: number;
}

/** Reads a card, apart from the paragraphs that `own` has scripts for. */
export function readCard(card: CardDef, own?: CardScript): CardScript | Stuck {
  const abilities: Ability[] = [];
  const grants: Record<string, Ability> = { ...own?.grants };
  const scripted = (paragraph: number | null): Ability[] =>
    own?.abilities.filter(({ text }) => text === paragraph) ?? [];
  let printed = 0;
  /** What the rest of the card depends on. */
  let heading: Test | undefined;
  for (const entry of card.text) {
    if (isAbility(entry)) printed++;
    const already = scripted(isAbility(entry) ? printed : null);
    if (already.length) {
      abilities.push(...already.map((ability) => numbered(ability, ability.text)));
      continue;
    }
    const text = new Text(plainWords(entry), grants);
    if (!text.words) continue;
    const condition = readAll('heading', text);
    if (condition) {
      heading = condition.if;
      abilities.push(note({ text: printed }), ...condition.also.map((ability) => numbered(ability, printed)));
      continue;
    }
    const read = readAll('entry', text);
    if (!read) return { words: text.words, at: text.furthest };
    if (read.some((ability) => ability.kind === 'play') && card.kind !== 'order')
      return { words: text.words, at: 0 };
    for (const ability of read) {
      // What a plain sentence says is no numbered ability, and orders count what they do when played on their own.
      const mine =
        isAbility(entry) || ability.kind !== 'play'
          ? numbered(ability, isAbility(entry) ? printed : 0)
          : ability;
      const active = heading ? given(mine, heading) : mine;
      if (!active) return { words: text.words, at: 0 };
      abilities.push(active);
    }
  }
  const active = card.kind === 'crest' ? abilities.map(inCrestZone) : abilities;
  return defineCards({ [card.id]: { abilities: active, grants } })[card.id]!;
}
/** The abilities of a crest do not say that they work in the crest zone, the only place where it can be. */
const inCrestZone = (ability: Ability): Ability => {
  if (ability.kind === 'auto') return { ...ability, when: { ...ability.when, where: 'crest' } };
  return ability.kind === 'cont' || ability.kind === 'act' ? { ...ability, where: 'crest' } : ability;
};
/** An ability that says which paragraph it is, if it is one. */
const numbered = <A extends Ability>(ability: A, text: number | null): A =>
  text === null ? ability : { ...ability, options: { ...ability.options, text } };
/** How each entry of a card was understood, for whoever looks for a mistake. */
export const explainCard = (card: CardDef): string[] =>
  card.text
    .map((entry) => new Text(plainWords(entry)))
    .filter((text) => text.words)
    .map((text) => `${text.words}\n${explain(readAll('heading', text) ? 'heading' : 'entry', text)}`);

export const isRead = (read: CardScript | Stuck): read is CardScript => 'abilities' in read;
