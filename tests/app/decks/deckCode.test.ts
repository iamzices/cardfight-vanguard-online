import { describe, expect, test } from 'vitest';
import { cardKey, readDeckCode, readDeckCodes, writeDeckCode, writeDecks } from '#app/decks/deckCode.ts';
import { listOf } from '#app/state/decks.ts';
import { POOL } from '#app/state/pool.ts';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import type { DeckList } from '#engine/deck.ts';
import { NATIONS } from '#engine/types.ts';

const deck = STARTER_DECKS[0]!;
const code = writeDeckCode(deck);

describe('deck codes', () => {
  // Links stay in chats for years. If this fails, every one of them has just stopped working or means another deck.
  test('mean what they have always meant', () => {
    const gier = {
      name: 'Meine Gier 🐉',
      nation: 'dark-states',
      ride: ['D-BT03/080', 'D-BT03/078', 'D-BT03/034', 'D-BT03/003', 'DZ-TD01/005'],
      main: { 'D-BT11/FFR04': 4, 'D-BT03/003': 3, 'D-BT03/034': 2, 'D-BT03/078': 1 },
    } as const;
    const link =
      'https://example.com/import?code=EQVbtPFO31BFCCxHSEXtM3ABqsHtAUdIRQFFCCwBTt9QTWVpbmUgR2llciDwn5CJpGc';
    expect(readDeckCode(link)).toMatchObject({ ok: true, deck: gier, missing: 0 });
    expect(link).toContain(writeDeckCode({ ...gier, ride: [...gier.ride] }));

    const nations = {
      'dragon-empire': 'EAAAAAAAQQSv',
      'dark-states': 'EQAAAAAAQS9V',
      'brandt-gate': 'EgAAAAAAQfpo',
      'keter-sanctuary': 'EwAAAAAAQSUP',
      stoicheia: 'FAAAAAAAQZhx',
      'lyrical-monasterio': 'FQAAAAAAQcMX',
      'touken-ranbu': 'FgAAAAAAQQ71',
      'record-of-ragnarok': 'FwAAAAAAQbnR',
      'shaman-king': 'GAAAAAAAQVzN',
      'bang-dream': 'GQAAAAAAQYdz',
      corocoro: 'GgAAAAAAQVKH',
      buddyfight: 'GwAAAAAAQX0t',
      'persona-series': 'HAAAAAAAQfAi',
    };
    for (const nation of NATIONS)
      expect(readDeckCode(`/import?code=${nations[nation]}`), nation).toMatchObject({
        ok: true,
        deck: { nation },
      });
  });

  test('give every card a key of its own', () => {
    expect(new Set(POOL.map((card) => cardKey(card.id))).size).toBe(POOL.length);
  });

  test('bring back every ready-made deck unchanged', () => {
    for (const each of STARTER_DECKS) {
      const read = readDeckCode(writeDeckCode(each));
      expect(read, each.id).toMatchObject({ ok: true, deck: listOf(each), missing: 0 });
    }
  });

  test('bring back the partner in a ride deck, even beside cards that are missing', () => {
    const buddies: DeckList = {
      name: 'Buddies',
      nation: 'buddyfight',
      ride: ['DZ-TB01/128', 'DZ-TB01/127'],
      partner: 'DZ-TB01/016',
      main: { 'DZ-TB01/016': 2 },
    };
    const code = 'G4KANBCAHL6yW1IAAAGyW1IAQnVkZGllc7sk';
    expect(writeDeckCode(buddies)).toBe(code);
    expect(readDeckCode(code)).toEqual({ ok: true, code, deck: buddies, missing: 0 });
    const unknown = { ...buddies, partner: 'of a later version' };
    const { partner: _, ...rest } = buddies;
    expect(readDeckCode(writeDeckCode(unknown))).toEqual({
      ok: true,
      code: writeDeckCode(unknown),
      deck: rest,
      missing: 1,
    });
  });

  test('are short and safe to put in an address', () => {
    for (const each of STARTER_DECKS) {
      expect(writeDeckCode(each)).toMatch(/^[\w-]+$/);
      expect(writeDeckCode(each).length, each.id).toBeLessThan(200);
    }
  });

  test('keep names in any script and cut off endless ones', () => {
    const named = (name: string) => {
      const read = readDeckCode(writeDeckCode({ ...deck, name }));
      return read.ok && read.deck.name;
    };
    expect(named('ドラゴニック・オーバーロード 🐉')).toBe('ドラゴニック・オーバーロード 🐉');
    expect(named('x'.repeat(100))).toBe('x'.repeat(40));
  });

  test('cannot smuggle in a name that upsets the page', () => {
    const read = readDeckCode(writeDeckCode({ ...deck, name: '\u202egnp.exe\u0000\n\tzero' }));
    expect(read.ok && read.deck.name).toBe('gnp.exe zero');
  });

  test('work for a deck that has hardly begun', () => {
    const small = writeDeckCode({ ...deck, name: 'A', ride: [], main: {} });
    expect(readDeckCode(`/import?code=${small}`)).toMatchObject({ ok: true, deck: { name: 'A' } });
  });

  test('hold sixteen copies of a card that allows them', () => {
    for (const n of [5, 8, 11, 16]) {
      const deck: DeckList = {
        name: 'Vallets',
        nation: 'keter-sanctuary',
        ride: [],
        main: { 'DZ-BT16/104': n },
      };
      expect(readDeckCode(writeDeckCode(deck))).toMatchObject({ deck });
    }
  });

  test('are found in links and in the middle of messages', () => {
    for (const text of [
      `https://example.com/vanguard/import?code=${code}`,
      `My new deck!\n\n${code}\n\nWhat do you think?`,
      `Look: https://example.com/import?code=${code}, it is great`,
      `  ${code}  `,
    ])
      expect(readDeckCode(text), text).toMatchObject({ ok: true, code, deck: { name: deck.name } });
  });

  test('say what is wrong with a text that holds no deck', () => {
    expect(readDeckCode('')).toEqual({ ok: false, problem: 'none' });
    expect(readDeckCode('Hello, do you want to play?')).toEqual({ ok: false, problem: 'none' });
    expect(readDeckCode(code.slice(0, -5))).toEqual({ ok: false, problem: 'damaged' });
    expect(readDeckCode(`${code.slice(0, 30)}A${code.slice(31)}`).ok).toBe(code[30] === 'A');
  });

  test('recognise codes of a later version', () => {
    const bytes = Array.from(atob(code.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
    // The checksum has to fit, or the code would only count as damaged.
    const body = [(2 << 4) | (bytes[0]! & 0xf), ...bytes.slice(1, -2)];
    let sum = 0x811c9dc5;
    for (const byte of body) sum = Math.imul(sum ^ byte, 0x01000193) >>> 0;
    const later = btoa(String.fromCharCode(...body, sum & 0xff, (sum >>> 8) & 0xff))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replaceAll('=', '');
    expect(readDeckCode(later)).toEqual({ ok: false, problem: 'newer' });
  });
});

describe('several decks', () => {
  const some = STARTER_DECKS.slice(0, 4).map(listOf);

  test('come back from their text, in the same order', () => {
    const { decks, problem } = readDeckCodes(writeDecks(some));
    expect(decks.map((read) => read.deck)).toEqual(some);
    expect(problem).toBeNull();
  });

  test('are found among anything else, and a long name is no damaged code', () => {
    const odd = { ...some[1]!, name: 'Eugene-with-a-long-name-without-a-space' };
    const text = `Mine:\r\n${writeDecks([some[2]!, odd])}\r\nand https://example.com/import?code=${code}!`;
    const { decks, problem } = readDeckCodes(text);
    expect(decks.map((read) => read.deck.name)).toEqual([some[2]!.name, odd.name, deck.name]);
    expect(problem).toBeNull();
  });

  test('are not lost when hardly anything is in them yet', () => {
    const { ride, nation } = some[0]!;
    const two = [{ name: 'New', nation, ride: ride.slice(0, 1), main: {} }, some[1]!];
    expect(readDeckCodes(writeDecks(two)).decks.map((read) => read.deck)).toEqual(two);
  });

  test('count once, however often they are pasted', () => {
    const { decks } = readDeckCodes(`${writeDecks(some.slice(0, 1))} ${writeDecks(some.slice(0, 1))}`);
    expect(decks).toHaveLength(1);
  });

  test('are read as far as the text goes', () => {
    const { decks, problem } = readDeckCodes(writeDecks(some).trim().slice(0, -3));
    expect(decks).toHaveLength(3);
    expect(problem).toBe('damaged');
  });
});
