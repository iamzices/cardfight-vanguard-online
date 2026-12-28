import type { Overrides } from './types.ts';

/**
 * One entry per card, in alphabetical order. A text without a comment only had icons, brackets or typing errors to
 * repair.
 */
const overrides: Overrides = {
  "And Fulfill the Knight's Ambition of Yore!": {
    text: [
      "Put this card into soul, draw a card, choose a card from your hand, call it to (RC) if it is a unit card with grade less than or equal to your vanguard, and discard it if it is not. If your opponent's vanguard is grade 3 or greater, that called unit gets \"[CONT](RC):This unit cannot be chosen by your opponent's card effects, and during your turn, this unit gets [Power] +5000.\" until end of your opponent's next turn.",
    ],
  },
  'Departure Towards the Dawn': {
    text: [
      'Play this with [COST][Counter-Blast 1]!\nLook at the top five cards of your deck, choose up to one card with "RevolForm" in its card name from among them and reveal it and put it into your hand, or choose up to one grade 2 or less card from among them and call it to (RC). Shuffle your deck.',
    ],
  },
  'Divine Sister, Gateaubasque': {
    text: [
      '[CONT](VC):When you would ride from the ride deck, you can ride with "[Soul-Blast 1]" instead of "Choose a card from hand, and discard it".',
    ],
  },
  'Divine Sister, Granite': { name: 'Divine Sister, Granité' },
  'Divine Sister, Languedechat': {
    text: [
      '[CONT](RC):If you have a grade 3 or greater card in your soul, this unit gets "Boost", and [Power] +5000. (Active on opponent\'s turn too)',
    ],
  },
  'Divine Sister, Saint-Honore': { name: 'Divine Sister, Saint-Honoré' },
  'Heavenly Judgment of Composition, Heathcourt': {
    text: [
      '[CONT](RC):If a grade 3 card was revealed for your drive check this turn, this unit gets [Power] +5000.',
      '[AUTO]:When this unit is retired from (RC) during your opponent\'s turn, [COST][Soul-Blast 1], choose a grade 3 card from your drop other than "Heavenly Judgment of Composition, Heathcourt", and put it into your hand.',
    ],
  },
  // What it does on either circle is a list within its one ability.
  'Impervious Dragon': {
    text: [
      `[AUTO]:When this unit is placed on (RC) or put on (GC), choose a grade 3 card with "Rezael" in its card name from your ride deck, and you may reveal it. If you revealed a card, or you have a grade 3 or greater vanguard with "Rezael" in its card name, perform one of the following according to the circle this unit is on.
•(RC) - This unit gets [Power] +5000 until end of turn. If this unit was placed by the ability of your grade 3 or greater vanguard with "Rezael" in its card name, it gets [Power] +10000 instead of +5000.
•(GC) - This unit gets [Shield] +5000 until end of that battle. If this unit intercepted, it gets [Shield] +10000 instead of +5000.`,
    ],
  },
  'Judgement Hades Dragon, Veagalldail': { name: 'Judgment Hades Dragon, Veagalldail' },
  'Knight of Overwhelming Undercover, Arcieire': {
    text: [
      '[AUTO]Drop:When an undercover gauge is put on the "Monitored Tryst" in your order zone other than during the battle phase, or your rear-guard with "Obscudeid" in its card name is placed other than during the battle phase, [COST][Soul-Blast 1], and call this card to (RC).',
      '[CONT](RC)/(GC):If your order zone has a "Monitored Tryst", this unit gets [Power] +5000/[Shield] +5000. If it has three or more "Monitored Tryst", this unit also gets [Power] +5000. (Active on opponent\'s turn too)',
      '[AUTO](RC):At the end of the battle this unit attacked, if your order zone has a "Monitored Tryst", [COST][put this unit into soul], and [Energy-Charge 3].',
    ],
  },
  // The catalogue has another race.
  'Mini-chara, Erika Myodo': { name: 'Mini-chara, Erika Myojo' },
  'Phantom Blaster Dragon': {
    text: [
      '[AUTO]:When this unit is placed on (VC), choose a card with "Blaster" in its card name from your soul, and you may call it to (RC).',
      "[ACT](VC)[1/turn]:[COST][Counter-Blast 1 & retire three rear-guards], choose up to two of your opponent's rear-guards, retire them, and this unit gets [Power] +10000/[Critical] +1 until end of turn.",
    ],
  },
  'Rigorous Roar Lion': {
    text: [
      '[ACT]Drop:If you have a grade 3 or greater vanguard with "Ezel" in its card name, [COST][Energy-Blast 3], look at the top seven cards of your deck, choose up to one card with "Ezel" in its card name from among them, reveal it and put it into hand, and return this card to the deck and shuffle it.',
      '[CONT](RC):If you have a grade 3 or greater vanguard with "Ezel" in its card name, this unit gets "Boost". Then, if your opponent\'s vanguard is grade 3 or greater, this unit gets "[AUTO](RC):When this unit attacks or boosts, you may have this unit get [Power] +5000 until end of that battle. If you do, at the end of that battle, put this unit into soul.".',
    ],
  },
  'Sharpness Knight, Ermac': {
    text: [
      `[AUTO]:When this unit is placed on (RC), if you have a unit with "Alden" in its card name, this unit gets [Power] +5000 until end of turn. If it was placed by your card's ability, it gets [Power] +15000 instead of +5000.`,
    ],
  },
  'Sword of the Nation, Bastion Accord': {
    text: [
      '[CONT](VC):This unit is also regarded as "Apex Ruler, Bastion".',
      "[CONT](VC):All of your grade 3 or greater front row rear-guards cannot be chosen by your opponent's card effects, and get [Power] +5000. (Active on opponent's turn too)",
      `[AUTO](VC):At the end of the battle this unit attacked, choose one of your grade 3 or less rear-guards, [Stand] it, and if your opponent's vanguard is grade 3 or greater, it gets "[AUTO](RC)[1/turn]:When this unit attacks, [COST][Counter-Blast 1 & discard a card with "Bastion" in its card name from hand], and until end of that battle, this unit performs drive checks." until end of turn.`,
    ],
  },
  'Virulence Dragon': {
    text: [
      '[AUTO]:When this unit is retired from (RC) for the cost of your card, [COST][Counter-Blast 1 & Soul-Blast 1], and all of your units with "Blaster" in their card names get [Power] +5000 until end of turn.',
    ],
  },
  'Water Slash Nebula Knight, Kanacus': {
    text: [
      '[AUTO](RC)/Drop:When your grade 3 or greater rear-guard with "Corleanis" in its card name is retired during your end phase, [COST][bind a total of two cards with the same card name as this card from (RC) or drop], and Counter-Charge 1.',
      '[CONT](GC):If you have a vanguard with "Nebula Knight" in its card name, this unit gets [Shield] +5000.',
    ],
  },
  'Youthberk "Protofall Arms"': { tags: ['revoldress'] },
  'Youthberk "Skyfall Arms"': { tags: ['revoldress'] },
  'Youthberk "Skyfall Arms: Rebuild"': { tags: ['revoldress'] },
};

export default overrides;
