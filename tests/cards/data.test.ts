/** The card data is frozen: all cards of the Standard format up to the last release, and nothing else. */
import { describe, expect, test } from 'vitest';
import { CARDS, isUnderstood } from '#cards';
import { FACES } from '#cards/pool.ts';
import { type CardDef, NATIONS } from '#engine';
import { belongsTo } from '#engine/deck.ts';
import { printedAbilities } from '#engine/text.ts';

const wrong = (test: (card: CardDef) => unknown): string[] =>
  CARDS.filter(test).map(({ id, name }) => `${id} ${name}`);

describe('the card data', () => {
  test('has every card once', () => {
    expect(CARDS).toHaveLength(4782);
    expect(new Set(CARDS.map(({ id }) => id)).size).toBe(CARDS.length);
    // Some cards have a new version of the same name, which does something else.
    const versions = CARDS.map(({ name, text }) => `${name} ${text.join()}`);
    expect(new Set(versions).size).toBe(CARDS.length);
    expect(CARDS.length - new Set(CARDS.map(({ name }) => name)).size).toBe(24);
  });

  test('has no guests of other series, no tokens and no markers', () => {
    expect(wrong(({ id, token }) => token || /\/(?:EX|T\d)/.test(id))).toEqual([]);
  });

  test('has the numbers that a unit of its grade can have', () => {
    const units = (test: (card: CardDef) => unknown) => wrong((card) => card.kind === 'unit' && test(card));
    // The Dragontrees are of grade 10 and 11.
    expect(units(({ grade, race }) => grade > 5 && race !== 'Hydragrum')).toEqual([]);
    expect(units(({ power, trigger }) => power < 2000 && !trigger)).toEqual([]);
    expect(units(({ power, shield }) => power % 1000 || (shield ?? 0) % 5000)).toEqual([]);
    expect(units(({ trigger, grade }) => trigger && grade !== 0)).toEqual([]);
    // Characters from the show and greeting cards have none.
    expect(units(({ race, trigger, nation }) => !race && !trigger && nation)).toEqual([]);
  });

  test('has the icons that go with its grade', () => {
    const units = (test: (card: CardDef) => unknown) => wrong((card) => card.kind === 'unit' && test(card));
    expect(units(({ grade, boost }) => Boolean(boost) !== grade < 2)).toEqual([]);
    expect(units(({ grade, intercept }) => Boolean(intercept) !== (grade === 2))).toEqual([]);
    expect(units(({ grade, persona }) => persona && grade < 3)).toEqual([]);
    // They stride or form a legion instead.
    expect(units(({ grade, persona }) => grade === 3 && !persona)).toHaveLength(9);
    expect(wrong(({ kind, power, critical }) => kind !== 'unit' && (power || critical))).toEqual([]);
  });

  test('has the marks and clans that are printed on it', () => {
    const isGlitter = ({ text }: CardDef): boolean => text.some((entry) => entry.startsWith('[Glitter]'));
    expect(wrong((card) => isGlitter(card) !== Boolean(card.tags?.includes('glitter')))).toEqual([]);
    // They only stride over the vanguards of a clan.
    expect(wrong(({ stride, clan }) => stride && !clan)).toEqual([]);
  });

  test('has every card in a nation of the vanguard that it is made for', () => {
    const canServe = (card: CardDef, name: string): boolean =>
      CARDS.filter((vanguard) => vanguard.kind === 'unit' && vanguard.name.includes(name)).some((vanguard) =>
        NATIONS.some((nation) => belongsTo(vanguard, nation) && belongsTo(card, nation)),
      );
    const VANGUARD = /vanguard (?:is a \[Glitter\] )?with "([^"]+)" in its card name/g;
    expect(
      wrong((card) => [...card.text.join().matchAll(VANGUARD)].some(([, name]) => !canServe(card, name!))),
    ).toEqual([]);
    // Half of the cards from two nations are partners of [Glitter] vanguards, the others show two characters.
    expect(CARDS.filter(({ secondNation }) => secondNation)).toHaveLength(25);
  });

  test('has whole texts, with every bracket and quotation mark closed', () => {
    const count = (text: string, sign: string): number => text.split(sign).length - 1;
    const torn = (text: string): boolean =>
      count(text, '"') % 2 > 0 ||
      count(text, '[') !== count(text, ']') ||
      count(text, '(') !== count(text, ')');
    expect(wrong(({ text }) => text.some(torn))).toEqual([]);
  });

  test('has a card for every name that another one shares through DressUp', () => {
    const shared = (entry: string): string | undefined => /^DressUp ?- ?"(.+?)" \(/.exec(entry)?.[1];
    const names = new Set(CARDS.map(({ name }) => name));
    expect(wrong(({ text }) => text.map(shared).some((name) => name && !names.has(name)))).toEqual([]);
    expect(CARDS.filter(({ text }) => text.some(shared)).length).toBeGreaterThan(10);
  });

  test('has a script or a text that can be read for every token and marker', () => {
    const blank = FACES.filter((card) => card.token && !isUnderstood(card) && printedAbilities(card).length);
    expect(blank.map(({ name }) => name)).toEqual([]);
  });

  test('has nothing that the game cannot play', () => {
    expect(wrong((card) => !isUnderstood(card))).toEqual([]);
  }, 60_000);
});
