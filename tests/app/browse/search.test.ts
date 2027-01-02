import { describe, expect, test } from 'vitest';
import { type CardFilters, NO_FILTERS, searchCards } from '#app/browse/search.ts';
import { findCard, lineTitle, POOL } from '#app/state/pool.ts';
import type { CardDef } from '#engine';
import { belongsTo } from '#engine/deck.ts';

const search = (text: string, filters: Partial<CardFilters> = {}) =>
  searchCards({ ...NO_FILTERS, ...filters, text });
const names = (text: string, filters?: Partial<CardFilters>): string[] =>
  search(text, filters).cards.map((card) => card.name);

describe('card search', () => {
  test('shows everything when nothing is asked for', () => {
    expect(search('').cards).toHaveLength(POOL.length);
  });

  test('puts the best name first and answers from the first letters', () => {
    expect(names('dragonic overlord')[0]).toBe('Dragonic Overlord');
    expect(names('blaster bl')[0]).toMatch(/^Blaster Blade/);
    expect(names('magnol').length).toBeGreaterThan(3);
  });

  test('ignores accents, apostrophes and punctuation', () => {
    expect(names('cant quit')).toContain("Can't Quit Sake Stealth Rogue, Shojodoji");
    expect(names('RevolForm Gust')[0]).toBe('Youthberk "RevolForm: Gust"');
    expect(names('prism image')).toContain('PR♥ISM-Image, Vert');
    expect(names('flamme glam rougia')[0]).toBe('FL∀MMe-Glam, Rougia');
    expect(names('cadeau')).toEqual(['Cadeau ♡e Amour, Charmout']);
    expect(names('megaromania')).toEqual(['MegaЯoManiA']);
    expect(names('maelstrom reverse')[0]).toBe('Blue Storm Karma Dragon, Maelstrom "Яeverse"');
  });

  test('forgives slips and says what it looked for instead', () => {
    for (const [typed, meant] of [
      ['overlrod', 'overlord'],
      ['drajewled', 'drajeweled'],
      ['yuthberk', 'youthberk'],
      ['flagberg', 'flagburg'],
    ] as const) {
      const found = search(typed);
      expect(found.instead, typed).toBe(meant);
      expect(found.cards.length, typed).toBeGreaterThan(0);
    }
    expect(search('overlord').instead).toBeNull();
    expect(search('qqqqqqqq')).toEqual({ cards: [], mentions: [], instead: null });
  });

  test('understands grades, triggers and sentinels', () => {
    expect(search('g3 blaster').cards.every((card) => card.grade === 3)).toBe(true);
    expect(search('grade 2').cards).toEqual(search('', { grades: [2] }).cards);
    expect(search('g2 order').cards).toEqual(
      expect.arrayContaining(search('', { grades: [2], type: 'order' }).cards),
    );
    expect(search('heal trigger').cards.every((card) => card.trigger === 'heal')).toBe(true);
    expect(search('perfect guard').cards.every((card) => card.sentinel)).toBe(true);
  });

  test('knows the Worlds of Buddyfight, and that a card may have two', () => {
    for (const world of ['Magic World', 'Dungeon World']) {
      const found = search(world).cards;
      const all = POOL.filter((card) => card.world?.split('/').includes(world));
      expect(all.length, world).toBeGreaterThan(20);
      expect(found, world).toEqual(expect.arrayContaining(all));
    }
  });

  test('finds costs however players write them', () => {
    const saying = (cost: string) => POOL.filter((card) => card.text.join('\n').includes(cost));
    for (const [typed, cost] of [
      ['cc1', 'Counter-Charge 1'],
      ['CC 1', 'Counter-Charge 1'],
      ['countercharge', 'Counter-Charge'],
      ['counter-charge', 'Counter-Charge'],
      ['cb2', 'Counter-Blast 2'],
      ['soulblast', 'Soul-Blast'],
      ['sb', 'Soul-Blast'],
      ['eb 3', 'Energy-Blast 3'],
    ] as const)
      expect(new Set(search(typed).mentions), typed).toEqual(new Set(saying(cost)));
    expect(search('pg').cards).toEqual(search('perfect guard').cards);
    // The first letters of a name or a ride line, as well as the short form of Soul-Charge.
    const called = search('sc').cards.map((card) => [card.name, ...card.lines.map(lineTitle)].join(' '));
    expect(called.filter((name) => !/\bsc/i.test(name))).toEqual([]);
    expect(search('sc').mentions.length).toBeGreaterThan(50);
  });

  test('finds words as they stand in a text, however short', () => {
    const { mentions } = search('draw a card');
    expect(mentions.length).toBeGreaterThan(200);
    expect(mentions.every((card) => /draw a card/i.test(card.text.join('\n')))).toBe(true);
    // Nothing disappears halfway through a word.
    for (const typed of ['counter', 'counter-', 'counter-c', 'counter-ch', 'counter-charg'])
      expect(search(typed).mentions.length, typed).toBeGreaterThan(40);
  });

  test('keeps cards that only mention a word apart from those that are called so', () => {
    const found = search('retire');
    expect(found.cards).toHaveLength(0);
    expect(found.mentions.length).toBeGreaterThan(50);
  });
});

describe('card filters', () => {
  test('count cards of no nation as part of every nation', () => {
    const found = search('', { nation: 'stoicheia' }).cards;
    expect(found.every((card) => belongsTo(card, 'stoicheia'))).toBe(true);
    expect(found.some((card) => card.nation === null)).toBe(true);
  });

  test('and those that a ride deck brings along from another nation', () => {
    const MYUN = 'Secret Great Sin Heroine, Myun';
    const seza = ['DZ-BT17/089', 'DZ-BT17/087', 'DZ-BT17/084', 'DZ-BT17/004'].map((id) => findCard(id)!);
    const found = (ride: CardDef[]): string[] =>
      searchCards({ ...NO_FILTERS, nation: 'dark-states' }, ride).cards.map(({ name }) => name);
    expect(found(seza)).toContain(MYUN);
    expect(found(seza.slice(1))).not.toContain(MYUN);
  });

  test('and the words that are typed know both nations of a card', () => {
    const MIKANI = 'Cool-headed Executor, Mikani';
    expect(names('mikani', { nation: 'dark-states', line: 'kheios' })).toContain(MIKANI);
    expect(names('mikani brandt gate')).toEqual(names('mikani dark states'));
    expect(names('mikani dark states')).toContain(MIKANI);
  });

  test('can be combined with each other and with text', () => {
    const found = search('dragon', { nation: 'dragon-empire', grades: [1, 2], type: 'unit' }).cards;
    expect(found.length).toBeGreaterThan(0);
    for (const card of found) {
      expect([1, 2]).toContain(card.grade);
      expect(card.kind).toBe('unit');
      expect(card.trigger).toBeUndefined();
      expect(card.sentinel).toBeUndefined();
    }
  });

  test('find orders that are triggers or sentinels under both types', () => {
    for (const second of ['trigger', 'sentinel'] as const) {
      const both = POOL.filter((card) => card.kind === 'order' && card[second]);
      expect(both.length).toBeGreaterThan(0);
      for (const type of ['order', second] as const)
        expect(search('', { type }).cards).toEqual(expect.arrayContaining(both));
    }
  });
});
