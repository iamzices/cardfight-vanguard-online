/** Cards that no booster has: tokens, crests and markers. */
import type { CardDef } from '#engine';
import { racesOf } from '#engine/types.ts';
import { ARCANA_MARKERS, PERSONA_TOKENS } from './personas.ts';
import { crest, marker, setOrder, token } from './token.ts';

/** The crests of vanguards that can stride. Apart from their last ability they all say the same. */
const strideCrest = (id: string, name: string, has: string, ...own: string[]): CardDef =>
  crest(
    id,
    name,
    `[CONT]:You can perform [Stride], and cannot ride grade 3 or greater cards without "${has}" in their card names.`,
    `[CONT]:The original [Power] of your grade 3 cards with "${has}" in their card names become 13000. (Including Heart cards)`,
    `[CONT]:During your turn, if you have a grade 3 or greater vanguard with "${has}" in its card name, all of your front row units get [Power] +5000 for each face up card in your G zone.`,
    ...own,
  );
const STRIDE_CRESTS = [
  strideCrest(
    'D-SS03/T03',
    'Chronojet Dragon',
    'Chronojet',
    '[AUTO]:At the beginning of your battle phase, choose up to one of your grade 3 or greater rear-guards, and increase or decrease its grade to 0.',
  ),
  strideCrest(
    'D-SS04/019',
    'Alter Ego Messiah',
    'Messiah',
    "[AUTO]:At the end of your turn, unlock all of your opponent's locked cards, and bind those units.",
  ),
  strideCrest(
    'D-SS09/T01',
    'Demon Stealth Dragon, Shiranui "Oboro"',
    'Demon Stealth Dragon, Shiranui',
    "[CONT]:During your turn, your opponent's units placed by your card's ability this turn, and units dominated by you, lose all of their [CONT] and [AUTO] abilities, and get [Power] +5000.",
  ),
  strideCrest(
    'D-SS10/T01',
    'Dragheart, Luard',
    'Luard',
    '[AUTO]:At the end of your turn, if you [Stride] without paying cost this turn, choose up to one [Critical] trigger from your drop, and put it on the bottom of the deck.',
  ),
  strideCrest(
    'DZ-SS02/T01',
    'Masked Magician, Harri',
    'Harri',
    '[AUTO][Generation Break 2]:At the end of your turn, if two or more of your cards were put into soul during the end phase this turn, you may draw a card.',
  ),
  strideCrest(
    'DZ-SS03/T01',
    'Vampire Princess of Night Fog, Nightrose',
    'Nightrose',
    "[AUTO]:When three or more of your cards are discarded from deck at the same time by your vanguard's ability, choose a card from among the discarded cards, and you may put it on the bottom of the deck.",
  ),
];

/** The crests that Touken Danshi get when they set out on their journey: one for each kind of sword. */
const kiwameCrest = (id: string, sword: string, ...abilities: string[]): CardDef =>
  crest(
    id,
    `${sword}'s Ability Kiwame`,
    '[CONT]:You cannot ride a unit with a different card name from your vanguard.',
    `[CONT]:All of your cards with the same card name as your vanguard become Grade 3/[Power] 13000/[Critical] 1 units with "Twin Drive", "Persona Ride", and all of the following. (They lose all of their original [Power], [Shield], and abilities)\n${abilities.map((ability) => `•${ability}`).join('\n')}`,
  );
