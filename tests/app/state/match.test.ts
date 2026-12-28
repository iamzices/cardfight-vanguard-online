/** Matches in this browser: starting them once, keeping them, and what several tabs do to each other. */
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { Browser, PretendWorker, type Tab } from './browser.ts';

const [deck, other] = STARTER_DECKS as [(typeof STARTER_DECKS)[0], (typeof STARTER_DECKS)[0]];

describe('a match in this browser', () => {
  let browser: Browser;
  beforeEach(() => {
    vi.stubEnv('VITE_RULES', 'today');
    PretendWorker.all = [];
    browser = new Browser();
  });

  test('can be left and continued, until it is over', async () => {
    const { app, worker } = await started();
    expect(app.useMatches.getState().unfinished).toBe(false);
    worker.moves();
    expect(app.useMatches.getState().unfinished).toBe(true);
    expect(app.isAtStake(app.useMatches.getState())).toBe(false);
    // Not while it is still on show.
    expect(app.canContinue(app.useMatches.getState())).toBe(false);
    app.quitMatch();
    expect(app.canContinue(app.useMatches.getState())).toBe(true);
    app.finishMatch(true);
    expect(app.canContinue(app.useMatches.getState())).toBe(false);
    expect(app.useMatches.getState().unfinished).toBe(false);
    expect(browser.shared.kept.has('vanguard.match')).toBe(false);
  });

  test('is not offered again if it could not be stored, and leaving it is asked about first', async () => {
    browser.shared.blocked = true;
    const { app, tab, worker } = await started();
    // Nothing is lost before anything has happened.
    expect(app.isAtStake(app.useMatches.getState())).toBe(false);
    worker.moves();
    // This tab can still store it, so a reload would go on with it.
    expect(app.useMatches.getState()).toMatchObject({ unfinished: true });
    tab.own.blocked = true;
    worker.moves();
    expect(app.useMatches.getState()).toMatchObject({ unfinished: false });
    expect(app.isAtStake(app.useMatches.getState())).toBe(true);
    app.quitMatch();
    expect(app.isAtStake(app.useMatches.getState())).toBe(false);
  });

  test('is started once by a double click, and again by whoever has turned back', async () => {
    const { app, tab } = await started();
    app.playComputer(deck);
    expect(app.usePlayer.getState().matches).toBe(1);
    expect(PretendWorker.all.filter((worker) => worker.told.length)).toHaveLength(1);
    // Back on the start page, before the table was there.
    tab.address.pathname = '/';
    app.playComputer(other);
    expect(app.usePlayer.getState()).toMatchObject({ matches: 2, lastDeck: other.id });
  });

  test('has the turn order that was chosen, also when it is played again or continued', async () => {
    const goesFirst = (tab: Tab) => {
      const [start] = tab.worker.told;
      return start?.t === 'computer' && start.first;
    };
    const { app, tab } = await started();
    expect(goesFirst(tab)).toBeUndefined();
    for (const [turnOrder, side] of [
      ['second', 1],
      ['first', 0],
    ] as const) {
      app.useSettings.getState().set({ turnOrder });
      app.quitMatch();
      app.playComputer(deck);
      expect(goesFirst(tab)).toBe(side);
    }
    app.useSettings.getState().set({ turnOrder: 'random' });
    app.quitMatch();
    app.useMatches.getState().running!.again();
    expect(goesFirst(tab)).toBe(0);
    tab.worker.moves();
    await tab.load();
    tab.app.continueMatch();
    expect(goesFirst(tab)).toBe(0);
  });

  test('can be tried again if it has broken down, on a screen of its own', async () => {
    const { app, worker } = await started();
    worker.moves();
    const { id } = app.useMatches.getState().running!;
    vi.spyOn(console, 'error').mockImplementationOnce(() => {});
    worker.onmessage?.({ data: { t: 'crashed', message: 'Oh' } });
    app.continueMatch();
    expect(app.useMatches.getState().running!.id).not.toBe(id);
  });

  test('is still there if only the file that runs it could not be fetched', async () => {
    const { tab, worker } = await started();
    worker.moves();
    await tab.load();
    vi.spyOn(console, 'error').mockImplementationOnce(() => {});
    tab.app.continueMatch();
    // The connection is gone, or the site has been updated and has no such file any more.
    tab.worker.onerror?.({ message: '' });
    expect(tab.app.useMatches.getState()).toMatchObject({
      unfinished: true,
      running: { client: { status: 'closed' } },
    });
    expect(kept(tab)).toEqual([true, true]);
  });

  test('is forgotten if it cannot be opened, because it would only fail again', async () => {
    const { tab, worker } = await started();
    worker.moves();
    await tab.load();
    vi.spyOn(console, 'error').mockImplementationOnce(() => {});
    tab.app.continueMatch();
    tab.worker.onmessage?.({ data: { t: 'crashed', message: 'Oh' } });
    expect(tab.app.useMatches.getState().unfinished).toBe(false);
    expect(kept(tab)).toEqual([false, false]);
  });

  test('survives the end of a match in another tab', async () => {
    const ann = await started();
    ann.worker.moves();
    const ben = await started(other);
    ben.worker.moves();
    expect(cover()).toBe(other.cover);
    ben.app.finishMatch(false);
    // The next visit finds the match that is still going on.
    expect(cover()).toBe(deck.cover);
    ann.tab.enter();
    expect(ann.app.useMatches.getState().unfinished).toBe(true);
  });

  test('goes on from where another tab has left it', async () => {
    const ann = await started();
    ann.worker.moves(3);
    const ben = await browser.open('#');
    ben.app.continueMatch();
    ben.worker.moves(4);
    expect(await turnAfterReload(ann.tab)).toBe(4);
  });

  test('goes on from the last move, even if that could only be kept for this tab', async () => {
    const { tab, worker } = await started();
    worker.moves(3);
    browser.shared.full = true;
    worker.moves(4);
    expect(await turnAfterReload(tab)).toBe(4);
  });

  test('is over everywhere once it was played to its end in another tab', async () => {
    const ann = await started();
    ann.worker.moves();
    const ben = await browser.open();
    ben.app.continueMatch();
    ben.worker.moves();
    ben.app.finishMatch(true);
    expect(kept(ann.tab)).toEqual([false, false]);
    ann.tab.enter();
    expect(ann.app.useMatches.getState().unfinished).toBe(false);
  });

  /** Opens a tab and starts a match with a deck. */
  async function started(mine = deck) {
    const tab = await browser.open();
    tab.app.playComputer(mine);
    return { tab, app: tab.app, worker: tab.worker };
  }
  /** Loads the page again, and says from which turn the match goes on. */
  async function turnAfterReload(tab: Tab): Promise<number | undefined> {
    await tab.load();
    tab.app.continueMatch();
    const [start] = tab.worker.told;
    return start?.t === 'computer' ? start.saved?.match.state.turn : undefined;
  }
  /** Whether a match is stored for this tab, and for the next visit. */
  const kept = (tab: Tab): boolean[] =>
    [tab.own, browser.shared].map((store) => store.kept.has('vanguard.match'));
  /** The picture of the deck that whoever comes next could go on with. */
  const cover = (): string =>
    JSON.parse(browser.shared.kept.get('vanguard.match') ?? 'null')?.game.options.you.info.cover;
});
