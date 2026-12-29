/** Moving through the pages, as far as only a real browser can tell. */
import { expect, type Page, test } from '@playwright/test';
import { drawHands } from './opening.ts';

const linkTo = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name });

/** The app has taken the place of what its file shows. On the About page that has the same words. */
const started = (page: Page): Promise<void> =>
  expect(page.locator('#root > img, #root > article')).toHaveCount(0);

/** Where something stands, in whole pixels. */
const placeOf = (page: Page, selector: string): Promise<number[]> =>
  page.locator(selector).evaluate((el) => {
    const { x, y, width } = el.getBoundingClientRect();
    return [x, y, width].map(Math.round);
  });

for (const [width, height] of [
  [1024, 768],
  [1280, 720],
  [1920, 1080],
  [390, 844],
] as const)
  test(`the logo is there before anything is loaded, and stays there, at ${width} by ${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    // Otherwise it would glide from its first place to any other.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/*.js', (route) => route.abort());
    await page.goto('/');
    const first = await placeOf(page, '#root > img');
    await page.unroute('**/*.js');
    await page.reload();
    await expect(page.getByRole('link', { name: 'Play VS Computer' })).toBeVisible();
    await expect(page.locator('#root > img')).toHaveCount(0);
    await expect.poll(() => placeOf(page, 'h1 img')).toEqual(first);
    // Whoever has a match to go on with has one button more.
    await page.goto('/versus/overlord');
    await page.getByRole('button', { name: 'Start' }).click();
    await drawHands(page);
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible();
    await expect.poll(() => placeOf(page, 'h1 img')).toEqual(first);
  });

for (const [width, height] of [
  [360, 640],
  [390, 844],
  [667, 375],
] as const)
  test(`the circle one plays from covers nothing at ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const circle = linkTo(page, 'Play');
    for (const [address, lowest] of [
      ['/', 'Play VS Friend'],
      ['/play/stoicheia', 'Deck list'],
      ['/about', 'cardfight-vanguard-online'],
    ] as const) {
      await page.goto(address);
      if (address === '/about') {
        await started(page);
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      }
      const last = page.getByRole('main').getByText(lowest, { exact: true });
      await expect(last).toBeVisible();
      const free = async () => {
        const [above, below] = [await last.boundingBox(), await circle.boundingBox()];
        return below!.y - above!.y - above!.height;
      };
      await expect.poll(free).toBeGreaterThan(0);
    }
  });

