/** Finding cards and building with them, through the real screens. */
import { readdirSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { STARTER_DECKS, starterDeck } from '#cards/decks/index.ts';
import { cardNamed } from '#cards/pool.ts';

/** How many cards have these words in their text. */
function saying(words: string): number {
  const folder = new URL('../../src/cards/data/', import.meta.url);
  const cards = readdirSync(folder).flatMap(
    (file) => JSON.parse(readFileSync(new URL(file, folder), 'utf8')) as { text: string[] }[],
  );
  return cards.filter(({ text }) => text.join().includes(words)).length;
}

test('the search looks the same, whatever screen was open before', async ({ page }) => {
  await page.goto('/friend');
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Decks' }).click();
  await expect(page.getByRole('searchbox')).toHaveCSS('padding-left', '12px');
});

test('no letter gets lost in the search, however quickly it is typed on a slow computer', async ({
  page,
}) => {
  await page.goto('/cards');
  const field = page.getByRole('searchbox');
  await field.click();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  const typed = 'counter-charge';
  // The keys do not wait for the page, as they would if they were pressed one after the other.
  for (const text of typed) {
    void cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', text, key: text, unmodifiedText: text });
    void cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: text });
    await new Promise((resolve) => setTimeout(resolve, 60));
  }
  await expect(field).toHaveValue(typed);
  await expect(page.getByText(`${saying('Counter-Charge')} cards`)).toBeVisible();
});

test('in a full deck one card takes the place of another, and one step takes it back', async ({ page }) => {
  const before = starterDeck('overlord')!.main;
  await page.goto('/build/overlord');
  const deck = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('vanguard.decks') ?? '').state.decks[0].main);
  await expect(page.getByText('50/50')).toBeVisible();
  await page.getByRole('button', { name: /^Add Wyvern Strike, Tejas/ }).click();
  await page.getByRole('button', { name: 'Replace one Berserk Dragon' }).click();
  await expect(page.getByText('50/50')).toBeVisible();
  const { 'DZ-SS14/008': berserk, 'DZ-SS14/009': tejas, ...others } = await deck();
  expect([berserk, tejas]).toEqual([3, 1]);
  expect({ ...others, 'DZ-SS14/008': 4 }).toEqual(before);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(deck).toEqual(before);
});

test('arrow keys go on through the cards to choose from, even in front of a deck that is hidden', async ({
  page,
}) => {
  await page.setViewportSize({ width: 500, height: 800 });
  await page.goto('/build/overlord');
  await expect(page.getByRole('listitem').first()).toBeVisible();
  // The first press only leads there. Below the second card the hidden ones would be nearer.
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  const names = new Set<string | null>();
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('ArrowDown');
    names.add(await page.locator(':focus').getAttribute('aria-label'));
  }
  expect(names.size).toBe(6);
});

test('the cards to choose from go on as far as one scrolls', async ({ page }) => {
  await page.goto('/build/overlord');
  await page.getByRole('list', { name: 'Toshiki Kai' }).getByRole('listitem').first().hover();
  await page.mouse.wheel(0, 100_000);
  const last = page.getByRole('list', { name: 'Other vanguards' }).getByRole('listitem').last();
  await expect(last).toBeInViewport();
  expect(await last.getAttribute('aria-posinset')).toBe(await last.getAttribute('aria-setsize'));
});

test('long names have room between their cards and the next row', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ['/cards', '/build/seraph']) {
    await page.goto(path);
    await page.getByRole('searchbox').fill('Aurora Battle Princess');
    await expect(page.getByRole('listitem').filter({ hasText: 'Execute Lemonun' })).toBeVisible();
    const rooms = await page.getByRole('list', { name: 'Cards' }).evaluate((list) => {
      const cells = [...list.children].map((each) => each.getBoundingClientRect());
      return cells.flatMap(({ left, bottom }, at) => {
        const below = cells.slice(at + 1).find((each) => each.left === left);
        return below ? [below.top - bottom] : [];
      });
    });
    expect(rooms.length).toBeGreaterThan(3);
    expect(Math.min(...rooms), path).toBeGreaterThan(0);
  }
});

