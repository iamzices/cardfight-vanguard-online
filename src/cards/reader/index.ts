/**
 * Reads a card. Its printed text says what it does, in a language that is regular enough to be read as it stands, so
 * most cards need no code of their own. The reader is strict: if there is a single word it does not know, it gives the
 * card up, and somebody writes a script for it.
 */
import type { CardDef } from '#engine';
import { type Ability, type AutoAbility, type CardScript, defineCards, note } from '#engine/abilities.ts';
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
import './memory.ts';
import './stride.ts';
import './retry.ts';
import './oversized.ts';
import './growth.ts';
import './shinken.ts';
import './forge.ts';
import './kiwame.ts';
import './lock.ts';
import './hollow.ts';
import './overSoul.ts';
import './keeping.ts';
import './staying.ts';
import './limits.ts';
import './past.ts';
import './circumstances.ts';
import './placing.ts';
import './deeds.ts';
import './events.ts';
import './eyes.ts';
import './songs.ts';
import './music.ts';
import './personas.ts';
import './attacks.ts';
import './triggerOrders.ts';
import './flags.ts';
import './callCost.ts';
import './buddySoul.ts';
import './linkAttack.ts';
import './impact.ts';
import './triggers.ts';
import { given } from './abilities.ts';
import { explain, readAll, Text } from './phrases.ts';
import { orReworded } from './rewording.ts';
import type { Test } from './slots.ts';
import { plainWords } from './wording.ts';

/** Where the reader got stuck: the entry in its own wording, and how far it came. */
interface Stuck {
  words: string;
  at: number;
}

/** The lines below an entry that hands them out: "this unit gets all of the following until end of turn". */
function linesBelow(text: readonly string[], at: number): string[] {
  if (!/\bgets? all of the following until end of\b/i.test(text[at]!)) return [];
  const rest = text.slice(at + 1);
  const end = rest.findIndex((entry) => !entry.startsWith('•'));
  return end < 0 ? rest : rest.slice(0, end);
}

/** Reads a card, apart from the paragraphs that `own` has scripts for. */
export function readCard(card: CardDef, own?: CardScript): CardScript | Stuck {
  const abilities: Ability[] = [];
  const grants: Record<string, Ability> = { ...own?.grants };
  const scripted = (paragraph: number | null): Ability[] =>
    own?.abilities.filter(({ text }) => text === paragraph) ?? [];
  let printed = 0;
  /** What the rest of the card depends on, or only what has a dot in front of it if anything has. */
  let heading: Test | undefined;
  const hasDots = card.text.some((entry) => entry.startsWith('•'));
  /** The words of its [AUTO] abilities, by where they are among all of them. */
  const autos = new Map<number, string>();
  /** How many of the next lines the entry before them has handed out. */
  let below = 0;
  for (const [i, entry] of card.text.entries()) {
    if (isAbility(entry)) printed++;
    if (below) {
      below--;
      continue;
    }
    const already = scripted(isAbility(entry) ? printed : null);
    if (already.length) {
      abilities.push(...already.map((ability) => numbered(ability, ability.text)));
      continue;
    }
    const text = new Text(plainWords(entry), grants);
    if (!text.words) continue;
    for (const line of linesBelow(card.text, i)) {
      const words = new Text(plainWords(line), grants);
      const ability = readAll('ability', words);
      if (!ability) return { words: words.words, at: words.furthest };
      below++;
      text.below.push(text.grant(numbered(ability, printed + below)));
      abilities.push(note({ text: printed + below }));
    }
    const condition = readAll('heading', text);
    if (condition) {
      heading = condition.if;
      abilities.push(note({ text: printed }), ...condition.also.map((ability) => numbered(ability, printed)));
      continue;
    }
    const tier = heading && readAll('tier', text);
    const read = tier?.entry ?? readAll('entry', text);
    if (!read) return { words: text.words, at: text.furthest };
    const depends = heading && (!hasDots || entry.startsWith('•'));
    const test = tier ? reaching(tier.from, heading!) : depends ? heading : undefined;
    if (read.some((ability) => ability.kind === 'play') && card.kind !== 'order')
      return { words: text.words, at: 0 };
    for (const ability of read) {
      // What a plain sentence says is no numbered ability, and orders count what they do when played on their own.
      const mine =
        isAbility(entry) || ability.kind !== 'play'
          ? numbered(ability, isAbility(entry) ? printed : 0)
          : ability;
      const active = test ? given(mine, test) : mine;
      if (!active) return { words: text.words, at: 0 };
      if (active.kind === 'auto') autos.set(abilities.length, text.words);
      abilities.push(active);
    }
    if (!text.rewording) continue;
    const { from, to } = text.rewording;
    const found = [...autos].find(([, words]) => words.replace(from, to) !== words);
    if (!found) return { words: text.words, at: 0 };
    const [at, words] = found;
    const reworded = new Text(words.replace(from, to), grants);
    const [other] = readAll('entry', reworded) ?? [];
    if (other?.kind !== 'auto') return { words: reworded.words, at: reworded.furthest };
    abilities[at] = orReworded(abilities[at] as AutoAbility, other);
  }
  const active = card.kind === 'crest' ? abilities.map(inCrestZone) : abilities;
  return defineCards({ [card.id]: { abilities: active, grants } })[card.id]!;
}
/** What counts from so many on of what the heading has counted. */
const reaching =
  (from: number, heading: Test): Test =>
  (c, s) =>
    heading(c, s) && s.counted(c, s) >= from;
/** The abilities of a crest do not say that they work in the crest zone, unless it is the one that brings it there. */
const inCrestZone = (ability: Ability): Ability => {
  if (ability.kind === 'auto')
    return ability.when.where === 'ride'
      ? ability
      : { ...ability, when: { ...ability.when, where: 'crest' } };
  return ability.kind === 'cont' || ability.kind === 'act' ? { ...ability, where: 'crest' } : ability;
};
/** An ability that says which paragraph it is, if it is one. */
const numbered = <A extends Ability>(ability: A, text: number | null): A =>
  text === null ? ability : { ...ability, options: { ...ability.options, text } };
/** How each entry of a card was understood, for whoever looks for a mistake. */
export const explainCard = (card: CardDef): string[] =>
  card.text
    .map((entry, i) => {
      const text = new Text(plainWords(entry));
      text.below.push(...linesBelow(card.text, i));
      return text;
    })
    .filter((text) => text.words)
    .map((text) => {
      const slot = (['heading', 'tier'] as const).find((each) => readAll(each, text)) ?? 'entry';
      return `${text.words}\n${explain(slot, text)}`;
    });

export const isRead = (read: CardScript | Stuck): read is CardScript => 'abilities' in read;
