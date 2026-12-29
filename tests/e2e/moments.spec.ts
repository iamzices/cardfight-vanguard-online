/** Single moments of a match, set up on the bench (`tools/bench/scenes.ts`), as far as they need a real browser. */
import { expect, type Page, test } from '@playwright/test';

/** Opens a scene and waits until its question can be answered. */
async function show(page: Page, scene: string): Promise<void> {
  await page.goto(`/tools/bench/?scene=${scene}`);
  await page.locator('section[data-panel] button:enabled').first().waitFor();
}

/** Your vanguard attacks the opposing one. Two critical triggers lie on top of the deck. */
async function strike(page: Page): Promise<void> {
  await show(page, 'strike&top=D-BT01/063,D-BT01/066');
  await page.getByRole('button', { name: /your vanguard circle/ }).press('Enter');
  await page.getByRole('button', { name: /^Attack with .* opposing vanguard circle/ }).press('Enter');
}

test('a number goes up once, even for somebody who does not wait until it is there', async ({ page }) => {
  await strike(page);
  await page.getByRole('button', { name: /^Give the critical: Berserk Dragon/ }).press('Enter');
  const goal = page.getByRole('button', { name: /^Give the power: Berserk Dragon/ });
  await goal.waitFor();
  const seen = await goal.evaluate(async (button) => {
    const unit = document.querySelector('[data-role="unit"][data-def="D-BT02/028"]')!;
    const numbers: string[] = [];
    (button as HTMLElement).click();
    // The show goes on at every frame, long before the number would begin to count.
    for (let i = 0; i < 100; i++) {
      const [power = ''] = /\d+,\d{3}/.exec(unit.textContent ?? '') ?? [];
      if (power !== numbers.at(-1)) numbers.push(power);
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      await new Promise(requestAnimationFrame);
    }
    return numbers;
  });
  expect(seen).toEqual(['10,000', '20,000']);
});

test('a unit shows that it gets the critical, even when it lies on its side', async ({ page }) => {
  await strike(page);
  await page.getByRole('button', { name: /^Give the critical: .* your vanguard circle/ }).press('Enter');
  const goal = page.getByRole('button', { name: /^Give the power: .* your vanguard circle/ });
  const unit = page.locator(`[data-role="unit"][data-uid="${await goal.getAttribute('data-uid')}"]`);
  const label = (await goal.locator('span').first().boundingBox())!;
  // The grade has a name to be read out, a sign has none.
  const sign = (await unit.locator('span:not([role]):has(> svg)').boundingBox())!;
  expect(label.y + label.height <= sign.y || sign.y + sign.height <= label.y).toBe(true);
});

test('a unit that a card or a bonus could go to is one button and not two', async ({ page }) => {
  // The units are all there is to press.
  await page.goto('/tools/bench/?scene=trigger-critical');
  const berserk = page.getByRole('button', { name: /Berserk Dragon/ });
  await expect(berserk).toHaveAccessibleName(
    'Give the critical: Berserk Dragon, grade 2, 10,000 power, your front left',
  );
});

test('the guard meter says what its odds come from, and that no shield stops an over trigger', async ({
  page,
}) => {
  await show(page, 'even');
  await page.getByRole('button', { name: 'What the percentages mean' }).click();
  await expect(page.getByText(/^\d+ of their \d+ unseen cards are triggers\. /)).toHaveText(
    / An over trigger gets through any shield\.$/,
  );
});

test('without guard help the meter keeps to the sum, and nothing is suggested', async ({ page }) => {
  const odds = page.getByRole('button', { name: 'What the percentages mean' });
  const suggest = page.getByRole('button', { name: 'Suggest what to do' });
  await show(page, 'even');
  await expect(odds).toBeVisible();
  await expect(suggest).toBeVisible();
  await show(page, 'even&guardHelp=0');
  await expect(page.getByLabel('Shield still missing')).toBeVisible();
  await expect(odds).toBeHidden();
  await expect(suggest).toBeHidden();
});

test('what it means to put abilities in order is explained once', async ({ page }) => {
  const hint = page.locator('[data-lesson="abilityOrder"]');
  await show(page, 'stack');
  await expect(hint).toBeVisible();
  await page.locator('section[data-panel] button:enabled').first().click();
  await expect(hint).toBeHidden();
  await show(page, 'stack');
  await expect(hint).toBeHidden();
});

test('the log says which ability was used, and points it out on the card', async ({ page }) => {
  await show(page, 'main');
  await page.getByRole('button', { name: /^Dragon Knight, Nehalem/ }).press('Enter');
  await page.getByRole('button', { name: /use the ability$/ }).press('Enter');
  await page.keyboard.press('l');
  await page
    .getByRole('button', { name: /^Nehalem uses its ability.*this unit and all of your vanguards/ })
    .click();
  await expect(page.getByRole('complementary').locator('[class*="lit"]')).toContainText(
    'this unit and all of your vanguards',
  );
});

