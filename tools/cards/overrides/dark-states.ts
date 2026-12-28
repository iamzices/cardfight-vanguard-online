import type { Overrides } from './types.ts';

/**
 * One entry per card, in alphabetical order. A text without a comment only had icons, brackets or typing errors to
 * repair.
 */
const overrides: Overrides = {
  'Adept Wildmaster, Felyine': { name: 'Adept Wildmaster, Felylne' },
  'Appearing Nightmare, Dimmea': {
    text: [
      '[AUTO]:When this unit is placed on (RC), choose a grade 3 card with "Drajeweled" in its card name from your ride deck, and you may reveal it. If you revealed a card, or you have a grade 3 or greater vanguard with "Drajeweled" in its card name, [COST][Counter-Blast 1], look at the top seven cards of your deck, choose up to one card with "Demonic Stone Dragon" in its card name from among them, reveal it and put it into hand, and shuffle the deck. If you did not put a card into hand, [Soul-Charge 2].',
    ],
  },
  'Brainwash Swirler': {
    text: [
      '[AUTO]:When this unit is placed on (RC), [Soul-Charge 1].',
      '[AUTO](RC):When your card is put into your soul by [Soul-Charge], if your vanguard is grade 3 or greater, this unit gets [Power] +5000 until end of turn. (+10000 if [Soul-Charge 2])',
    ],
  },
  'Crying Crows ,Vartak': { name: 'Crying Crows, Vartak' },
  'Demonic Jewel Dragon, Rystal Galer': {
    text: [
      "[AUTO](RC):When this unit attacks a vanguard, if you [Soul-Blast 4] or more cards at the same time for the cost of your vanguard's ability this turn, [COST][put a card from hand to soul], draw a card, choose one of your opponent's rear-guards, and retire it.",
    ],
  },
  'Desire Devil, Dofund': {
    text: [
      '[AUTO]:When this card is placed on (RC) from hand, if your vanguard is "Avaricious Demonic Dragon, Greedon", you may [Soul-Charge 2].',
      '[AUTO](RC):When this unit attacks, if your soul has two or more "Avaricious Demonic Dragon, Greedon", [COST][Counter-Blast 1], and this unit gets [Critical] +1 until end of that battle.',
    ],
  },
  'Desire Devil, Heekou': {
    text: [
      '[AUTO]Soul:When your grade 3 or greater vanguard with "Greedon" in its card name attacks, [COST][bind one other "Desire Devil, Heekou" from your soul face up], and call this card to a back row (RC).',
    ],
  },
  'Diabolos Diver, Emmett': {
    text: [
      '[AUTO]:When this unit is placed on (RC), [COST][Counter-Blast 1], choose one of your vanguards with "Bruce" in its card name, and that unit and this unit get [Power] +5000 until end of turn. If you chose a grade 4 unit, [Counter-Charge 1]/[Soul-Charge 1].',
    ],
  },
  'Diabolos Girls, Stefanie': {
    text: [
      '[CONT](RC):If you are in "Final Rush", all of your other units in the same column as this unit get [Power] +5000.',
    ],
  },
  'Diabolos Returner, Deryck': {
    text: [
      '[CONT](RC):If you are in "Final Rush", this unit gets [Power] +5000.',
      `[ACT](RC)[1/turn]:[COST][Counter-Blast 1 & put a rear-guard into your soul], choose one of your opponent's rear-guards for every four cards in your soul, and retire them. Then, if you are in "Final Rush", look at the same number of cards from the top of your deck as the number of your opponent's open (RC), choose any number of units from among them, call them to (RC), and put the rest into your soul.`,
    ],
  },
  'Diabolos Tailbacker, Derek': {
    text: [
      '[AUTO](RC):When you "Final Rush", this unit gets "[CONT](RC):During the battle this unit boosted, when your opponent would call cards from their hand to (GC), they must call two or more at the same time." and [Power] +5000 until end of turn. At the end of that turn, retire this unit. (This ability is mandatory)',
    ],
  },
  'Direful Doll, Ethelreda': {
    text: [
      '[ACT]Drop:If you have a grade 3 or greater vanguard with "Direful Doll" in its card name, and you do not have a rear-guard with the same card name as this card, [COST][put a rear-guard into soul], and call this card to (RC).',
      '[AUTO](RC):When this unit attacks, if you have a grade 3 or greater vanguard with "Direful Doll" in its card name, until end of that battle, this unit gets [Power] +5000, at the end of that battle, bind this unit, and draw a card. If this unit was placed on (RC) by your card\'s ability this turn, it gets [Power] +10000 instead of +5000. (This effect is mandatory)',
    ],
  },
  'Dragontree Wretch, Unde Chemdah': {
    text: [
      '[AUTO]:When this unit is placed on (RC), [COST][Energy-Blast 3], search your deck for up to one "Masque of Hydragrum", reveal it and put it into hand, and shuffle the deck.',
      '[ACT](RC):[COST][Counter-Blast 1 & bind this unit], choose one of your (RC) without any Dragontree markers, and put a Dragontree marker. Look at the top seven cards of your deck, choose up to one card with "Masques" or "Griphogila" in its card name from among them, reveal it and put it into hand, and shuffle the deck. When you would look at the deck by this ability, if your bind zone has one or less cards with the same card name as this card, look at all of the deck instead of the top seven cards.',
    ],
  },
  'Elaborate Wizard': {
    text: [
      '[AUTO]:When this unit is placed on (RC) from hand, look at the top two cards of your deck, choose a card from among them, put it into soul, and put the rest on the bottom of the deck.',
      '[AUTO](RC):At the end of the battle this unit boosted, if you have a grade 3 or greater vanguard with "Blangdmire" in its card name, [COST][Counter-Blast 1], choose a normal unit from your soul, put it into hand, and bind this unit face down.',
    ],
  },
  // The name on the card itself; the catalogue has another one for all three printings.
  'Eternal Idea, Alcasal': { name: 'Eternal Idea Alcasal' },
  'Fiendish Misfortune Dragon, Miderotgd': { name: 'Eldritch Dragon, Miderotgd' },
  'Footprints Marking Passage of Time': {
    text: [
      'Play this with [COST][Counter-Blast 1] if you have a "Chronojet Dragon" crest!\nUntil end of turn, the [Generation Break] abilities of units called with this ability become active regardless of the number of your face up G units. Choose a unit card from your (RC) or soul, put it on the bottom of the deck, search your deck for up to one unit card with grade equal to that chosen card\'s grade +1, call it to (RC), and shuffle the deck.',
      "[AUTO]:When this card is discarded from hand while paying the cost for [Stride], choose one of your vanguards or hearts, and until end of turn, reduce the next [Counter-Blast] cost you pay for that card's abilities by (1).",
    ],
  },
  'Great Ceremony Mage, Reduas': {
    text: [
      '[ACT]Drop:If you have a grade 3 or greater vanguard with "Sacrifice Glass" in its card name, [COST][Soul-Blast 2], call this card to (RC), and your vanguard and this unit get [Power] +5000 until end of turn.',
      '[AUTO](RC):When your grade 3 or greater vanguard with "Grandogma" in its card name is placed, if your opponent\'s vanguard is grade 3 or greater, [COST][put a card from hand into soul], and your vanguard\'s drive becomes 1 until end of turn. At the end of that turn, bind this unit.',
    ],
  },
  'InfernoLover, Cuddlies': { name: 'Inferno♡Lover, Cuddlies' },
  'Interdimensional Dragon, Faterider Dragon': {
    text: [
      '(This card cannot be in your main deck)',
      "[Stride]-Stride Step-[COST][Choose one or more cards from hand with the sum of their grades being 3 or greater, and discard them], and [Stride] this card on your (VC) from face down. (When you stride, your original vanguard becomes a heart card, and this unit gets that card's [Power] and card name. At the end of the turn, return this unit face up)",
      '[AUTO](VC):When this unit attacks, [COST][Counter-Blast 1 & turn a card from G zone face up & put a rear-guard on the bottom of the deck], search your deck for up to one unit card with grade +1 of the card put on the bottom of your deck for this cost, call it to (RC), and shuffle your deck. Choose one of your units, and it gets [Power] +5000 until end of turn for each face up card in your G zone.',
    ],
  },
  'Mage of Self-virtue, Zelriteous': {
    text: [
      '[CONT]:If you have a vanguard with "Almajestar" in its card name, this card gets all of the following.',
      '[ACT]Drop:If your vanguard is grade 3 or greater, and your card was not bound by the ability of a card with the same card name as this card this turn, this cost can be paid with "bind a rear-guard". If you do not have a rear-guard with the same card name as this card, [COST][Counter-Blast 1], and call this card to (RC).',
      "[AUTO](RC):When this unit attacks, this unit gets [Power] +5000 until end of that battle. If your opponent's vanguard is grade 3 or greater, it gets [Power] +15000 instead of +5000. Then, if this unit [Stand] by your vanguard's ability this turn, this unit gets [Critical] +1 until end of that battle.",
    ],
  },
  // The catalogue has only its line of flavour.
  'Opener of Heart, Philya': {
    text: [
      '[AUTO](RC):When this unit boosts, if your opponent has one or less rear-guards, or you played an order this turn, this unit gets [Power] +5000 until end of that battle, and at the end of that battle, [COST][put this unit into soul], and draw a card.',
    ],
  },
  'Steady Spiky': {
    text: [
      '[AUTO]:When this unit is placed on (RC) from hand, [COST][Counter-Blast 1 & put a grade 0 card from hand to soul], choose a grade 1 card from your soul, and put it into your hand.',
    ],
  },
  'Steam Breath Dragon': {
    text: [
      '[CONT]Hand:While you are paying the cost for [Stride], this card may be discarded as a grade 3.',
      '[ACT]Hand:If you have a "Chronojet Dragon" crest, [COST][discard this card], search your deck or drop for up to one grade 3 card with "Chronojet" in its card name, reveal it and put it into your hand, and if you searched your deck, shuffle your deck.',
    ],
  },
  'Steam Fighter, Argandia': {
    text: [
      '[AUTO]:When this unit is put on (GC), [COST][Soul-Blast 1], and this unit gets [Shield] +5000 until end of that battle. If your G zone has a face up card, it gets [Shield] +10000 instead of +5000.',
    ],
  },
  'Upstream Dragon': {
    text: [
      '[AUTO](RC)[Generation Break 1](Active if you have one or more face up G units in total on your (VC) or G zone):When this unit attacks a vanguard, this unit gets [Power] +5000 until end of that battle. At the end of that battle, [COST][put this unit on the bottom of your deck], search your deck for up to one grade 1 card, call it to a back row (RC), and shuffle your deck.',
    ],
  },
  // Printed without a race.
  'Will+Dress Season2 Danji Momoyama': { name: 'will+Dress Season2, Danji Momoyama' },
  'Will+Dress Season2 Sophie Belle': { name: 'will+Dress Season2, Sophie Belle' },
};

export default overrides;
