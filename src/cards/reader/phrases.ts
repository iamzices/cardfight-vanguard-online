/**
 * Phrases are written down as they stand on the cards, with slots for what differs:
 *
 *   say('draw {n} cards', ({ n }) => …)
 *
 * What a slot takes is a rule, a list of phrases again. All ways to read a text are followed until one of them reaches
 * its end, so phrases need not worry about what comes after them.
 *
 * `<a|b>` stands for either wording and `<a|>` for one that may be missing. Capitals do not matter.
 */
import type { Ability } from '#engine/abilities.ts';
import type { Rewording, Slots } from './slots.ts';

/** A text while it is being read. */
export class Text {
  readonly words: string;
  readonly lower: string;
  /** Abilities the card quotes in order to hand them out, or to do them later. They become the script's `grants`. */
  readonly grants: Record<string, Ability>;
  /** The abilities in the lines below, by their names, for a text that hands out "all of the following". */
  readonly below: string[] = [];
  /** What this says about the words of another ability of the card. */
  rewording?: Rewording;
  /** How far any reading has come: where the reader got stuck. */
  furthest = 0;
  /** What each rule has read, by the place where it did. */
  readonly known = new Map<number, Map<string, Known>>();

  constructor(words: string, grants: Record<string, Ability> = {}) {
    this.grants = grants;
    this.words = words;
    this.lower = words.toLowerCase();
  }
  /** Keeps an ability to hand out, and returns the name to do it by. */
  grant(ability: Ability): string {
    const name = `grant${Object.keys(this.grants).length + 1}`;
    this.grants[name] = ability;
    return name;
  }
}

/** One way to read what begins at some place: what it means, and where it ends. */
interface Reading<T> {
  means: T;
  end: number;
  /** The phrase it was read by, and what its slots were read by. */
  phrase: string;
  parts: Reading<unknown>[];
}
type Rule<T> = (text: Text, at: number) => Reading<T>[];

type Name<K extends string> = K extends `${infer Base}${1 | 2 | 3 | 4}` ? Base : K;
type SlotsIn<T extends string> = T extends `${string}{${infer K}}${infer Rest}` ? K | SlotsIn<Rest> : never;
/** What the slots of a phrase have been filled with. `{n}` and `{n2}` both take a number. */
type Filled<T extends string> = {
  [K in SlotsIn<T>]: Name<K> extends keyof Slots ? Slots[Name<K>] : never;
};

const rules = new Map<string, Rule<unknown>>();
const waysOf = new Map<string, Rule<unknown>[]>();

type Piece = { words: string[] } | { slot: string; rule: string };

function pieces(template: string): Piece[] {
  return template
    .split(/(\{\w+\}|<[^<>{}]*\|[^<>{}]*>)/)
    .filter((part) => part !== '')
    .map((part) => {
      if (part.startsWith('{'))
        return { slot: part.slice(1, -1), rule: part.slice(1, -1).replace(/\d$/, '') };
      return {
        // Races stand in the same brackets, but by themselves.
        words: (/^<[\s\S]*\|[\s\S]*>$/.test(part) ? part.slice(1, -1).split('|') : [part]).map((w) =>
          w.toLowerCase(),
        ),
      };
    });
}

/** Where these words end if they begin here, or -1. */
function matchWords(text: Text, at: number, words: string): number {
  if (text.lower.startsWith(words, at)) return at + words.length;
  let same = 0;
  while (same < words.length && text.lower[at + same] === words[same]) same++;
  if (same > 0) text.furthest = Math.max(text.furthest, at + same);
  return -1;
}

