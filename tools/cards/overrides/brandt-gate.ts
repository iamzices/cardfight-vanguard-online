import type { Overrides } from './types.ts';

/**
 * One entry per card, in alphabetical order. A text without a comment only had icons, brackets or typing errors to
 * repair.
 */
const overrides: Overrides = {
  'Armed Robo, Earthdygger': {
    text: [
      '[AUTO]:This cost can be paid with "Energy-Blast 2 & [Rest] an Arena from the order zone". When this unit is placed on (RC) other than during the battle phase, if you have a vanguard with "Rotovisor" in its card name, [COST][Counter-Blast 1], choose a non-sentinel <Battleroid> with a different card name from this unit and grade less than or equal to your vanguard from your drop, and call it to (RC).',
      '[AUTO]Back Row (RC):When your unit in the same column as this unit attacks, if your vanguard is grade 3 or greater, and an Arena in your order zone was [Rest] this battle, that attacking unit gets [Power] +5000 until end of turn.',
    ],
  },
  'Aurora Battle Princess, Seraph Clearlight': {
    text: [
      "[ACT](VC)/(RC)[1/turn]:[COST][Soul-Blast 1], choose one of your opponent's rear-guards, and imprison it in your Prison. If you did not imprison a card, your opponent chooses a card from their drop, and imprisons it in your Prison.",
      "[AUTO](VC)/(RC):When this unit attacks, if three or more of your opponent's cards are imprisoned in your Prison, this unit gets [Power] +10000/drive +1 until end of that battle. Then, at the end of that battle, if this unit is on (RC), put this unit into soul, and draw a card.",
      "[AUTO]:When this card is [Soul-Blast] for the cost of your vanguard's ability, you get \"When your opponent would call a unit card by your Prison's ability, that unit's [AUTO] abilities do not activate from that call\" until end of your opponent's next turn.",
    ],
  },
  'Battle Beast Machine, Hayabusamaru': {
    text: [
      "[AUTO]Drop:When any player's card is put in your order zone during your turn, if it is not the battle phase, [COST][Counter-Blast 1], and call this card to (RC).",
      "[CONT](RC):During your turn, if your vanguard is grade 3 or greater, this unit gets [Power] +5000. If you have a <Battleroid> vanguard, and your opponent's vanguard is grade 3 or greater, it gets [Power] +10000 instead of +5000.",
      '[AUTO](RC):At the end of the battle this unit attacked, [COST][bind this unit], and draw a card.',
    ],
  },
  'Blitz Mechnanic, Bauen': { name: 'Blitz Mechanic, Bauen' },
  'Cardinal Deus, Orfist': {
    text: [
      '[CONT](VC)/(RC):During your turn, if your World is Dark Night or Abyssal Dark Night, this unit gets [Power] +5000.',
      '[ACT](VC):If your World is Abyssal Dark Night, [COST][Counter-Blast 2], and call up to three Shadow Army tokens to (RC). (Your World changes when you play a specific order. Shadow Army has [Power] 15000 and Boost)',
    ],
  },
  'Cardinal Noid, Cubisia': {
    text: [
      '[AUTO](VC):When a World is put into your order zone, choose one of your units, and it gets [Power] +5000 until end of turn.',
      '[CONT](RC):During your turn, if your World is Abyssal Dark Night, this unit gets [Power] +5000.',
    ],
  },
  'Dimensional Robo, Daicrawler': {
    text: [
      '[AUTO]:When this card is discarded from hand during your turn, if you have a vanguard with "Dimensional Robo" in its card name, [Energy-Charge 2].',
      '[AUTO]Soul:When your vanguard [Stand] by a card\'s ability, if you have two vanguards with "Dimensional Robo" in their card names, [COST][bind this card], and all of your vanguards\' drive becomes 1 until end of turn. If your vanguard [D-Legion] this turn, all of your front row rear-guards with "Dimensional Robo" in their card names get [Power] +5000 until end of turn.',
    ],
  },
  'Electric Arc Monster, Bzztviris': {
    text: [
      '[CONT]:If you have a vanguard with "Arkhite" in its card name, this card gets all of the following.',
      '•[AUTO]:When this unit is placed on (RC), [COST][Counter-Blast 1], look at the top seven cards of your deck, choose up to one unit card with "Monster" in its different card name from this unit and grade less than or equal to your vanguard from among them, reveal it and put it into hand, and shuffle the deck. If you did not reveal a card, draw a card.',
      '•[AUTO](RC):When your unit with "Rayviris" in its card name is placed on the (RC) this unit is on during your battle phase, until end of turn, that unit gets [Power] +10000, and reduce the next [Counter-Blast] cost you pay for that unit\'s ability by (1). [COST][Energy-Blast 3], choose a card with the same card name as this card from your drop, and put it into hand.',
    ],
  },
  'Flash Scissors Monster, Scissor Bar': { name: 'Flash Scissors Monster, Scissors Bar' },
  'Galactic B-Hero, Broad Felvis': {
    text: [
      '[AUTO](RC):At the end of the battle this unit attacked, if you have a vanguard with "B-Hero" in its card name, [COST][Soul-Blast 1 & retire this unit], choose a card scouted to your Base, put it into your hand, choose up to one Base card from your hand or drop, and put it into the order zone as [Rest].',
    ],
  },
  // Renamed by errata; only the first printing, under the old name, has a picture.
  'Galactic B-Hero, Direct Foriel': { art: 448329 },
  'Librate Wingman, Benvenuto': {
    text: [
      '(After a set order is played, put it in the order zone)',
      "[CONT]:This card cannot be operated other than by a <Fantôme> ability, while this card is revealed from deck by a Crimson Moon card's ability, this card is regarded as a Crimson Moon card, and when it would be put into hand, put it in the order zone instead.",
      'Operate - [AUTO]Order Zone:When this card is operated, call this card to (RC) as a [Power]8000/[Shield]5000/[Critical]1 normal unit with "Boost".',
      '[ACT](RC):[COST][Retire this unit], search your deck or drop for up to one "Librate Wingman, Roubroy", reveal it and put it into hand, and if you searched the deck, shuffle the deck.',
      'Overcharge - [AUTO](RC):When this unit is chosen by the ability of your grade 3 or greater vanguard with "Aelquilibra" in its card name, you may [Soul-Charge 1]. Until end of your opponent\'s next turn, this unit cannot be chosen by your opponent\'s card effects, and gets [Power] +2000.',
    ],
  },
  'Mini-chara, Kagetsu Yakumo': {
    text: [
      '[CONT]:This card is regarded as "Lady Healer of the Creaking World".',
      "[AUTO]:When this unit is put on (GC), if your opponent's attacking unit has attacked two or more times this turn, this unit gets [Shield] +15000 until end of that battle.",
    ],
  },
  'Mythisch of Vociferation, Menggiduuga': {
    text: [
      '[AUTO]:When this unit is placed on (RC) from deck or hand or on (GC) from deck or hand, if your order zone has a "Moon Gate", choose up to one card with "Mythisch" in its card name from your drop, and perform one of the following.\n•Put that card in your order zone.\n•If this unit was placed on (RC) other than during the battle phase, [COST][Counter-Blast 1], and call that card to (RC).',
      '[CONT](RC)/(GC):If your order zone has a "Moon Gate", this unit can intercept from the back row, and gets [Shield] +5000. If you have a grade 3 or greater vanguard with "Veissrugr" in its card name, this unit also gets "Boost".',
    ],
  },
  'Perfect Circle of Rotation, Planetaring': {
    text: [
      '[AUTO]:When this unit is placed on (RC), if you have an "Alter Ego Messiah" crest, [COST][Counter-Blast 1], choose a card from your drop, put it into soul, and perform one of the following.\n•Draw a card.\n•If your vanguard is grade 3 or greater, choose a card with "Messiah" in its card name from your drop, and call it to (RC).',
      '[AUTO](RC):When this unit attacks, if you have a grade 3 or greater vanguard with "Messiah" in its card name, this unit gets [Power] +5000 until end of that battle.',
      '[AUTO](RC)[1/turn]:When your grade 3 or greater vanguard with "Messiah" in its card name attacks, [COST][Energy-Blast 3], and [Stand] this unit.',
    ],
  },
  'Shock Strategy: Death Winds': {
    text: [
      '(After a set order is played, put it into the order zone)',
      '[AUTO]:When this card is put into soul from the order zone, if your opponent\'s vanguard is grade 3 or greater, choose one of your vanguards, and it gets "[AUTO](VC):When this unit attacks, all of your front row units get [Power] +5000 until end of turn." until end of turn.',
    ],
  },
  'Twilight Boundary': {
    text: [
      '(After a set order is played, put it into your order zone)',
      '[AUTO]:When this card is put in the order zone, choose a grade 3 card with "Orfist" in its card name from your ride deck, and you may reveal it. If you revealed a card, or you have a grade 3 or greater vanguard with "Orfist" in its card name, draw a card.',
      '[CONT]Order Zone:If your order zone only has World cards, the following effects are active according to the number of cards in your order zone.\n•1 card - Your World becomes Dark Night.\n•2 or more cards - Your World becomes Abyssal Dark Night.',
      '[ACT]Order Zone:If you have a grade 3 or greater vanguard with "Orfist" in its card name, and this card was not put in the order zone this turn, [COST][Soul-Blast 1 & [Rest] this card], call a Shadow Army token to (RC), and until end of turn, change this card\'s name to "Casting a Shadow in the Dusky Night".',
    ],
  },
  'World Savior, Bravern': {
    text: [
      '[ACT](VC):[D-Legion] "Brother-in-Arms, Superbia (Deathdrives)" or "Super Dimensional Robo, Daikaiser" (If your opponent\'s vanguard is grade 3 or greater, this unit may choose up to two trigger units other than [Heal] and [Over], and cards other than trigger units for a total of four cards from drop once, return them to the deck, search the deck for the specified card, D-Legion, and those cards lose their persona ride icons while they are D-Legion)',
      '[AUTO](VC)[1/turn]:At the end of the battle this unit attacked, if this unit is [D-Legion], and your soul has a card with "Isami Ao" in its card name, [COST][discard a card from hand & Counter-Blast 1], [Stand] this unit, and this unit gets [Power] +10000/drive -1 until end of turn.',
    ],
  },
};

export default overrides;
