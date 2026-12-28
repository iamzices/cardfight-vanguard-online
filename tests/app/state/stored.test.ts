/**
 * What earlier versions have left in people's browsers. Their decks are in there, so all of it has to be read for good.
 */
import { beforeEach, describe, expect, test, vi } from 'vitest';

/** Copied from a browser after a deck was begun, one was copied, settings were changed and a match was played. */
const VERSION_1 = {
  'vanguard.settings':
    '{"state":{"playerName":"Lena","level":"hard","speed":1.5,"sound":false,"volume":0.35,"autoPay":true,"autoOrder":false},"version":1}',
  'vanguard.player':
    '{"state":{"lastDeck":"my-99l1l5km","opponentDeck":"bastion","matches":7,"lessonDone":true},"version":1}',
  'vanguard.decks':
    '{"state":{"decks":[{"name":"Overlord: Eternal Apocalypse 2","nation":"dragon-empire","ride":["D-BT02/066","D-BT02/064","D-BT02/027","D-BT02/001","DZ-TD01/005"],"main":{"D-BT02/001":3,"D-BT05/001":3,"D-BT02/028":4,"DZ-BT06/004":3,"D-BT02/027":2,"D-BT05/002":4,"D-SS05/Re40":4,"DZ-BT09/003":3,"D-BT02/064":1,"D-PR/904":2,"D-BT04/072":1,"D-BT06/038":4,"D-BT01/013":1,"D-SD01/011":4,"D-BT01/063":4,"D-BT04/034":3,"D-SD01/014":4},"id":"my-99l1l5km","edited":1798004538460},{"id":"my-o5aa05uh","nation":"dark-states","name":"Meine Gier 🐉","ride":["D-BT03/080","D-BT03/078","D-BT03/034","D-BT03/003","DZ-TD01/005"],"main":{"D-BT11/FFR04":1},"edited":1798004536881}]},"version":1}',
};

/** Opens the site in a browser that holds this. */
async function visit(holds: Record<string, string>) {
  const kept = new Map(Object.entries(holds));
  vi.resetModules();
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
    removeItem: (key: string) => kept.delete(key),
  });
  const { useOwnDecks, isPlayable, coverOf } = await import('#app/state/decks.ts');
  const { usePlayer } = await import('#app/state/player.ts');
  const { useSettings } = await import('#app/state/settings.ts');
  return { kept, useOwnDecks, usePlayer, useSettings, isPlayable, coverOf };
}
const stateOf = (text: string) => JSON.parse(text).state;

describe('what version 1 has stored', () => {
  beforeEach(() => vi.unstubAllGlobals());

  test('is read without loss, and written as it was', async () => {
    const { kept, useOwnDecks, usePlayer, useSettings, isPlayable } = await visit(VERSION_1);
    expect(useSettings.getState()).toMatchObject(stateOf(VERSION_1['vanguard.settings']));
    expect(usePlayer.getState()).toMatchObject(stateOf(VERSION_1['vanguard.player']));
    const { decks } = useOwnDecks.getState();
    expect(decks).toEqual(stateOf(VERSION_1['vanguard.decks']).decks);
    expect(isPlayable(decks[0]!)).toBe(true);

    useOwnDecks.getState().save(decks[1]!);
    expect(stateOf(kept.get('vanguard.decks')!).decks).toHaveLength(2);
  });

  test('puts abilities in order automatically only for those who have turned that on since', async () => {
    const stored = (autoOrder: boolean, version: number) => ({
      'vanguard.settings': JSON.stringify({ state: { playerName: 'Lena', autoOrder }, version }),
    });
    for (const [autoOrder, version, now] of [
      [true, 1, false],
      [false, 1, false],
      [true, 2, true],
      [false, 2, false],
    ] as const) {
      const { useSettings } = await visit(stored(autoOrder, version));
      expect(useSettings.getState()).toMatchObject({ playerName: 'Lena', autoOrder: now });
    }
    const { kept, useSettings } = await visit(stored(true, 1));
    useSettings.getState().set({ autoOrder: true });
    const { useSettings: later } = await visit(Object.fromEntries(kept));
    expect(later.getState().autoOrder).toBe(true);
  });

  test('may be spoilt in one place without taking the rest along', async () => {
    const { decks } = stateOf(VERSION_1['vanguard.decks']);
    const [good] = decks;
    const spoilt = [null, 7, 'deck', {}, { ...good, main: undefined }, { ...good, ride: 'D-BT02/001' }];
    const { useOwnDecks, usePlayer, useSettings, isPlayable, coverOf } = await visit({
      'vanguard.decks': JSON.stringify({ state: { decks: [...spoilt, good] }, version: 1 }),
      'vanguard.player': '{"state":{"lastDeck":42,"matches":7,"lessonDone":true},"version":1}',
      'vanguard.settings': '{"state":{"playerName":"Lena","speed":9,"volume":"loud"},"version":1}',
    });
    // Every screen with a list of decks asks these.
    for (const deck of useOwnDecks.getState().decks) expect([isPlayable(deck), coverOf(deck)]).toBeTruthy();
    expect(useOwnDecks.getState().decks).toEqual([good]);
    expect(usePlayer.getState()).toMatchObject({ lastDeck: null, matches: 7, lessonDone: true });
    expect(useSettings.getState()).toMatchObject({ playerName: 'Lena', speed: 1, volume: 0.6 });
  });

  test('starts afresh where nothing can be read', async () => {
    for (const text of [
      '',
      '{',
      'null',
      '7',
      '[]',
      '{"state":null,"version":1}',
      '{"state":{},"version":1}',
    ]) {
      const { useOwnDecks, usePlayer } = await visit({ 'vanguard.decks': text, 'vanguard.player': text });
      expect(useOwnDecks.getState().decks, text).toEqual([]);
      expect(usePlayer.getState().matches, text).toBe(0);
    }
  });
});