test('the arrow keys reach cards that can only be read, and Tab leaves them out', async ({ page }) => {
  await show(page, 'guard');
  const focused = page.locator('[data-uid]:focus');
  await page.keyboard.press('Tab');
  await expect(focused).toHaveRole('button');
  await page.keyboard.press('ArrowUp');
  await expect(focused).toHaveRole('img');
  await expect(focused).toHaveAccessibleName(/, opposing /);
  // Enter opens it for good, as a click does, and not only for as long as it has the focus.
  await page.keyboard.press('Enter');
  await expect(page.getByRole('complementary').getByRole('button', { name: 'Close' })).toBeVisible();
  await page.keyboard.press('Escape');
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab');
    await expect(page.locator('[role="img"]:focus')).toHaveCount(0);
  }
});

test('the first arrow key leads to an answer, wherever that is', async ({ page }) => {
  for (const [scene, answer] of [
    ['main', page.locator('[data-uid][aria-pressed]').first()],
    ['search', page.locator('[data-pick]').first()],
    ['options', page.getByRole('button', { name: 'Draw a card' })],
    ['option', page.getByRole('button', { name: /: Use the ability\?$/ })],
  ] as const) {
    await show(page, scene);
    await page.keyboard.press('ArrowRight');
    await expect(answer).toBeFocused();
  }
});

test('Escape opens the menu, but not over a note, and not for somebody in a hurry', async ({ page }) => {
  const menu = page.getByRole('dialog', { name: 'Menu' });
  await page.goto('/tools/bench/?scene=notes');
  await page.getByRole('button', { name: 'OK' }).waitFor();
  for (let i = 0; i < 2; i++) {
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
  }
  // From here on time only passes between the presses, which a slow machine would otherwise put too far apart.
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  await strike(page);
  const goal = page.getByRole('button', { name: /^Give the critical: .* your vanguard circle/ });
  const hurry = async (): Promise<void> => {
    await page.clock.fastForward(100);
    await page.keyboard.press('Escape');
  };
  while (!(await goal.isVisible())) await hurry();
  for (let i = 0; i < 5; i++) await hurry();
  await expect(menu).toHaveCount(0);
  await expect(goal).toBeFocused();
  await page.clock.fastForward(500);
  // The first one only lets go of the unit.
  for (let i = 0; i < 2; i++) await page.keyboard.press('Escape');
  await expect(menu).toBeVisible();
});

test('the log follows what happens, except while somebody reads further up', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 420 });
  await show(page, 'main&speed=2.5');
  await page.keyboard.press('l');
  const list = page.getByRole('region', { name: 'Log' }).getByRole('list');
  const state = () =>
    list.evaluate(({ children, scrollTop, clientHeight, scrollHeight }) => ({
      lines: children.length,
      top: scrollTop,
      below: scrollHeight - clientHeight - scrollTop,
    }));
  /** Goes on until there are more lines, and at least so much to scroll. Faster presses would count as impatience. */
  const goOn = async (least = 0): Promise<void> => {
    const { lines } = await state();
    await expect(async () => {
      await page.keyboard.press('Enter');
      const now = await state();
      expect(now.lines).toBeGreaterThan(lines);
      expect(now.top + now.below).toBeGreaterThanOrEqual(least);
    }).toPass({ intervals: [500], timeout: 60_000 });
  };
  /** Waits until the list stands still, and returns where. */
  const rest = async (): Promise<number> => {
    let last = Number.NaN;
    const moved = async (): Promise<number> => {
      const before = last;
      last = (await state()).top;
      return last - before;
    };
    await expect.poll(moved, { intervals: [200] }).toBe(0);
    return last;
  };
  await goOn(60);
  expect((await state()).below).toBeLessThan(2);
  await list.hover();
  // Even a little way up is further up.
  for (const way of [-6, -2000]) {
    const { top: before } = await state();
    await page.mouse.wheel(0, way);
    // As far as there was to go. The browser itself adds a line that arrives in this very moment to where that leads.
    await expect.poll(async () => (await state()).below).toBeGreaterThan(Math.min(-way, before) - 2);
    const top = await rest();
    await goOn();
    expect((await state()).top).toBe(top);
  }
});

test('where there is no room beside the table, a card in a list is shown next to itself', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await show(page, 'search');
  const card = page.locator('[data-pick]').first();
  await card.hover();
  const preview = page.getByRole('complementary');
  await expect(preview).toBeVisible();
  const [a, b] = [(await card.boundingBox())!, (await preview.boundingBox())!];
  expect(a.x + a.width <= b.x || b.x + b.width <= a.x).toBe(true);
});

test('a card that is read has its full title, and only once', async ({ page }) => {
  // Beside the table, on a tablet, and on a phone.
  for (const [width, height] of [
    [1470, 830],
    [834, 1112],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    await show(page, 'main');
    await page.getByRole('button', { name: /^Dragon Knight, Nehalem/ }).press('i');
    await expect(page.getByRole('heading', { name: 'Dragon Knight, Nehalem', exact: true })).toHaveCount(1);
  }
});

test.describe('with a finger', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('a tap means what it lands on, and not what opens there', async ({ page }) => {
    await show(page, 'abilities');
    await page.getByRole('button', { name: 'Your order, 1' }).tap();
    // The texts of both abilities have come to lie under the finger, and are waiting to be read.
    const texts = page.getByRole('button', { name: /ACT/ });
    await expect(texts).toHaveCount(2);
    await page.waitForTimeout(600);
    await expect(texts).toHaveCount(2);
  });
});
