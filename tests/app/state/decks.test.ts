import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  copyDeck,
  easyDecks,
  findDeck,
  findPlayable,
  flawOf,
  isPlayable,
  keepDeck,
  keepDecks,
  listOf,
  useOwnDecks,
  vanguardOf,
} from '#app/state/decks.ts';
import { cardNamed, findCard } from '#app/state/pool.ts';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { LESSON_DECK } from '#match/lesson/decks.ts';

const model = STARTER_DECKS[0]!;
const [card, other] = Object.keys(model.main) as [string, string];
const shared = { ...listOf(model), name: 'From a friend', main: { [card]: 4, [other]: 1 } };

describe('keeping a deck from somebody else', () => {
  beforeEach(() => useOwnDecks.setState({ decks: [] }));

  test('saves it once, however often it is opened', () => {
    const { id } = keepDeck(shared);
    expect(keepDeck({ ...shared, ride: shared.ride.toReversed() }).id).toBe(id);
    expect(useOwnDecks.getState().decks.map((d) => d.name)).toEqual(['From a friend']);
  });

  test('tells lists with the same cards in other numbers apart', () => {
    const { id } = keepDeck(shared);
    expect(keepDeck({ ...shared, main: { [card]: 1, [other]: 4 } }).id).not.toBe(id);
    expect(useOwnDecks.getState().decks).toHaveLength(2);
  });

  test('tells decks apart by their Buddy Monster', () => {
    const buddies = { ...shared, nation: 'buddyfight', partner: 'DZ-TB01/016' } as const;
    const { id } = keepDeck(buddies);
    expect(findDeck(id)).toMatchObject({ partner: buddies.partner });
    expect(keepDeck(buddies).id).toBe(id);
    for (const partner of ['DZ-TB01/017', undefined])
      expect(keepDeck({ ...buddies, partner }).id, partner).not.toBe(id);
  });

  test('needs no copy of a ready-made deck, unless it was given a name', () => {
    expect(keepDeck(listOf(model)).id).toBe(model.id);
    expect(useOwnDecks.getState().decks).toHaveLength(0);
    expect(keepDeck({ ...listOf(model), name: 'Dragons' })).toMatchObject({ name: 'Dragons' });
  });

  test('knows a deck again that had to be saved under another name', () => {
    const taken = { ...shared, main: { [card]: 2 } };
    keepDeck(taken);
    const { id, name } = keepDeck(shared);
    expect(name).toBe('From a friend 2');
    expect(keepDeck(shared).id).toBe(id);
  });
});

test('is said to be saved only where it can be', async () => {
  const visit = async (setItem: () => void) => {
    vi.resetModules();
    vi.stubGlobal('localStorage', { getItem: () => null, setItem });
    const decks = await import('#app/state/decks.ts');
    const { useToasts } = await import('#app/state/toasts.ts');
    return (): string | undefined => {
      useToasts.setState({ toast: null });
      decks.copyDeck(model);
      decks.confirmSaved('Saved');
      return useToasts.getState().toast?.text;
    };
  };
  const save = await visit(() => {});
  expect([save(), save()]).toEqual(['Saved', 'Saved']);
  const lose = await visit(() => {
    throw new DOMException('Full', 'QuotaExceededError');
  });
  expect([lose(), lose()]).toEqual(['Decks cannot be saved here. Export yours to keep them.', undefined]);
  vi.unstubAllGlobals();
});

test('counts on from the number a name ends in', () => {
  useOwnDecks.setState({ decks: [] });
  const named = (name: string) => ({ ...shared, name });
  const copies = (name: string) => [1, 2, 3].map(() => copyDeck(named(name)).name);
  expect(copies('Kagero 2')).toEqual(['Kagero 2', 'Kagero 3', 'Kagero 4']);
  expect(copies('Kagero')).toEqual(['Kagero', 'Kagero 5', 'Kagero 6']);
  expect(copies('Kagero 2024')).toEqual(['Kagero 2024', 'Kagero 2024 2', 'Kagero 2024 3']);
});

test('a deck that was taken apart again is no longer offered for a match', () => {
  useOwnDecks.setState({ decks: [] });
  const own = copyDeck(model);
  expect(own.name).toBe(`${model.name} 2`);
  expect(findPlayable(own.id)).toEqual(own);
  useOwnDecks.getState().save({ ...own, main: {} });
  expect(findPlayable(own.id)).toBeUndefined();
  expect(findPlayable(model.id)).toBe(model);
});

describe('a deck that the ban list is against', () => {
  const allowed = STARTER_DECKS.find(({ nation }) => nation === 'dragon-empire')!;
  const [four] = Object.entries(allowed.main).find(([id, n]) => n === 4 && !findCard(id)!.trigger)!;
  const banned = cardNamed('Defensing Roar')!.id;
  const own = { ...allowed, main: { ...allowed.main, [four]: 3, [banned]: 1 } };

  test('can be played, but not where that list counts', () => {
    const { id } = copyDeck(own);
    expect(findPlayable(id)).toEqual(findDeck(id));
    expect([isPlayable(own), isPlayable(own, true)]).toEqual([true, false]);
    expect([isPlayable(allowed), isPlayable(allowed, true)]).toEqual([true, true]);
  });

  test('is said to have something else the matter with it first', () => {
    expect(flawOf(allowed)).toBeNull();
    expect(flawOf(own)).toBe('Not tournament legal');
    expect(flawOf({ ...own, main: { [banned]: 1 } })).toBe('Not finished');
    expect(flawOf({ ...own, main: { ...own.main, [four]: 5 } })).toBe('Breaks a rule');
  });
});

describe('bringing back several decks', () => {
  const saved = ['Third', 'Second', 'First'].map((name, i) => ({ ...shared, name, main: { [card]: i + 1 } }));
  const names = () => useOwnDecks.getState().decks.map((d) => d.name);
  beforeEach(() => useOwnDecks.setState({ decks: [] }));

  test('keeps their order, in front of what is there', () => {
    keepDeck(shared);
    expect(keepDecks(saved).map((d) => d.name)).toEqual(['Third', 'Second', 'First']);
    expect(names()).toEqual(['Third', 'Second', 'First', 'From a friend']);
  });

  test('adds only what is missing', () => {
    keepDecks(saved.slice(1));
    expect(keepDecks(saved).map((d) => d.name)).toEqual(['Third']);
    expect(keepDecks(saved)).toEqual([]);
    expect(names()).toHaveLength(3);
  });
});

test('recommends the deck one has learnt with, and two more easy ones that play differently', () => {
  const [learnt, ...others] = easyDecks();
  expect(vanguardOf(learnt!)).toBe(vanguardOf(LESSON_DECK));
  expect(others.map((deck) => deck.difficulty)).toEqual([1, 1]);
  expect(new Set(easyDecks().map((deck) => deck.style)).size).toBe(3);
});
