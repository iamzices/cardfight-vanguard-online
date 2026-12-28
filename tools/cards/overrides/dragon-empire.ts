import type { Overrides } from './types.ts';

/**
 * One entry per card, in alphabetical order. A text without a comment only had icons, brackets or typing errors to
 * repair.
 */
const overrides: Overrides = {
  'Blaze Equip Dragon, Vaikal': {
    text: [
      '[AUTO]:When this card is discarded from hand during your turn, choose a grade 3 card with "Nirvana" in its card name from your ride deck, and you may reveal it. If you revealed a card, or you have a grade 3 or greater vanguard with "Nirvana" in its card name, perform one of the following.\n•Call this card to (RC) as [Rest].\n•[COST][Soul-Blast 1], and call this card to (RC).',
      '[AUTO](RC)/Drop:When your grade 3 or greater vanguard with "Nirvana" in its card name is attacked, if this card is in drop or is an originalDress, [COST][bind this card], and your vanguard gets [Power] +5000 until end of that battle.',
    ],
  },
  'Blazing Heavenly Render Equip Dragon, Aparajea': {
    text: [
      '[AUTO]:When this unit is placed on (RC) other than from deck, [COST][Soul-Blast 1 & discard a card from hand], search your deck for up to one <Prayer Dragon>, call it to (RC), and shuffle the deck.',
      "[AUTO]:When this card becomes an originalDress, draw a card, choose one of this card's outerDress units, and until the end of your opponent's next turn, it cannot be chosen by your opponent's card effects. (An outerDress is the unit that this card is the originalDress of)",
    ],
  },
  'Blazing Holy Sword Equip, Stravairina': {
    tags: ['xoverdress'],
    text: [
      '[XoverDress] - One "Trickstar" and two or more <Prayer Dragon> with different card names (You may place it by stacking it on all of the specified units instead of normal calling to (RC))',
      '[CONT]Front Row (RC):During your turn, if this unit is in the XoverDress state, this unit gets [Power] +10000, and all of your vanguards with "Nirvana" in their card names get "Triple Drive" and [Power] +10000.',
      "[AUTO](RC):When this unit in the XoverDress state [Stand] by your vanguard's ability, if your opponent's vanguard is grade 3 or greater, [COST][Counter-Blast 1], and [Stand] all of your <Talisman> or <Prayer Dragon> rear-guards. If this unit has five or more originalDress, remove all markers from your opponent's (RC), and retire all of your opponent's rear-guards.",
    ],
  },
  'Brilliant Equip, Bram Vairina': {
    tags: ['xoverdress'],
    text: [
      '[XoverDress] - One "Trickstar" and one <Prayer Dragon> unit (You may place it by stacking it on all of the specified units instead of calling it to (RC))',
      "[CONT](RC):During your turn, if this unit is in the XoverDress state, this unit gets [Power] +10000, and if your opponent's vanguard is grade 3 or greater, this unit gets [Power] +10000.",
      "[AUTO](RC)[1/turn]:When this unit's attack hits a vanguard, if this unit is in the XoverDress state, [COST][Soul-Blast 1], choose one of your columns, and retire all of your opponent's units in that column.",
    ],
  },
  'Chakrabarthi Deity Dragon, Nirvana Bagarvan': {
    text: [
      '[ACT](VC)[1/turn]:[COST][Discard a card from hand], choose up to one "Trickstar" and up to one <Prayer Dragon> from your drop, and call them to (RC).',
      "[ACT](VC)[1/turn]:[COST][Soul-Blast 2], choose one of your opponent's rear-guards, and retire it.",
      '[AUTO](VC)[1/turn]:When this unit attacks, [COST][Counter-Blast 1], and perform one of the following.\n•Choose one of your rear-guards in the [XoverDress] state, and [Stand] it.\n•If you persona rode this turn, choose any number of your rear-guards each with different card names in the [XoverDress] state, and [Stand] them.',
    ],
  },
  'Chakrabarthi Phoenix Dragon, Nirvana Jheva': {
    text: [
      '[ACT](VC)[1/turn]:[COST][Discard a card from hand], choose up to one "Trickstar" and up to one <Prayer Dragon> unit from your drop, and call them to (RC).',
      '[AUTO](VC):When this unit attacks, [COST][Counter-Blast 1], choose one of your rear-guards in the XoverDress state, and [Stand] it.',
    ],
  },
  'Crematevulse Dragon': {
    text: [
      '[CONT](RC):During your turn, if you have a grade 3 or greater vanguard with "Wirbel" in its card name, and you [Energy-Blast 10] or more in total this turn, this unit gets [Power] +10000.',
    ],
  },
  'Dancing Princess of Resonating Rock, Outily': {
    text: [
      '[AUTO]:When this unit is placed on (RC) from hand, choose a grade 3 card with "Gandeeva" in its card name from your ride deck, and you may reveal it. If you revealed a card, or you have a grade 3 or greater vanguard with "Gandeeva" in its card name, look at the top five cards of your deck, choose up to one card with "Gandeeva" in its card name or up to one "Masque of Hydragrum" from among them, reveal it and put it into hand, and shuffle the deck.',
      '[AUTO](RC):At the end of the battle this unit boosted, if you have a grade 3 or greater vanguard with "Gandeeva" in its card name, [COST][retire this unit], and [Energy-Charge 3].',
    ],
  },
  'Deity Strike Equip, Garna Vairina': {
    tags: ['xoverdress'],
    text: [
      '[XoverDress] - One "Trickstar" and one <Prayer Dragon> unit',
      '[AUTO]:When this unit is placed on (RC) by [XoverDress], [COST][Counter-Blast 1], and draw a card.',
      `[CONT](RC):If your opponent's vanguard is grade 3 or greater, and this unit is in the [XoverDress] state, this unit gets "Boost".`,
      '[AUTO](RC):When this unit attacks, if you have a grade 3 or greater vanguard with "Nirvana" in its card name, this unit gets [Power] +5000 until end of that battle.',
    ],
  },
  'Demon Stealth Dragon, Shiranui "Oboro"': {
    text: [
      "[AUTO](VC):At the beginning of your ride phase, choose up to one card from your opponent's drop, your opponent calls that card to (RC), and at the end of that turn, retires that unit.",
      "Dominate - [AUTO](VC):When your G unit [Stride], choose up to one of your opponent's rear-guards, [Stand] and dominate it, until end of turn, it gets [Power] +4000, and attacks your opponent's other unit.",
    ],
  },
  // The catalogue shows another card for the first printing.
  'Dragritter, Jabre': { art: 595379 },
  'Dragritter, Nasrudin': {
    text: [
      '[AUTO]:When this unit is placed on (RC) from deck or hand, if you did not put a Persona Shield ticket into hand this turn, perform one of the following.\n•[COST][Reveal a card with persona ride from ride deck], and put a Persona Shield ticket into hand.\n•If you have a vanguard with persona ride, put a Persona Shield ticket into hand.',
      '[AUTO](RC):When you play a Persona Shield ticket, [COST][Soul-Blast 1], and move this unit to (GC).',
    ],
  },
  'Flaring Cannon Equip, Baur Vairina': {
    tags: ['xoverdress'],
    text: [
      '[XoverDress] - One "Trickstar" and one <Prayer Dragon> unit (You may place it by stacking it on all of the specified units instead of normal calling it to (RC))',
      "[ACT](RC):If this unit is in the XoverDress state, [COST][Soul-Blast 2], choose one of your opponent's rear-guards, and retire it.",
      "[AUTO](RC):When this unit in the XoverDress state attacks a vanguard, this unit gets [Power] +2000 until end of that battle for each of your opponent's open (RC). Then, if your opponent has one or less rear-guards, [COST][Counter-Blast 1], until end of that battle, this unit gets drive -1, and this unit performs drive checks.",
    ],
  },
  'Heart-pounding Blaze Maiden, Rino': {
    text: [
      '[AUTO]:When this unit is rode upon by "Snuggling Blaze Maiden, Reiyu", search your deck for up to one "Trickstar", call it to (RC), and shuffle your deck.',
      '[CONT](RC):During your turn, if you have a <Prayer Dragon> unit in the same column as this unit, this unit gets [Power] +5000.',
    ],
  },
  'Hunting Gatling of Dust Storm, Firas': {
    text: [
      '[AUTO]:When this unit is placed on (RC), if you have a vanguard with "Eugene" in its card name, [COST][Counter-Blast 1 & discard a card from hand], search your deck for up to one grade 3 normal order without [Regalis Piece], reveal it and put it into your hand, and shuffle your deck.',
      `[AUTO](RC)[1/turn]:When your opponent's rear-guard is retired by your card's ability during your main phase, [COST][Soul-Blast 1], [Stand] this unit, and this unit gets "Boost" until end of turn.`,
    ],
  },
  'Intimidate Dragon, Threatenptera': {
    text: [
      "[AUTO]:When this card is discarded from hand during your turn or retired from (RC) by your vanguard's ability during your turn, if you have a <Dinodragon> vanguard, [COST][Counter-Blast 1 or Energy-Blast 3], and draw a card.",
      "[CONT]Back Row Center (RC):During your turn, if you have a grade 3 or greater <Dinodragon> vanguard, this unit gets [Power] +5000. Then, if your opponent's vanguard is grade 3 or greater, and you have three or more different <Dinodragon> rear-guards, all of your front row rear-guards get [Power] +5000.",
    ],
  },
  'Jeweled Sword Equip, Garou Vairina': {
    tags: ['xoverdress'],
    text: [
      '[XoverDress] - One "Trickstar" and one <Prayer Dragon> unit (You may place it by stacking it on all of the specified units instead of calling it to (RC))',
      "[CONT](RC):If this unit is in the XoverDress state, this unit gets [Power] +10000, and for the battle this unit attacked, when your opponent would call cards from their hand to (GC), they must call two or more at the same time. (Active on opponent's turn too)",
    ],
  },
  'Judgment Blades Equip, Ars Vairina': { tags: ['xoverdress'] },
  'Mirror Reflection Equip, Mirrors Vairina': {
    tags: ['xoverdress'],
    text: [
      '[XoverDress] - One "Trickstar" and one <Prayer Dragon> unit (You may place it by stacking it on all of the specified units instead of normal calling it to (RC))',
      `[AUTO]:When this unit is placed on (RC) by XoverDress, choose up to two cards with "Vairina" in their card names from your drop, and put them as this unit's originalDress.`,
      '[AUTO](RC):When this unit in the XoverDress state attacks, this unit gets [Power] +10000 until end of that battle. Then, [COST][put an originalDress of this unit with "Vairina" in its card name into drop], and perform "draw a card" or "[Counter-Charge 1]".',
    ],
  },
  'Moonflower Stealth Fiend, Cernacika': {
    text: [
      '[CONT](RC)/(GC):If you have a grade 3 or greater vanguard with "Lisciafael" in its card name, this unit gets [Power] +5000/[Shield] +5000. (Active on opponent\'s turn too)',
      '[AUTO]:When this unit is placed on (RC), [COST][put up to three cards with "Moonflower" in their card names on the bottom of the deck in any order & Soul-Blast 1], choose a card from your soul or drop with "Moonflower" in its card name with a different card name from this unit and grade equal to the number of cards put into the deck for this cost, call it to (RC), and it gets "[AUTO](RC):At the end of your turn, put this unit into soul." until end of turn.',
    ],
  },
  'OverDress Yu-yu Kondo': { name: 'overDress, Yu-yu Kondo' },
  'Penetrate Dragon, Tribash': {
    text: [
      '[AUTO](RC):When your vanguard attacks, if your opponent has two or less rear-guards, [COST][put this unit into your soul], choose one of your vanguards, and it gets [Critical] +1 until end of that battle.',
    ],
  },
  'Purespear Dragon, Zalgaugen': {
    name: 'Purespear Dragon, Zelgaugen',
    text: [
      '[AUTO]:When this unit is placed on (VC), choose up to one grade 2 or less card from your drop, and call it to (RC). If you called a unit with "Nymph" or "Hermit" in its card name, until end of turn, reduce the next [Counter-Blast] cost you pay for that unit\'s [AUTO] abilities by (1).',
      '[AUTO](VC):When you play a "Wondrous Melodies", search your deck or drop for up to one unit card with "Nymph" or "Hermit" in its card name, call it to (RC), and if you searched the deck, shuffle the deck.',
      '[AUTO](VC)[1/turn]:At the end of the battle this unit attacked, [COST][Counter-Blast 1 or put two "Wondrous Melodies" from drop on the bottom of the deck], [Stand] this unit, until end of turn, it gets [Power] +5000/drive -2, and if your opponent\'s vanguard is grade 3 or greater, it also gets drive +1.',
    ],
  },
  // It costs Energy-Blast 3, not 2 as in the catalogue.
  'Scarlet Flamme': {
    text: [
      "Draw a card, choose a card from your hand, reveal it, call it to (RC) if its grade is equal to or less than your vanguard's grade, and discard it if not. Choose one of your opponent's front row rear-guards, retire it, and if you did not retire a card, until end of turn, the unit called by this effect gets [Power] +5000.",
      '[ACT]Drop:If you have a vanguard with "Overlord" in its card name, and your card with the same card name as this card was not bound this turn, [COST][Energy-Blast 3 & bind this card], and perform one of the following.\n•Search your deck for up to one card with "Overlord" in its different card name from your vanguard, ride it as [Stand], and shuffle the deck.\n•If your vanguard has persona ride, and you did not ride from a grade 2 unit this turn, [COST][discard a card from hand], and activate persona ride.',
    ],
  },
  'Snuggling Blaze Maiden, Reiyu': {
    text: [
      '[AUTO]:When this unit is rode upon by "Chakrabarthi Phoenix Dragon, Nirvana Jheva", look at the top seven cards of your deck, choose up to one <Prayer Dragon> from among them, reveal it and put it into your hand, and shuffle your deck.',
      '[CONT](RC):During your turn, if you have a <Prayer Dragon> unit in the same column as this unit, this unit gets [Power] +5000.',
    ],
  },
  'Stealth Beast, Adagitsune': {
    text: [
      '[AUTO]:When this unit is placed on (RC), if you have a vanguard with "Shojodoji" in its card name, choose a normal unit with "Stealth" in its card name from your drop, and you may put it into soul.',
      '[AUTO]:When this unit is put from (RC) into soul during the battle phase, [COST][Counter-Blast 1] or [Energy-Blast 2], until end of turn, you get "All of your units with "Stealth" in their card names placed on (RC) or (GC) from the bind zone this turn get [Power] +5000/[Shield] +5000.", and you cannot pay the cost of the [AUTO] abilities of a card with the same card name as this card.',
    ],
  },
  'Stealth Beast, Yamihyouri': {
    text: [
      '[AUTO]:If your vanguard is grade 3 or greater, this cost can be paid with [Energy-Blast 3]. When this unit is placed on (RC) other than during the battle phase, choose a grade 3 card with "Varga" in its card name from your ride deck, and you may reveal it. If you revealed a card, or you have a grade 3 or greater vanguard with "Varga" in its card name, [COST][Counter-Blast 1], look at the top five cards of your deck, choose up to one card with grade less than or equal to your vanguard from among them, call it to (RC), and shuffle the deck.',
      '[CONT](RC):During your turn, if you have a grade 3 or greater vanguard with "Varga" in its card name, this unit gets [Power] +5000.',
    ],
  },
  'Sturdy Wall Equip, Vils Vairina': {
    tags: ['xoverdress'],
    text: [
      '[XoverDress] - One "Trickstar" and one <Prayer Dragon> unit (You may place it by stacking it on all of the specified units instead of calling it to (RC))',
      '[AUTO]:When this unit is placed on (RC) by XoverDress, choose a card from your drop zone with the XoverDress ability other than "Sturdy Wall Equip, Vils Vairina", and put it into your hand.',
      "[CONT](RC)/(GC):If this unit is in the XoverDress state, this unit cannot be chosen by your opponent's card effects, and it gets [Power] +5000/[Shield] +10000. (Active on opponent's turn too)",
    ],
  },
  Trickmoon: {
    text: [
      '[AUTO]:When this unit is placed on your back row center (RC) from drop, [Counter-Charge 1].',
      '[DressBoost] - [AUTO](RC):When this unit boosts, the boosted unit gets [Power] +10000 until end of that battle for each card your "Sealed Blaze Maiden, Bavsargra" is Armed with.',
    ],
  },
  // It has two races, and the catalogue stops after the first.
  Vairina: { tags: ['overdress'] },
  'Vairina Arcs': { tags: ['overdress'] },
  'Vairina Erger': { tags: ['overdress'] },
  'Vairina Esperaridea': { tags: ['overdress'] },
  'Vairina Exspecta': { tags: ['overdress'] },
  'Vairina Valiente': { tags: ['overdress'] },
};

export default overrides;