const KIWAME_CRESTS = [
  kiwameCrest(
    'D-TB04/092',
    'Uchigatana',
    '[AUTO](VC):When this unit attacks, [COST][Counter-Blast 1], choose one of your rear-guards, [Stand] it, and this unit gets [Power] +10000 until end of that battle.',
    '[AUTO](VC)[1/turn]:When your rear-guard is attacked, [COST][Soul-Blast 1], and until end of that battle, if any of your rear-guards is hit, it does not retire.',
  ),
  kiwameCrest(
    'D-TB04/093',
    'Tantou',
    '[AUTO](VC):When this unit attacks, [COST][Counter-Blast 1], and until end of that battle, your opponent cannot call grade 1 or greater cards from hand to (GC).',
    "[CONT](VC):During your opponent's main phase, all of your rear-guards cannot be chosen by your opponent's card effects.",
  ),
  kiwameCrest(
    'D-TB04/094',
    'Wakizashi',
    '[AUTO](VC):At the beginning of your battle phase, all of your rear-guards get [Power] +5000 until end of turn.',
    "[AUTO](VC)[1/turn]:When this unit is attacked, [COST][Counter-Blast 1], reveal the top card of your deck, put it into hand, and until end of that battle, increase this unit's [Power] by the original [Shield] of the revealed card.",
  ),
  kiwameCrest(
    'D-TB04/095',
    'Tachi',
    "[AUTO](VC):At the beginning of your battle phase, reveal the top card of your deck, choose one of your opponent's rear-guards and retire it if the revealed card is a trigger unit, and discard the revealed card if it is not.",
    '[AUTO](VC)[1/turn]:At the end of the battle this unit attacked, [COST][Counter-Blast 2], [Stand] this unit, and it gets drive -1 until end of turn.',
  ),
  kiwameCrest(
    'D-TB04/096',
    'Ootachi',
    '[AUTO](VC):When this unit attacks, this unit gets [Power] +10000 until end of that battle. Then, [COST][Counter-Blast 1], choose one of your grade 3 rear-guards, and [Stand] it.',
    "[AUTO](VC):When this unit's attack hits a vanguard, discard the top card of your deck, if a trigger unit was discarded, choose one of your opponent's vanguards, and deal one damage.",
  ),
  kiwameCrest(
    'D-TB04/097',
    'Yari',
    "[CONT](VC):When this unit would attack, it battles all of your opponent's units in a column.",
    '[AUTO](VC):When this unit attacks, reveal the top card of your deck, this unit gets [Power] +26000 until end of that battle if the revealed card is a trigger unit, and discard the revealed card if it is not.',
  ),
  kiwameCrest(
    'D-TB04/098',
    'Naginata',
    "[AUTO](VC):At the beginning of your battle phase, reveal the top card of your deck, choose one of your opponent's rear-guards with grade less than or equal to the revealed card, and until end of your opponent's next turn, that unit cannot move to (GC) or other (RC), and cannot [Stand] during the stand phase. If the revealed card is a normal unit, discard it.",
    "[CONT](VC):When this unit would attack, it battles all of your opponent's front row units.",
  ),
];
/** The crest "corresponding to the race" of a card (17.13.5). */
export const crestOf = (card: CardDef): CardDef | undefined =>
  KIWAME_CRESTS.find(({ name }) =>
    racesOf(card).some((race) => name === `${race.replace('Touken Danshi - ', '')}'s Ability Kiwame`),
  );

const noblesserose = (id: string, name: string, ...more: string[]): CardDef =>
  token(id, name, {
    boost: true,
    race: 'Plant',
    text: [
      '[CONT](RC):This unit cannot be moved to other circles, and if you have a vanguard with "Granfia" in its card name, all of the following effects are active.\n•When you would place a Plant token on (RC), put it as this unit\'s plant gauge instead. (This effect is mandatory)\n•This unit gets [Power] +5000 for each of this unit\'s gauge.\n•When you would retire rear-guards as cost, if it can be paid by retiring Plant token rear-guards, it can also be paid by discarding plant gauges.',
      ...more,
    ],
  });

