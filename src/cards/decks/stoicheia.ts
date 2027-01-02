import type { StarterDeck } from './types.ts';

const decks: StarterDeck[] = [
  // 23rd of 340 at Summer Festival 2026, Houston: https://decklog-en.bushiroad.com/view/69UQ5
  {
    id: 'magnolia',
    line: 'magnolia',
    name: 'Magnolia',
    nation: 'stoicheia',
    pitch: 'Attack from every corner of the field, even with the units in your back row.',
    style: 'Aggressive',
    difficulty: 1,
    strength: 52,
    tips: [
      'Each turn, pay one Counter-Blast to let back row units attack, as many as the grade of your opponent’s vanguard. Do not use those units to boost.',
      'Discard Sylvan Horned Beasts for your rides: each Magnolia Patriarch you ride calls one of them back, and Comadrett can come along by itself.',
      'On a turn with a persona ride, have Seroll or Cathair Cheile on the field. Only then does the extra 10,000 power reach your back row as well.',
      'Once your persona rides are used up, ride Magnolia Elder on top of Patriarch. It checks three cards every turn, and your back row attacks for free.',
    ],
    cover: 'DZ-BT08/013',
    ride: ['D-SD04/004', 'DZ-BT01/128', 'DZ-BT01/121', 'DZ-BT08/013', 'DZ-TD01/005'],
    main: {
      'D-BT04/013': 1, // Sylvan Horned Beast Emperor, Magnolia Elder
      'DZ-BT08/013': 3, // Sylvan Horned Beast Emperor, Magnolia Patriarch
      'D-BT13/013': 2, // Sea Strike Dragon, Enlargulv
      'D-BT04/014': 1, // Blue Artillery Dragon, Inlet Pulse Dragon
      'DZ-SS15/Re29': 4, // Sylvan Horned Beast, Marghor
      'DZ-BT08/059': 2, // Sylvan Horned Beast, Comadrett
      'DZ-BT01/015': 2, // Sylvan Horned Beast, Banaspati
      'D-BT09/014': 2, // Sylvan Horned Beast, Goildoat
      'DZ-BT10/036': 1, // Sylvan Horned Beast, Cathair Cheile
      'DZ-SS08/005': 1, // Mutual Feelings Maiden, Pense
      'DZ-BT08/037': 1, // Sylvan Horned Beast, Voldyaar
      'D-BT03/024': 1, // Sylvan Horned Beast, Gabregg
      'DZ-SS15/019': 1, // Deeplands, Meydith
      'DZ-BT08/015': 4, // Honest Rendition, Sinceriete
      'D-BT07/030': 1, // Sylvan Horned Beast, Seroll
      'DZ-SS08/FFR15': 2, // Mythiarq Habitat
      'D-SS05/003': 1, // Forbidoll Surrogate
      'D-BT06/054': 3, // Custodial Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/025': 1, // Source Dragon Deity of Blessings, Blessfavor
      'D-SD04/011': 4, // Sylvan Horned Beast, Jackalope
      'D-BT03/054': 2, // Aspiring Maiden, Alana
      'D-BT02/054': 3, // Frenzied Heiress
      'D-BT04/059': 2, // Serene Maiden, Lena
      'D-SD04/014': 3, // Sylvan Horned Beast, Zlatorog
      'D-BT05/037': 1, // Zypsophila Fairy, Asher
    },
  },
  // 20th of 282 at Summer Festival 2026, Manchester: https://decklog-en.bushiroad.com/view/7NCT3
  {
    id: 'lianorn',
    line: 'lianorn',
    name: 'Lianorn',
    nation: 'stoicheia',
    pitch: 'Let your whole back row boost the vanguard at once, for one enormous attack.',
    style: 'Power',
    difficulty: 2,
    strength: 39,
    tips: [
      'Fill your back row with three units that can boost. Attack with the front row first, then with Traumend without a boost: all three stand up and boost it together.',
      'With three boosters, Traumend checks three cards for one Counter-Blast and two Energy. Against a grade 3 vanguard, it and one rear-guard can then attack again.',
      'Put Rosarium Fairy and Mollmoire in front. Against a grade 3 vanguard, they add the power of a back row unit to their attack.',
      'Ride Vivace on Traumend, not on a grade 2. When it then attacks without a boost, all rear-guards stand up to boost it. If three or more do, one Counter-Blast lets three units attack again.',
    ],
    cover: 'DZ-BT11/013',
    ride: ['DZ-BT11/111', 'DZ-BT11/108', 'DZ-BT11/104', 'DZ-BT11/013', 'DZ-TD01/005'],
    main: {
      'DZ-BT11/013': 3, // Bandmaster of Blooming Dreams, Lianorn Traumend
      'D-BT13/014': 2, // Marche Fleur, Lianorn Vivace
      'DZ-BT04/015': 4, // Ethereal Cadence, Lagrace
      'DZ-BT11/014': 2, // Artful Display of United Hearts, Mollmoire
      'DZ-SS08/005': 1, // Mutual Feelings Maiden, Pense
      'DZ-BT08/015': 4, // Honest Rendition, Sinceriete
      'D-BT12/015': 4, // Rosarium Fairy
      'D-PR/1076': 3, // Thankful Whistling, Merctica
      'DZ-SS06/011': 3, // Concert of Many Emotions, Parsea
      'D-BT13/034': 1, // Rhythm of Joy, Elentis
      'DZ-BT06/070': 2, // In the Forest Flourishing in Silverwhite
      'DZ-BT06/020': 1, // Fire Regalis
      'D-BT06/054': 3, // Custodial Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/025': 1, // Source Dragon Deity of Blessings, Blessfavor
      'D-TD01/012': 4, // Melodia Pomera
      'D-BT03/054': 4, // Aspiring Maiden, Alana
      'D-BT04/059': 3, // Serene Maiden, Lena
      'D-BT04/WO01': 3, // Soul Repose Pixy, Petronella
      'D-BT05/037': 1, // Zypsophila Fairy, Asher
    },
  },
  // 44th of 191 at Summer Festival 2026, Kuala Lumpur: https://decklog-en.bushiroad.com/view/52VTH
  {
    id: 'maelstrom',
    line: 'maelstrom',
    name: 'Maelstrom',
    nation: 'stoicheia',
    pitch: 'Call a dragon from your soul to attack twice, and strike hardest in the fourth battle.',
    style: 'Many attacks',
    difficulty: 2,
    strength: 26,
    tips: [
      'Glory Maelstrom needs a "Blue Storm Dragon, Maelstrom" in the soul or on the field. If Algos finds none when you ride, Eilikrinis can put one from hand into the soul.',
      'Each turn, discard a card to call Maelstrom from the soul, and let it attack first. Against a grade 3 vanguard, it stands up again for one Counter-Blast.',
      'Let Maelstrom attack again after the rest of your front row. From the fourth battle on, its attack on a vanguard draws a card and retires an opposing rear-guard.',
      'Every Judgment Maelstrom in the order zone gives your front row 5,000 power on your turn. Rest two when a Maelstrom attacks, and your opponent cannot call sentinels from hand.',
    ],
    cover: 'DZ-BT06/018',
    ride: ['D-BT08/093', 'D-BT08/091', 'D-BT08/089', 'DZ-BT06/018', 'DZ-TD01/005'],
    main: {
      'DZ-BT06/018': 3, // Blue Storm Supreme Dragon, Glory Maelstrom
      'D-BT08/009': 4, // Blue Storm Dragon, Maelstrom
      'DZ-BT06/039': 4, // Tear Knight, Eilikrinis
      'DZ-BT01/014': 3, // Sea Rumble Brave Shooter
      'D-PR/1112': 3, // Onslaught Surf Dragon
      'DZ-BT06/019': 4, // Dancing Cutlass
      'DZ-SS15/Re31': 4, // Undulate Assault
      'D-BT08/053': 4, // Judgment Maelstrom
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT13/097': 3, // Battle Siren, Apokreune
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/025': 1, // Source Dragon Deity of Blessings, Blessfavor
      'D-BT06/100': 4, // Dual Pressure Dragon
      'D-SS05/058': 3, // Tear Knight, Costas
      'D-BT04/059': 4, // Serene Maiden, Lena
      'D-SS05/061': 4, // Battle Siren, Dorcea
    },
  },
  // 27th of 191 at Summer Festival 2026, Kuala Lumpur: https://decklog-en.bushiroad.com/view/44AMM
  {
    id: 'zorga',
    line: 'zorga',
    name: 'Zorga',
    nation: 'stoicheia',
    pitch: 'Fuse two spells into one, and call your fallen units back into battle.',
    style: 'Combo',
    difficulty: 3,
    strength: 37,
    tips: [
      'Call Shadowcloak from hand to send a normal order from the deck to the drop zone. For two Energy, Zorga binds it and calls two cards back, stronger with every different order bound.',
      'Use Zorga’s ability before you play an order. With Alchemagic, the bound one can then join it if the names differ: you pay both costs and get both effects.',
      'Discard Lucelia and Roaming Prison Dragon early. They return for free when you play a normal order, and with Alchemagic they get 10,000 power and a critical.',
      'Attack with your rear-guards first. When Zorga attacks, Carrion Crush can replace one for one Counter-Blast. Once per match, the Divine Skill stands a column up against a grade 3 vanguard, but retires it at the end of the turn.',
    ],
    cover: 'DZ-BT02/013',
    ride: ['DZ-TD05/004', 'DZ-BT02/110', 'DZ-BT02/106', 'DZ-BT02/013', 'DZ-TD01/005'],
    main: {
      'DZ-BT02/013': 3, // Fated One of Taboo, Zorga Nadir
      'D-BT12/SECP05': 3, // Ethereal Flower Maiden, Lucelia
      'D-BT04/015': 1, // Roaming Prison Dragon
      'D-BT03/010': 4, // Shadowcloak
      'DZ-BT11/015': 2, // Carrion Crush
      'DZ-BT02/014': 1, // Abomination of Impending Karma
      'DZ-BT09/017': 4, // Harvest Elf
      'D-BT12/014': 1, // Green Jeweled Beast, Elmedar
      'DZ-SS08/FFR15': 3, // Mythiarq Habitat
      'D-SS02/035': 2, // Clouded Miasma
      'DZ-SS01/003': 1, // Radiance Caliburn
      'DZ-BT02/112': 1, // Fill the Skies, O' Brand of Corpses
      'D-BT13/036': 1, // Command of Death's Restraint
      'D-BT02/120': 1, // Overcoming the Unnatural Death
      'D-BT04/060': 1, // Fine Drink of Abolishment for Sins
      'DZ-BT01/131': 1, // Effervescent Shadow Dream Blade
      'D-BT01/052': 4, // Planar Prevent Dragon
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'D-BT03/054': 4, // Aspiring Maiden, Alana
      'DZ-BT06/042': 4, // Tear Knight, Rothion
      'D-BT02/054': 3, // Frenzied Heiress
      'D-BT05/037': 2, // Zypsophila Fairy, Asher
      'D-BT04/WO01': 2, // Soul Repose Pixy, Petronella
    },
  },
  // 21st of 434 at Summer Festival 2026, Long Beach: https://decklog-en.bushiroad.com/view/4YV2P
  {
    id: 'levidras',
    line: 'levidras',
    name: 'Levidras',
    nation: 'stoicheia',
    pitch: 'Set eyes on circles all over the field: your units grow there, and others wither.',
    style: 'Control',
    difficulty: 2,
    strength: 34,
    tips: [
      'Every turn, Empireo marks two circles. Your units gain 10,000 power when they attack or boost from there, and your opponent’s best rear-guard can lose as much.',
      'Pay for the markers with a Destined One of Infinity from hand. You then place three, and from the soul it gives Empireo its Divine Skill.',
      'Place the markers before you call. Gartise and Anotogaster only bring you a card if there is a marker in their column, on your side or your opponent’s.',
      'Keep three markers out. One Anotogaster can then attack from the back row, and Charmnet can return from the drop zone for one Soul-Blast.',
    ],
    cover: 'DZ-BT05/014',
    ride: ['DZ-BT04/110', 'DZ-BT04/107', 'DZ-BT04/105', 'DZ-BT05/014', 'DZ-TD01/005'],
    main: {
      'DZ-BT05/014': 3, // Destined King of Infinity, Levidras Empireo
      'DZ-BT04/013': 4, // Destined One of Infinity, Levidras
      'DZ-BT01/044': 3, // Connection Hunter, Severin
      'DZ-BT05/037': 2, // Knight of Formosity, Charmnet
      'DZ-BT13/015': 4, // Wind Streaks Huntsman, Gartise
      'DZ-BT04/014': 4, // Onfall Anotogaster
      'D-PR/1088': 4, // Leafy Wind Hunter, Marlam
      'DZ-SS08/Re31': 3, // Happiness Noble, Fairoid
      'DZ-SS08/FFR15': 2, // Mythiarq Habitat
      'DZ-BT06/020': 1, // Fire Regalis
      'D-BT01/052': 3, // Planar Prevent Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/025': 1, // Source Dragon Deity of Blessings, Blessfavor
      'D-BT03/054': 4, // Aspiring Maiden, Alana
      'D-BT01/114': 4, // Abyss Temptation
      'D-BT04/059': 3, // Serene Maiden, Lena
      'D-SD04/014': 4, // Sylvan Horned Beast, Zlatorog
    },
  },
  // 15th of 451 at Summer Festival 2026, Manila: https://decklog-en.bushiroad.com/view/4SYJ3
  {
    id: 'nightrose',
    line: 'nightrose',
    name: 'Nightrose',
    nation: 'stoicheia',
    pitch: 'Call the crew of a ghost ship back from the drop zone with every stride.',
    style: 'Swarm',
    difficulty: 3,
    strength: 50,
    tips: [
      'Stride every turn, because face-up G units strengthen your front row. Begin with Obadiah: it turns a second one face up, and with two, Nightrose can call a retired rear-guard back on your opponent’s turn.',
      'Pay for Obadiah with Dancing Night Rose, and choose Nightrose for its effect: the call that comes with the stride is then free. You can still play the order from the drop zone.',
      'Attack with your rear-guards first. When Mist Phantasm attacks a vanguard, one Counter-Blast trades two of them for two different units of grade 2 or greater from the drop zone.',
      'Mist Phantasm costs a Nightrose from hand. Call Enlargulv afterwards: for one Soul-Blast, it takes the Nightrose back from the drop zone for your next stride.',
    ],
    cover: 'DZ-SS03/001',
    ride: ['DZ-SS03/004', 'DZ-SS03/003', 'DZ-SS03/002', 'DZ-SS03/001', 'DZ-TD01/005'],
    main: {
      'DZ-SS03/001': 2, // Vampire Princess of Night Fog, Nightrose
      'D-BT13/013': 4, // Sea Strike Dragon, Enlargulv
      'DZ-SS08/013': 2, // Emperor Fang Dragon, Growleon
      'DZ-SS03/007': 4, // Marauding Shade
      'DZ-BT01/014': 4, // Sea Rumble Brave Shooter
      'DZ-SS08/005': 1, // Mutual Feelings Maiden, Pense
      'DZ-SS03/006': 1, // Witch Doctor of Languor, Negrolazy
      'D-BT05/018': 1, // Atrocious? Moth Girl, Maple
      'DZ-BT09/017': 3, // Harvest Elf
      'D-BT13/015': 2, // Conceited Noble, Philander
      'D-PR/1020': 3, // Dancing Night Rose of the Nether Hour
      'D-BT01/119': 2, // Ghost Chase
      'D-SS12/045': 1, // Bracing Angel Ladder
      'D-BT01/052': 4, // Planar Prevent Dragon
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'D-BT03/054': 4, // Aspiring Maiden, Alana
      'D-BT01/114': 3, // Abyss Temptation
      'D-BT02/054': 4, // Frenzied Heiress
      'D-BT01/117': 3, // Elegy Pixy
      'D-BT05/037': 1, // Zypsophila Fairy, Asher
    },
    stride: {
      'DZ-SS03/017': 4, // Mist Phantasm Pirate King, Nightrose
      'DZ-SS03/018': 4, // Ghostie Great King, Obadiah
    },
  },
  // 84th of 232 at BCS 26/27, Kissimmee: https://decklog-en.bushiroad.com/view/58LAR
  {
    id: 'sylvanrorowa',
    line: 'sylvanrorowa',
    name: 'Rorowa',
    nation: 'stoicheia',
    pitch: 'Grow little plants to feed your attackers, and keep the rest to protect your vanguard.',
    style: 'Swarm',
    difficulty: 2,
    strength: 48,
    tips: [
      'Each turn, three Energy give you a card and two Plant tokens. Rorowa can also return one Glitter card to the deck: a Rorowa from the soul takes an opposing rear-guard along, or a grade 3 Radylina is replaced by a grade 2 one.',
      'For one Counter-Blast, the grade 2 Radylina calls a Momokke token. Let it attack from behind Radylina, then Radylina itself. Against a grade 3 vanguard, you can then retire both to call the grade 3 one from hand.',
      'Make the Momokke token strong before the battle, because both Radylinas use its power: let it retire Plant tokens for 5,000 each, or retire it to call the stronger Shell-breaking Wings in its place from hand or drop zone.',
      'Keep some Plant tokens for your opponent’s turn. Against a grade 3 vanguard, you can retire each of them to give an attacked Rorowa 5,000 power.',
    ],
    cover: 'DZ-BT06/017',
    ride: ['D-BT05/090', 'D-BT05/088', 'D-BT05/053', 'DZ-BT06/017', 'DZ-TD01/005'],
    main: {
      'DZ-BT06/017': 3, // Crossing Interdimensional Thoughts, Rorowa
      'D-BT08/011': 4, // Undoubting Flame Sword, Radylina
      'DZ-BT06/067': 4, // Nurturing Watering, Itachelina
      'D-BT05/013': 4, // Dragritter Girl of Flame Blossoms, Radylina
      'DZ-BT06/044': 3, // Shell-breaking Wings, Momokke
      'DZ-SS15/Re30': 3, // Spinning Corolla, Reminiese
      'DZ-SS08/005': 1, // Mutual Feelings Maiden, Pense
      'D-BT05/018': 1, // Atrocious? Moth Girl, Maple
      'D-BT09/FR38': 3, // Burrow Mushrooms
      'D-SS12/122': 3, // Resolute Pair of Eyes
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-BT01/070': 3, // Honeycomb Thyreus
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/025': 1, // Source Dragon Deity of Blessings, Blessfavor
      'D-BT03/054': 4, // Aspiring Maiden, Alana
      'D-SS05/058': 4, // Tear Knight, Costas
      'DZ-BT16/040': 3, // Lead Rabbit
      'D-BT04/WO01': 4, // Soul Repose Pixy, Petronella
    },
  },
  // 83rd of 328 at Summer Festival 2026, Rosemont: https://decklog-en.bushiroad.com/view/619MM
  {
    id: 'argosiren',
    line: 'argosiren',
    name: 'Argo Siren',
    nation: 'stoicheia',
    pitch: 'Prepare two orders every turn, and spend them to attack twice with your vanguard.',
    style: 'Combo',
    difficulty: 2,
    strength: 51,
    tips: [
      'Get two different Tidings into the order zone each turn: play one, and discard the other for Calliopeia’s ability, which puts it there from the drop zone.',
      'Attack with a rear-guard before Calliopeia. Against a grade 3 vanguard, one Counter-Blast and three Energy bind both Tidings, and both units stand up again.',
      'Discard Kuresh for Calliopeia’s ability when a Tiding and a normal unit other than Kuresh or a sentinel lie in the drop zone. Binding then costs one Counter-Blast or three Energy less.',
      'Keep one of each Tiding in the bind zone: together they give your front row 5,000 power on your turn. Bore Briny Dragon can put a spare one into the drop zone, where Calliopeia’s ability finds it again.',
    ],
    cover: 'DZ-BT07/013',
    ride: ['DZ-BT07/140', 'DZ-BT07/137', 'DZ-BT07/134', 'DZ-BT07/013', 'DZ-TD01/005'],
    main: {
      'DZ-BT07/013': 3, // Argo Siren, Calliopeia
      'DZ-BT07/046': 1, // Stunning Wave Dragon
      'DZ-BT10/014': 4, // Strait Scale Dragon
      'DZ-BT07/136': 2, // Bore Briny Dragon
      'D-BT09/FR34': 1, // Tide Line Dragon
      'DZ-BT10/038': 4, // Argo Siren, Kuresh
      'DZ-BT08/038': 4, // Argo Siren, Cephis
      'DZ-BT07/048': 3, // Argo Siren, Synell
      'DZ-BT07/090': 4, // Kyanos Orkos
      'DZ-BT07/091': 3, // Katharos Ode
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT13/097': 3, // Battle Siren, Apokreune
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/025': 1, // Source Dragon Deity of Blessings, Blessfavor
      'D-BT03/054': 4, // Aspiring Maiden, Alana
      'D-BT06/100': 4, // Dual Pressure Dragon
      'D-BT02/054': 3, // Frenzied Heiress
      'D-SS05/061': 3, // Battle Siren, Dorcea
      'D-BT05/037': 1, // Zypsophila Fairy, Asher
    },
  },
  // 8th of 187 at Summer Festival 2026, Mexico City: https://decklog-en.bushiroad.com/view/4LYDK
  {
    id: 'lascaria',
    line: 'lascaria',
    name: 'Lascaria',
    nation: 'stoicheia',
    pitch: 'Guard with orders, and gather the whole family on the field for your own attacks.',
    style: 'Control',
    difficulty: 1,
    strength: 61,
    tips: [
      'Fill the field with Veleno units. Lascaria counts as one: on your turn, three make each other stronger, and five give it a critical against a grade 3 vanguard.',
      'Attack with Agrigias first, then with Lascaria. As soon as Lascaria attacks, each Agrigias can stand up for one Counter-Blast and attack again.',
      'Guard with blitz orders: when the attack does not hit, Lascaria draws a card. After Shadow Dream Blade, you can play a second one in the same turn.',
      'End your turn with five Veleno units, Lascaria included. For one Counter-Blast, Cidiracca can then go under the deck and return two blitz orders from the drop zone to your hand.',
    ],
    cover: 'DZ-BT01/013',
    ride: ['DZ-BT01/129', 'DZ-BT01/127', 'DZ-BT01/124', 'DZ-BT01/013', 'DZ-TD01/005'],
    main: {
      'DZ-BT01/013': 3, // Sword Princess of Dream Blade, Lascaria Veleno
      'DZ-BT01/043': 1, // Veleno Caporegime, Erafus
      'DZ-BT14/038': 4, // Veleno Soldato, Vespieno
      'DZ-BT08/014': 4, // Veleno Famiglia, Agrigias
      'DZ-BT02/035': 3, // Veleno Soldato, Grudoli
      'DZ-BT05/015': 4, // Veleno Soldato, Lephonohyla
      'DZ-BT02/060': 3, // Veleno Soldato, Cidiracca
      'DZ-BT08/061': 1, // Veleno Famiglia, Dileone
      'D-BT12/014': 1, // Green Jeweled Beast, Elmedar
      'DZ-BT01/131': 4, // Effervescent Shadow Dream Blade
      'D-SS12/045': 1, // Bracing Angel Ladder
      'D-BT11/FR40': 1, // Sweet Honey Garden
      'DZ-BT01/070': 4, // Honeycomb Thyreus
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'D-BT03/054': 4, // Aspiring Maiden, Alana
      'D-PR/413': 4, // New Horizons, Yumenokessho POPY
      'D-BT04/059': 3, // Serene Maiden, Lena
      'D-PR/414': 4, // New Horizons, Yumenokessho ROSE
    },
  },
  // 5th of 515 at BCS 26/27, Pasadena: https://decklog-en.bushiroad.com/view/740PF
  {
    id: 'estacion',
    line: 'estacion',
    name: 'Estacion',
    nation: 'stoicheia',
    pitch: 'Play your blasts again from the drop zone, and choose offense or defense every turn.',
    style: 'Tactical',
    difficulty: 3,
    strength: 62,
    tips: [
      'Every turn, the Blast token turns two or three rear-guards into plant gauge and draws a card. From grade 3 on, every three gauges give your front row 5,000 power on your turn.',
      'Attack a vanguard with Valgrowth first: it leaves afterwards and draws a card. When Estacion attacks, two plant gauges call another Blast unit.',
      'Ride Galloping Pergola on a grade 3 Estacion. It takes over the abilities of a Celestial Fury in the soul or drop zone, and it always counts as a persona ride.',
      'Discard Fredure for a ride to call a Plant token. From grade 3 on, it calls two more from the drop zone, or gives your attacked vanguard 10,000 power.',
    ],
    cover: 'DZ-SS10/001',
    ride: ['DZ-SS10/004', 'DZ-SS10/003', 'DZ-SS10/002', 'DZ-SS10/001', 'DZ-TD01/005'],
    main: {
      'DZ-BT16/014': 4, // Legend of the Highest Peak, Estacion "Galloping Pergola"
      'DZ-BT12/038': 4, // Valgrowth of Expansive Summer
      'DZ-SS10/008': 4, // Granorindo of Daybreak Autumn
      'DZ-SS10/007': 3, // Ignacio of Blazing Summer
      'DZ-SS08/005': 1, // Mutual Feelings Maiden, Pense
      'DZ-BT12/016': 4, // Fredure of Spring Joy
      'DZ-BT16/065': 3, // Falreavas of Brocaded Autumn
      'DZ-BT16/041': 4, // Great Blaze Omega Blast
      'DZ-SS10/018': 1, // Vital Blaze Blast
      'DZ-BT02/113': 1, // Sure-kill! Seed Machine Gun!
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT01/070': 3, // Honeycomb Thyreus
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/025': 1, // Source Dragon Deity of Blessings, Blessfavor
      'DZ-TD05/014': 4, // Peppery Pepper
      'D-PR/413': 4, // New Horizons, Yumenokessho POPY
      'DZ-BT16/040': 3, // Lead Rabbit
      'DZ-TD05/017': 4, // Cheery Support Elf
    },
  },
  // 7th of 126 at Summer Festival 2026, Vancouver: https://decklog-en.bushiroad.com/view/6LCNM
  {
    id: 'zerith',
    line: 'zerith',
    name: 'Zerith',
    nation: 'stoicheia',
    pitch: 'Call a double of your vanguard that attacks from the back row with a drive check.',
    style: 'Many attacks',
    difficulty: 2,
    strength: 79,
    tips: [
      'Keep the circle behind Zerith free. For one Counter-Blast each turn, it calls a double there, which attacks from the back row and makes a drive check. On your opponent’s turn, retire it to give an attacked unit 10,000 power.',
      'Attack with Zerith and the double before Fontijn. In the front row, it gains 5,000 power with each attack of a grade 3 Fantôme.',
      'Glid Radeaur can be played from the drop zone, so you may discard it. From the third one on, your Fantôme units gain 10,000 power that turn instead of 5,000.',
      'The Fantôme Skill works once per match, against a grade 3 vanguard. Wait until several triggers lie in the drop zone: each Crimson Moonlight it binds returns one to the deck.',
    ],
    cover: 'DZ-BT14/016',
    ride: ['DZ-BT14/113', 'DZ-BT14/112', 'DZ-BT14/110', 'DZ-BT14/016', 'DZ-TD01/005'],
    main: {
      'DZ-BT14/016': 3, // Great Magick Caster of Transitory, Zerith "Fantôme"
      'DZ-BT14/017': 4, // Black Sky Marine General, Leimina
      'DZ-BT14/018': 4, // Cognoscente of Lake Heart, Fontijn
      'D-BT05/085': 2, // Rancor Spear Trooper
      'DZ-SS15/019': 1, // Deeplands, Meydith
      'DZ-SS08/005': 1, // Mutual Feelings Maiden, Pense
      'DZ-BT14/064': 3, // Collating Junior, Ciygna
      'DZ-BT14/066': 4, // Fantum Gran Magick, Glid Radeaur
      'DZ-BT13/055': 4, // Crimson Moonlight
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT13/141': 1, // Healing Magick, Aexlunus
      'DZ-BT13/142': 1, // Growth Magick, Voxtol
      'DZ-BT13/143': 1, // Enhance Magick, Starylking
      'D-BT01/052': 3, // Planar Prevent Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/025': 1, // Source Dragon Deity of Blessings, Blessfavor
      'D-BT03/054': 4, // Aspiring Maiden, Alana
      'D-SD04/011': 4, // Sylvan Horned Beast, Jackalope
      'DZ-BT06/042': 3, // Tear Knight, Rothion
      'D-BT01/117': 4, // Elegy Pixy
    },
  },
  // 20th of 434 at Summer Festival 2026, Long Beach: https://decklog-en.bushiroad.com/view/33NXR
  {
    id: 'berucrea',
    line: 'berucrea',
    name: 'Berucrea',
    nation: 'stoicheia',
    pitch: 'Use three Magicks again and again, and stand up for a second attack.',
    style: 'Combo',
    difficulty: 3,
    strength: 68,
    tips: [
      'Use two Magicks every turn: the first on its own, the second with Berucrea’s ability for one Soul-Blast. The other way round is not possible.',
      'Attack with Berucrea first. For one Counter-Blast, it stands up and attacks again, and each attack gives Nilsveiggr 5,000 power until the end of the turn.',
      'Play Segre Ljos against a grade 3 vanguard, from hand or drop zone. With three Magicks in the order zone, Berucrea keeps both drive checks for its second attack.',
      'Let Aexlunus call Nilsveiggr or Amiable Fairy from the drop zone. Nilsveiggr can still look for a card, and Amiable Fairy attacks with 15,000 more power.',
    ],
    cover: 'DZ-BT13/014',
    ride: ['DZ-BT13/140', 'DZ-BT13/139', 'DZ-BT13/137', 'DZ-BT13/014', 'DZ-TD01/005'],
    main: {
      'DZ-BT13/014': 3, // Great Magick Caster of Eternity, Berucrea
      'DZ-BT13/016': 4, // Mythisch of Eternity, Nilsveiggr
      'DZ-BT13/047': 3, // Amiable Fairy
      'DZ-BT01/014': 3, // Sea Rumble Brave Shooter
      'DZ-SS08/005': 1, // Mutual Feelings Maiden, Pense
      'D-BT13/015': 4, // Conceited Noble, Philander
      'DZ-BT13/050': 3, // Treetop Bow Hunter, Treeta
      'D-BT12/014': 1, // Green Jeweled Beast, Elmedar
      'DZ-BT13/098': 4, // Eternal Gran Magick, Segre Ljos
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-BT13/141': 1, // Healing Magick, Aexlunus
      'DZ-BT13/142': 1, // Growth Magick, Voxtol
      'DZ-BT13/143': 1, // Enhance Magick, Starylking
      'D-BT06/054': 3, // Custodial Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/025': 1, // Source Dragon Deity of Blessings, Blessfavor
      'D-BT03/054': 4, // Aspiring Maiden, Alana
      'D-TD01/012': 3, // Melodia Pomera
      'DZ-BT06/042': 2, // Tear Knight, Rothion
      'D-BT02/054': 2, // Frenzied Heiress
      'D-TD01/015': 4, // Flowery Tone
    },
  },
  // Bushiroad's recipe, August 2025: https://en.cf-vanguard.com/deckrecipe/detail/dzbt09-skyruler
  {
    id: 'skyruler',
    line: 'skyruler',
    name: 'Belgr the Skyruler',
    nation: 'stoicheia',
    pitch: 'Fill the drop zone card by card, and let your whole team attack a second time.',
    style: 'Power',
    difficulty: 1,
    strength: 23,
    tips: [
      'Attack with your rear-guards first, then with Belgr. After its attack on a vanguard, one Counter-Blast stands a whole column up, and those rear-guards can attack again.',
      'Fill the drop zone. With fifteen cards there, Belgr stands up all your rear-guards against a grade 3 vanguard, and with twenty it has 15,000 more power on your turn.',
      'For one Counter-Blast and one discard, the first Follower Rabbits calls up to three more. With Silverwhite, one rear-guard gains 5,000 power for each of them.',
      'Discard Ouranioxo for a ride, or call it from hand. For one Soul-Blast, you get a Persona Shield, an order that gives a unit 10,000 power when it is attacked.',
    ],
    cover: 'DZ-BT09/015',
    ride: ['DZ-BT09/105', 'DZ-BT09/101', 'DZ-BT09/099', 'DZ-BT09/015', 'DZ-TD01/005'],
    main: {
      'DZ-BT09/015': 3, // Belgr the Skyruler
      'DZ-BT01/014': 4, // Sea Rumble Brave Shooter
      'DZ-BT07/015': 4, // Sea Rainbow Dragon, Ouranioxo
      'DZ-BT09/016': 4, // Thruster Vixen
      'DZ-SS08/005': 1, // Mutual Feelings Maiden, Pense
      'D-BT13/015': 4, // Conceited Noble, Philander
      'DZ-BT09/040': 4, // Follower Rabbits
      'DZ-BT03/018': 2, // Amicable Maiden, Alvina
      'DZ-BT06/070': 3, // In the Forest Flourishing in Silverwhite
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-BT01/070': 4, // Honeycomb Thyreus
      'D-BT01/025': 1, // Source Dragon Deity of Blessings, Blessfavor
      'D-BT06/100': 4, // Dual Pressure Dragon
      'DZ-TD05/014': 4, // Peppery Pepper
      'D-BT04/059': 3, // Serene Maiden, Lena
      'DZ-TD05/017': 4, // Cheery Support Elf
    },
  },
  // Bushiroad's recipe, October 2025: https://en.cf-vanguard.com/deckrecipe/detail/dzbt10-nannaclir
  {
    id: 'nannaclir',
    line: 'nannaclir',
    name: 'Nannaclir',
    nation: 'stoicheia',
    pitch: 'Gather three who have arrived in paradise, and attack with Triple Drive every turn.',
    style: 'Aggressive',
    difficulty: 2,
    strength: 52,
    tips: [
      'Three rear-guards with "One Who Arrived at Paradise" in their names give Nannaclir Triple Drive. Yotil and Noctoran can already stay on the field when you ride over them.',
      'Call Leaves Feather Dragon as the third of them. For one Counter-Blast, it then looks at seven cards instead of three.',
      'Attack with a unit that FuriFuri Lettuce boosts, then with Nannaclir. One Counter-Blast stands that unit up, and with all three on the field the Lettuce as well.',
      'Choose one of the three for that, and play Abloom in Paradise on it before the battle. It gains 5,000 power at once, and a critical when it stands up.',
    ],
    cover: 'DZ-BT10/013',
    ride: ['DZ-BT10/111', 'DZ-BT10/109', 'DZ-BT10/105', 'DZ-BT10/013', 'DZ-TD01/005'],
    main: {
      'DZ-BT10/013': 3, // One Who Guides Towards Paradise, Nannaclir
      'DZ-BT10/015': 4, // One Who Arrived at Paradise, Leaves Feather Dragon
      'DZ-BT10/037': 4, // One Who Arrived at Paradise, Weaselain
      'DZ-BT10/105': 3, // One Who Arrived at Paradise, Noctoran
      'DZ-BT07/015': 2, // Sea Rainbow Dragon, Ouranioxo
      'DZ-BT01/014': 1, // Sea Rumble Brave Shooter
      'DZ-SS08/005': 1, // Mutual Feelings Maiden, Pense
      'DZ-BT10/108': 4, // One Who Arrived at Paradise, FuriFuri Lettuce
      'D-BT06/014': 3, // Performing Petal, Diantha
      'DZ-BT10/062': 4, // Abloom in Paradise, Cead Mile Failte
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT01/070': 3, // Honeycomb Thyreus
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'D-BT03/054': 4, // Aspiring Maiden, Alana
      'DZ-TD05/014': 4, // Peppery Pepper
      'D-BT02/054': 3, // Frenzied Heiress
      'DZ-TD05/017': 4, // Cheery Support Elf
    },
  },
  // 7th of 328 at Summer Festival 2026, Rosemont: https://decklog-en.bushiroad.com/view/6144K
  {
    id: 'reguregnus',
    line: 'reguregnus',
    name: 'Reguregnus',
    nation: 'stoicheia',
    pitch: 'Give up two units after your attack, and rise again as something greater.',
    style: 'Combo',
    difficulty: 3,
    strength: 59,
    tips: [
      'Athanasios has to lie in the drop zone. Discard it for a ride, or guard with it early, because it has 5,000 shield for every grade of your vanguard.',
      'Attack with your rear-guards, then with Reguregnus. Give it all your triggers, because Athanasios takes them over when you retire two units for one Counter-Blast and ride it.',
      'Pay Athanasios’s Soul-Blast with the Reguregnus beneath it. It returns as a rear-guard that can attack, and is your vanguard again at the end of the turn.',
      'Rotting Usurp Dragon returns from the drop zone for free whenever you place a grade 3 vanguard. Retire it for Athanasios, and it is back for another attack.',
    ],
    cover: 'DZ-BT12/014',
    ride: ['DZ-BT12/111', 'DZ-BT12/108', 'DZ-BT12/105', 'DZ-BT12/014', 'DZ-TD01/005'],
    main: {
      'DZ-BT12/014': 3, // Deeplands, Reguregnus
      'DZ-BT12/015': 4, // Deeplands, Reguregnus Athanasios
      'D-BT04/110': 3, // Rotting Usurp Dragon
      'DZ-BT12/039': 3, // Deeplands, Orgady
      'DZ-SS15/019': 3, // Deeplands, Meydith
      'DZ-SS08/005': 1, // Mutual Feelings Maiden, Pense
      'D-BT13/015': 4, // Conceited Noble, Philander
      'DZ-BT12/109': 2, // Deeplands, Gliaane
      'D-BT10/034': 1, // Knight of Amity, Roderick
      'D-BT03/116': 1, // Prized Trident
      'DZ-BT12/064': 4, // Call of Deep Lands
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-BT06/054': 3, // Custodial Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/025': 1, // Source Dragon Deity of Blessings, Blessfavor
      'D-BT03/054': 4, // Aspiring Maiden, Alana
      'D-SD04/011': 4, // Sylvan Horned Beast, Jackalope
      'D-BT02/054': 3, // Frenzied Heiress
      'D-BT05/037': 2, // Zypsophila Fairy, Asher
      'D-SD04/014': 2, // Sylvan Horned Beast, Zlatorog
    },
  },
  // Bushiroad's recipe, October 2026: https://cf-vanguard.com/deckrecipe/deckrecipe_staff/dz-bt16_deckrecipe_7
  {
    id: 'admiral',
    line: 'admiral',
    name: 'Welstra of the Blitz Fleet',
    nation: 'stoicheia',
    pitch: 'Switch your rows in the middle of the battle, so that every ship gets to attack.',
    style: 'Many attacks',
    difficulty: 2,
    strength: 44,
    tips: [
      'Fill the left and right columns, and do not boost. Attack with the front row first: when Welstra attacks, both columns switch for one Counter-Blast.',
      'Unmoor as many units as you can when the battle phase begins, for one Soul-Blast each. Every Uvestei Dragon then takes 5,000 power from your opponent’s vanguard.',
      'Each turn, bind a Crimson Moon card to call a Tear Dragon or Aquaroid from the drop zone. Every one you have bound also strengthens an unmoored Raffinir Dragon.',
      'The soul pays for Unmoor, so refill it at the end of your turn: with Inlet Pulse Dragon after four attacks, or with Perfe behind Welstra. Both draw you a card.',
    ],
    cover: 'DZ-BT16/015',
    ride: ['DZ-BT16/116', 'DZ-BT16/114', 'DZ-BT16/111', 'DZ-BT16/015', 'DZ-TD01/005'],
    main: {
      'DZ-BT16/015': 3, // Blitz Fleet Admiral, Welstra "Fantôme"
      'D-BT04/014': 3, // Blue Artillery Dragon, Inlet Pulse Dragon
      'DZ-BT16/063': 1, // Blitz Fleet, Omdirei Dragon
      'DZ-BT16/016': 4, // Blitz Fleet, Uvestei Dragon
      'DZ-BT14/017': 4, // Black Sky Marine General, Leimina
      'DZ-BT16/112': 4, // Blitz Fleet, Raffinir Dragon
      'DZ-BT16/038': 3, // Blitz Fleet, Schussei
      'DZ-BT16/066': 3, // Blitz Fleet, Perfe
      'DZ-BT13/055': 4, // Crimson Moonlight
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT13/097': 3, // Battle Siren, Apokreune
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/025': 1, // Source Dragon Deity of Blessings, Blessfavor
      'D-SS05/058': 4, // Tear Knight, Costas
      'D-BT06/100': 4, // Dual Pressure Dragon
      'D-BT02/054': 3, // Frenzied Heiress
      'D-SS05/061': 4, // Battle Siren, Dorcea
    },
  },
  // 1st team at Spring Fest 2024, Mexico: https://decklog-en.bushiroad.com/view/2XBDJ
  {
    id: 'mushiking',
    line: 'mushiking',
    name: 'Tarandus Stag-beetle',
    nation: 'stoicheia',
    pitch: 'Pair each beetle with the attack that suits it, and let the largest one strike twice.',
    style: 'Tactical',
    difficulty: 2,
    strength: 62,
    tips: [
      'Your first ride puts three different Attack cards from your deck into the order zone. When a beetle attacks, rest one of them to use it. On your next turn, it stands up again.',
      'Use Machine Gun Punches when Tarandus Stag-beetle attacks: for one Counter-Blast, it stands up again after the battle. Discard another copy, and the second attack makes a drive check.',
      'Japanese Beetle attacks with 23,000 power if it uses Super Tornado Throw. Keep Rolling Clutch Hold for Parry Stag-beetle: for one Soul-Blast, it prevents an opposing rear-guard from standing up.',
      'For one Soul-Blast, the crest finds a beetle or an Attack card every turn. Discard spare Attack cards for Gather Upon Me, Ye Wandering Souls: your vanguard then makes one more drive check per attack.',
    ],
    cover: 'D-BT13/EX01',
    ride: ['D-BT13/EX10', 'D-BT13/EX08', 'D-BT13/EX06', 'D-BT13/EX01', 'DZ-TD01/005'],
    main: {
      'D-BT13/EX01': 3, // Tarandus Stag-beetle
      'D-BT13/EX05': 4, // Parry Stag-beetle
      'D-BT13/EX09': 4, // Japanese Beetle
      'D-BT09/FR38': 3, // Burrow Mushrooms
      'D-BT12/014': 1, // Green Jeweled Beast, Elmedar
      'D-BT13/EX11': 4, // Machine Gun Punches
      'D-BT04/030': 4, // Gather Upon Me, Ye Wandering Souls
      'D-BT13/EX19': 4, // Super Tornado Throw
      'D-BT13/EX15': 2, // Rolling Clutch Hold
      'D-SS12/045': 1, // Bracing Angel Ladder
      'D-BT06/054': 3, // Custodial Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/025': 1, // Source Dragon Deity of Blessings, Blessfavor
      'D-BT03/054': 4, // Aspiring Maiden, Alana
      'D-BT11/EX01': 1, // Poppin'Party, Kasumi Toyama
      'D-BT11/EX02': 1, // Poppin'Party, Tae Hanazono
      'D-BT11/EX03': 1, // Poppin'Party, Rimi Ushigome
      'D-BT11/EX04': 1, // Poppin'Party, Saya Yamabuki
      'D-BT02/054': 3, // Frenzied Heiress
      'D-BT06/103': 4, // Rythimica Kiwi
    },
  },
];

export default decks;