test('a ready-made deck becomes a copy with the first change, which loses nothing else', async ({ page }) => {
  const { name } = starterDeck('overlord')!;
  await page.goto('/deck/overlord');
  await page.getByRole('link', { name: 'Edit' }).click();
  const title = page.getByRole('textbox', { name: 'Name of the deck' });
  await expect(title).toHaveValue(name);
  const search = page.getByRole('searchbox', { name: 'Search cards' });
  await search.fill('dragon');
  await expect(page).toHaveURL(/\/build\/overlord$/);
  await page.getByRole('button', { name: 'Take out one Berserk Dragon' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Saved to your decks' })).toHaveCount(1);
  await expect(title).toHaveValue(`${name} 2`);
  await expect(page).toHaveURL(/\/build\/my-/);
  await expect(search).toHaveValue('dragon');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('50/50')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/deck\/overlord$/);
});

test('all decks go into one file, and come back from it on another device', async ({ page, browser }) => {
  // Two decks of one's own, made from ready-made ones.
  for (const id of ['overlord', 'bruce']) {
    await page.goto(`/deck/${id}`);
    await page.getByRole('link', { name: 'Edit' }).click();
    await page.getByRole('textbox', { name: 'Name of the deck' }).fill(`My ${id}`);
  }
  await page.goto('/decks');
  const own = page.getByRole('region', { name: 'Your decks' }).getByRole('listitem');
  await expect(own).toContainText(['My bruce', 'My overlord']);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('Vanguard decks.txt');
  const file = { name: 'decks.txt', mimeType: 'text/plain', buffer: await readFile(await download.path()) };

  const context = await browser.newContext();
  const other = await context.newPage();
  await other.goto(new URL('/decks', page.url()).href);
  await expect(other.getByRole('button', { name: 'Export' })).toHaveCount(0);
  await other.getByRole('button', { name: 'Import' }).click();
  await expect(other.getByRole('textbox', { name: 'Deck links' })).toBeFocused();
  await other.locator('input[type=file]').setInputFiles(file);
  await other.getByRole('dialog').getByRole('button', { name: 'Import' }).click();
  const theirs = other.getByRole('region', { name: 'Your decks' }).getByRole('listitem');
  await expect(theirs).toContainText(['My bruce', 'My overlord']);
  await other.getByRole('button', { name: 'Undo' }).click();
  await expect(theirs).toHaveCount(0);
  await context.close();
});

/** Makes a deck of one's own out of Luard's, with other numbers of some cards, and returns its id. */
async function luardWith(page: Page, change: (main: Record<string, number>) => void): Promise<string> {
  await page.goto('/build/luard');
  await page.getByRole('textbox', { name: 'Name of the deck' }).fill('My Luard');
  await expect(page).toHaveURL(/\/build\/my-/);
  const main = { ...STARTER_DECKS.find(({ id }) => id === 'luard')!.main };
  change(main);
  await page.evaluate((cards) => {
    const kept = JSON.parse(localStorage.getItem('vanguard.decks')!);
    kept.state.decks[0].main = cards;
    localStorage.setItem('vanguard.decks', JSON.stringify(kept));
  }, main);
  return page.url().split('/').at(-1)!;
}

test('a deck that breaks a rule says which, and is put right in the builder', async ({ page }) => {
  const id = await luardWith(page, (main) => {
    const [first, second] = Object.keys(main).filter((card) => main[card] === 4);
    main[first!] = 5;
    main[second!] = 3;
  });
  await page.goto(`/versus/${id}`);
  await expect(page.getByText('My Luard breaks a rule')).toBeVisible();
  await expect(page.getByRole('listitem')).toHaveText([/: 5 copies, but only 4 are allowed\.$/]);
  await page.getByRole('link', { name: 'Fix' }).click();
  await page.getByRole('button', { name: 'Auto-fill' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Broken rules fixed' })).toHaveCount(1);
  await page.getByRole('link', { name: 'Play', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
});

test('a deck with a banned card can be played, and is made tournament legal', async ({ page }) => {
  const banned = 'Hymn Brimming With Mercy is banned.';
  const id = await luardWith(page, (main) => {
    main[Object.keys(main).find((card) => main[card] === 4)!] = 3;
    main[cardNamed('Hymn Brimming With Mercy')!.id] = 1;
  });
  await page.goto(`/deck/${id}`);
  await expect(page.getByText('Not tournament legal')).toBeVisible();
  await expect(page.getByText(banned)).toBeVisible();
  await page.goto(`/versus/${id}`);
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
  await page.goto(`/build/${id}`);
  await expect(page.getByText(banned)).toBeVisible();
  await page.getByRole('button', { name: 'Make tournament legal' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Now tournament legal' })).toHaveCount(1);
  await expect(page.getByText(banned)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Make tournament legal' })).toHaveCount(0);
});

test('filling a place of the ride deck leaves the filters as they were', async ({ page }) => {
  await page.goto('/build/overlord');
  const search = page.getByRole('searchbox', { name: 'Search cards' });
  const count = page.getByText(/^[\d,]+ cards$/);
  const all = await count.innerText();
  await page.getByRole('button', { name: /^Dragon Knight, Nehalem, grade 2/ }).click();
  await expect(page.getByRole('button', { name: /Ride deck · Grade 2/ })).toBeVisible();
  await expect(count).not.toHaveText(all);
  await search.fill('dragon');
  await search.fill('');
  await page.getByRole('button', { name: /Ride deck · Grade 2/ }).click();
  await expect(count).toHaveText(all);
});
