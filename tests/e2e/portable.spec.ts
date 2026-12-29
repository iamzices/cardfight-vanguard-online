/** The portable version, opened from the disk like anybody's download. */
import { pathToFileURL } from 'node:url';
import { type Browser, expect, type Page, test } from '@playwright/test';
import { drawHands } from './opening.ts';

const FILE = pathToFileURL('.cache/portable/cardfight-vanguard-online-portable.html').href;

/** Opens the file in a browser of its own, where nothing may be loaded from anywhere else. */
async function open(browser: Browser): Promise<Page> {
  const page = await browser.newPage();
  page.on('pageerror', (error) => {
    throw error;
  });
  page.on('request', (request) => {
    if (!/^(blob|data):/.test(request.url()) && !request.isNavigationRequest())
      throw new Error(`Not in the file: ${request.url()}`);
  });
  await page.goto(FILE);
  return page;
}
const keep = (page: Page) => page.getByRole('button', { name: 'Keep' });
/** Cards whose picture is there, and those that have to do without. */
const pictures = (page: Page) =>
  page.locator('img[src^="blob:"]').evaluateAll((all: HTMLImageElement[]) => ({
    some: all.some((img) => img.naturalWidth > 0),
    missing: all.filter((img) => img.complete && !img.naturalWidth).length,
  }));

test('the portable version plays the computer, and goes on after a reload', async ({ browser }) => {
  const page = await open(browser);
  page.on('dialog', (dialog) => dialog.accept());
  await page.getByRole('link', { name: 'Play VS Computer' }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await drawHands(page);
  await expect.poll(() => pictures(page)).toEqual({ some: true, missing: 0 });
  await page.reload();
  await expect(keep(page)).toBeVisible();
  await page.close();
});

test('two friends meet with the portable version', async ({ browser }) => {
  const ann = await open(browser);
  const ben = await open(browser);
  for (const page of [ann, ben]) await page.getByRole('link', { name: /friend/i }).click();
  await ann.getByRole('button', { name: 'Create room' }).click();
  await expect(ann.getByRole('button', { name: 'Copy code' })).toBeVisible();
  const spoken = await ann.getByText(/^Room code( [A-Z0-9]){6}$/).textContent();
  await ben.getByLabel('Room code').fill(spoken!.replace('Room code', ''));
  const join = ben.getByRole('button', { name: 'Join', exact: true });
  await join.click();
  await expect(ben).toHaveURL(/#\/join\?code=/);
  await join.click();
  await drawHands(ann, ben);
  await ann.close();
  await ben.close();
});
