import type { Overrides } from './types.ts';

/**
 * One entry per card, in alphabetical order. A text without a comment only had icons, brackets or typing errors to
 * repair.
 */
const overrides: Overrides = {
  // The card prints [CONT] for the second ability, which begins with an event.
  'Sasanuki Ceremonial Attire': {
    text: [
      '[AUTO]Drop:When your grade 3 or greater vanguard is placed other than during the battle phase, if you do not have a unit with the same card name as this card, and your order zone has a "Regiment Battle ~Seaside Camp~", you may call this card to (RC).',
      '[AUTO](RC):When this unit attacks a grade 3 or greater unit, choose two set orders with the same card name from your order zone. If you chose two cards, this unit gets [Power] +5000 until end of that battle.',
    ],
  },
};

export default overrides;
