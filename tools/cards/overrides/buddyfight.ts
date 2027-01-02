import type { Overrides } from './types.ts';

/**
 * One entry per card, in alphabetical order. A text without a comment only had icons, brackets or typing errors to
 * repair.
 */
const overrides: Overrides = {
  'Masked Swordsman, Kiri': {
    text: [
      '[CONT]:This card has <Disaster> as an additional race.',
      "[AUTO]:When this unit is placed on (RC), choose one of any player's cards, and put one of that card's Buddy Souls into drop. If you put a card, choose a card from your drop, and put it into gauge face down.",
      '[ACT](RC):[COST][Soul-Blast 1 or pay a gauge, & retire this unit], choose an <Asgard> or <Adventurer> unit card with grade less than or equal to your vanguard and a different card name from this card from your hand or drop, and call it to (RC).',
    ],
  },
  'Symbel Gard': {
    text: [
      'If your drop has a "Breathen Gard", this ability can be played without paying the cost.\nPlay this with [COST][pay a gauge] if your damage zone has one or more cards!\nDraw two cards.',
    ],
  },
};

export default overrides;
