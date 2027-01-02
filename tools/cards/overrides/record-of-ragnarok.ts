import type { Overrides } from './types.ts';

/**
 * One entry per card, in alphabetical order. A text without a comment only had icons, brackets or typing errors to
 * repair.
 */
const overrides: Overrides = {
  // The card calls Guan Yu of D-TB02/058 by another name.
  'Conversing with Brothers, Liu Bei': {
    text: [
      '[ACT](RC)[1/turn]:[COST][Counter-Blast 1], choose a "Familiar with the "Strongest", Guan Yu" or "Excitedly Spectating, Zhang Fei" from your drop, and call it to (RC). If your (VC) has an Arms, choose two of your units, and they get [Power] +5000 until end of turn.',
    ],
  },
  // The list leaves out the [Soul-Blast].
  'Fourth Valkyrie Sister, Randgriz': {
    text: [
      '[Völundr] - "Most Powerful Chinese Hero, Lü Bu" (This card can be played as an Arms order, and Armed to the specified unit on (VC). This card is no longer a unit when it has been Armed, and if a new [Völundr] is Armed, put this card into your drop)',
      '[CONT](VC):If this card is Armed to a vanguard, all of the following abilities are active.',
      '•[CONT]:During your turn, the unit armed with this card gets [Power] +5000.',
      '•[ACT][1/turn]:[COST][Soul-Blast 1 & bind a "Fourth Valkyrie Sister, Randgriz" from your hand], choose one of your vanguards, and it gets "[CONT](VC):All grade 0 guardians get [Shield] -5000." until end of turn.',
    ],
  },
  'God of Cunning, Loki': {
    text: [
      '[AUTO]:When this unit is placed on (RC), [COST][Soul-Blast 2], reveal the top card of your deck, and if that card is a <God>, call it to (RC). (Return it to its original spot if it cannot be called)',
      "[ACT]Back Row Center (RC):If your opponent's vanguard is grade 3 or greater, [COST][[Rest] this unit], and all of your front row rear-guards get [Power] +5000 until end of turn.",
    ],
  },
  'Legends Passed Down, Zeus': {
    text: [
      'Play this with [COST][Counter-Blast 1] if you have a vanguard with "Zeus" in its card name!\nChoose one of your vanguards, until end of turn, it gets [Critical] +1, and all of your front row units get [Power] +10000. Choose a card from your hand, and you may discard it. If you did not discard, choose two face up cards in your damage zone, and turn them face down.',
    ],
  },
  // The list has the second ability only once per turn.
  'Second Valkyrie Sister, Hrist': {
    text: [
      '[Völundr] - "History\'s Strongest Loser, Kojiro Sasaki" (This card can be played as an Arms order, and Armed to the specified unit on (VC). This card is no longer a unit when it has been Armed, and if a new [Völundr] is Armed, put this card into your drop)',
      '[CONT](VC):If this card is Armed to a vanguard, all of the following abilities are active.',
      '•[ACT][1/turn]:[COST][Soul-Blast 2], and all of your front row rear-guards get [Power] +5000 until end of turn.',
      '•[AUTO]:When your vanguard\'s attack does not hit, [COST][Counter-Blast 1 & Soul-Blast 1 & bind a "Second Valkyrie Sister, Hrist" from your hand], choose one of your vanguards, [Stand] it, and it gets drive -1 until end of turn.',
    ],
  },
};

export default overrides;
