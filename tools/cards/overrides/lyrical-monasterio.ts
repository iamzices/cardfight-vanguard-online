import type { Overrides } from './types.ts';

/**
 * One entry per card, in alphabetical order. A text without a comment only had icons, brackets or typing errors to
 * repair.
 */
const overrides: Overrides = {
  // The name of the other card begins with a "#".
  '#Make_A_Wish!! Kyouka': {
    text: [
      'DressUp-"#Make_A_Trend!! Kyouka" (During this fight, this card is regarded as having the same card name as the specified card)',
      '[CONT](VC):During your turn, if you played a Magazine order this turn, all of your front row units get [Power] +5000, and if your opponent\'s vanguard is grade 3 or greater, all of your units with "Kyouka" in their card names can attack from the back row center column, and get [Power] +5000.',
      '[ACT](VC)[1/turn]:[COST][Soul-Blast 1 or Energy-Blast 2], choose a grade from 1 to 3, declare it, look at the top five cards of your deck, choose up to one unit card with the declared grade and up to one Magazine card each from among them, reveal them and put them into hand, and shuffle the deck.',
    ],
  },
  'Affection Lv. UP, Timaete': { name: 'Affection Lv. UP↑↑, Timaete' },
  'AstesiceLive, Kairi': { name: 'Astesice△Live, Kairi' },
  'AstesicexLive, Kairi': { name: 'Astesice×Live, Kairi' },
  'Bright Scale, Liliouza': {
    text: [
      '[AUTO](RC)[1/turn]:When this unit attacks, if your back row has three [Rest] <Dragoroid>, you may have this unit get [Power] +5000 until end of turn. If you do, at the end of that turn, retire this unit, and draw a card.',
      '[CONT](GC):If you have a vanguard with "RaiZ:BlaZ" in its card name, this unit gets [Shield] +5000.',
    ],
  },
  'Brighter than the Sun, Viine': {
    text: [
      '[AUTO](RC):When this unit attacks a vanguard, if you have "All Set Up!" in your Order Zone, this unit gets [Power] +5000 until end of that battle. Then, [COST][put a set order from your drop on the bottom of your deck], and this unit gets [Power] +5000 until end of that battle.',
    ],
  },
  'Cadeau e Amour, Charmout': { name: 'Cadeau ♡e Amour, Charmout' },
  'Candy Rain, Luchiliel': {
    text: [
      '[AUTO]:When this unit is placed on (RC), if you have a vanguard with "Alestiel" in its card name, [COST][Energy-Blast 3], look at the top five cards of your deck, choose up to one card with a different card name from this unit and the White Wings ability or Black Wings ability from among them, reveal it and put it into hand, and shuffle the deck.',
      'Black Wings (Active when you have an "Alestiel" vanguard and only even grades bound) - [CONT](RC):During the battle this unit attacked, all of your opponent\'s guardians get [Shield] -5000.',
    ],
  },
  'Cerise-ChuLiP, Calet': { name: 'Cerise-Chu♡LiP, Calet' },
  'Constellate Solace, Mediell': { tags: ['dressup'] },
  'Dazzling Pair of Stars in Hand, Aster': { name: '☆Dazzling Pair of Stars in Hand☆, Aster' },
  'Diva of Water Light, Oulcetta': {
    text: [
      '[CONT](RC):If you have a grade 3 or greater vanguard with "Pacifica" in its card name, this unit gets "Boost".',
      '[AUTO](RC):At the end of the battle this unit boosted, [COST][put this unit into soul], choose a grade 3 or greater unit with "Pacifica" in its card name that was placed by the ability of your grade 3 or greater vanguard with "Pacifica" in its card name this turn, until end of turn, its drive becomes 1, and you perform drive checks for the battles that unit attacked.',
      '[ACT]Drop:If your opponent\'s vanguard is grade 3 or greater, [COST][bind this card], and your grade 3 or greater vanguard with "Pacifica" in its card name gets "[CONT](VC):The original [Power] of all of your units with "Pacifica" in their card names in the center column becomes 18000." until end of turn.',
    ],
  },
  'Earnescorrect Follower, Fielne': {
    text: [
      '[ACT](RC):If you have a grade 3 or greater vanguard with "Clarissa" in its card name, [COST][retire this unit], and perform one of the following.\n•Choose a normal unit with "Earnescorrect" in its different card name from this card from your drop, and call it to (RC).\n•Choose an "Aim to be the Strongest Idol!" from your drop, and put it into hand.',
    ],
  },
  'Earnescorrect Follower, Ortiimo': {
    text: [
      '[AUTO]:When this unit is placed on (RC), if you have a vanguard with "Clarissa" in its card name, [COST][Energy-Blast 3], and perform one of the following.\n•Choose a grade 2 or less card with "Earnescorrect" in its card name different from this unit from your drop, and call it to (RC) as [Rest].\n•If you have a grade 3 or greater vanguard, choose a "Aim to be the Strongest Idol!" or grade 2 or less card with "Earnescorrect" in its card name different from this unit from your drop, and put it into hand.',
      '[AUTO](RC)[1/turn]:When you play "Aim to be the Strongest Idol!", all of your units in the same column as this unit get [Power] +5000 until end of turn.',
    ],
  },
  'Eyes of Miracle, Aimantine': {
    text: [
      '[AUTO]:When this card is placed on (RC) from hand other than during the battle phase or discarded from hand while riding from the ride deck, if you have a <Mermaid> vanguard, [COST][Counter-Blast 1] or [Energy-Blast 3], and perform one of the following.\n•Search your deck for up to one "Prism Pearl & Twinkle Powder", reveal it and put it into hand, and shuffle the deck.\n•If you have a grade 3 or greater vanguard with "Kairi" in its card name, choose up to one grade 3 or less <Mermaid> with a different card name from this card from your hand, and call it to (RC). If you called a card, draw a card.',
      "[CONT](RC):During your turn, if you have a <Mermaid> vanguard, and your opponent's vanguard is grade 3 or greater, this unit gets [Power] +5000.",
    ],
  },
  'Fated One of Ever-changing, Krysrain': {
    text: [
      '[ACT](VC)[1/turn]:[COST][Counter-Blast 1], and perform one of the following. If you have four or more units with different card names, perform two instead of one, and if you have five or more, perform all instead of one.\n•Draw a card, and [Energy-Charge 3].\n•Choose one of your units, and it gets [Power] +15000 until end of turn.\n•This unit gets [Critical] +1 until end of turn.',
      "[Divine Skill] - [AUTO](VC):At the end of the battle this unit attacked a grade 3 or greater unit, [COST][return all rear-guards to hand], choose up to one unit card from your hand, call it to (RC), and until end of turn, increase or decrease that unit's [Power] and [Critical] to match this unit. (You may only use Divine Skills a total of once per fight among all your cards)",
    ],
  },
  'Finally Here~ Konstunne': { name: 'Finally Here♪, Konstunne' },
  'Find It Un-Deux-Trois, Lalpacana': { name: 'Find It Un・Deux・Trois, Lalpacana' },
  'Flawless Arrangment, Deuty': { name: 'Flawless Arrangement, Deuty' },
  'Gorgon Gift, Siana': { tags: ['dressup'] },
  'Graceful Delight, Rusiety': {
    text: [
      '[AUTO]:When this unit is placed on (RC), if you have a vanguard with "Mediell" in its card name, [COST][Counter-Blast 1], look at the top two cards of your deck, choose a card from among them, and put it into hand. Put the rest into soul or discard it.',
      '[AUTO](RC):When your grade 3 or greater vanguard with "Mediell" in its card name attacks, [COST][Energy-Blast 3], and [Stand] this unit.',
    ],
  },
  'Holy Egg Festival Praxis Committee Chief, Clarissa': { tags: ['dressup'] },
  'Light My Fire! Antuz': {
    name: 'Light My Fire! Enthouz',
    text: [
      '[CONT]Deck:If you have a vanguard with "Michu" in its card name, this card is also regarded as "Michu and Noqno\'s Supporter".',
      '[AUTO]:When this unit is placed on (RC), if you have a vanguard with "Michu" in its card name, [COST][Energy-Blast 3], and perform one of the following. If your vanguard is grade 3 or greater, this unit gets [Power] +5000 until end of turn.\n•Search your deck or drop for up to one Cannonball card, and reveal it and put it into hand. If you searched the deck, shuffle the deck.\n•Choose a card with "Michu" in its card name from your soul, and put it into hand.',
      '[CONT](GC):If your order zone has an "All Set Up!", this unit gets [Shield] +5000.',
    ],
  },
  'Live My Life! Setumiene': {
    text: [
      '[AUTO]:When this unit is placed on (RC), if you have a vanguard with "RaiZ:BlaZ" in its card name, [COST][Energy-Blast 3], look at the top seven cards of your deck, choose up to one <Dragoroid> with a different card name from this unit or up to one normal order without [Regalis Piece] from among them, reveal it and put it into hand, and shuffle the deck.',
      '[CONT](RC):If you have a vanguard with "RaiZ:BlaZ" in its card name, this unit gets "Intercept", and can intercept from the back row.',
    ],
  },
  MegaRoManiA: { name: 'MegaЯoManiA' },
  'Mini-chara, Szune Rokuoin': { name: 'Mini-chara, Suzune Rokuoin' },
  'Paste it for You, Careria': { name: 'Paste It for You, Careria' },
  'Sa!ntN!ghtTr!ck, Fenelle': { name: 'Sa!nt×N!ght×Tr!ck, Fenelle' },
  'Slow Kiss, Nonna': { name: 'Slow Kiss ―♡→, Nonna' },
  'SpinySpiky, Heathe': { name: 'Spiny∧Spiky, Heathe' },
  'Stille Nacht': {
    text: [
      "Perform one of the following.\n•Choose a unit being attacked, and it gets [Power] +10000 until end of that battle. If your opponent's attacking unit is a rear-guard, it gets [Power] +20000 instead of +10000.\n•If an attack hit your vanguard this turn, choose a unit being attacked, and it gets [Power] +30000 until end of that battle.",
    ],
  },
  SweetxSweet: { name: 'Sweet×Sweet' },
  'Swing on a Swing, Runalu': { name: 'Swing on A Swing, Runalu' },
  "Today's Selfie, Freydis": { name: "Today's Selfie♡, Freydis" },
  'Unseeable Exterior': {
    text: [
      "Play this if you have three or more open (RC)!\nChoose a unit being attacked, and it gets [Power] +15000 until end of that battle. If your opponent's vanguard was placed by a card's ability this turn, it gets +30000 instead of +15000.",
    ],
  },
  // The catalogue has this card return to the hand.
  'Whimsical Skip, Lopraht': { name: 'Whimsical↔Skip, Lopraht' },
  'White Cat Dance Lacika': { name: 'White Cat Dance♡ Lacika' },
  'Wishing Your Happiness': {
    text: [
      'Play this if you have a vanguard with "Luticia" in its card name!\nChoose a card from your soul, put it into hand, and put this card into soul. If your soul has two or more Cursed Play cards, choose a card from your drop, put it into soul, choose one of your units, and it gets [Power] +5000 until end of turn.',
    ],
  },
};

export default overrides;