/** Cards that other cards create. They cannot be in a deck, so they are not in the card data. */
export const TOKENS: CardDef[] = [
  ...STRIDE_CRESTS,
  ...KIWAME_CRESTS,
  crest(
    'D-BT13/EX20',
    'Mushiking: King of the Beetles Machine',
    "[CONT]:You cannot ride cards other than <Mushi>, cannot play set orders, and can only put set orders into the order zone with this crest's ability.",
    '[AUTO]:When you get this crest, search your deck or hand for up to one Hitting Attack, Pinching Attack, and Throwing Attack each with different grades, put them into the order zone, and if you searched the deck, shuffle the deck.',
    '[ACT][1/turn]:[COST][Soul-Blast 1], look at the top five cards of your deck, choose up to one <Mushi> or Attack card from among them, reveal and put it into hand, and shuffle the deck.',
    "[AUTO]:When your <Mushi> attacks, [COST][[Rest] an Attack card with grade less than or equal to your vanguard in the order zone], and use that card's Attack.",
  ),
  crest(
    'DZ-BT02/EX31',
    "The Quintuplets' Memories",
    '[CONT]:You cannot ride cards other than <Quintuplet>, and your order zone is also regarded as memory.',
    '[CONT]:When a card other than <Quintuplet> would be put into your memory, put it into drop instead.',
    "[ACT][1/turn]:[COST][Soul-Blast 1], look at the same number of cards from the top of your deck as your vanguard's grade, choose up to one <Quintuplet> from among them, put it into memory, and put the rest on the bottom of the deck in any order. If you chose a unit card with the same card name as a card in your memory, you may call it to (RC) instead of putting it into memory.",
  ),
  token('DZ-BT06/T01', 'Plant', {
    boost: true,
    race: 'Plant',
    text: ['(This represents a Plant token, and cannot be put in a deck)'],
  }),
  token('DZ-SS10/T01', 'Blast', {
    boost: true,
    race: 'Blast',
    text: [
      '[CONT](RC):This unit cannot be moved to other circles, and if you have a vanguard with "Estacion" in its card name, it gets all of the following.',
      "[CONT](RC):This unit cannot be affected by your opponent's cards.",
      "[ACT](RC)[1/turn]:[COST][put two or more, up to three other rear-guards face up as this unit's plant gauge], and draw a card.",
      '[CONT](RC):During your turn, if your vanguard is grade 3 or greater, all of your front row units get [Power] +5000 for every three gauges that this unit has.',
    ],
  }),
  token('DZ-BT05/T02', 'Destined Timepiece', {
    kind: 'order',
    order: 'set',
    grade: 1,
    power: 0,
    shield: null,
    critical: 0,
    text: [
      '[CONT]Order Zone:You cannot ride grade 3 or greater cards without "Liael" in their card names, and you can have regress gauges.',
    ],
  }),
  token('DZ-BT14/T02', 'SYSTEM CODE: X-ceed', {
    kind: 'order',
    order: 'set',
    grade: 1,
    power: 0,
    shield: null,
    critical: 0,
    text: [
      '[CONT]Order Zone:You cannot ride grade 3 or greater cards without "Impauldio" in their card names, and you can have AutoMOD gauges.',
      "[AUTO]Order Zone:When a card is put in your damage zone during your opponent's turn, choose a card from your drop, and put it face up as your AutoMOD gauge. If you have three or less AutoMOD gauges, and this damage check revealed cards other than your trigger units, choose one of your vanguards, and it gets [Power] +5000 until end of turn. If you have four or more AutoMOD gauges, choose one of your vanguards, and it gets [Power] +5000 until end of turn.",
    ],
  }),
  token('DZ-BT17/T02', 'Erosion Fantôme Cage', {
    kind: 'order',
    order: 'set',
    grade: 3,
    power: 0,
    shield: null,
    critical: 0,
    text: [
      '[CONT]Order Zone:You cannot ride grade 3 or greater cards other than "Great Magick Caster of the Crimson Moon, Zerith "Mirazh"".',
      '[CONT]Order Zone:All of your <Fantôme> normal units other than "Great Magick Caster of the Crimson Moon, Zerith "Mirazh"" get "Intercept" and "Boost", and can intercept from the back row.',
      '[CONT]Order Zone:All of your grade 3 or greater <Fantôme> with "Fantôme" in their card names get [Shield] +10000.',
      '[CONT]Order Zone:All of your grade 3 cards with "Fantôme" in their card names on (RC) with your Crimson Moon marker cannot be affected by your opponent\'s cards, and get [Power] +5000.',
    ],
  }),
  setOrder(
    'D-BT13/T01',
    'Gripho Eschatologui',
    '[AUTO]Order Zone:At the beginning of your main phase, you may "Search your deck for up to one trigger unit, put it face up into the ride deck, and shuffle the deck. If you put a card, choose a <Hydragrum> from your drop, and you may call it to (RC).".',
    '[ACT]Order Zone[1/turn]:[COST][Discard a card with "Griphogila" in its card name from hand], draw a card, choose one of your (RC), and put a Dragontree marker. Then, [COST][put the top card of the deck into damage zone face down], choose a face up Calamity card from your ride deck, and remove it.',
  ),
  setOrder(
    'DZ-BT12/T01',
    "Idealize Queen's Fort",
    '[ACT]Order Zone:If you have a vanguard with "Alcasal" in its card name, [COST][[Rest] this card], and perform one of the following.\nChoose a normal unit from your drop, and put it into soul.\nLook at the top seven cards of your deck, choose up to one card from among them, put it into soul, and shuffle the deck. If this card was put in the order zone this turn, choose up to two cards instead of one.',
  ),
  setOrder(
    'DZ-BT13/T03',
    'Regrain Biocreation Research Lab',
    '[CONT]Order Zone:You cannot ride grade 3 or greater cards without "Zorga" in their card names.',
    '[ACT]Order Zone:[COST][[Rest] this card], and call a Demonic Beast Alchemix Body, Ubermensch token to (RC).',
  ),
  setOrder(
    'DZ-BT14/T03',
    'Blodeuwedd Garden',
    '[ACT]Order Zone[1/turn]:[COST][[Rest] this card], look at the top seven cards of your deck, choose up to two cards with "Bel-Fiore" in their card names from among them, engage them in your Garden, and shuffle the deck.',
    '[AUTO]Order Zone:At the beginning of your ride phase, if you have a grade 3 or greater vanguard with "Bel-Fiore" in its card name, [COST][discard a card from hand], choose one of your engaged cards with the same card name as your vanguard, and ride it as [Stand]. If you rode a card, activate persona ride, and you cannot ride until end of turn.',
  ),
  setOrder(
    'DZ-BT16/T01',
    'Almajest Celestage',
    '[ACT]Order Zone[1/turn]:If you have a vanguard with "Almajestar" in its card name, [COST][put a [Critical] trigger in the order zone from (RC) or hand], and perform one of the following.\nDraw a card. If you put a card from hand for this cost, draw two cards instead of one.\nSearch your deck for up to one Crimson Moon card, reveal it and put it into hand, and shuffle the deck.',
  ),
  setOrder(
    'DZ-BT16/T02',
    'Toy Hangar',
    '[AUTO]Order Zone:At the beginning of your main phase, if you have a vanguard with "Tokkoumaru" in its card name, perform one of the following.\n[COST][Dock a card with "Battle Beast Machine" or "Overdrive" in its card name from hand in your Toy Hangar], and draw a card.\nLook at the top seven cards of your deck, choose up to one card with "Battle Beast Machine" or "Overdrive" in its card name from among them, dock it in your Toy Hangar, and shuffle the deck.',
  ),
  {
    ...setOrder(
      'DZ-BT11/EX32',
      'Brave Knights Assemble!',
      '(This represents a Brave Knights Assemble! token, and cannot be put in a deck)',
      '[CONT]Order Zone:If you have a vanguard with "Bravern" in its card name, all of your units with ""TS"" in their card names get [Shield] +5000.',
      '[ACT]Order Zone[1/turn]:If your opponent\'s vanguard is grade 2 or greater, [COST][Energy-Blast 3], choose a card with ""TS"" in its card name from your drop, and call it to (RC).',
    ),
    grade: 2,
  },
  {
    ...setOrder(
      'DZ-BT11/EX33',
      'Soul-Stirring Clash',
      '(This represents a Soul-Stirring Clash token, and cannot be put in a deck)',
      '[ACT]Order Zone[1/turn]:[COST][Energy-Blast 3], choose a "Hero of the Future, Lulu" from your drop, and call it to (RC).',
      '[AUTO]Order Zone:At the beginning of your battle phase, if you have a grade 3 or greater vanguard with "Superbia" in its card name, [COST][Soul-Blast 1], choose one of your opponent\'s front row rear-guards, until end of turn, that unit cannot intercept, and when your vanguard with "Superbia" in its card name would attack, it also battles that chosen unit as well.',
    ),
    grade: 2,
  },
  {
    ...setOrder(
      'DZ-BT13/EX35',
      'A Silly But Fun Journey',
      '[CONT]Order Zone:You cannot put set orders in your order zone other than this card and Grimoire cards.',
      '[AUTO]Order Zone[1/turn]:When this card is put in the order zone, or your vanguard with "Frieren" in its card name is placed, search your deck or drop for up to one Grimoire card, and put it in the order zone. If you searched the deck, shuffle the deck.',
      "[AUTO]Order Zone[1/turn]:When your <Frieren: Beyond Journey's End> normal unit is placed on (RC) during your turn, if it was placed other than during the battle phase, search your deck or drop for up to one Grimoire card, and put it in the order zone. If you searched the deck, shuffle the deck.",
    ),
    race: "Frieren: Beyond Journey's End",
  },
  setOrder(
    'DZ-TB02/T01',
    'Forge',
    '(This represents a Forge token, and cannot be put in a deck)',
    '[CONT]Order Zone:The [ACT] ability of "Forge" may only be used a total of one time a turn.',
    '[ACT]Order Zone[1/turn]:[COST][Put a card other than [Heal] and [Over] from drop on the bottom of the deck], reveal cards from the top of your deck until the same number of normal units as the number of "Forge" in your order zone is revealed, choose one of the revealed normal units, and call it to (RC) as [Rest]. If that called unit\'s grade is less than or equal to your vanguard, [Stand] that unit, and it gets [Power] +5000 until end of turn for every other normal unit revealed by this effect. Shuffle the deck.',
  ),
  {
    ...setOrder(
      'DZ-TB01/T01',
      'Shinobi Scrolls',
      '(This represents a Shinobi Scrolls token, and cannot be put in a deck)',
      "[ACT]Order Zone[1/turn]:[COST][Pay a gauge & put a card from hand into this card's Buddy Soul face down], and draw a card.",
      "[ACT]Order Zone[1/turn]:Choose a <Ninja Arts> order other than blitz order from this card's Buddy Soul, and play it. (Playing that order counts towards the order limit)",
      '[AUTO]Order Zone:At the end of your turn, if you have a grade 3 or greater vanguard with "Zanya" in its card name, and your order zone does not have a "Secret Sword, Lethal Formation", [COST][pay three gauges & declare final phase], choose a "Secret Sword, Lethal Formation" from this card\'s Buddy Soul, and put it into the order zone.',
      "[AUTO]Order Zone[1/turn]:When your vanguard is attacked, choose a <Ninja Arts> blitz order from this card's Buddy Soul, and play it. (Playing that order counts towards the order limit)",
    ),
    race: 'Ninja Arts',
    world: 'Katana World',
  },
  token('D-BT05/T01', 'Momokke', {
    boost: true,
    race: 'Flame Dragon',
    text: [
      '[ACT](RC)[1/turn]:[COST][Retire one or more of your other rear-guards], and this unit gets [Power] +5000 until end of turn for each unit retired for this cost.',
      '[Glitter] - Rorowa (Active if your vanguard is a [Glitter] with "Rorowa" in its card name)\n[CONT](RC):If you have a unit with "Radylina" in its card name in the same column as this unit, this unit can attack from the back row.',
    ],
  }),
  noblesserose('D-BT09/T01', 'Noblesserose'),
  noblesserose(
    'DZ-BT10/T01',
    'Noblesserose "Rosarossa"',
    '[AUTO](RC)[1/turn]:When your vanguard is attacked, [COST][discard any number of plant gauges from this unit], for each plant gauge discarded for this cost, your vanguard gets [Power] +5000 until end of that battle.',
  ),
  token('DZ-BT13/T02', 'Demonic Beast Alchemix Body, Ubermensch', {
    grade: 1,
    power: 0,
    boost: true,
    race: 'Alchemix Body',
    text: [
      '[CONT](RC):This unit gets [Power] +5000 for each grade of your vanguard.',
      '[AUTO](RC)[1/turn]:When this unit is Alchemix, [Stand] this unit. If this unit is in the back row, you may move it to an open front row (RC) in the same column as this unit.',
      '[AUTO](RC):At the end of your turn, retire this unit. (This effect is mandatory)',
    ],
  }),
  token('D-TB03/168', 'Skeleton Army', {
    boost: true,
    race: 'Bone',
    text: ['(This represents a Skeleton Army token, and cannot be put in a deck)'],
  }),
  token('DZ-TB03/T01', 'Demon Wolf, Fenrir', {
    grade: 3,
    power: 23_000,
    critical: 2,
    drive: 2,
    race: 'Asgard',
    world: 'Legend World',
    text: [
      '(This represents a Demon Wolf, Fenrir token, and cannot be put in a deck)',
      '[Call Cost][Pay five gauges]',
      '[CONT]:This card can be placed into the Buddy Soul of "Gleipnir".',
      '[CONT](RC):If you have a vanguard with "Kiri" in its card name, this unit cannot be affected by "Gleipnir".',
    ],
  }),
  // The card itself serves as the token.
  token('TOKEN/zerith-fantome', 'Great Magick Caster of Transitory, Zerith "Fantôme"', {
    grade: 3,
    power: 13_000,
    drive: 2,
    race: 'Elf/Fantôme',
    text: [
      '[AUTO](RC):When your other unit is attacked, [COST][retire this unit], and that unit gets [Power] +10000 until end of that battle.',
      "[AUTO](RC):At the end of your opponent's turn, retire this unit. (This effect is mandatory)",
    ],
  }),
  token('TOKEN/persona-shield', 'Persona Shield', {
    kind: 'order',
    order: 'blitz',
    power: 0,
    shield: null,
    critical: 0,
    text: [
      'Choose a unit being attacked, it gets [Power] +10000 until end of that battle, and you can play up to two blitz orders until end of turn. If your opponent\'s crest zone has a card other than "Energy Generator", it also gets [Power] +5000.',
      "[CONT]Hand:During your turn, when you would discard a card while riding from ride deck or choose a card from hand by your card's ability, this card cannot be chosen or discarded.",
    ],
  }),
  // Shares its name with an ordinary card, but does something else.
  token('TOKEN/moon-gate', 'Moon Gate', {
    kind: 'order',
    order: 'set',
    grade: 1,
    power: 0,
    shield: null,
    critical: 0,
    text: [
      '[CONT]Order Zone:You can only ride "Miracles of the Moon, Rezael Veritas".',
      '[ACT]Order Zone[1/turn]:[COST][Soul-Blast 2] or [Energy-Blast 3], search your deck for up to one card with "Mythisch" in its card name, call it to (RC), and shuffle the deck.',
      '[CONT]Order Zone:During your turn, all rear-guards with "Mythisch" in their card names placed by your card\'s ability this turn get [Power] +5000.',
    ],
  }),
  token('TOKEN/shadow-army', 'Shadow Army', {
    grade: 1,
    power: 15_000,
    boost: true,
    race: 'Shadow Army',
    text: ['(This represents a Shadow Army token, and cannot be put in a deck)'],
  }),
  ...PERSONA_TOKENS,
];

