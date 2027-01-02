import type { Overrides } from './types.ts';

/**
 * One entry per card, in alphabetical order. A text without a comment only had icons, brackets or typing errors to
 * repair.
 */
const overrides: Overrides = {
  'Abyss Temptation': { text: [] },
  'Amicable Maiden, Alvina': {
    text: [
      '[AUTO]:When this unit is placed on (RC) from hand other than during the battle phase, [COST][Energy-Blast 3], and perform one of the following.\n• Choose an order card without [Regalis Piece] from your drop, and put it into hand.\n• Choose a grade 1 or less unit card from your drop, and call it to (RC).',
      '[CONT](RC):During your turn, if you have four or more units, this unit gets [Power] +2000.',
    ],
  },
  'Armadogush Dragon': {
    text: [
      '[AUTO]:When this unit is placed on (RC), choose a "Blue Storm Karma Dragon, Maelstrom "Яeverse"" from your ride deck, and you may reveal it. If you revealed a card, or your vanguard is a "Blue Storm Karma Dragon, Maelstrom "Яeverse"", [COST][Energy-Blast 3], and perform one of the following.\n• Choose a unit card with only <Aqua Force> for its clan with grade less than or equal to your vanguard or a <Tear Dragon> unit card with grade less than or equal to your vanguard from your drop, and call it to (RC).\n• Choose a Blue Storm Armada card from your drop, and put it into hand.',
      '[CONT](RC)/(GC):If you have a grade 3 or greater vanguard with "Maelstrom" in its card name, this unit gets [Power] +5000/[Shield] +5000. (Active on opponent\'s turn)',
    ],
  },
  'Bandmaster of Blooming Dreams, Lianorn Traumend': {
    text: [
      'UnisonDress - [CONT](VC):This unit is in the UnisonDress state.',
      '[CONT](VC):All of your rear-guards with "Lianorn" in their card names get "Boost", and grade -2.',
      '[AUTO](VC)[1/turn]:When this unit attacks while not boosted, [Stand] all of your back row units with "Boost", and boost this unit with them. If you boosted with three or more units, [COST][Counter-Blast 1 & Energy-Blast 2], this unit gets drive +1 until end of turn, and perform one of the following at the end of that battle.\n• Choose two of your back row rear-guards, and [Stand] them.\n• If your opponent\'s vanguard is grade 3 or greater, choose one of your rear-guards, [Stand] that unit and this unit, until end of turn, they get [Power] +10000/drive -3, [COST][put a card with "Lianorn" in its card name from (RC) or hand into soul], and they also get drive +1.',
    ],
  },
  'Bandmaster of Blossoming Bonds, Lianorn': {
    text: [
      '[CONT]:When this card would be rode upon, it is also regarded as "Grand March of Full Bloom, Lianorn".',
      '[AUTO](VC):When this unit attacks, [COST][Soul-Blast 1 & discard a card from hand], and boost this unit with all of your back row [Stand] units with "Boost". If you boosted this unit with three or more units, this unit gets drive +1 until end of that battle, and at the end of that battle, choose two of your back row rear-guards, and [Stand] them.',
      '[CONT](RC):During the battle this unit is boosted, this unit gets [Power] +5000.',
    ],
  },
  'Blue Storm Dragon, Maelstrom': {
    text: [
      '[ACT](VC)[1/turn]:[COST][Discard a card from hand], choose a unit card with only <Aqua Force> for its clan or a <Tear Dragon> from your soul, call it to (RC), it gets "[AUTO](RC):When this unit attacks, if your opponent\'s vanguard is grade 3 or greater, and it is the first battle of this turn, [COST][Counter-Blast 1], and [Stand] this unit." until end of turn, and at the end of that turn, put it into your soul.',
      "[AUTO](VC):When this unit attacks a vanguard, if it is the fourth battle of this turn or more, draw a card, choose one of your opponent's rear-guards, and retire it.",
    ],
  },
  'Blue Storm Karma Dragon, Maelstrom "Яeverse"': {
    text: [
      '[CONT](VC):During your turn, for each of your locked cards, all of your units get [Power] +5000.',
      '[ACT](VC)[1/turn]:[COST][Soul-Blast 1], choose one of your rear-guards with only <Aqua Force> for its clan or one of your <Tear Dragon> rear-guards, and it gets "[AUTO](RC):At the end of the battle this unit attacked, if it is the first battle of this turn, [COST][Soul-Blast 1 card with "Maelstrom" in its card name] or [Counter-Blast 1], choose one of your rear-guards, and swap that unit\'s position with this unit." until end of turn.',
      '[AUTO](VC):At the end of the battle your rear-guard attacked, you may lock the unit that attacked.',
      "[AUTO](VC):When this unit attacks, if it is the fourth battle this turn or more, draw a card, choose one of your opponent's rear-guards, and retire it. Then, if your damage zone has four or more cards, or you persona rode this turn, this unit gets [Critical] +1 until end of that battle.",
    ],
  },
  'Brilliant Tune, Rektina': {
    text: [
      '[AUTO]:When this unit is rode upon by a unit with "Lianorn" in its card name, [COST][Soul-Blast 1], choose a grade 1 or less card from your drop, and call it to (RC).',
      '[CONT](RC):If your back row has three or more rear-guards, this unit gets "Boost".',
    ],
  },
  'Dead Sea Spiritualist, Grave=Zorga': {
    text: [
      '[CONT](VC):If you did Alchemagic this turn, all of your front row units get [Power] +5000.',
      '[ACT](VC)[1/turn]:[COST][Soul-Blast 1 & discard a card from your hand], choose a normal order from your drop, put it into your hand, and until end of turn, when you would play a normal order, you can bind a normal order with a different card name from your drop, and Alchemagic.',
    ],
  },
  'Fairy of Bereavement, Aptschied': {
    text: [
      '[AUTO]:When this unit is placed on (RC) from deck or hand, if you did not put a Persona Shield ticket into hand this turn, perform one of the following.\n• [COST][Reveal a card with persona ride from ride deck], and put a Persona Shield ticket into hand.\n• If you have a vanguard with persona ride, put a Persona Shield ticket into hand.',
      '[AUTO](RC):When you play a Persona Shield ticket, [COST][Soul-Blast 1], and move this unit to (GC).',
    ],
  },
  // The list has the values of another card.
  'Five Horned Beetle': {
    text: ['Power120', 'Skill90', 'Finishing Attack:Hitting', 'Super Finishing Attack:"Dangun"'],
  },
  // The list has the values of another card.
  'Flat Stag-beetle': {
    text: ['Power120', 'Skill90', 'Finishing Attack:Pinching', 'Super Finishing Attack:"Kingfisher Hug"'],
  },
  'Follower Rabbits': {
    text: [
      '[CONT](RC):During your turn, this unit gets [Power] +1000 for each of your rear-guards with the same card name as this unit. (Including this unit)',
      '[AUTO]:This cost can be paid with "Counter-Blast 1 & discard a card from hand", and if you do, search for up to a total of three "Follower Rabbits" instead of up to one. When this unit is placed on (RC), discard up to one card from the top of your deck. Choose a grade 3 card with "Skyruler" in its card name from your ride deck, and you may reveal it. If you revealed a card, or you have a grade 3 or greater vanguard with "Skyruler" in its card name, [COST][discard a card from hand], search your deck or drop for up to one "Follower Rabbits", call it to (RC), and if you searched the deck, shuffle the deck.',
    ],
  },
  'Friendship Fairy': {
    text: [
      '[ACT](RC):If you have a vanguard with "Magnolia" in its card name, and your opponent\'s vanguard is grade 3 or greater, [COST][Counter-Blast 1 & put this unit into soul], choose up to one grade 4 unit card with "Magnolia" in its card name from your hand, and ride it as [Stand].',
    ],
  },
  'Grudgeful Hatchet': { text: [] },
  'Hulappoi Lilikkoi': {
    text: [
      '[AUTO]:When this unit is placed on (RC) other than during the battle phase, if you have a vanguard with "Sylvan Horned Beast" in its card name, [COST][Energy-Blast 3], and perform one of the following.\n• Choose a card with "Sylvan Horned Beast" in its card name and grade less than or equal to your vanguard from your drop, and call it to (RC).\n• If your vanguard is "Sylvan Horned Beast King of Calamity, Magnolia Masques", choose a grade 3 or less card with "Dragontree" in its card name from your drop, and call it to (RC).',
      '[AUTO](RC):When your unit with "Sylvan Horned Beast" in its card name is attacked, [COST][retire this unit], choose one of the units being attacked, and it gets [Power] +10000 until end of that battle.',
    ],
  },
  // The list has the values of another card.
  'Japanese Beetle': {
    text: ['Power120', 'Skill90', 'Finishing Attack:Throwing', 'Super Finishing Attack:"Tornado Throw"'],
  },
  'Judgment Maelstrom': {
    text: [
      '(After a set order is played, put it into your order zone)',
      'Play this if you have a vanguard with "Maelstrom" in its card name!',
      '[AUTO]:When this card is put into your order zone, activate all of the effects below.\n• Choose up to one unit card with only <Aqua Force> for its clan or a <Tear Dragon> from your drop, and call it to (RC).\n• Choose one of your rear-guards, and it gets [Power] +5000 until end of turn for each other "Judgment Maelstrom" in your order zone.',
    ],
  },
  'Leafy Wind Hunter. Marlam': {
    name: 'Leafy Wind Hunter, Marlam',
    text: [
      '[AUTO]:If you have a grade 3 or greater vanguard with "Levidras" in its card name, this cost can be paid with "[Soul-Blast 1] "Destined One of Infinity, Levidras"". When this unit is placed on (RC) other than during the battle phase, choose a grade 3 card with "Levidras" in its card name from your ride deck, and you may reveal it. If you revealed a card, or you have a grade 3 or greater vanguard with "Levidras" in its card name, look at the top five cards of your deck, choose up to one card from among them, discard it, and shuffle the deck. Then, [COST][Counter-Blast 1], choose a card with a different card name from this unit and grade less than or equal to your vanguard from your drop, and call it to (RC).',
      "[CONT](RC):This unit can intercept from the back row, and if your Infinity Eyes marker is in the same column as this unit, it also gets [Power] +5000. (Active on opponent's turn too)",
    ],
  },
  'Lost Child of Attachment': { text: [] },
  'Mare Clausum Dragon': {
    text: [
      '[AUTO]:When this card is discarded from hand during your turn, if you have a grade 3 or greater vanguard with "Maelstrom" in its card name, [COST][Energy-Blast 2], and call this card to (RC).',
      "[CONT](RC)/(GC):If your order zone has a Blue Storm Armada, this unit can intercept from the back row, and gets [Power] +5000/[Shield] +5000. (Active on opponent's turn too)",
    ],
  },
  'Marine General of the Restless Tides, Algos': {
    text: [
      '[AUTO]:When this unit is rode upon by a unit with only <Aqua Force> for its clan, look at the top seven cards of your deck, choose up to one unit card with only <Aqua Force> for its clan or a <Tear Dragon> from among them, call it to (RC), and shuffle your deck.',
      '[AUTO](RC):When this unit attacks, if it is the fourth battle of this turn or more, and you have a grade 3 or greater vanguard with "Maelstrom" in its card name, until end of that battle, this unit gets [Power] +5000, and "[AUTO](RC):When this unit\'s attack hits a vanguard, draw a card.".',
    ],
  },
  'Mini-chara, Rika Miyako': { name: 'Mini-chara, Ruka Miyako' },
  'Mythiarq, Harmitte': {
    text: [
      '[AUTO]Drop:When your grade 3 or greater vanguard with "Mythiarq" in its card name is placed, or your rear-guard is placed by the ability of a card with "Mythiarq" in its different card name from this card, [COST][discard the top card of the deck], call this card to (RC), and if your vanguard is grade 3 or greater, this unit gets [Power] +5000 until end of turn.',
      '[AUTO]Drop:When your vanguard with "Mythiarq" in its card name is attacked, [COST][bind this card], and that unit gets [Power] +10000 until end of that battle. Until end of turn, you cannot bind cards with the same card name as this card from drop.',
    ],
  },
  'Onslaught Surf Dragon': {
    text: [
      '[AUTO]:When this unit is placed on (RC), choose a grade 3 card with "Maelstrom" in its card name from your ride deck, and you may reveal it. If you revealed a card, or you have a grade 3 or greater vanguard with "Maelstrom" in its card name, [COST][Counter-Blast 1], look at the top seven cards of your deck, choose up to one Blue Storm Armada card from among them and up to one unit card with only <Aqua Force> for its clan or <Tear Dragon> with a different card name from this unit from among them, reveal them and put them into hand, and shuffle the deck.',
      '[AUTO](RC):When this unit attacks, if you have a grade 3 or greater vanguard with "Maelstrom" in its card name, this unit gets [Power] +5000 until end of turn. Then, if it is the fourth battle of this turn or more, and no drive checks were performed for the battle your rear-guard attacked this turn, [COST][put a card from hand into soul], and this unit performs drive checks until end of that battle.',
    ],
  },
  'Rousing Breath Dragon': {
    text: [
      '[CONT]Back Row Center (RC):During the fifth or more battle of this turn, the cost of all the original [AUTO] abilities of your vanguard with "Flagburg" in its card name is reduced by [Counter-Blast 1].',
    ],
  },
  'Sylvan Horned Beast Emperor, Magnolia Patriach': {
    name: 'Sylvan Horned Beast Emperor, Magnolia Patriarch',
  },
  'Sylvan Horned Beast King of Calamity, Magnolia Masques': {
    text: [
      '[CONT]:This card can only be ridden from a grade 3 card with "Magnolia" in its card name.',
      '[CONT](VC):During your turn, all of your rear-guards on (RC) with a Dragontree marker can attack from the back row, and get [Power] +10000.',
      '[ACT](VC)[1/turn]:[COST][Remove a card with "Magnolia" in its different card name from this unit from hand, soul, or drop], and this unit gets "[AUTO](VC):When your rear-guard attacks a vanguard from the back row, choose one of your opponent\'s rear-guards, and retire it." until end of turn.',
    ],
  },
  'Sylvan Horned Beast, Alpin': {
    text: [
      '[AUTO](RC):When this unit attacks a vanguard, if you have a vanguard with "Magnolia" in its card name, this unit gets [Power] +5000 until end of that battle for every two of your grade 2 or greater units. If this unit gets [Power] +10000 or greater by this effect, at the end of that battle, [COST][bind this unit], and [Counter-Charge 1]/[Soul-Charge 1].',
    ],
  },
  'Sylvan Horned Beast, Comadrett': {
    text: [
      '[AUTO]Drop:When your grade 3 or greater vanguard with "Magnolia" in its card name is placed, perform one of the following.\n• If you do not have a rear-guard with the same card name as this card, call this card to (RC), and if your opponent\'s vanguard is grade 3 or greater, it gets [Power] +5000 until end of turn.\n• Put this card into soul, choose one of your vanguards, and the cost of that unit\'s original [ACT] abilities is reduced by [Counter-Blast 1] until end of turn.',
    ],
  },
  'Sylvan Horned Beast, Noomalnu': {
    text: [
      '[AUTO]:When this card is discarded from hand during your ride phase, if you have a vanguard with "Sylvan Horned Beast" in its card name, look at the top seven cards of your deck, choose up to one card with "Magnolia" in its card name or order card without [Regalis Piece] from among them, reveal it and put it into hand, and shuffle the deck.',
      '[CONT](RC)/(GC):If you have a vanguard with "Sylvan Horned Beast" in its card name, this unit gets [Shield] +10000, and your persona ride also increases the [Power] of your back row units.',
      '[AUTO](RC):When this unit attacks, if you have a grade 3 or greater vanguard with "Magnolia" in its card name, this unit gets [Power] +5000 until end of that battle.',
    ],
  },
  'Tear Knight, Eilikrinis': {
    text: [
      '[CONT]:If you have a vanguard with only <Aqua Force> for its clan, this card is only from <Aqua Force>.',
      '[AUTO]:When this unit is placed on (RC), if you have a vanguard with only <Aqua Force> for its clan, look at the top seven cards of your deck, choose up to one card with "Maelstrom" in its card name or up to one Blue Storm Armada card from among them, reveal it and put it into hand, and shuffle the deck. If you revealed a card, choose a card from your hand, and put it into soul or discard it.',
      '[AUTO](RC):At the end of the battle this unit attacked, if you have a grade 3 or greater vanguard with "Maelstrom" in its card name, [COST][Counter-Blast 1], choose one of your rear-guards, and swap that unit\'s position with this unit.',
    ],
  },
  'Tear Knight, Theo': {
    text: [
      '[AUTO]:When this unit is rode upon by a unit with only <Aqua Force> for its clan, search your deck for up to one Blue Storm Armada card, reveal it and put it into your hand, and shuffle your deck.',
      '[CONT](RC):During your turn, if you have a vanguard with "Maelstrom" in its card name, this unit gets [Power] +5000.',
    ],
  },
  'Thankful Whistling, Merctica': {
    text: [
      '[AUTO]:When this unit is put on (GC), choose a grade 3 card with "Lianorn" in its card name from your ride deck, and you may reveal it. If you revealed a card, or you have a grade 3 or greater vanguard with "Lianorn" in its card name, this unit gets [Shield] +5000 until end of that battle.',
      '[ACT]Drop:If your vanguard is "Bandmaster of Blooming Dreams, Lianorn Traumend", [COST][bind this card], and perform one of the following.\n• Choose a unit card with "Lianorn" in its card name from your drop, and call it to (RC).\n• [COST][Counter-Blast 1], choose a normal order without [Regalis Piece] from your drop, and put it into hand.',
    ],
  },
  // The catalogue has the text of another card.
  'Thriving Dragon': {
    text: [
      "[AUTO](RC):When this unit's attack hits, call up to one Plant token to (RC) as [Rest]. (Plant tokens are grade 0/[Power] 5000/[Critical] 1 and have boost)",
    ],
  },
};

export default overrides;