for (const [width, height] of [
  [1280, 720],
  [390, 844],
] as const)
  test(`every page has its title at the same place at ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const places = new Set<string>();
    for (const [address, title] of [
      ['/play', 'Play'],
      ['/play/stoicheia', 'Play'],
      ['/learn', 'Learn'],
      ['/cards', 'Cards'],
      ['/decks', 'Decks'],
      ['/new', 'New deck'],
      ['/deck/overlord', 'Deck'],
      ['/deck/unknown', 'Deck'],
      ['/about', 'About'],
      ['/match', 'Match'],
    ] as const) {
      await page.goto(address);
      await started(page);
      await expect(page.locator('h1')).toHaveText(title);
      const [x, y] = await placeOf(page, 'h1');
      places.add(`${x} ${y}`);
    }
    expect(places.size).toBe(1);
  });

test('the homepage offers the computer first, then a friend', async ({ page }) => {
  await page.goto('/');
  const ways = page.getByRole('main').getByText(/^Play VS/);
  await expect(ways).toHaveText(['Play VS Computer', 'Play VS Friend']);
});

test('both ways to play from the homepage take the deck it shows', async ({ page }) => {
  await page.goto('/');
  const shown = page.getByRole('main').locator('a[href^="/deck/"]');
  const name = (await shown.getAttribute('aria-label'))!;
  for (const way of ['Play VS Computer', 'Play VS Friend']) {
    await page.getByRole('link', { name: way }).click();
    await expect(page.getByRole('main').getByText(name, { exact: true }).first()).toBeVisible();
    await page.goBack();
    await expect(shown).toHaveAttribute('aria-label', name);
  }
  // Having looked at both is not having played.
  await page.goto('/play');
  await expect(page.getByRole('heading', { name: 'Play', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Last played' })).toHaveCount(0);
});

test('Back on a phone leads to where one came from, and into the site for whoever has just come to it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/deck/overlord');
  await page.getByRole('main').getByRole('link', { name: 'Play', exact: true }).click();
  await page.getByRole('link', { name: 'Play VS Friend' }).click();
  await expect(page.getByRole('heading', { name: 'VS Friend' })).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page).toHaveURL(/\/versus\/overlord$/);
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page).toHaveURL(/\/deck\/overlord$/);
  await page.goto('/friend');
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page).toHaveURL(/:\d+\/$/);
});

test('a phone finds the About page in the settings, and Back does not open them again', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/decks');
  await linkTo(page, 'Settings').click();
  await expect(page).toHaveTitle('Settings | Cardfight!! Vanguard Online');
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page).toHaveTitle('Decks | Cardfight!! Vanguard Online');
  await linkTo(page, 'Settings').click();
  await page.getByRole('dialog').getByRole('button', { name: 'About' }).click();
  await expect(page.getByRole('heading', { name: 'Cardfight!! Vanguard Online' })).toBeVisible();
  await expect(page).toHaveTitle('About | Cardfight!! Vanguard Online');
  await expect(page.getByRole('link', { name: 'GitHub cardfight-vanguard-online' })).toHaveAttribute(
    'href',
    'https://github.com/iamzices/cardfight-vanguard-online',
  );
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(/\/decks$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('the browser tab has the name of the settings while they are open, even if a page arrives under them', async ({
  page,
}) => {
  let arrive = (): void => {};
  const later = new Promise<void>((done) => {
    arrive = done;
  });
  await page.route('**/DecksScreen*.js', async (route) => {
    await later;
    await route.continue();
  });
  await page.goto('/');
  await linkTo(page, 'Decks').click();
  await linkTo(page, 'Settings').click();
  await expect(page).toHaveTitle('Settings | Cardfight!! Vanguard Online');
  arrive();
  await expect(page.locator('main[aria-label=Decks]')).toBeAttached();
  await expect(page).toHaveTitle('Settings | Cardfight!! Vanguard Online');
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page).toHaveTitle('Decks | Cardfight!! Vanguard Online');
});

test('the About page has a file of its own, from which every step leads into the game', async ({ page }) => {
  await page.goto('/about');
  await expect(page).toHaveTitle('About | Cardfight!! Vanguard Online');
  await expect(page.getByText('Play on desktop or mobile')).toBeVisible();
  await started(page);
  await expect(page).toHaveURL(/\/about$/);
  await linkTo(page, 'Decks').click();
  await expect(page).toHaveURL(/:\d+\/decks$/);
  await expect(page.getByRole('link', { name: 'New deck' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Cardfight!! Vanguard Online' })).toBeVisible();
});

test('the file of the About page says the same as the screen, even where no script runs', async ({
  browser,
  page,
}) => {
  const quiet = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await quiet.goto('/about');
  await page.goto('/about');
  const words = (on: Page, tag: string) => on.locator('#root').locator(tag).allTextContents();
  await started(page);
  for (const tag of ['h1', 'h2', 'li']) expect(await words(quiet, tag)).toEqual(await words(page, tag));
  await quiet.getByRole('link', { name: 'Play' }).click();
  await expect(quiet).toHaveURL(/:\d+\/$/);
});

test('the start page and every page that search engines list have a title and a description of their own', async ({
  page,
}) => {
  for (const [address, title, words] of [
    ['/', 'Cardfight!! Vanguard Online', /^Cardfight!! Vanguard Online is .* the computer or friends\.$/],
    ['/play', 'Play | Cardfight!! Vanguard Online', /^Practice against the computer/],
    [
      '/play/stoicheia',
      'Stoicheia | Cardfight!! Vanguard Online',
      /^Choose from \d+ prebuilt Stoicheia decks/,
    ],
    ['/learn', 'Learn | Cardfight!! Vanguard Online', /^Learn the game/],
    ['/cards', 'Cards | Cardfight!! Vanguard Online', /^Explore every/],
    ['/decks', 'Decks | Cardfight!! Vanguard Online', /^Choose from \d+ prebuilt decks/],
    ['/about', 'About | Cardfight!! Vanguard Online', /by Bushiroad\.$/],
    ['/deck/overlord', 'Dragonic Overlord | Cardfight!! Vanguard Online', /\.$/],
    ['/card/D-BT02/028', 'Berserk Dragon | Cardfight!! Vanguard Online', /^\[AUTO\]/],
  ] as const) {
    await page.route('**/*.js', (route) => route.abort());
    await page.goto(address);
    await expect(page).toHaveTitle(title);
    await expect(page.locator('meta[name=description]')).toHaveAttribute('content', words);
    await page.unroute('**/*.js');
    await page.reload();
    await started(page);
    await expect(page).toHaveTitle(title);
  }
});

test('the guide marks the chapter being read, and a link leads there more than once', async ({ page }) => {
  await page.goto('/learn');
  const chapters = page.getByRole('navigation', { name: 'Chapters' });
  const marked = chapters.locator('[aria-current]');
  const glossary = page.getByRole('heading', { name: 'Glossary' });
  for (let time = 0; time < 2; time++) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(marked).toHaveText('Goal');
    await chapters.getByRole('link', { name: 'Glossary' }).click();
    await expect(glossary).toBeInViewport();
    await expect(glossary).toBeFocused();
    await expect(marked).toHaveText('Glossary');
  }
  await page.goBack();
  await expect(marked).toHaveText('Goal');
});

test('every page starts on what one would press first, without a frame around it', async ({ page }) => {
  const focused = page.locator(':focus');
  for (const [address, name] of [
    ['/', 'Play VS Computer'],
    ['/play', /^Play ./],
    ['/play/dragon-empire', /./],
    ['/versus/overlord', 'Start'],
    ['/friend', 'Create room'],
    ['/match', 'Home'],
    ['/decks', 'New deck'],
    ['/deck/overlord', 'Play'],
    ['/deck/unknown', 'Decks'],
    ['/learn/triggers', 'Triggers'],
  ] as const) {
    await page.goto(address);
    await expect(focused).toHaveAccessibleName(name);
    await expect(focused).toBeInViewport();
    await expect(page.locator(':focus-visible')).toHaveCount(0);
  }
  // Where there is something to read, Space goes on through the page and presses nothing.
  await page.goto('/learn');
  await expect(page.getByRole('button', { name: 'Start tutorial' })).toBeVisible();
  await page.keyboard.press('Space');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test('Back returns the focus to the link that led on, and only a key shows a frame around it', async ({
  page,
}) => {
  await page.goto('/decks');
  const deck = page.getByRole('link', { name: 'Dragonic Overlord' });
  const framed = page.locator(':focus-visible');
  // The second click is on something that has the focus already.
  for (const [way, frames] of [
    ['a click', 0],
    ['a click', 0],
    ['Enter', 1],
  ] as const) {
    if (way === 'Enter') await deck.press(way);
    else await deck.click();
    await expect(page.getByRole('main').getByRole('link', { name: 'Play', exact: true })).toBeFocused();
    await expect(framed).toHaveCount(frames);
    await page.goBack();
    await expect(deck).toBeFocused();
    await expect(framed).toHaveCount(frames);
  }
  await page.reload();
  await expect(deck).toBeFocused();
  // Enter would open what nobody sees.
  await page.evaluate(() => window.scrollTo(0, 4000));
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(4000);
  await page.evaluate(() => new Promise((done) => requestIdleCallback(done)));
  await expect(page.locator(':focus')).toHaveCount(0);
});

test('arrow keys go from deck to deck, and scroll a page that is there to be read', async ({ page }) => {
  await page.goto('/decks');
  await expect(page.getByRole('link', { name: 'New deck' })).toBeFocused();
  const decks = page.getByRole('region', { name: 'Dragon Empire' }).getByRole('link');
  // The first press only leads there. Seven of them stand in a row, and none to the left of the first.
  for (const [key, place] of [
    ['ArrowDown', 0],
    ['ArrowRight', 1],
    ['ArrowDown', 8],
    ['ArrowLeft', 7],
    ['ArrowLeft', 7],
    ['ArrowUp', 0],
  ] as const) {
    await page.keyboard.press(key);
    await expect(decks.nth(place)).toBeFocused();
    await expect(page.locator(':focus-visible')).toBeInViewport({ ratio: 1 });
  }
  // The cards of a ride deck stand on one line, but the middle of a larger one is higher up.
  await page.goto('/deck/overlord');
  await expect(page.getByRole('link', { name: 'Play', exact: true }).last()).toBeFocused();
  for (let grade = 0; grade < 4; grade++) await page.keyboard.press('ArrowRight');
  await expect(page.locator('ol :focus')).toHaveAccessibleName('Dragonic Overlord, grade 3');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('main').locator('ul :focus')).toBeInViewport({ ratio: 1 });
  // Whoever has scrolled on starts with what is in view.
  await page.goto('/decks');
  await expect(page.getByRole('link', { name: 'New deck' })).toBeFocused();
  const further = page.getByRole('region', { name: 'Dark States' });
  await further.evaluate((region) => region.scrollIntoView());
  await page.keyboard.press('ArrowDown');
  await expect(further.locator(':focus')).toBeInViewport();
  await page.goto('/learn');
  await expect(page.getByRole('button', { name: 'Start tutorial' })).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test('an arrow key that is held down goes on from card to card, and all of them come into view', async ({
  page,
}) => {
  await page.goto('/cards');
  /** Which card has the focus. `false` if something lies over it, such as the search at the top. */
  const card = () =>
    page.evaluate(() => {
      const { x, y, width, height } = document.activeElement!.getBoundingClientRect();
      const top = document.elementFromPoint(x + width / 2, y + height / 2);
      return document.activeElement!.contains(top) && Number(top!.closest('li')?.ariaPosInSet);
    });
  /** Has the key repeat as often as the page is drawn. Keyboards do it half as often. */
  const hold = async (key: string, times: number) => {
    await page.keyboard.down(key);
    await expect.poll(card).toBeTruthy();
    for (let i = 1; i < times; i++) {
      await page.keyboard.down(key);
      await page.evaluate(() => new Promise(requestAnimationFrame));
      expect(await card()).toBeTruthy();
    }
    await page.keyboard.up(key);
    return Number(await card());
  };
  await expect(page.getByRole('listitem').first()).toBeVisible();
  const down = await hold('ArrowDown', 40);
  expect(down).toBeGreaterThan(100);
  expect(await hold('ArrowUp', 10)).toBeLessThan(down);
});

test('a deck can be found and chosen without a mouse', async ({ page }) => {
  await page.goto('/versus/overlord');
  const seat = page.getByRole('region', { name: 'Computer' });
  await seat.getByRole('button', { name: 'Change deck', exact: true }).press('Enter');
  const decks = page.getByRole('dialog', { name: 'Opponent’s deck' });
  await expect(decks).toBeVisible();
  await page.keyboard.press('/');
  await expect(decks.getByRole('searchbox')).toBeFocused();
  // In a word it is a letter like any other.
  await page.keyboard.type('nirvana/');
  await expect(decks.getByRole('searchbox')).toHaveValue('nirvana/');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(decks).toHaveCount(0);
  await expect(seat.getByRole('button', { name: 'Computer Nirvana' })).toBeVisible();
});

test.describe('with a finger', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('the focus stays on the title, and brings up neither the keyboard nor a frame', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Decks' }).tap();
    await expect(page.getByRole('heading', { name: 'Decks', exact: true })).toBeFocused();
    await page.getByRole('button', { name: 'Import' }).tap();
    await expect(page.getByRole('heading', { name: 'Import', exact: true })).toBeFocused();
  });
});

test('pressing a deck chooses it, and pressing it once more opens its page', async ({ page }) => {
  await page.goto('/play/dragon-empire');
  const deck = page.getByRole('tab', { name: 'Nirvana' });
  await deck.click();
  await expect(deck).toHaveAttribute('aria-selected', 'true');
  await expect(page).toHaveURL(/\/play\/dragon-empire$/);
  await deck.click();
  await expect(page).toHaveURL(/\/deck\/nirvana$/);
  // The list of its cards has the same address, but was not what led there.
  await page.goBack();
  await expect(deck).toBeFocused();
});

test('either deck of a match can be changed by its picture', async ({ page }) => {
  await page.goto('/versus/overlord');
  for (const [who, title] of [
    ['Computer', 'Opponent’s deck'],
    ['You', 'Your deck'],
  ] as const) {
    const seat = page.getByRole('region', { name: who });
    await seat.getByRole('button', { name: 'Change deck', exact: true }).click();
    const decks = page.getByRole('dialog', { name: title });
    await decks.getByRole('button', { name: 'Nirvana' }).click();
    await expect(decks).toHaveCount(0);
    await expect(seat.getByRole('button', { name: `${who} Nirvana` })).toBeVisible();
  }
});

test('a press on a page that is still arriving counts', async ({ page }) => {
  await page.goto('/decks');
  await expect(page.getByRole('link', { name: 'New deck' })).toBeVisible();
  // Each step is taken in the page itself, because only there is it certain that the page is still on its way.
  const spot = await page.evaluate(async () => {
    window.history.pushState(null, '', '/play/stoicheia');
    window.dispatchEvent(new PopStateEvent('popstate'));
    const tab = () => document.querySelectorAll('[role=tab]')[2];
    while (!tab() || !document.activeViewTransition) await new Promise(requestAnimationFrame);
    const { x, y, width, height } = tab()!.getBoundingClientRect();
    return { x: x + width / 2, y: y + height / 2 };
  });
  await page.mouse.click(spot.x, spot.y);
  await expect(page.getByRole('tab').nth(2)).toHaveAttribute('aria-selected', 'true');
});

test('a card opens over the list, which stays where it is, and leaves no step behind', async ({ page }) => {
  await page.goto('/decks');
  await linkTo(page, 'Cards').click();
  await expect(page.getByText('4,782 cards')).toBeVisible();
  // Until the page has stopped gliding, a click cannot reach the card, and Playwright scrolls to try again.
  await page.waitForFunction(() => !document.activeViewTransition);
  await page.evaluate(() => window.scrollTo(0, 6000));
  const card = page.getByRole('list', { name: 'Cards' }).getByRole('link').nth(20);
  await card.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  expect(await page.evaluate(() => window.scrollY)).toBe(6000);
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(6000);
  await expect(card).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL(/\/decks$/);
});

test('no line of a card text begins with a comma or a closing bracket', async ({ page }) => {
  await page.goto('/card/DZ-BT16/056');
  const card = page.getByRole('dialog');
  await expect(card).toBeVisible();
  for (let width = 340; width <= 400; width += 10) {
    await page.setViewportSize({ width, height: 800 });
    const lines = await card.evaluate((dialog) => {
      const starts: string[] = [];
      const letter = document.createRange();
      const nodes = document.createTreeWalker(dialog, NodeFilter.SHOW_TEXT);
      let before = Infinity;
      for (let node = nodes.nextNode() as Text | null; node; node = nodes.nextNode() as Text | null)
        for (let i = 0; i < node.length; i++) {
          letter.setStart(node, i);
          letter.setEnd(node, i + 1);
          const [box] = letter.getClientRects();
          if (!box?.width || node.data.charAt(i) === ' ') continue;
          if (box.left < before) starts.push(node.data.slice(i, i + 12));
          before = box.left;
        }
      return starts;
    });
    expect(lines.length).toBeGreaterThan(10);
    expect(
      lines.filter((line) => /^[\]),.;”]/.test(line)),
      `${width} wide`,
    ).toEqual([]);
  }
});

test('Back and a reload lead to where a page was left, even from one that is still gliding', async ({
  page,
}) => {
  const scrolled = () => page.evaluate(() => Math.round(window.scrollY));
  await page.goto('/cards');
  await expect(page.getByText('4,782 cards')).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 6000));
  await page.reload();
  await expect.poll(scrolled).toBe(6000);
  // Playwright would scroll up to the link for a click.
  await linkTo(page, 'Decks').dispatchEvent('click');
  await expect(page.getByRole('link', { name: 'New deck' })).toBeVisible();
  expect(await scrolled()).toBe(0);
  await page.reload();
  await page.evaluate(() => {
    window.addEventListener('popstate', () => window.scrollTo(0, 240), { once: true });
    window.history.back();
  });
  await expect(page.getByText('4,782 cards')).toBeVisible();
  expect(await scrolled()).toBe(6000);
});

test('Back leads to where a short list was left', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/cards');
  await page.getByRole('searchbox').fill('Aurora Battle Princess');
  await expect(page.getByText('51 cards')).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 3000));
  await expect(page.getByRole('listitem').first()).not.toHaveAttribute('aria-posinset', '1');
  await linkTo(page, 'Decks').dispatchEvent('click');
  await expect(page.getByRole('link', { name: 'New deck' })).toBeVisible();
  await page.goBack();
  await expect(page.getByText('51 cards')).toBeVisible();
  expect(await page.evaluate(() => Math.round(window.scrollY))).toBe(3000);
  expect(await page.evaluate(() => document.documentElement.style.minHeight)).toBe('');
});

test('from a card in one deck to another deck that has it', async ({ page }) => {
  await page.goto('/deck/overlord');
  await page.getByRole('button', { name: /Bellicosity Dragon/ }).click();
  await page
    .getByRole('list', { name: 'Decks with this card' })
    .getByRole('link', { name: /Vermillion/ })
    .click();
  await expect(page).toHaveURL(/\/deck\/vermillion$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('a screen that did not come is fetched again on the next visit', async ({ page }) => {
  await page.route('**/LearnScreen*.js', (route) => route.abort());
  await page.goto('/');
  await page.getByRole('link', { name: 'Learn' }).first().click();
  await expect(page.getByText('This screen could not be loaded')).toBeVisible();
  await page.unroute('**/LearnScreen*.js');
  await page.getByRole('button', { name: 'Home' }).click();
  await page.getByRole('link', { name: 'Learn' }).first().click();
  await expect(page.getByRole('heading', { name: 'Goal' })).toBeVisible();
});