/**
 * Markers lie on circles, under the units there, or in the order zone. Those of circles have a printed card only to be
 * looked at.
 */
export const MARKER_CARDS: CardDef[] = [
  marker(
    'MARKER/dragontree',
    'Dragontree',
    '(This represents a Dragontree marker, and cannot be put in a deck)',
    'During your turn, if you have a vanguard with "Dragontree" or "Masques" in its card name, all of the units on this circle get [Power] +5000.',
  ),
  marker(
    'MARKER/x-ceed-net',
    'X-ceed NET',
    '(This represents an X-ceed NET marker, and cannot be put in a deck)',
    'If you have a vanguard with "Impauldio" in its card name, the unit on the (RC) with this marker gets all of the following.',
    '[CONT](RC):During your turn, this unit gets [Power] +5000 for every two of your AutoMOD gauges.',
    '[AUTO](RC):At the end of your turn, if this unit has "X-CeeDaNCe" in its card name, [COST][Energy-Blast 2], and return this unit to hand.',
  ),
  marker(
    'MARKER/infinity-lens',
    'Infinity Lens',
    '(This represents an Infinity Lens marker, and cannot be put in a deck)',
    'When this marker is put on (RC), draw a card.',
  ),
  marker('MARKER/crimson-moon', 'Crimson Moon', '(A Crimson Moon card that lies on this circle as a marker)'),
  marker(
    'MARKER/infinity-eyes',
    'Infinity Eyes',
    '(This represents an Infinity Eyes marker, and cannot be put into a deck)',
  ),
  ...ARCANA_MARKERS,
];
