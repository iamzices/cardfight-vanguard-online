import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { Browser, PretendWorker } from './browser.ts';

beforeEach(() => {
  vi.stubEnv('VITE_RULES', 'today');
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

test('deleting everything leaves nothing of the player, and starts afresh without a question', async () => {
  PretendWorker.all = [];
  const browser = new Browser();
  browser.shared.kept.set('of another site on the same host', 'stays');
  const tab = await browser.open('/settings');
  const { app } = tab;
  app.copyDeck(STARTER_DECKS[0]!);
  app.playComputer(STARTER_DECKS[0]!);
  const { worker } = tab;
  worker.moves();
  expect(browser.shared.kept.size).toBeGreaterThan(3);

  app.resetEverything();
  expect([...browser.shared.kept.keys()]).toEqual(['of another site on the same host']);
  expect(tab.own.kept.size).toBe(0);
  expect(worker.ended).toBe(true);
  expect(app.useMatches.getState()).toEqual({ running: null, unfinished: false });
  expect(tab.reloads).toBe(0);
  vi.runAllTimers();
  expect(tab.reloads).toBe(1);
  expect(tab.address.pathname).toBe('/');

  await tab.load();
  expect(tab.app.useOwnDecks.getState().decks).toEqual([]);
  expect(tab.app.usePlayer.getState().matches).toBe(0);
});
