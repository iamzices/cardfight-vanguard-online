/** A match against the computer through the real screens. */
import { expect, type Locator, type Page, test } from '@playwright/test';
import { drawHands } from './opening.ts';

/** The cards in hand, by name. */
const hand = (page: Page): Promise<string[]> =>
  page
    .locator('[data-role="hand"]')
    .evaluateAll((cards) => cards.map((card) => (card as HTMLElement).dataset.def ?? '').sort());

test('a match goes on after a reload, and after leaving the site', async ({ page, context }) => {
  await page.goto('/play/keter-sanctuary');
  await page.getByRole('link', { name: 'Play VS Computer' }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await drawHands(page);
  await page.getByRole('button', { name: 'Keep' }).click();
  // The computer may go first and take its whole turn.
  await expect(page.getByRole('button', { name: /^Ride / })).toBeVisible({ timeout: 30_000 });
  const before = await hand(page);
  expect(before.length).toBeGreaterThan(4);

  await page.reload();
  await expect(page.getByRole('button', { name: /^Ride / })).toBeVisible();
  expect(await hand(page)).toEqual(before);
  await page.close();

  const later = await context.newPage();
  await later.goto('/');
  // Another one does not take its place without a question.
  await later.getByRole('link', { name: 'Play VS Computer' }).click();
  await later.getByRole('button', { name: 'Start' }).click();
  const question = later.getByRole('dialog', { name: 'Continue your match?' });
  await question.getByRole('button', { name: 'Close' }).click();
  // Nor does the tutorial, which has an address of its own.
  await later.goto('/lesson');
  await expect(later).toHaveURL(/\/learn$/);
  await later.getByRole('button', { name: 'Start tutorial' }).click();
  await question.getByRole('button', { name: 'Close' }).click();
  await later.goto('/');
  await later.getByRole('button', { name: 'Continue' }).click();
  await expect(later.getByRole('button', { name: /^Ride / })).toBeVisible();
  expect(await hand(later)).toEqual(before);

  // Once it is over there is nothing to go back to.
  await later.getByRole('button', { name: 'Menu' }).click();
  await later.getByRole('button', { name: 'Concede' }).click();
  await later.getByRole('dialog', { name: 'Concede?' }).getByRole('button', { name: 'Concede' }).click();
  await later.getByRole('button', { name: 'Leave' }).click();
  await expect(later.getByRole('link', { name: 'Play VS Computer' })).toBeVisible();
  await expect(later.getByRole('button', { name: 'Continue' })).toHaveCount(0);
});

test('a decision can be taken back, and the same cards follow', async ({ page }) => {
  await page.goto('/play/keter-sanctuary');
  await page.getByRole('link', { name: 'Play VS Computer' }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await drawHands(page);
  const undo = page.getByRole('button', { name: 'Undo' });
  const keep = page.getByRole('button', { name: 'Keep' });
  const ride = page.getByRole('button', { name: /^Ride / });
  await keep.click();
  await expect(ride).toBeVisible({ timeout: 30_000 });
  const before = await hand(page);
  await undo.click();
  await expect(keep).toBeVisible();
  await keep.click();
  await expect(ride).toBeVisible({ timeout: 30_000 });
  expect(await hand(page)).toEqual(before);
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Concede' }).click();
  await page.getByRole('dialog', { name: 'Concede?' }).getByRole('button', { name: 'Concede' }).click();
  await expect(page.getByRole('dialog', { name: 'Result' })).toContainText('Practice');
  await expect(undo).toBeDisabled();
});

test('Enter alone leads from the homepage into a match, and back into it', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Play VS Computer' })).toBeFocused();
  const framed = page.locator(':focus-visible');
  await page.keyboard.press('Enter');
  await expect(framed).toHaveAccessibleName('Start');
  await page.keyboard.press('Enter');
  await drawHands(page);
  await page.goBack();
  await expect(page.getByRole('button', { name: 'Start' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(framed).toHaveAccessibleName('Continue');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/match$/);
});

test('Escape takes back what there is to take back, and then opens the menu', async ({ page }) => {
  await page.goto('/play/keter-sanctuary');
  await page.getByRole('link', { name: 'Play VS Computer' }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await drawHands(page);
  await page.locator('[data-role="stage"][role="button"]').first().waitFor();
  // While they are being dealt, any of the cards can be the first.
  await page.keyboard.press('ArrowRight');
  const uid = await page.locator('[data-role="stage"]:focus').getAttribute('data-uid');
  const card = page.locator(`[data-role="stage"][data-uid="${uid}"]`);
  const menu = page.getByRole('dialog', { name: 'Menu' });
  await page.keyboard.press('Enter');
  await expect(card).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.down('Escape');
  await expect(card).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.down('Escape');
  await expect(card).not.toBeFocused();
  // The menu takes a press of its own.
  await page.keyboard.down('Escape');
  await expect(menu).toHaveCount(0);
  await page.keyboard.up('Escape');
  await page.keyboard.press('Escape');
  await expect(menu).toBeVisible();
  for (const name of ['Glossary', 'Settings', 'Concede', 'Leave', 'Leave']) {
    await page.keyboard.press('ArrowDown');
    await expect(menu.getByRole('button', { name })).toBeFocused();
  }
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
});

test('with the keyboard alone, closing something leads back to where it was opened', async ({ page }) => {
  await page.goto('/play/keter-sanctuary');
  await page.getByRole('link', { name: 'Play VS Computer' }).press('Enter');
  await page.getByRole('button', { name: 'Start' }).press('Enter');
  await drawHands(page);
  const tabTo = async (what: Locator): Promise<void> => {
    await expect(what).toBeVisible();
    await expect(async () => {
      await page.keyboard.press('Tab');
      await expect(what).toBeFocused({ timeout: 10 });
    }).toPass({ intervals: [0] });
  };

  const pile = page.getByRole('button', { name: /^Your ride, / });
  await tabTo(pile);
  await page.keyboard.press('Enter');
  const list = page.getByRole('dialog', { name: /^Ride deck/ });
  await expect(list).toBeVisible();
  await list.getByRole('button', { name: 'Close' }).press('Enter');
  await expect(list).toHaveCount(0);
  await expect(pile).toBeFocused();

  // A hand card is only looked at by its key; Escape puts it away again.
  const card = page.locator('[data-role="stage"][role="button"]').first();
  await tabTo(card);
  await page.keyboard.press('i');
  await page.keyboard.press('Escape');
  await expect(card).toBeFocused();
  await expect(card).toHaveAttribute('aria-pressed', 'false');
});
