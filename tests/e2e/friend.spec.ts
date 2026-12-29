/** Playing a friend through the real screens, over a real connection from browser to browser. */
import { type Browser, type BrowserContext, expect, type Page, test } from '@playwright/test';
import { cardNamed } from '#cards/pool.ts';
import { drawHands } from './opening.ts';

declare global {
  interface Window {
    /** Every connection the page has opened. */
    connections: RTCPeerConnection[];
    /** What sends, if it has been silenced. */
    speak?: RTCDataChannel['send'];
  }
}

/** Somebody else's browser: nothing is shared between two of these. */
const visitor = async (browser: Browser, address: string): Promise<Page> =>
  newTab(await browser.newContext(), address);
async function newTab(context: BrowserContext, address: string): Promise<Page> {
  const page = await context.newPage();
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.addInitScript(() => {
    window.connections = [];
    window.RTCPeerConnection = class extends RTCPeerConnection {
      constructor(setup?: RTCConfiguration) {
        super(setup);
        window.connections.push(this);
      }
    };
  });
  await page.goto(address);
  return page;
}
/** Ends every connection from one side, as when a page crashes. The other end is told. */
const cut = (page: Page): Promise<void> =>
  page.evaluate(() => {
    for (const connection of window.connections) connection.close();
  });
/** Nothing gets out of the page while `quiet`, as when a phone sleeps. Nobody is told. */
const silence = (page: Page, quiet: boolean): Promise<void> =>
  page.evaluate((isQuiet) => {
    window.speak ??= RTCDataChannel.prototype.send;
    RTCDataChannel.prototype.send = isQuiet ? () => {} : window.speak;
  }, quiet);

const join = (page: Page) => page.getByRole('button', { name: 'Join', exact: true }).click();
const keep = (page: Page) => page.getByRole('button', { name: 'Keep' });
/** What somebody reads while the other one is not there. */
const missing = (page: Page) => page.getByText(/is away|Reconnecting to/);

/** Opens a room and returns its link. */
async function openRoom(page: Page): Promise<string> {
  await page.getByRole('button', { name: 'Create room' }).click();
  // It is spelled out for screen readers: "Room code A B C D E F".
  const spoken = await page.getByText(/^Room code( [A-Z0-9]){6}$/).textContent();
  return `/join?code=${spoken!.replace('Room code', '').replaceAll(' ', '')}`;
}
/** Ann opens a room, and Ben follows her link. */
async function together(browser: Browser): Promise<{ ann: Page; ben: Page; link: string }> {
  const ann = await visitor(browser, '/friend');
  const link = await openRoom(ann);
  const ben = await visitor(browser, link);
  await join(ben);
  await drawHands(ann, ben);
  return { ann, ben, link };
}

test('two friends meet, play and play again', async ({ browser }) => {
  const { ann, ben } = await together(browser);
  await keep(ann).click();
  await keep(ben).click();
  await ann.getByRole('button', { name: 'Menu' }).click();
  await ann.getByRole('button', { name: 'Concede' }).click();
  await ann.getByRole('dialog', { name: 'Concede?' }).getByRole('button', { name: 'Concede' }).click();
  await expect(ann.getByRole('heading', { name: 'Defeat' })).toBeVisible();
  await expect(ben.getByRole('heading', { name: 'Victory' })).toBeVisible();

  await ben.getByRole('button', { name: 'Play again' }).click();
  await ann.getByRole('button', { name: 'Accept rematch' }).click();
  await drawHands(ann, ben);
  await ann.context().close();
  await ben.context().close();
});

test('a match survives whatever happens to connections and pages', async ({ browser }) => {
  const { ann, ben, link } = await together(browser);
  const bothBack = async (): Promise<void> => {
    for (const page of [ann, ben]) await expect(missing(page)).toBeHidden({ timeout: 15_000 });
  };

  await test.step('a connection breaks', async () => {
    await cut(ann);
    await expect(missing(ben)).toBeVisible();
    await bothBack();
  });
  await test.step('a phone falls asleep', async () => {
    await silence(ben, true);
    await expect(missing(ann)).toBeVisible({ timeout: 15_000 });
    await silence(ben, false);
    await bothBack();
  });
  for (const page of [ann, ben])
    await test.step('a page is reloaded, with the settings open', async () => {
      // The browser would ask whether to leave the match.
      page.on('dialog', (dialog) => dialog.accept());
      await page.getByRole('button', { name: 'Menu' }).click();
      await page.getByRole('button', { name: 'Settings' }).click();
      await expect(page).toHaveURL(/\/settings$/);
      await page.reload();
      await expect(keep(page)).toBeVisible();
      await bothBack();
    });
  const friend = await test.step('a tab is closed, and its player comes back through the link', async () => {
    await ben.goto('about:blank');
    await expect(missing(ann)).toBeVisible({ timeout: 3000 });
    const again = await visitor(browser, link);
    await join(again);
    await keep(again).click();
    await expect(missing(ann)).toBeHidden();
    return again;
  });
  await test.step('the owner of the room does the same', async () => {
    await ann.close();
    await expect(missing(friend)).toBeVisible({ timeout: 15_000 });
    const again = await newTab(ann.context(), link);
    await join(again);
    await keep(again).click();
    for (const page of [again, friend]) await expect(missing(page)).toBeHidden({ timeout: 15_000 });
  });
  for (const page of [ann, ben, friend]) await page.context().close();
});

