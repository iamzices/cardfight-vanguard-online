import { describe, expect, test } from 'vitest';
import { completeDeck } from '#app/builder/complete.ts';
import { statsOf } from '#app/decks/stats.ts';
import { listOf, problemsOf, vanguardOf } from '#app/state/decks.ts';
import { cardNamed, findCard, LINES } from '#app/state/pool.ts';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { belongsTo, type DeckList } from '#engine/deck.ts';
import { NATIONS } from '#engine/types.ts';

const empty = (over: Partial<DeckList>): DeckList => ({
  name: 'Test',
  nation: 'dragon-empire',
  ride: [],
  main: {},
  ...over,
});

describe('auto-fill', () => {
  test('makes a legal deck from nothing in every nation', () => {
    for (const nation of NATIONS) expect(problemsOf(completeDeck(empty({ nation }))), nation).toEqual([]);
  });

  test.each(NATIONS)('makes a legal deck around every vanguard of %s', (nation) => {
    const vanguards = LINES.flatMap(({ cards }) => cards).filter(
      (card) => card.grade === 3 && card.kind === 'unit' && belongsTo(card, nation),
    );
    for (const { id } of vanguards) {
      const deck = completeDeck(empty({ nation, ride: [id] }));
      expect(problemsOf(deck), id).toEqual([]);
      expect(deck.ride, id).toContain(id);
    }
  });

  test('adds sensible triggers, sentinels and copies of the vanguard', () => {
    const [line] = LINES;
    const vanguard = line!.cards.find((card) => card.persona)!;
    const deck = completeDeck(empty({ nation: line!.nation!, ride: [vanguard.id] }));
    const stats = statsOf(deck);
    expect(stats.byTrigger).toMatchObject({ heal: 4, over: 1 });
    expect(stats.sentinels).toBe(4);
    expect(deck.main[vanguard.id]).toBeGreaterThanOrEqual(2);
  });

  test('knows what a seed grows on, and into', () => {
    for (const [first, others, grown] of [
      ['Griphosid', ['over', 'crest'], 'Dragontree of Ecliptic Decimation, Griphogila'],
      ['Sephirosid', ['crest'], 'Dragontree of Advent, Sephirogila'],
    ] as const) {
      const seed = cardNamed(first)!;
      const deck = completeDeck(empty({ nation: 'keter-sanctuary', ride: [seed.id] }));
      expect(problemsOf(deck), first).toEqual([]);
      const ride = deck.ride.map((id) => findCard(id)!);
      expect(
        ride.slice(0, 4).map(({ kind, grade }) => `${kind} ${grade}`),
        first,
      ).toEqual(['unit 0', 'order 1', 'order 2', 'order 3']);
      expect(
        ride.slice(4).map(({ kind, trigger }) => trigger ?? kind),
        first,
      ).toEqual(others);
      expect(vanguardOf(deck)!.name).toBe(grown);
      expect(deck.main[vanguardOf(deck)!.id], first).toBe(4);
    }
  });

  test('leaves a seed the orders it has, and only one of each grade', () => {
    const [seed, looming, minacious, coming] = [
      'Griphosid',
      'Looming Demise',
      'Minacious Metamorphosis',
      'Coming of Demise',
    ].map((name) => cardNamed(name)!.id);
    const fill = (...ride: string[]): DeckList => completeDeck(empty({ nation: 'stoicheia', ride }));
    const deck = fill(seed!, looming!, minacious!);
    expect(problemsOf(deck)).toEqual([]);
    expect(deck.ride).toEqual(expect.arrayContaining([seed, looming, minacious]));
    const repaired = fill(seed!, looming!, coming!);
    expect(problemsOf(repaired)).toEqual([]);
    expect(repaired.ride).toHaveLength(6);
  });

  test('gives only the ride decks that go with one a G deck', () => {
    const luard = STARTER_DECKS.find(({ id }) => id === 'luard')!;
    const { nation, ride, stride } = luard;
    expect(completeDeck(empty({ nation, ride })).stride).toEqual(stride);
    const other = STARTER_DECKS.find((deck) => deck.nation === nation && !deck.stride)!;
    const repaired = completeDeck({ ...listOf(other), stride: stride! });
    expect(problemsOf(repaired)).toEqual([]);
    expect(repaired.stride).toEqual({});
  });

  test('lets a seed stand among ordinary units, where it grows on nothing', () => {
    const units = STARTER_DECKS.find(({ nation }) => nation === 'keter-sanctuary')!.ride.slice(1, 4);
    for (const name of ['Griphosid', 'Sephirosid']) {
      const chosen = [cardNamed(name)!.id, ...units];
      const deck = completeDeck(empty({ nation: 'keter-sanctuary', ride: chosen }));
      expect(problemsOf(deck), name).toEqual([]);
      expect(deck.ride, name).toEqual(expect.arrayContaining(chosen));
    }
  });

  test('keeps every card the player chose', () => {
    const [ready] = STARTER_DECKS;
    const chosen = Object.fromEntries(Object.entries(ready!.main).slice(0, 5));
    const deck = completeDeck(empty({ nation: ready!.nation, ride: ready!.ride.slice(0, 2), main: chosen }));
    expect(problemsOf(deck)).toEqual([]);
    for (const [id, n] of Object.entries(chosen)) expect(deck.main[id]).toBeGreaterThanOrEqual(n);
    for (const id of ready!.ride.slice(0, 2)) expect(deck.ride).toContain(id);
  });

  test('leaves finished decks alone', () => {
    for (const ready of STARTER_DECKS) expect(completeDeck(ready), ready.id).toEqual(ready);
  });

  test('makes the ready-made deck out of its ride deck', () => {
    for (const { id, nation, ride, main, stride } of STARTER_DECKS)
      expect(completeDeck(empty({ nation, ride })), id).toEqual(empty({ nation, ride, main, stride }));
  });

  test('keeps the cards that the ban list is against, or replaces them if that counts', () => {
    const named = (name: string): string => cardNamed(name)!.id;
    const [luard, cerrgaon, banned] = ['Dragheart, Luard', 'Cerrgaon', 'Hymn Brimming With Mercy'].map(named);
    const chosen = empty({
      nation: 'keter-sanctuary',
      ride: [luard!],
      main: { [cerrgaon!]: 4, [banned!]: 3 },
    });
    const bans = problemsOf(chosen).filter(({ kind }) => kind === 'ban');
    expect(bans).toHaveLength(2);
    const filled = completeDeck(chosen);
    // None is added to those that the player has chosen.
    expect(filled.main).toMatchObject({ [cerrgaon!]: 4, [banned!]: 3 });
    expect(problemsOf(filled)).toEqual(bans);
    for (const deck of [completeDeck(chosen, true), completeDeck(filled, true)]) {
      expect(problemsOf(deck)).toEqual([]);
      expect(deck.ride).toContain(luard);
      expect([deck.main[cerrgaon!], deck.main[banned!]]).toEqual([undefined, undefined]);
    }
  });

  test('repairs decks that break a rule', () => {
    const ready = STARTER_DECKS[0]!;
    const [first] = Object.keys(ready.main);
    const foreign = STARTER_DECKS.find((d) => d.nation !== ready.nation)!.cover;
    const broken = empty({
      nation: ready.nation,
      ride: ready.ride,
      main: { ...ready.main, [first!]: 9, [foreign]: 2, 'no-such-card': 1 },
    });
    expect(problemsOf(broken).some((p) => p.kind === 'rule')).toBe(true);
    const deck = completeDeck(broken);
    expect(problemsOf(deck)).toEqual([]);
    expect(deck.main[foreign]).toBeUndefined();
  });
});
