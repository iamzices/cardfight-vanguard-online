import type { Page } from '@playwright/test';

/**
 * From the start of a match to the opening hands. Somebody drawn by lot decides who goes first: one of two friends,
 * or perhaps the computer.
 */
export async function drawHands(...pages: Page[]): Promise<void> {
  const first = (page: Page) => page.getByRole('button', { name: 'Go first', exact: true });
  const keep = (page: Page) => page.getByRole('button', { name: 'Keep' });
  await Promise.race(pages.map((page) => first(page).or(keep(page)).waitFor()));
  for (const page of pages) if (await first(page).isVisible()) await first(page).click();
  for (const page of pages) await keep(page).waitFor();
}