/** A phrase and what it means, given what its slots stand for, the whole text, and the words that were said. */
export function say<const T extends string, R>(
  template: T,
  means: (slots: Filled<T>, text: Text, said: string) => R | undefined,
): Rule<R> {
  const parts = pieces(template);
  return (text, at) => {
    const found = new Map<number, Reading<R>>();
    const follow = (
      next: number,
      from: number,
      slots: Record<string, unknown>,
      readings: Reading<unknown>[],
    ): void => {
      const part = parts[next];
      if (!part) {
        if (found.has(from)) return;
        const meaning = means(slots as Filled<T>, text, text.words.slice(at, from));
        if (meaning !== undefined)
          found.set(from, { means: meaning, end: from, phrase: template, parts: readings });
      } else if ('words' in part) {
        for (const words of part.words) {
          const end = matchWords(text, from, words);
          if (end >= 0) follow(next + 1, end, slots, readings);
        }
      } else {
        for (const reading of read(part.rule, text, from))
          follow(next + 1, reading.end, { ...slots, [part.slot]: reading.means }, [...readings, reading]);
      }
    };
    follow(0, at, {}, []);
    return [...found.values()];
  };
}

/** Words that follow a pattern rather than a phrase, such as numbers. The pattern has to be sticky. */
export const spell =
  <R>(pattern: RegExp, means: (match: RegExpExecArray) => R | undefined): Rule<R> =>
  (text, at) => {
    pattern.lastIndex = at;
    const match = pattern.exec(text.words);
    const meaning = match && means(match);
    if (!match || meaning === undefined || meaning === null) return [];
    text.furthest = Math.max(text.furthest, at + match[0].length);
    return [{ means: meaning, end: at + match[0].length, phrase: match[0], parts: [] }];
  };

/** Says how a slot can be filled. Of two ways to read the same words, the one listed first counts. */
export function define<K extends keyof Slots>(slot: K, more: Rule<Slots[K]>[]): void {
  const ways: Rule<unknown>[] = [...(waysOf.get(slot) ?? []), ...more];
  waysOf.set(slot, ways);
  rules.set(slot, (text, at) => {
    const found = new Map<number, Reading<unknown>>();
    for (const way of ways)
      for (const reading of way(text, at)) if (!found.has(reading.end)) found.set(reading.end, reading);
    return [...found.values()];
  });
}

/** What a rule reads at one place. While it is being worked out, it may come across itself there. */
interface Known {
  readings: Reading<unknown>[];
  open: boolean;
  asked: boolean;
}
function read(rule: string, text: Text, at: number): Reading<unknown>[] {
  const here = text.known.get(at) ?? new Map<string, Known>();
  text.known.set(at, here);
  const known = here.get(rule);
  if (known) {
    if (known.open) known.asked = true;
    return known.readings;
  }
  const ways = rules.get(rule);
  if (!ways) throw new Error(`No rule says what {${rule}} is`);
  const now: Known = { readings: [], open: true, asked: false };
  here.set(rule, now);
  // "One of your units" is what "one of your units for each card" begins with. So a rule that comes across itself
  // finds nothing at first, and is asked again with what it has read by then, until that is no more than before.
  for (;;) {
    const before = new Set(here.keys());
    now.asked = false;
    const readings = ways(text, at);
    const more = readings.length > now.readings.length;
    if (more) now.readings = readings;
    if (!more || !now.asked) break;
    // Only what was read at this very place can have asked for it.
    for (const other of [...here.keys()]) if (!before.has(other)) here.delete(other);
  }
  now.open = false;
  return now.readings;
}

const whole = (slot: string, text: Text): Reading<unknown> | undefined =>
  read(slot, text, 0).find(({ end }) => end === text.words.length);

/** Reads a whole text, or nothing if a single word of it is not understood. */
export const readAll = <K extends keyof Slots>(slot: K, text: Text): Slots[K] | undefined =>
  whole(slot, text)?.means as Slots[K] | undefined;

/** The phrases by which a text was read, as an indented list. */
export function explain(slot: keyof Slots, text: Text): string {
  const line = ({ phrase, parts }: Reading<unknown>, depth: number): string[] => [
    `${'  '.repeat(depth)}${phrase.replaceAll('\n', '↵')}`,
    ...parts.flatMap((part) => line(part, depth + 1)),
  ];
  const reading = whole(slot, text);
  return reading ? line(reading, 0).join('\n') : `… ${text.words.slice(text.furthest)}`;
}