test('a room stays open while its owner looks around, until they follow another link', async ({
  browser,
}) => {
  const ann = await visitor(browser, '/friend');
  const ben = await visitor(browser, '/friend');
  await openRoom(ann);
  const link = await openRoom(ben);
  await expect(ben.getByRole('button', { name: 'Copy link' })).toBeFocused();
  await ben.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Decks' }).click();
  await expect(ben.getByRole('link', { name: 'New deck' })).toBeVisible();
  await ann.goto(link);
  await join(ann);
  await drawHands(ann, ben);
  await ann.context().close();
  await ben.context().close();
});

test('a deck that breaks a rule is turned away with the reason, and another one gets in', async ({
  browser,
}) => {
  const ann = await visitor(browser, '/friend');
  const ben = await visitor(browser, await openRoom(ann));
  // The screens offer no such deck, so the page is made to bring one, once.
  await ben.evaluate(() => {
    const { stringify } = JSON;
    JSON.stringify = (value, ...rest: []) => {
      if (value?.t !== 'hello') return stringify(value, ...rest);
      JSON.stringify = stringify;
      const hello = structuredClone(value);
      hello.me.deck.name = 'Five of a kind';
      hello.me.deck.main[Object.keys(hello.me.deck.main)[0]!] = 5;
      return stringify(hello);
    };
  });
  await join(ben);
  await expect(ben.getByText('Deck not allowed')).toBeVisible();
  await expect(
    ben.getByText(/^Five of a kind cannot be played\. .* copies, but only 4 are allowed\.$/),
  ).toBeVisible();
  await expect(ann.getByRole('button', { name: 'Copy link' })).toBeVisible();
  await ben.getByRole('button', { name: 'Try again' }).click();
  await drawHands(ann, ben);
  await ann.context().close();
  await ben.context().close();
});

test('the rules of a room are chosen by its owner, and known to the friend before they join', async ({
  browser,
}) => {
  const rule = (page: Page, name: string) => page.locator('dl > div').filter({ hasText: name });
  const banned = cardNamed('Defensing Roar')!.id;
  const ann = await visitor(browser, '/friend');
  const banList = ann.getByRole('checkbox', { name: /^Ban list/ });
  await expect(banList).toBeChecked();
  await ann.getByText('Ban list').click();
  await ann.getByText('Guard help').click();
  await expect(banList).not.toBeChecked();
  const link = await openRoom(ann);
  const ben = await visitor(browser, '/build/overlord');
  await ben.getByRole('textbox', { name: 'Name of the deck' }).fill('Roar');
  await expect(ben).toHaveURL(/\/build\/my-/);
  await ben.evaluate((card) => {
    const kept = JSON.parse(localStorage.getItem('vanguard.decks')!);
    const { main } = kept.state.decks[0];
    main[Object.keys(main).find((id) => main[id] === 4)!] = 3;
    main[card] = 1;
    localStorage.setItem('vanguard.decks', JSON.stringify(kept));
  }, banned);

  await test.step('a deck with a banned card gets into this room', async () => {
    await ben.goto(link);
    for (const page of [ann, ben])
      for (const name of ['Guard help', 'Ban list']) await expect(rule(page, name)).toContainText('Off');
    await expect(ben.getByRole('button', { name: 'Join', exact: true })).toBeFocused();
    await ben.getByRole('button', { name: 'Change deck' }).first().click();
    await ben.getByRole('dialog').getByRole('button', { name: 'Roar' }).click();
    await join(ben);
    await drawHands(ann, ben);
    for (const page of [ann, ben]) {
      await page.getByRole('button', { name: 'Menu' }).click();
      await expect(rule(page, 'Guard help')).toContainText('Off');
    }
  });
  await test.step('and into none where the ban list counts', async () => {
    const cleo = await visitor(browser, '/friend');
    const strict = await openRoom(cleo);
    const again = await newTab(ben.context(), strict);
    await expect(rule(again, 'Ban list')).toContainText('On');
    await again.getByRole('button', { name: 'Change deck' }).first().click();
    await expect(again.getByRole('dialog').getByRole('link', { name: 'Roar' })).toBeVisible();
    await cleo.context().close();
  });
  await ann.context().close();
  await ben.context().close();
});

test('an invitation that leads nowhere says so', async ({ browser }) => {
  const page = await visitor(browser, '/join?code=ZZZZZZ');
  await expect(page.getByText('Room not found')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole('button', { name: 'Try again' })).toBeFocused();
  await page.getByRole('button', { name: 'Other code' }).click();
  await expect(page.getByLabel('Room code')).toBeVisible();
  await page.context().close();
});
