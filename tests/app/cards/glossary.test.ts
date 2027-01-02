import { describe, expect, test } from 'vitest';
import { GLOSSARY, lookUp, searchGlossary } from '#app/cards/glossary.ts';
import { POOL } from '#app/state/pool.ts';

describe('glossary', () => {
  test('finds a word however it is spelled', () => {
    for (const typed of ['Rear-guard', 'rear guard', 'rearguard'])
      expect(searchGlossary(typed)[0]?.term, typed).toBe('Rear-guard');
    expect(searchGlossary("opponent's").length).toBeGreaterThan(3);
    expect(searchGlossary('xyzzy')).toEqual([]);
  });

  test('has one entry per word', () => {
    const words = GLOSSARY.flatMap((entry) => [entry.term, ...(entry.also ?? [])]).map((w) =>
      w.toLowerCase(),
    );
    const twice = words.filter((word, i) => words.indexOf(word) !== i);
    expect(twice).toEqual([]);
  });

  test('explains every bracketed keyword that several cards use', () => {
    const uses = new Map<string, number>();
    for (const card of POOL)
      for (const text of card.text)
        for (const [, word] of text.matchAll(/\[(\p{L}[\p{L} -]*?)(?: \d+)?\]/gu))
          uses.set(word!, (uses.get(word!) ?? 0) + 1);
    // Longer brackets are whole costs, written out in words, and some are what a player says.
    const keywords = [...uses].filter(
      ([word, n]) => n >= 4 && word.split(' ').length <= 2 && !word.startsWith('say '),
    );
    expect(keywords.length).toBeGreaterThan(20);
    for (const [word] of keywords) expect(lookUp(word), word).toBeDefined();
  });

  test('says what every trigger does, for the cards that do not', () => {
    const kinds = new Set(POOL.flatMap(({ trigger }) => trigger ?? []));
    expect(kinds.size).toBe(5);
    for (const kind of kinds) expect(lookUp(`${kind} trigger`)?.meaning, kind).toMatch(/ check .* power/);
  });

  test('finds words however a card writes them', () => {
    for (const [written, term] of [
      ['(VC)', 'Vanguard circle'],
      ['Counter-Blast 2', 'Counter-Blast'],
      ['rear-guards', 'Rear-guard'],
      ['1/turn', 'Once a turn'],
      ['Heal trigger', 'Heal trigger'],
    ] as const)
      expect(lookUp(written)?.term, written).toBe(term);
  });
});
