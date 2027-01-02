import type { Overrides } from './types.ts';

/**
 * One entry per card, in alphabetical order. A text without a comment only had icons, brackets or typing errors to
 * repair.
 */
const overrides: Overrides = {
  '"Usotsuki! Gokuoh-kun" Gokuoh': {
    text: [
      '[CONT]:This card is regarded as "Elementaria Sanctitude".',
      '[CONT]:Sentinel (You may only have up to four cards with "[CONT]:Sentinel" in a deck)',
      '[CONT]:You may only have one "Elementaria Sanctitude" in a deck.',
      'If your opponent\'s vanguard has "Triple Drive", this ability can be played without paying the cost.\nPlay this with [COST][discard a card from hand] if your vanguard is grade 3 or less!\nChoose one of your units, and it cannot be hit until end of that battle. Remove this card.',
    ],
  },
  '"Big" Struggle in the Skyscraper City, Dekka-kun': {
    text: [
      '[CONT](VC):When you would ride a card with "Dekka-kun" in its card name or <CoroCoro> from the ride deck, you can ride with "[Soul-Blast 1] <CoroCoro>" instead of "choose a card from hand, and discard it".',
    ],
  },
  'Apocalypse Reviver, Black': {
    text: [
      '[ACT](VC)/(RC)[1/turn]:If you have a grade 3 or greater <CoroCoro> vanguard with "Black" in its card name, and you do not have a unit in the Zombie state, [COST][discard a card from hand], choose up to two grade 3 or less unit cards with different card names from your drop, call them to (RC), until end of turn, they are in the Zombie state, and at the end of that turn, retire those units. Your card\'s [AUTO] abilities do not activate from this call.',
      '[AUTO](VC):At the end of the battle this unit attacked, [COST][Counter-Blast 1], choose one of your rear-guards in the Zombie state, and [Stand] it.',
    ],
  },
};

export default overrides;
