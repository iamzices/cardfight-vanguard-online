import type { Overrides } from './types.ts';

/**
 * One entry per card, in alphabetical order. A text without a comment only had icons, brackets or typing errors to
 * repair.
 */
const overrides: Overrides = {
  'Innocent Cry, Tomori Takamatsu': {
    text: [
      "[ACT](VC)[1/turn]:[COST][Soul-Blast 1], choose up to one <MyGO!!!!!> unit card from your bind zone, and call it to (RC). If your opponent's vanguard is grade 3 or greater, choose up to two cards with different card names instead of one.",
      '[ACT](VC):If you did not play an order this turn, [COST][Counter-Blast 1], search your deck or drop for up to one <MyGO!!!!!> music and play it, and if you searched the deck, shuffle the deck.',
    ],
  },
  // In the list, the unit that is attacked has to be grade 3 or greater.
  Sprechchor: {
    text: [
      '(After a Music is played, it is put in the back row center until end of turn)',
      '[CONT](RC):You cannot put a unit card on the back row center (RC).',
      '[AUTO](RC)[1/turn]:When your grade 3 or greater vanguard with "Yukina Minato" in its card name attacks, if you have one rear-guard each with "Sayo Hikawa", "Lisa Imai", "Ako Udagawa", "Rinko Shirokane" in their card names, all of your <Roselia> units get "[CONT](VC)/(RC):During the battle this unit attacked, this unit gets [Power] +5000 for each time the battle opponent was attacked by your <Roselia> this turn. (This battle also counts)" until end of turn.',
    ],
  },
};

export default overrides;
