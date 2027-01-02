import type { Overrides } from './types.ts';

/**
 * One entry per card, in alphabetical order. A text without a comment only had icons, brackets or typing errors to
 * repair.
 */
const overrides: Overrides = {
  'Are We Doing This? "Wooden Sword" Ryu': {
    text: [
      '[AUTO]:When this unit is placed on (VC) by riding from ""Wooden Sword" Ryu", look at the top five cards of your deck, choose up to one "In Search of Happy Place" or "Ryu\'s Buddies" from among them, reveal it and put it into your hand, and shuffle your deck.',
    ],
  },
  // In the list, the [Power] only lasts for a battle.
  'Team Funbari Hot Springs': {
    text: [
      'Play this if you have a vanguard with "Yoh Asakura" or ""Wooden Sword" Ryu" or "Faust VIII" in its card name!\nChoose one of your units, and it gets [Power] +10000 until end of turn. If you have one or more units each with "Yoh Asakura" or ""Wooden Sword" Ryu" or "Faust VIII" in their card names on your (VC) or (RC), [COST][discard a card from your hand], and draw two cards.',
    ],
  },
};

export default overrides;
