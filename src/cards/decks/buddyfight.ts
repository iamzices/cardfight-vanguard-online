import type { StarterDeck } from './types.ts';

const decks: StarterDeck[] = [
  // 166th of 340 at Summer Festival 2026, Houston: https://decklog-en.bushiroad.com/view/52ZQD
  {
    id: 'gao',
    line: 'gao',
    name: 'Gao Mikado',
    nation: 'buddyfight',
    pitch: 'Pair up with your dragon for one mighty attack, then let it strike again on its own.',
    style: 'Power',
    difficulty: 2,
    strength: 46,
    tips: [
      'With your first ride, arm Gao with Sun Fist, Sunshine Impact from the deck for nothing. On your turn, it gives your vanguard 5,000 power and, from grade 3 on, just as much to each Drum beside it.',
      'From grade 3 on, one Soul-Blast calls Drum Bunker Dragon every turn for its usual gauge. It then calls another Drum on top of itself for nothing, even Drum the Future, which would cost two gauges.',
      'Attack with one Drum first, and rest another when Gao attacks, to add its power. For one Counter-Blast, that one stands up again, and against a grade 3 vanguard the first one does so as well.',
      'Save a second Sun Fist, Sunshine Impact for an attack of Gao on a grade 3 vanguard. If you rest Drum the Future and discard that card, Gao gains a critical and a power of ∞, which no shield can match.',
    ],
    cover: 'DZ-TB01/001',
    ride: ['DZ-TB01/088', 'DZ-TB01/084', 'DZ-TB01/080', 'DZ-TB01/001', 'D-PR/1241'],
    partner: 'DZ-TB01/021', // Ultimate Neo Dragon, Drum the Future
    main: {
      'DZ-TB01/001': 3, // Mighty Sun Fighter, Gao Mikado
      'DZ-TB01/021': 1, // Ultimate Neo Dragon, Drum the Future
      'DZ-TB01/023': 4, // Blue Sky Knights, Drum Bunker Dragon
      'DZ-TB01/007': 4, // Drum Bunker Dragon
      'DZ-TB01/047': 2, // Crimson Battler, Drum Bunker Dragon
      'DZ-TB01/049': 2, // Thunder Knights, Drum Bunker Dragon
      'DZ-TB01/003': 1, // Fifth Omni Dragon Lord, Drum
      'DZ-TB01/086': 4, // Drum Bunker Dragon "SD"
      'DZ-TB01/029': 4, // Sun Fist, Sunshine Impact
      'DZ-TB01/026': 3, // Dragowisdom, Knowledge of the Fifth Omni
      'DZ-TB01/054': 1, // Gargantua Punisher!!
      'D-BT08/033': 1, // Gratias Gradale
      'DZ-TB01/050': 3, // Thunder Knights, Halberd Dragon
      'DZ-TB01/053': 1, // Blue Dragon Shield
      'DZ-TB01/020': 1, // Future Card Buddyfight
      'DZ-TB01/091': 4, // Dragoenergy
      'DZ-TB01/078': 4, // Ultimate Buddy!
      'DZ-TB01/046': 3, // Buddy Charge
      'DZ-TB01/095': 4, // Green Dragon Shield
    },
  },
  // 12th of 489 at BCS 25/26, Pasadena: https://decklog-en.bushiroad.com/view/4UQHT
  {
    id: 'tasuku',
    line: 'tasuku',
    name: 'Tasuku Ryuenji',
    nation: 'buddyfight',
    pitch: 'Stack dragons on top of each other, and trade the tower for the armor of a golden knight.',
    style: 'Combo',
    difficulty: 3,
    strength: 58,
    tips: [
      'From grade 3 on, one gauge calls a Jackknife from the deck or the drop zone every turn. Choose Jackknife Dragon, which then calls another one on top of itself for a second gauge.',
      'Jackknife "Burn Energy" pays you back: for one Counter-Blast, it brings two gauges and a card. And if it would leave the field, a card beneath it can go to the drop zone in its place.',
      'Jackknife Gift puts a Jackknife from the drop zone beneath another one, and finds Jackknife "Gold Ritter". Once both vanguards are at grade 3, retire one with two cards beneath it to arm Tasuku.',
      'Attack with Jackknife "Dispersal" first: one Counter-Blast stands it up again with a critical when Tasuku attacks. With Jackknife "Gold Ritter", Tasuku has 20,000 power and attacks a second time.',
    ],
    cover: 'DZ-TB01/002',
    ride: ['DZ-TB01/088', 'DZ-TB01/085', 'DZ-TB01/079', 'DZ-TB01/002', 'D-PR/1241'],
    partner: 'DZ-TB01/005', // Jackknife Dragon
    main: {
      'DZ-TB01/002': 3, // Future Force Possessor, Tasuku Ryuenji
      'DZ-TB01/006': 3, // Jackknife "Burn Energy"
      'DZ-TB01/004': 3, // Jackknife "Dispersal"
      'DZ-TB01/005': 3, // Jackknife Dragon
      'DZ-TB01/048': 1, // Jackknife "Berserker"
      'DZ-TB01/082': 4, // Circleknife Dragon
      'DZ-TB01/083': 4, // Jackknife Dragon "Baby"
      'DZ-TB01/025': 4, // Jackknife Gift
      'DZ-TB01/028': 2, // Jackknife "Gold Ritter"
      'DZ-TB01/055': 2, // Dragonic Punisher
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-TB01/053': 2, // Blue Dragon Shield
      'DZ-TB01/050': 2, // Thunder Knights, Halberd Dragon
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'DZ-TB01/078': 4, // Ultimate Buddy!
      'DZ-TB01/091': 4, // Dragoenergy
      'DZ-TB01/077': 3, // Damage Control
      'DZ-TB01/095': 4, // Green Dragon Shield
    },
  },
  // 171st of 489 at BCS 25/26, Pasadena: https://decklog-en.bushiroad.com/view/5RDXT
  {
    id: 'tetsuya',
    line: 'tetsuya',
    name: 'Tetsuya Kurodake',
    nation: 'buddyfight',
    pitch: 'Call your demons back to the dance floor while the battle is still going on.',
    style: 'Swarm',
    difficulty: 3,
    strength: 40,
    tips: [
      'Let Gamigin find Noisy Danceroom for one gauge, and discard it for your ride to grade 3, which returns it to your hand. It gives the demons in your front row 5,000 power and lets them intercept.',
      'From grade 3 on, you can play two different orders every turn. Nice one! draws two cards for one gauge, which you get back from Buer or Let’s Play! Asmodai when you call one of them.',
      'Attack with Second Omni Demon Lord before Tetsuya: it then attacks twice for one Counter-Blast. Another one calls a grade 1 demon from the drop zone when Tetsuya attacks, and it can attack as well.',
      'Demon Lord, Asmodai attacks grade 3 units with 10,000 more power next to Second Omni Demon Lord. You take a damage when that one leaves, but on your opponent’s turn, a card from hand keeps it there.',
    ],
    cover: 'DZ-TB01/009',
    ride: ['DZ-TB01/105', 'DZ-TB01/102', 'DZ-TB01/101', 'DZ-TB01/009', 'D-PR/1241'],
    partner: 'DZ-TB01/030', // Second Omni Demon Lord, Asmodai
    main: {
      'DZ-TB01/009': 3, // Give the Whole World a Spark, Tetsuya Kurodake
      'DZ-TB01/031': 2, // Dance! Asmodai
      'DZ-TB01/034': 4, // Demon Lord, Asmodai
      'DZ-TB01/010': 4, // Art of Body Duplication! Asmodai
      'DZ-TB01/057': 3, // Let's Play! Asmodai
      'DZ-TB01/103': 2, // Demon Doctor, Buer
      'DZ-TB01/104': 2, // Demon Realm Architect, Gamigin
      'DZ-TB01/011': 4, // Nice one!
      'DZ-TB01/035': 3, // Noisy Danceroom
      'DZ-TB01/106': 2, // Great Spell, Devil's Rock 'n Roll
      'DZ-TB01/061': 1, // Diabolical Hardcore!
      'DZ-TB01/060': 2, // Solomon's Shield
      'DZ-TB01/058': 2, // Street Racer, Eligos
      'DZ-TB01/020': 1, // Future Card Buddyfight
      'DZ-TB01/108': 4, // Trio!
      'DZ-TB01/109': 4, // Bastin Caps
      'DZ-TB01/077': 3, // Damage Control
      'DZ-TB01/113': 4, // Chillax!
    },
  },
  // 1st of 149 at BCS 25/26, Malpensa: https://decklog-en.bushiroad.com/view/3LMYD
  {
    id: 'zanya',
    line: 'zanya',
    name: 'Zanya Kisaragi',
    nation: 'buddyfight',
    pitch: 'Hide a secret art in a scroll, guard with it, and take it back on your own turn.',
    style: 'Control',
    difficulty: 3,
    strength: 25,
    tips: [
      'Your first ride brings the Shinobi Scrolls. Every turn, you can put a card from hand beneath them for one gauge and draw another. Hide a blitz order there, to play it when your vanguard is attacked.',
      'At grade 3, you can play two orders on your opponent’s turn: Sword Skill Bare Hand Intercept and Ninja Arts, Snake Gaze give 15,000 power each. One Counter-Blast returns one and a Ninja to your hand.',
      'From grade 3 on, one Soul-Blast turns three cards from the drop zone into gauges every turn. Spend one on Tsukikage, which retires itself and brings two other Ninjas from the deck or the drop zone.',
      'Attack with Gojinmaru and Byakuya before Zanya. Gojinmaru stands up again for one Counter-Blast while your vanguard is standing, and Byakuya for a card from hand when Zanya attacks.',
    ],
    cover: 'DZ-TB01/012',
    ride: ['DZ-TB01/116', 'DZ-TB01/115', 'DZ-TB01/114', 'DZ-TB01/012', 'D-PR/1241'],
    partner: 'DZ-TB01/013', // Nanomachine Ninja, Tsukikage
    main: {
      'DZ-TB01/012': 3, // Aspiring "Ninja-user of Justice", Zanya Kisaragi
      'DZ-TB01/038': 3, // Nanomachine Ninja, Byakuya
      'DZ-TB01/013': 2, // Nanomachine Ninja, Tsukikage
      'DZ-TB01/036': 2, // Ghoul Deity, Gojinmaru
      'DZ-TB01/063': 4, // Nanomachine Ninja, Byakuya "SD"
      'DZ-TB01/062': 4, // Nanomachine Ninja, Tsukikage "SD"
      'DZ-TB01/039': 2, // Electron Ninja, Shiden
      'DZ-TB01/015': 3, // Fuuton, Sweeping Whirlwind
      'DZ-TB01/066': 2, // Sword Skill Bare Hand Intercept
      'DZ-TB01/067': 2, // Ninja Arts, Snake Gaze
      'DZ-TB01/040': 2, // Art of Explosive Hades Fall
      'D-BT08/033': 1, // Gratias Gradale
      'DZ-TB01/065': 2, // Art of Body Replacement
      'DZ-TB01/064': 2, // Accelerate Ninja, Hayate
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'DZ-TB01/118': 4, // Ninja Arts, Steel Ball
      'DZ-TB01/077': 4, // Damage Control
      'DZ-TB01/121': 3, // Demon Way, Geppakugiri
      'DZ-TB01/122': 4, // Demon Way, Blood-sucking Bird
    },
  },
  // 1st of 338 at BCS 25/26, Houston: https://decklog-en.bushiroad.com/view/1APFF
  {
    id: 'kyoya',
    line: 'kyoya',
    name: 'Kyoya Gaen',
    nation: 'buddyfight',
    pitch: 'Let a demonic dragon strike twice from behind, and draw a sword when you are hit.',
    style: 'Comeback',
    difficulty: 2,
    strength: 44,
    tips: [
      'You lose only at seven damage, so do not guard too early. From grade 3 on, damage on your opponent’s turn arms Kyoya with Demonic Demise Sword, Aqulta Gwaneff if an Azi Dahaka is on the field.',
      'With Aqulta Gwaneff, Kyoya has 10,000 more power and a critical on your turn, and 15,000 more against the first attack on your opponent’s. Pisaro can then rest to draw a card and still attack.',
      'Call Yearner of Extinction to the middle of the back row, and attack with it before Kyoya. For one Counter-Blast, it stands up again with 10,000 more power and, against a grade 3 vanguard, a critical.',
      'Retire Cagliostro to call Yearner of Extinction, as it has drawn a card by then. In one turn, Dragon Emperor Legend and Divine Dragon Creation bring a gauge and three cards for one Counter-Blast.',
    ],
    cover: 'DZ-TB01/017',
    ride: ['DZ-TB01/128', 'DZ-TB01/127', 'DZ-TB01/126', 'DZ-TB01/017', 'D-PR/1241'],
    partner: 'DZ-TB01/016', // Yearner of Extinction, Azi Dahaka
    main: {
      'DZ-TB01/016': 2, // Yearner of Extinction, Azi Dahaka
      'DZ-TB01/043': 2, // Demonic Demise Dragon, Azi Dahaka
      'DZ-TB01/017': 3, // Savior of the World, Kyoya Gaen
      'DZ-TB01/008': 4, // Dragon Knight, Pisaro
      'DZ-TB01/072': 3, // Twin Demon Dragon, Zahhak
      'DZ-TB01/024': 4, // Dragon Knight, Cagliostro
      'DZ-TB01/042': 4, // Dragon Emperor Legend
      'DZ-TB01/041': 3, // Divine Dragon Creation
      'DZ-TB01/044': 2, // Demonic Demise Sword, Aqulta Gwaneff
      'DZ-TB01/054': 2, // Gargantua Punisher!!
      'D-SS12/045': 1, // Bracing Angel Ladder
      'DZ-TB01/050': 3, // Thunder Knights, Halberd Dragon
      'DZ-TB01/053': 1, // Blue Dragon Shield
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'DZ-TB01/078': 4, // Ultimate Buddy!
      'D-BT11/EX11': 1, // Pastel*Palettes, Aya Maruyama
      'D-BT11/EX13': 1, // Pastel*Palettes, Chisato Shirasagi
      'D-BT11/EX14': 1, // Pastel*Palettes, Maya Yamato
      'D-BT11/EX15': 1, // Pastel*Palettes, Eve Wakamiya
      'DZ-TB01/077': 3, // Damage Control
      'DZ-TB01/095': 4, // Green Dragon Shield
    },
  },
  // 120th of 327 at BCS 25/26, Manchester: https://decklog-en.bushiroad.com/view/3PEB7
  {
    id: 'ikazuchi',
    line: 'ikazuchi',
    name: 'Ikazuchi',
    nation: 'buddyfight',
    pitch: 'Set mines for the units your opponent calls, and feed your own to an ancient fiend.',
    style: 'Control',
    difficulty: 2,
    strength: 49,
    tips: [
      'Each Dunstan you call puts a set order from the deck into the order zone. Begin with Starved Yamigedo: it turns a demon in the drop zone into a gauge for every damage and every rear-guard you lose.',
      'Discard demons and Thunder Claw, Narukami when you ride. From grade 3 on, you can play it from the drop zone to strengthen your front row, and one Counter-Blast calls two different demons from there.',
      'Yamigedo takes up to three demons beneath it for two gauges, and gets their Thunder Mines. With Zazamera and Peluda, the first grade 2 and the first grade 1 your opponent calls lose 5,000 power.',
      'Attack with Yamigedo before Ikazuchi: for one Counter-Blast, it stands up again while your vanguard is standing. The first attack that does not hit takes 5,000 power from your opponent’s vanguard.',
    ],
    cover: 'DZ-TB01/019',
    ride: ['DZ-TB01/131', 'DZ-TB01/130', 'DZ-TB01/129', 'DZ-TB01/019', 'D-PR/1241'],
    partner: 'DZ-TB01/018', // Great Fiend, Yamigedo
    main: {
      'DZ-TB01/019': 3, // Lightning of Beginnings, Thunder of The End, Ikazuchi
      'DZ-TB01/018': 3, // Great Fiend, Yamigedo
      'DZ-TB01/032': 4, // User of Darkness, Dunstan
      'DZ-TB01/096': 4, // Poisonous Water Dragon, Zazamera
      'DZ-TB01/033': 3, // Eliminator, Glasya Labolas
      'DZ-TB01/125': 3, // Purplish Green Dragon, Peluda
      'DZ-TB01/075': 3, // Thunder Claw, Narukami
      'DZ-TB01/014': 3, // Demonic Way of Hundred Demons, Akishoki
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-TB01/027': 1, // Hundred Demons Formation, Thunder Mine Stance
      'DZ-TB01/074': 1, // Shrine of the Corrupted Fuchigami
      'DZ-TB01/056': 1, // Starved Yamigedo
      'DZ-TB01/051': 3, // Dragon Knight, Faust
      'DZ-TB01/052': 1, // Gedo Shield
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'DZ-TB01/078': 2, // Ultimate Buddy!
      'D-BT11/EX11': 1, // Pastel*Palettes, Aya Maruyama
      'D-BT11/EX23': 1, // Hello, Happy World! Hagumi Kitazawa
      'DZ-TB01/124': 1, // Hundred Demons Sorcery, Rineryusho
      'DZ-TB01/077': 4, // Damage Control
      'DZ-TB01/076': 2, // Buddy Help
      'DZ-TB01/098': 4, // Hundred Demons Destructive Power Raiga
    },
  },
  // Bushiroad's recipe, July 2026: https://cf-vanguard.com/deckrecipe/deckrecipe_staff/dz-tb03_deckrecipe_8
  {
    id: 'demonlord',
    line: 'demonlord',
    name: 'Demon Lord of Demise',
    nation: 'buddyfight',
    pitch: 'Build an army of villains, no two alike, that stands up again when its lord attacks.',
    style: 'Balanced',
    difficulty: 2,
    strength: 64,
    tips: [
      'Through Purgatory Demonic Swordsman’s Armor, each Disaster with a different name on the field or in the drop zone gives your vanguard 1,000 power. With ten, it gains a critical against a grade 3 vanguard.',
      'Attack with your rear-guards before your vanguard: for one Counter-Blast, its attack stands one of them up again. With twelve different Disasters, a second one stands up as well.',
      'For one gauge, your vanguard calls a Disaster from the top five cards of your deck every turn. Kabala finds the one you still need, for one Counter-Blast or a card from hand.',
      'Discard Terumi for Kabala, because one gauge then draws you a card. From the drop zone, Terumi also saves a Disaster that would leave its circle, if you bind it.',
    ],
    cover: 'DZ-TB03/016',
    ride: ['DZ-TB03/095', 'DZ-TB03/139', 'DZ-TB03/138', 'DZ-TB03/016', 'D-PR/1241'],
    partner: 'DZ-TB03/018', // Mysterious Fortune Teller, Sophia
    main: {
      'DZ-TB03/016': 3, // Demon Lord of Demise, Kyoya
      'DZ-TB03/039': 4, // Death Dragon Knight, Davide
      'DZ-TB03/040': 4, // Demon Lord's Fangs, Rouga
      'DZ-TB03/041': 2, // Purgatory Demonic Swordsman
      'DZ-TB03/043': 4, // Demon Lord's Puppet, Terumi
      'DZ-TB03/023': 3, // Self-proclaimed Healing Alchemist, Kabala
      'DZ-TB03/024': 3, // Province Baron, Shido
      'DZ-TB03/017': 2, // Black Dragon Priest, Gremlin
      'DZ-TB03/042': 2, // Masked Swordsman, Kiri
      'DZ-TB03/077': 2, // Purgatory Demonic Swordsman's Armor
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-TB03/053': 2, // Divine Protection of Shalsana
      'DZ-TB03/052': 2, // Demon Lord, Joker Grunwald
      'DZ-TB03/020': 1, // Disaster Palace
      'DZ-TB01/078': 4, // Ultimate Buddy!
      'DZ-TB03/096': 2, // Hidden Crossbow
      'DZ-TB03/097': 2, // Pillar of Fire
      'DZ-TB01/077': 3, // Damage Control
      'DZ-TB03/100': 4, // Quiescence of Cassiade
    },
  },
  // 1st at the Buddyfight Cup of WGP Deluxe 2026 Season 2, Kyoto: https://cf-vanguard.com/deckrecipe/events/wgp_deluxe_2026_s2_kyoto_collab02
  {
    id: 'rouga',
    line: 'rouga',
    name: 'Rouga Aragami',
    nation: 'buddyfight',
    pitch: 'Take up an axe, and wear your own knights as armor for blows that deal double damage.',
    style: 'Power',
    difficulty: 3,
    strength: 33,
    tips: [
      'Arm your vanguard first: Survival Chance finds Explosive Axe, Ricdeau Demon Slay in your deck. Against a grade 3 vanguard, each attack of your vanguard then gains 15,000 power, but nobody can boost it.',
      'Call the Armorknights that have an "A" in their names, and put them into the soul. From there, Armorknight Cerberus "A" gives your armed vanguard a critical of 2, and each Armorknight Ogre "A" 5,000 power.',
      'For one Counter-Blast, your vanguard calls Armorknight Kaari from the drop zone, which puts two more Armorknights into the soul. The first one each turn brings you a card, a gauge, and a second order.',
      'Save Drill Bunker for a turn with a persona ride. At the end of that turn, your armed vanguard stands up and attacks once more, for one Counter-Blast and two gauges.',
    ],
    cover: 'DZ-TB03/001',
    ride: ['DZ-TB03/087', 'DZ-TB03/085', 'DZ-TB03/082', 'DZ-TB03/001', 'D-PR/1241'],
    partner: 'DZ-TB03/002', // Armorknight Cerberus "A"
    main: {
      'DZ-TB03/001': 3, // Winning is Everything, Rouga Aragami
      'DZ-TB03/021': 3, // Armorknight Demon
      'DZ-TB03/002': 3, // Armorknight Cerberus "A"
      'DZ-TB03/022': 2, // Armorknight Cerberus
      'DZ-TB03/081': 1, // Armorknight Griffin "A"
      'DZ-TB03/084': 3, // Armorknight Kaari
      'DZ-TB03/048': 2, // Armorknight Gargoyle "A"
      'DZ-TB03/083': 2, // Armorknight Ogre "A"
      'DZ-TB03/047': 1, // Armorknight Eagle "A"
      'DZ-TB03/003': 4, // Survival Chance
      'DZ-TB03/088': 3, // Explosive Axe, Ricdeau Demon Slay
      'DZ-TB03/051': 2, // Drill Bunker!!
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-TB03/049': 3, // Armorknight Succubus
      'DZ-TB03/050': 1, // Battle Aura Circle
      'DZ-TB03/020': 1, // Disaster Palace
      'DZ-TB01/078': 4, // Ultimate Buddy!
      'DZ-TB03/089': 4, // Thunder Devastation
      'DZ-TB01/077': 3, // Damage Control
      'DZ-TB03/046': 2, // Barbed Wire
      'DZ-TB03/093': 1, // Invigorating Breath
      'DZ-TB01/098': 1, // Hundred Demons Destructive Power Raiga
    },
  },
  // 1st team at the Gaen Cup of WGP Deluxe 2026 Season 2, Shizuoka: https://cf-vanguard.com/deckrecipe/events/wgp_deluxe_2026_s2_shizuoka_gaen_1st
  {
    id: 'kiri',
    line: 'kiri',
    name: 'Kiri Hyoryu',
    nation: 'buddyfight',
    pitch: 'Play a mighty spell every turn, and a whole column stands up for a second attack.',
    style: 'Control',
    difficulty: 3,
    strength: 30,
    tips: [
      'Play an order with "Great Spell" in its name every turn. When your vanguard attacks, one Counter-Blast then stands up a rear-guard and the one in the same column, so let those two attack first.',
      'For one gauge, your vanguard finds a Great Spell in your deck or drop zone every turn, and two after a persona ride. Great Spell, Thunder of Zeus deals one damage if your opponent has four or less.',
      'Great Spell, Fimbulwinter loses one of its two cards at the beginning of each of your turns, or when you call Masked Swordsman, Kiri. Once both are gone, Great Spell, Ragnarok retires all opposing rear-guards.',
      'Your grade 2 vanguard, Hraesvelgr, and Sophia ask for a card from hand. Discard All-knowing Alwidol, which gives you a card and a gauge in return, or Joker, which you can call for one gauge.',
    ],
    cover: 'DZ-TB03/004',
    ride: ['DZ-TB03/107', 'DZ-TB03/104', 'DZ-TB03/102', 'DZ-TB03/004', 'D-PR/1241'],
    partner: 'DZ-TB03/018', // Mysterious Fortune Teller, Sophia
    main: {
      'DZ-TB03/004': 3, // Pursuit of Power, Kiri Hyoryu
      'DZ-TB03/054': 2, // Corpse Swallower, Hraesvelgr
      'DZ-TB03/026': 4, // Ice Blade, Joker
      'DZ-TB03/042': 4, // Masked Swordsman, Kiri
      'DZ-TB03/018': 3, // Mysterious Fortune Teller, Sophia
      'DZ-TB03/006': 4, // Valkyrie, All-knowing Alwidol
      'DZ-TB03/029': 3, // Gleipnir
      'DZ-TB03/110': 2, // Rune Staff
      'DZ-TB03/058': 1, // Great Spell, Thunder of Zeus
      'DZ-TB03/059': 1, // Great Spell, Ragnarok
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-TB03/007': 1, // Symbel Gard
      'DZ-TB03/108': 1, // Great Spell, Fimbulwinter
      'DZ-TB03/056': 2, // Stallion of the Divine King, Sleipnir
      'DZ-TB03/060': 1, // Holy Grail
      'D-SS08/023': 1, // Elementaria Sanctitude
      'DZ-TBP01/041': 1, // Our Band Life continues to resonate!
      'DZ-TB03/112': 4, // Berserk Gard
      'D-BT11/EX25': 3, // Hello, Happy World! Michelle
      'DZ-TB01/077': 4, // Damage Control
      'DZ-TB03/046': 4, // Barbed Wire
    },
  },
  // 4th team at the Trio Tournament of Bushiroad Card Game Festival 2026, Singapore: https://cf-vanguard.com/deckrecipe/events/cgfes2026_singapore_4th
  {
    id: 'sophia',
    line: 'sophia',
    name: 'Sophia Sakharov',
    nation: 'buddyfight',
    pitch: 'Let stars fall into the drop zone, and freeze the abilities of your opponent’s units.',
    style: 'Tactical',
    difficulty: 2,
    strength: 43,
    tips: [
      'On your turn, every Star in the drop zone gives your vanguard and the Stars in your front row 1,000 power. So discard a Star for your vanguard’s ability each turn, and draw a new card for it.',
      'Keep a Star on both front row circles beside your vanguard. On your turn, Great Fate, Frozen Stars then takes the abilities of your opponent’s units away, and after a persona ride even those of sentinels.',
      'When you call it, Mysterious Fortune Teller, Sophia puts Great Fate, Frozen Stars into the order zone for a card from hand. Discard All-knowing Alwidol, which gives you a card and a gauge in return.',
      'For one Soul-Blast, a Star can stand up again after its attack for one Counter-Blast, so attack with it first. For one gauge, call the grade 0 Astraeus from the drop zone to boost your vanguard.',
    ],
    cover: 'DZ-TB03/005',
    ride: ['DZ-TB03/107', 'DZ-TB03/103', 'DZ-TB03/101', 'DZ-TB03/005', 'D-PR/1241'],
    partner: 'DZ-TB03/055', // Stellar Deity, Astraeus
    main: {
      'DZ-TB03/005': 3, // Realizing Ambitions, Sophia Sakharov
      'DZ-TB03/055': 3, // Stellar Deity, Astraeus
      'DZ-TB03/018': 4, // Mysterious Fortune Teller, Sophia
      'DZ-TB03/006': 4, // Valkyrie, All-knowing Alwidol
      'DZ-TB03/027': 4, // Moon Celestial, Selene
      'DZ-TB03/028': 4, // Colossal Deity of Phantom Star, Astraeus
      'DZ-TB03/007': 4, // Symbel Gard
      'DZ-TB03/061': 3, // Great Fate, Frozen Stars
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-TB03/056': 3, // Stallion of the Divine King, Sleipnir
      'D-SS08/023': 1, // Elementaria Sanctitude
      'DZ-SS01/001': 1, // Spiritual King of Brightsky, Meridzanblia
      'DZ-TB03/111': 4, // Breathen Gard
      'DZ-TB03/112': 4, // Berserk Gard
      'DZ-TB01/077': 3, // Damage Control
      'DZ-TB03/115': 4, // Elixir of Aesculapius
    },
  },
  // Bushiroad's recipe, July 2026: https://cf-vanguard.com/deckrecipe/deckrecipe_staff/dz-tb03_deckrecipe_4
  {
    id: 'davide',
    line: 'davide',
    name: 'Davide Yamazaki',
    nation: 'buddyfight',
    pitch: 'Strike at rear-guards instead of the vanguard, and deal a damage with every hit.',
    style: 'Aggressive',
    difficulty: 2,
    strength: 61,
    tips: [
      'A unit with Spectral Strike deals one damage when it hits a rear-guard, unless your vanguard has a higher grade than your opponent’s. Attack rear-guards with these units, and the vanguard with the others.',
      'With your first ride, you bind any three cards from your deck, and from grade 3 on, you take one of them into your hand every turn. Choose another Davide Yamazaki among them for a persona ride.',
      'Call Death Dragon Knight, Davide before you attack, because your opponent then cannot intercept a Spectral Strike. Evil Death Scythe gives your vanguard 5,000 power and a Spectral Strike of its own.',
      'For one Counter-Blast, Deathgaze Dragon calls another Black Dragon from the drop zone, and for one more, it stands up again after its attack. So attack with it before your vanguard.',
    ],
    cover: 'DZ-TB03/008',
    ride: ['DZ-TB03/130', 'DZ-TB03/121', 'DZ-TB03/116', 'DZ-TB03/008', 'D-PR/1241'],
    partner: 'DZ-TB03/013', // Death Dragon, Deathgaze Dragon
    main: {
      'DZ-TB03/008': 3, // Despair unto Enemy, Davide Yamazaki
      'DZ-TB03/031': 4, // Death Wizard Dragon
      'DZ-TB03/039': 4, // Death Dragon Knight, Davide
      'DZ-TB03/013': 3, // Death Dragon, Deathgaze Dragon
      'DZ-TB03/017': 4, // Black Dragon Priest, Gremlin
      'DZ-TB03/128': 2, // Black Dragon, Cold Blade
      'DZ-TB03/123': 2, // Deathgaze Dragon "SD"
      'DZ-TB03/015': 4, // Abyss Symphony
      'DZ-TB03/073': 1, // Slow Pain Fall
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-TB03/070': 1, // Death Grip
      'DZ-TB03/072': 1, // Evil Death Scythe
      'DZ-TB03/071': 2, // Midnight Shadow
      'DZ-TB03/068': 2, // Black Knight, Goldred
      'DZ-TB03/020': 1, // Disaster Palace
      'DZ-TB01/078': 4, // Ultimate Buddy!
      'DZ-TB03/134': 4, // Dark Energy
      'DZ-TB01/077': 3, // Damage Control
      'DZ-TB03/137': 4, // Black Dragon Shield
    },
  },
  // 138th of 515 at BCS 26/27, Pasadena: https://decklog-en.bushiroad.com/view/40XYH
  {
    id: 'gremlin',
    line: 'gremlin',
    name: 'Gremlin',
    nation: 'buddyfight',
    pitch: 'Feed your whole drop zone to a black dragon, and let it attack twice from the back row.',
    style: 'Combo',
    difficulty: 3,
    strength: 24,
    tips: [
      'Fill the drop zone first. For one Counter-Blast, your vanguard discards the top five cards of your deck every turn, and one of them becomes a gauge. Black Dragon Priest, Gremlin adds one more card to both.',
      'With many Deep cards in the drop zone, call Death Tallica behind your vanguard for three gauges. It takes all of them beneath itself, and for one Soul-Blast, each of them gives it 1,000 power.',
      'Against a grade 3 vanguard, Death Tallica then makes a drive check when it attacks, and stands up again for one Counter-Blast. That only works while your vanguard stands, so attack with the dragon first.',
      'When your vanguard is attacked, return cards from beneath Death Tallica to the deck: every three of them give it 10,000 power. Keep three, because they save the dragon when it would leave its circle.',
    ],
    cover: 'DZ-TB03/009',
    ride: ['DZ-TB03/130', 'DZ-TB03/120', 'DZ-TB03/117', 'DZ-TB03/009', 'D-PR/1241'],
    partner: 'DZ-TB03/013', // Death Dragon, Deathgaze Dragon
    main: {
      'DZ-TB03/009': 3, // Ultimate Deck Profile, Gremlin
      'DZ-TB03/010': 3, // Black Dragon of Demise, Death Tallica
      'DZ-TB03/013': 3, // Death Dragon, Deathgaze Dragon
      'DZ-TB03/041': 3, // Purgatory Demonic Swordsman
      'DZ-TB03/064': 2, // Death Ruler, Vroukalakas
      'DZ-TB03/065': 2, // Bloody Moon Dragon
      'DZ-TB03/017': 4, // Black Dragon Priest, Gremlin
      'DZ-TB03/034': 3, // Death Ruler, Gallows
      'DZ-TB03/123': 1, // Deathgaze Dragon "SD"
      'DZ-TB03/015': 4, // Abyss Symphony
      'DZ-TB03/076': 1, // Brutal Disaster!
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-TB03/068': 3, // Black Knight, Goldred
      'DZ-TB03/071': 1, // Midnight Shadow
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'DZ-TB03/133': 3, // Guillotine Cutter
      'DZ-TB03/136': 4, // Devil Stigma
      'DZ-TB03/135': 4, // Death Astray
      'DZ-TB03/137': 4, // Black Dragon Shield
    },
  },
  // Bushiroad's recipe, July 2026: https://cf-vanguard.com/deckrecipe/deckrecipe_staff/dz-tb03_deckrecipe_6
  {
    id: 'shido',
    line: 'shido',
    name: 'Magoroku Shido',
    nation: 'buddyfight',
    pitch: 'Call the dead back to the field, and strike where nobody can step in your way.',
    style: 'Aggressive',
    difficulty: 2,
    strength: 53,
    tips: [
      'For one gauge, your vanguard gives the Deaths in your front row 5,000 power. Against a grade 3 vanguard, one of them also gains a critical if it attacks in the first battle of the turn.',
      'Let Gallows make that first attack. For one Counter-Blast, it stands up again, as long as your vanguard has not attacked yet. When it hits, you gain a gauge, and once per turn a card.',
      'For one gauge, Mastermind calls a smaller Death Ruler from the drop zone, and for one Soul-Blast, Gallows "SD" follows from there. In this way, a single card from your hand fills three circles.',
      'While a unit with Shadow Dive attacks, your opponent can neither intercept nor play blitz orders. With five Deaths in the drop zone, end your turn with Nightmare Despair: a rear-guard of theirs attacks them.',
    ],
    cover: 'DZ-TB03/011',
    ride: ['DZ-TB03/130', 'DZ-TB03/120', 'DZ-TB03/117', 'DZ-TB03/011', 'D-PR/1241'],
    partner: 'DZ-TB03/034', // Death Ruler, Gallows
    main: {
      'DZ-TB03/011': 3, // To Achieve Victory, Magoroku Shido
      'DZ-TB03/032': 4, // Death Ruler, Mastermind
      'DZ-TB03/064': 3, // Death Ruler, Vroukalakas
      'DZ-TB03/124': 4, // Death Ruler, Gallows "SD"
      'DZ-TB03/125': 4, // Death Ruler, Burial
      'DZ-TB03/034': 3, // Death Ruler, Gallows
      'DZ-TB03/015': 4, // Abyss Symphony
      'DZ-TB03/037': 2, // Nightmare Revive
      'DZ-TB03/075': 2, // Nightmare Despair
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-TB03/071': 2, // Midnight Shadow
      'DZ-TB03/068': 2, // Black Knight, Goldred
      'DZ-TB03/020': 1, // Disaster Palace
      'DZ-TB03/133': 4, // Guillotine Cutter
      'DZ-TB03/134': 4, // Dark Energy
      'DZ-TB01/077': 3, // Damage Control
      'DZ-TB03/137': 4, // Black Dragon Shield
    },
  },
  // 3rd at the Buddyfight Japan Championship 2026: https://cf-vanguard.com/deckrecipe/events/bf_vg_nihonichi2026_3rd
  {
    id: 'purgatory',
    line: 'purgatory',
    name: 'Purgatory Knight',
    nation: 'buddyfight',
    pitch: 'Retire your own knights, and let your dragon stand up again for every two that fall.',
    style: 'Many attacks',
    difficulty: 3,
    strength: 41,
    tips: [
      'Attack with your other knights first. At the end of a battle, Demios Sword Dragon can retire two of them to stand up again with 10,000 more power. With four of them, it attacks three times.',
      'Each knight that falls on your turn gives your vanguard 5,000 power. Eval Grebe Dragon also draws you a card, and for one gauge, Angry Hand Dragon retires a rear-guard of your opponent.',
      'Your first ride and Abyss Symphony put knights into the drop zone. For one Counter-Blast and one gauge, your vanguard takes two of them into your hand every turn.',
      'In your main phase, give up a knight to Eraser Hand Dragon, which makes your opponent discard a card, and one to Purgatory Demonic Swordsman for a gauge. Crossbow Dragon comes back for one Soul-Blast.',
    ],
    cover: 'DZ-TB03/012',
    ride: ['DZ-TB03/130', 'DZ-TB03/127', 'DZ-TB03/119', 'DZ-TB03/012', 'D-PR/1241'],
    partner: 'DZ-TB03/014', // Purgatory Knights Leader, Demios Sword Dragon
    main: {
      'DZ-TB03/012': 3, // Justice Enforcing Purgatory Knight, Tasuku Ryuenji
      'DZ-TB03/041': 4, // Purgatory Demonic Swordsman
      'DZ-TB03/014': 3, // Purgatory Knights Leader, Demios Sword Dragon
      'DZ-TB03/035': 4, // Purgatory Knights, Eval Grebe Dragon
      'DZ-TB03/067': 4, // Purgatory Knights, Eraser Hand Dragon
      'DZ-TB03/129': 3, // Purgatory Knights, Angry Hand Dragon
      'DZ-TB03/036': 4, // Purgatory Knights, Crossbow Dragon
      'DZ-TB03/015': 4, // Abyss Symphony
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-TB03/069': 3, // Purgatory Knights, Mad Halbert Dragon
      'DZ-TB03/071': 1, // Midnight Shadow
      'DZ-SS01/002': 1, // Spiritual King of Nightsky, Nyxlaszelia
      'DZ-BT12/EX51': 4, // Ave Mujica, Doloris
      'DZ-TB03/133': 1, // Guillotine Cutter
      'DZ-TB01/077': 4, // Damage Control
      'DZ-TB01/046': 2, // Buddy Charge
      'DZ-TB03/046': 4, // Barbed Wire
    },
  },
];

export default decks;
