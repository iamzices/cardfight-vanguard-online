/**
 * What the About page says. It stands here without any markup because two pages are made of it: the screen, and the
 * file that search engines read (`tools/screenFiles.ts`).
 */
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { CARDS } from '#cards/pool.ts';
import { amount } from '../ui/numbers.ts';

export const LEAD =
  'Cardfight!! Vanguard Online is a free, open-source online simulator for the trading card game Cardfight!! Vanguard by Bushiroad.';

export const FEATURES = {
  cards: `Explore every English Standard card (${amount(CARDS.length)})`,
  decks: `Choose from ${STARTER_DECKS.length} prebuilt decks or build your own`,
  computer: 'Practice against the computer with three difficulty levels',
  friends: 'Play against friends online',
  learn: 'Learn the game in an interactive tutorial',
  devices: 'Play on desktop or mobile',
};

export const SMALL_PRINT =
  'This is an unofficial fan project. It is not affiliated with Bushiroad. Cardfight!! Vanguard, its logo, and the card images are the property of Bushiroad.';
