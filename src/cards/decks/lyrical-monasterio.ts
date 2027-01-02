import type { StarterDeck } from './types.ts';

const decks: StarterDeck[] = [
  // 65th of 207 at BCS 26/27, Surakarta: https://decklog-en.bushiroad.com/view/5BLSD
  {
    id: 'kairi',
    line: 'kairi',
    name: 'Kairi',
    nation: 'lyrical-monasterio',
    pitch: 'Take tired units back into your hand, and send fresh ones out to attack again.',
    style: 'Combo',
    difficulty: 2,
    strength: 75,
    tips: [
      'Attack with your rear-guards first and with Kairi after them. Its attack returns two of them to your hand, and for one Counter-Blast you call them again, ready for another attack.',
      'Put Penelopp in front. When Kairi returns your other front row rear-guard, Penelopp’s column stands up again for one Soul-Blast.',
      'Discard Aimantine when you ride. For three Energy, it finds Prism Pearl & Twinkle Powder, which lets even your grade 2 Mermaids boost.',
      'At the end of your turn, let Kairi return Aimantine or Appeleile to your hand, so that you can use their abilities again next turn.',
    ],
    cover: 'DZ-BT08/016',
    ride: ['DZ-LBT01/088', 'DZ-LBT01/040', 'DZ-LBT01/028', 'DZ-BT08/016', 'DZ-TD01/005'],
    main: {
      'DZ-BT08/016': 3, // Astesice△Live, Kairi
      'D-LBT04/011': 4, // Soaring Bubble, Penelopp
      'DZ-BT14/020': 3, // Eyes of Miracle, Aimantine
      'DZ-LBT02/013': 3, // Loving Pink, Francette
      'DZ-BT08/018': 2, // Resonance of Reflection, Appeleile
      'DZ-BT01/048': 2, // Carefree After Class, Huolette
      'DZ-SS08/006': 1, // Amantes Amentes, Octavia
      'DZ-BT07/017': 1, // Seven Hues Bridge, Lucciel
      'D-LBT02/021': 4, // Beware of Overeating! Eileen
      'DZ-BT14/069': 2, // Tender Push, Appuil
      'D-LBT03/014': 2, // Cooling Heart, Yuika
      'D-LBT04/015': 1, // Rainbow Jeweled Beast, Olpirais
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT07/150': 1, // Prism Pearl & Twinkle Powder
      'DZ-LBT01/064': 3, // Mermaid Idol, Elly
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'D-SS05/062': 4, // Fluffy Lady, Godelieve
      'D-LBT02/043': 4, // Precious Tune, Edwige
      'D-LBT02/045': 2, // Snowskip, Palvi
      'D-LBT02/044': 1, // Transparent Snowy Night, Beretoi
      'D-LBT01/114': 4, // Languid Relaxation, Marguerite
    },
  },
  // 29th of 294 at Summer Festival 2026, Jakarta: https://decklog-en.bushiroad.com/view/29GHR
  {
    id: 'krysrain',
    line: 'krysrain',
    name: 'Krysrain',
    nation: 'lyrical-monasterio',
    pitch: 'Gather units with many different names, and lend one of them your full power.',
    style: 'Balanced',
    difficulty: 2,
    strength: 59,
    tips: [
      'Call four rear-guards with different names. Then one Counter-Blast pays for all four of Krysrain’s effects instead of one.',
      'Give the 15,000 power to Francette, because Krysrain then gains 10,000 as well. Attack with Francette first. When Krysrain attacks, put Rochelle into the soul for three Energy, and Francette stands up again.',
      'Discard High Five when you ride: with Krysrain you play it for free from the drop zone. After an order, Armelle can call a grade 1 unit from there for three Energy.',
      'The Divine Skill works once per match, so save it for the turn you want to win. After attacking a grade 3 vanguard, Krysrain calls a unit for one Soul-Blast, and it gets the same power and critical.',
    ],
    cover: 'DZ-BT11/016',
    ride: ['DZ-BT07/149', 'DZ-LBT01/040', 'DZ-LBT01/028', 'DZ-BT11/016', 'DZ-TD01/005'],
    main: {
      'DZ-BT11/016': 3, // Fated One of Ever-changing, Krysrain Cadenza
      'DZ-LBT02/013': 4, // Loving Pink, Francette
      'DZ-BT11/017': 3, // Emphatic Rhyme, Armelle
      'DZ-BT01/018': 3, // Dazzle Bubble Paradise, Precia
      'DZ-BT05/041': 2, // Morning Practice in the Calm Sea, Tolmana
      'DZ-BT04/018': 4, // Moderate Mint, Rochelle
      'D-LBT03/014': 3, // Cooling Heart, Yuika
      'DZ-BT10/042': 1, // Snowflake of the Deep Sea, Ephemere
      'D-LBT04/015': 1, // Rainbow Jeweled Beast, Olpirais
      'D-LBT01/054': 1, // Blue-haired Prodigy, Receus
      'DZ-SS15/Re38': 4, // High Five!
      'DZ-BT06/020': 1, // Fire Regalis
      'D-LBT04/WO01': 4, // Dreamy Cafe, Reptlass
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'D-LBT02/043': 1, // Precious Tune, Edwige
      'D-BT11/EX05': 1, // Poppin'Party, Arisa Ichigaya
      'D-BT11/EX14': 1, // Pastel*Palettes, Maya Yamato
      'D-BT11/EX15': 1, // Pastel*Palettes, Eve Wakamiya
      'D-BT11/EX19': 1, // Roselia, Ako Udagawa
      'D-BT11/EX27': 1, // Morfonica, Toko Kirigaya
      'D-BT11/EX33': 1, // RAISE A SUILEN, MASKING
      'D-BT11/EX35': 1, // RAISE A SUILEN, CHU²
      'D-LBT02/045': 3, // Snowskip, Palvi
      'D-LBT03/029': 1, // Two Of Us, Rhyme
      'D-LBT02/078': 1, // Hushed Diva, Hortense
      'D-LBT01/112': 1, // Peaceful Garden, Anika
      'D-LBT01/114': 1, // Languid Relaxation, Marguerite
    },
  },
  // 91st of 328 at Summer Festival 2026, Rosemont: https://decklog-en.bushiroad.com/view/17GAB
  {
    id: 'siana',
    line: 'siana',
    name: 'Siana',
    nation: 'lyrical-monasterio',
    pitch: 'Empty your opponent’s front row, then strike their vanguard for extra damage.',
    style: 'Control',
    difficulty: 2,
    strength: 55,
    tips: [
      'Empty your opponent’s front row with Theretheas, Aster, Reirin, and Junno. Siana then has one more critical and drive check, unless three or more units guard.',
      'Attack with your rear-guards first. When Siana attacks and your opponent’s front row is empty, Aster stands up again for one Counter-Blast. After a persona ride, put Reirin into the soul before that to stand another unit.',
      'Call Whiero instead of riding from hand. It goes into the soul, rides Gorgon Gift from your deck, and activates persona ride.',
      'Avoid guarding when a rear-guard attacks Siana. Put a trigger unit into the soul or play Stille Nacht instead, and your opponent must discard a card or lose the attacker.',
    ],
    cover: 'D-LBT04/002',
    ride: ['D-LBT04/081', 'D-LBT04/077', 'D-LBT04/059', 'D-LBT04/002', 'DZ-TD01/005'],
    main: {
      'DZ-LBT02/003': 4, // Gorgon Gift, Siana
      'D-LBT04/010': 4, // Jack o' Parade, Theretheas
      'DZ-LBT01/027': 2, // ☆Dazzling Pair of Stars in Hand☆, Aster
      'D-LBT04/029': 2, // Raffish Runner, Junno
      'DZ-LBT02/015': 4, // Breath Melting to White, Reirin
      'DZ-LBT02/041': 4, // Build a Snowman, Whiero
      'D-LBT03/014': 3, // Cooling Heart, Yuika
      'DZ-SS08/Re36': 2, // Secret Maiden Poem, Levranc
      'DZ-LBT02/019': 4, // Stille Nacht
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-LBT01/051': 2, // Unwelcoming in Private, Desiel
      'D-LBT04/WO01': 1, // Dreamy Cafe, Reptlass
      'D-LBT01/050': 1, // Musical Committee, Nicolene
      'D-LBT01/027': 1, // Blessing Diva, Grizael
      'D-LBT02/043': 4, // Precious Tune, Edwige
      'DZ-LBT02/TGR02': 1, // Figurine Adorn, Louskache
      'DZ-LBT02/TGR03': 1, // Wrapping Service, Errage
      'D-LBT01/104': 1, // Glutton, Nora
      'D-SS05/062': 1, // Fluffy Lady, Godelieve
      'D-LBT02/044': 3, // Transparent Snowy Night, Beretoi
      'D-LBT03/028': 2, // Two Of Us, Flow
      'D-LBT03/029': 2, // Two Of Us, Rhyme
    },
  },
  // 14th of 183 at Summer Festival 2026, Ho Chi Minh City: https://decklog-en.bushiroad.com/view/51LCV
  {
    id: 'levrsoeurs',
    line: 'levrsoeurs',
    name: 'LèVre♡SœurS',
    nation: 'lyrical-monasterio',
    pitch: 'Lift three sisters to the power of your vanguard, and attack with all of them.',
    style: 'Many attacks',
    difficulty: 2,
    strength: 38,
    tips: [
      'After your rides, Cocris, Haudia, and Calmina lie in the soul. Against a grade 3 vanguard, Charmout calls all three every turn for one Counter-Blast.',
      'Attack with Charmout first and without a boost. Three sisters with different names then have its power for the rest of the turn.',
      'With its own ability, Receus, and Ramona, Charmout has 33,000 power. Against a grade 3 vanguard, the sister behind it then attacks with a drive check for two Soul-Blasts.',
      'Let Myurla boost your last attack. If a sister has made a drive check, that column can go into the soul, and one Counter-Blast returns an earlier Charmout from there to your hand.',
    ],
    cover: 'DZ-LBT02/001',
    ride: ['D-LBT04/085', 'D-LBT04/079', 'D-LBT04/067', 'DZ-LBT02/001', 'DZ-TD01/005'],
    main: {
      'DZ-LBT02/001': 3, // Cadeau ♡e Amour, Charmout
      'D-LBT04/038': 4, // Dream Splurging, Ramona
      'DZ-LBT02/011': 4, // Hop Lop Heart, Rocclark
      'DZ-LBT02/031': 4, // Holy Ornament, Voorbera
      'DZ-SS08/031': 4, // Watch Your Step! Myurla
      'D-LBT04/013': 4, // Vivid Night Festival, Orialis
      'D-LBT01/054': 4, // Blue-haired Prodigy, Receus
      'D-LBT04/079': 2, // LèVre♡SœurS, Haudia
      'DZ-SS09/020': 1, // Union the Sky
      'D-LBT03/048': 3, // Nocturne of Flickering Lambency, Judith
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'D-LBT01/105': 3, // Grinning Dragon Scale, Ilse
      'D-SS05/062': 2, // Fluffy Lady, Godelieve
      'D-LBT02/045': 3, // Snowskip, Palvi
      'D-LBT02/044': 3, // Transparent Snowy Night, Beretoi
      'D-LBT02/079': 3, // Sigh of Relief, Fabiola
      'DZ-LBT02/TGR10': 1, // For the Pure White Audience, Actica
    },
  },
  // 122nd of 294 at Summer Festival 2026, Jakarta: https://decklog-en.bushiroad.com/view/25QPD
  {
    id: 'overdrive',
    line: 'overdrive',
    name: 'PolyPhonicOverDrive',
    nation: 'lyrical-monasterio',
    pitch: 'Set up Sound Systems, and let another dancer join the attack for each of them.',
    style: 'Swarm',
    difficulty: 1,
    strength: 65,
    tips: [
      'Every turn, Artisaria puts a Sound System into the order zone for two Energy. For one Counter-Blast, its attack then calls a token for each one there, and the tokens attack as well.',
      'Attack with your rear-guards first, so that tokens can replace them. Eerlis then calls one more token to the back row, and Lufur draws a card for one Counter-Blast.',
      'Your first two rides each find a Sound System. As soon as both lie in the order zone, Artisaria has one more critical on each of your turns.',
      'Keep tokens for your opponent’s turn: Luminoel retires up to two of them when it guards, for 10,000 more shield each.',
    ],
    cover: 'DZ-BT07/016',
    ride: ['DZ-BT07/149', 'DZ-BT07/147', 'DZ-BT07/145', 'DZ-BT07/016', 'DZ-TD01/005'],
    main: {
      'DZ-BT07/016': 3, // PolyPhonicOverDrive, Artisaria
      'DZ-BT10/040': 4, // SpreadingChorus, Eerlis
      'DZ-BT08/017': 4, // AngelicEcho, Luminoel
      'DZ-BT07/018': 3, // DevilishFlanger, Lufur
      'DZ-BT07/017': 2, // Seven Hues Bridge, Lucciel
      'DZ-BT11/018': 4, // StylishLooper, Kressel
      'DZ-BT10/041': 3, // Breathtaking Production, Nabity
      'DZ-BT07/095': 3, // Shout in Shadow
      'DZ-BT07/096': 3, // MegaЯoManiA
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-LBT01/064': 3, // Mermaid Idol, Elly
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-LBT01/023': 1, // Greatest Star, Esteranza
      'D-LBT01/104': 4, // Glutton, Nora
      'D-LBT01/105': 4, // Grinning Dragon Scale, Ilse
      'D-LBT02/044': 3, // Transparent Snowy Night, Beretoi
      'D-LBT01/112': 4, // Peaceful Garden, Anika
    },
  },
  // 277th of 451 at Summer Festival 2026, Manila: https://decklog-en.bushiroad.com/view/711WB
  {
    id: 'flammeglam',
    line: 'flammeglam',
    name: 'FL∀MMe-Glam',
    nation: 'lyrical-monasterio',
    pitch: 'Gather three members of the band, and let another star take over after your attack.',
    style: 'Combo',
    difficulty: 2,
    strength: 31,
    tips: [
      'Besides Rougia you need two FL∀MMe-Glam units with different names. After its attack, Bleucrea then rides over it for one Counter-Blast, and attacks as well.',
      'Keep Bleucrea in the soul, because the deck has only one. Never pay a Soul-Blast with it, and do not let Rougia call it from there.',
      'Against a grade 3 vanguard, let Rimril boost Rougia. After the battle, ride Bleucrea first, and then discard a card and retire Rimril, so that Bleucrea makes two drive checks.',
      'Attack with Jauna and Verte only when Bleucrea is your vanguard, because their abilities need it. Nebroelly in the drop zone takes one of them back to hand.',
    ],
    cover: 'DZ-BT02/016',
    ride: ['DZ-BT02/121', 'DZ-BT02/119', 'DZ-BT02/116', 'DZ-BT02/016', 'DZ-TD01/005'],
    main: {
      'DZ-BT02/016': 3, // FL∀MMe-Glam, Rougia
      'DZ-BT05/017': 4, // FL∀MMe-Glam sup.Gt. Grenadine
      'DZ-BT02/063': 2, // Overcoming Countless Defeats, Amducia
      'DZ-BT02/116': 2, // FL∀MMe-Glam, Verte
      'DZ-BT08/042': 4, // FL∀MMe-Glam sup.Dr. Rimril
      'DZ-BT05/043': 4, // Groaning Bass, Nebroelly
      'DZ-BT02/042': 3, // Dive to Blue, Lycaris
      'DZ-BT02/119': 3, // FL∀MMe-Glam, Jauna
      'DZ-BT14/044': 2, // Shred Player, Timonie
      'DZ-BT04/042': 1, // Leave the Makeup to Me, Eshma
      'D-LBT01/117': 2, // Vibrant Symphony
      'DZ-BT01/074': 3, // Best Served Hot, Warmia
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-LBT01/027': 1, // Blessing Diva, Grizael
      'D-SS05/062': 4, // Fluffy Lady, Godelieve
      'DZ-TD06/014': 4, // Cheerful Sunshine, Wallis
      'D-LBT02/045': 1, // Snowskip, Palvi
      'D-LBT02/044': 2, // Transparent Snowy Night, Beretoi
      'DZ-TD06/017': 4, // Talkative Hour, Tanmuz
    },
  },
  // 185th of 294 at Summer Festival 2026, Jakarta: https://decklog-en.bushiroad.com/view/474NZ
  {
    id: 'luticia',
    line: 'luticia',
    name: 'Luticia',
    nation: 'lyrical-monasterio',
    pitch: 'Pile up curses in your soul, until your vanguard can attack twice every turn.',
    style: 'Combo',
    difficulty: 2,
    strength: 36,
    tips: [
      'With four Cursed Play cards in your soul, Luticia can attack twice for one Counter-Blast and a card from hand. With six, Rive Etoile makes two drive checks each time.',
      'Play a Cursed Play card in your own turn, and Anathema Slap Twinkle in your opponent’s. They go into the soul, and Naustria can add one more.',
      'Ride Rive Etoile whenever you can, because it finds a Cursed Play card. For the next persona ride, Wishing Your Happiness takes a grade 3 Luticia from the soul.',
      'Discard Reshelto when Luticia stands up: it draws a card for three Energy. A Cursed Play card on your next turn calls it back for one Counter-Blast.',
    ],
    cover: 'D-LBT03/002',
    ride: ['D-LBT03/095', 'D-LBT03/078', 'D-LBT03/068', 'D-LBT03/002', 'DZ-TD01/005'],
    main: {
      'DZ-LBT01/010': 4, // Rive Etoile, Luticia
      'D-LBT03/010': 4, // Overflow Happiness, Naustria
      'DZ-LBT01/015': 2, // Cherish Starlight, Reshelto
      'DZ-BT01/018': 2, // Dazzle Bubble Paradise, Precia
      'DZ-SS08/006': 1, // Amantes Amentes, Octavia
      'D-LBT03/014': 3, // Cooling Heart, Yuika
      'D-LBT03/027': 2, // Clear Shimmer, Aura
      'DZ-BT02/041': 2, // Want to Behold That Profile, Orpha
      'D-PR/397': 4, // Wishing Your Happiness
      'D-LBT03/031': 4, // Anathema Slap Twinkle
      'D-LBT03/051': 2, // Cursed Sugar Sparkle
      'DZ-BT01/074': 3, // Best Served Hot, Warmia
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'D-LBT04/086': 3, // Shocking Candy, Ouris
      'D-LBT01/105': 3, // Grinning Dragon Scale, Ilse
      'DZ-TD06/014': 2, // Cheerful Sunshine, Wallis
      'D-LBT02/044': 3, // Transparent Snowy Night, Beretoi
      'DZ-TD06/017': 2, // Talkative Hour, Tanmuz
      'D-LBT04/089': 1, // Love thy Cat, Lysanne
      'D-SS05/065': 1, // Diva of Ataraxia, Georgina
    },
  },
  // 102nd of 379 at Summer Festival 2026, Duluth: https://decklog-en.bushiroad.com/view/4UDL9
  {
    id: 'supremacy',
    line: 'supremacy',
    name: 'Destined Lisciafael',
    nation: 'lyrical-monasterio',
    pitch: 'Send your opening act into the soul, and take the stage for a second attack.',
    style: 'Power',
    difficulty: 2,
    strength: 38,
    tips: [
      'Attack with your rear-guards first, and with Lisciafael without a boost. For three Energy, it puts two or more of them into the soul, for 5,000 power each and one more drive check.',
      'Put Balatial into the soul, because it then draws a card. Keep Albellina: alone in front, it stands up again for one Counter-Blast when Lisciafael attacks.',
      'Use the Divine Skill as soon as six cards lie in the soul. For one Counter-Blast, Lisciafael attacks a grade 3 vanguard again, and keeps one more critical for the rest of the match.',
      'When you ride the second Wilista, put a card from hand into the soul to find Crossing Illumirays. Play it on that turn, while Wilista is your vanguard, to draw two cards.',
    ],
    cover: 'DZ-BT04/016',
    ride: ['D-LBT01/099', 'D-LBT01/085', 'D-LBT01/039', 'DZ-BT04/016', 'DZ-TD01/005'],
    main: {
      'DZ-BT04/016': 3, // Destined One of Supremacy, Lisciafael
      'DZ-BT04/017': 4, // Brilliance Restage, Albellina
      'D-LBT04/012': 3, // One Night Witch, Strega
      'DZ-SS08/006': 1, // Amantes Amentes, Octavia
      'DZ-SS05/021': 1, // Shop Regular Girl, Suina
      'DZ-BT13/054': 3, // Feline Whim, Vuja
      'D-LBT03/014': 3, // Cooling Heart, Yuika
      'DZ-BT04/041': 3, // Sway with Swings, Balatial
      'DZ-BT05/018': 2, // Clover Hearts, Nellinea
      'DZ-SS15/Re38': 4, // High Five!
      'DZ-BT06/020': 1, // Fire Regalis
      'D-SS05/032': 1, // Crossing Illumirays
      'DZ-LBT02/019': 1, // Stille Nacht
      'DZ-LBT02/064': 3, // Book Selection, Livarel
      'DZ-SS01/004': 1, // Elementaria Sanctitude
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'D-BT11/EX03': 1, // Poppin'Party, Rimi Ushigome
      'D-BT11/EX10': 1, // Afterglow, Tsugumi Hazawa
      'D-BT11/EX25': 1, // Hello, Happy World! Michelle
      'D-BT11/EX29': 1, // Morfonica, Tsukushi Futaba
      'D-BT11/EX31': 1, // RAISE A SUILEN, LAYER
      'D-BT11/EX33': 1, // RAISE A SUILEN, MASKING
      'D-BT11/EX34': 1, // RAISE A SUILEN, PAREO
      'D-BT11/EX35': 1, // RAISE A SUILEN, CHU²
      'D-LBT02/045': 3, // Snowskip, Palvi
      'DZ-LBT02/TGR10': 2, // For the Pure White Audience, Actica
      'D-LBT03/029': 2, // Two Of Us, Rhyme
    },
  },
  // 25th of 59 at Summer Festival 2026, Caguas: https://decklog-en.bushiroad.com/view/52DPH
  {
    id: 'herminia',
    line: 'herminia',
    name: 'Herminia',
    nation: 'lyrical-monasterio',
    pitch: 'Empty your soul, and stand your front row up again for a second round of attacks.',
    style: 'Aggressive',
    difficulty: 3,
    strength: 35,
    tips: [
      'All Powerful abilities need an empty soul, and each ride puts a card there. Clear it every turn with Stolas, Custodia, Rarako, or Relie.',
      'Enduring Beauty’s attack stands your Powerful rear-guards in front. Discard Coming Beauty for it, which Rinna finds, or pay one Counter-Blast after a persona ride.',
      'Spend your Counter-Blasts freely. With three damage face down, the abilities of your Powerful units in front cost one Counter-Blast less in your battle phase.',
      'Attack with Rarako and Relie before Herminia. The power they gain lasts all turn, so they are stronger when they attack again.',
    ],
    cover: 'D-LBT04/001',
    ride: ['D-LBT02/070', 'D-LBT02/064', 'D-LBT02/033', 'D-LBT04/001', 'DZ-TD01/005'],
    main: {
      'D-LBT04/001': 3, // Enduring Beauty, Herminia
      'D-LBT02/002': 2, // Coming Beauty, Herminia
      'DZ-LBT01/033': 4, // Wish Upon the Water Surface, Rarako
      'DZ-SS01/FFR12': 4, // Best Moment, Stolas
      'D-LBT04/025': 4, // Rose of Exaltation, Custodia
      'D-LBT03/009': 4, // Immense Aptitude, Relie
      'D-LBT03/023': 4, // Inconspicuous Ambuscade, Museta
      'DZ-SS15/Re37': 4, // Nevermore, Rinna
      'D-BT08/033': 1, // Gratias Gradale
      'DZ-LBT02/064': 1, // Book Selection, Livarel
      'DZ-BT01/074': 1, // Best Served Hot, Warmia
      'D-LBT04/056': 1, // Sturdy Sweets, Sameel
      'DZ-SS01/004': 1, // Elementaria Sanctitude
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'DZ-LBT02/TGR01': 2, // Cold Shutout, Gretiel
      'DZ-LBT02/TGR02': 2, // Figurine Adorn, Louskache
      'DZ-LBT02/TGR03': 2, // Wrapping Service, Errage
      'D-LBT02/043': 2, // Precious Tune, Edwige
      'DZ-BT07/054': 3, // Spiny∧Spiky, Heathe
      'DZ-LBT02/TGR09': 2, // Hot Cooking, Milwhiz
      'D-LBT03/029': 2, // Two Of Us, Rhyme
    },
  },
  // Bushiroad's recipe, November 2026: https://cf-vanguard.com/deckrecipe/deckrecipe_staff/dz-bt17_deckrecipe_7
  {
    id: 'myun',
    line: 'myun',
    name: 'Myun',
    nation: 'lyrical-monasterio',
    pitch: 'Charm your opponent’s rear-guards into attacking their own vanguard.',
    style: 'Tricky',
    difficulty: 3,
    strength: 45,
    tips: [
      'Every turn, three Energy make an opposing rear-guard attack its own vanguard and then leave the field. Call Quilty first, because it gains 5,000 power from that attack.',
      'Attack with a normal unit before Myun. For a card from hand, Myun’s attack stands it up, but it goes to the bottom of the deck at the end of the turn. Discard a Myun card for that: you draw a card, and Myun becomes stronger.',
      'Discard Cadyla and Caeblish for your first rides. Cadyla looks for a Myun card at once, and both can be called from the drop zone when you ride the grade 3 Myun.',
      'If your opponent has no rear-guard for Myun to use, Caeblish brings one back from their drop zone for one Counter-Blast.',
    ],
    cover: 'DZ-BT17/019',
    ride: ['DZ-BT17/125', 'DZ-BT17/124', 'DZ-BT17/120', 'DZ-BT17/019', 'DZ-TD01/005'],
    main: {
      'DZ-BT17/019': 3, // Secret Great Sin Heroine, Myun
      'DZ-BT17/018': 4, // Dyeing Hearts With Love, Caeblish
      'DZ-BT17/042': 4, // To Be Together Forever, Quilty
      'DZ-LBT02/013': 4, // Loving Pink, Francette
      'DZ-BT17/120': 3, // Invitation Into the Alleyway, Myun
      'D-LBT03/014': 4, // Cooling Heart, Yuika
      'DZ-BT17/124': 3, // This Angle Serves, Myun
      'DZ-BT17/044': 3, // Nothing But Sweetness, Cadyla
      'D-LBT01/054': 1, // Blue-haired Prodigy, Receus
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-BT13/102': 3, // Perfect Shade, Schirmun
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'D-SS05/062': 4, // Fluffy Lady, Godelieve
      'DZ-TD06/014': 4, // Cheerful Sunshine, Wallis
      'D-LBT02/045': 3, // Snowskip, Palvi
      'DZ-TD06/017': 4, // Talkative Hour, Tanmuz
    },
  },
  // 6th of 126 at Summer Festival 2026, Vancouver: https://decklog-en.bushiroad.com/view/64NZ3
  {
    id: 'lettiamates',
    line: 'lettiamates',
    name: 'LettiaMateS',
    nation: 'lyrical-monasterio',
    pitch: 'Let two units attack from the back row, on every one of your turns.',
    style: 'Many attacks',
    difficulty: 2,
    strength: 47,
    tips: [
      'Fill the back row with attackers. For one Soul-Blast, Magnolia lets two of them attack from there, and for one Counter-Blast they gain 10,000 power against a grade 3 vanguard.',
      'Discard Uncizera and Tarnu early. Whenever you ride a Magnolia, one of each can come back from the drop zone, unless you already have it on the field.',
      'Play MateS With U before Crimson Moonlight. For one Soul-Blast, it allows a second order in that turn, and can take Crimson Moonlight back from the drop zone first.',
      'At the end of your turn, bind up to two Crimson Moonlight from the drop zone. Each returns a rear-guard to hand, and gives LettiaMateS units 5,000 more shield until your next turn.',
    ],
    cover: 'DZ-BT13/017',
    ride: ['DZ-BT13/150', 'DZ-BT13/149', 'DZ-BT13/145', 'DZ-BT13/017', 'DZ-TD01/005'],
    main: {
      'DZ-BT13/017': 3, // LettiaMateS, Magnolia "Fantôme"
      'DZ-BT13/020': 4, // LettiaMateS, Dyruashe
      'DZ-BT13/053': 4, // LettiaMateS, Alpin
      'DZ-BT13/099': 3, // LettiaMateS, Simiess
      'DZ-BT14/045': 4, // LettiaMateS, Uncizera
      'DZ-BT13/101': 3, // LettiaMateS, Tarnu
      'DZ-BT13/055': 4, // Crimson Moonlight
      'DZ-BT13/103': 4, // MateS With U!!
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-LBT04/WO01': 3, // Dreamy Cafe, Reptlass
      'DZ-SS01/004': 1, // Elementaria Sanctitude
      'D-LBT01/026': 1, // Fantastic Fur-nale, Catrina
      'D-LBT04/086': 1, // Shocking Candy, Ouris
      'DZ-TD06/014': 1, // Cheerful Sunshine, Wallis
      'D-SS05/062': 1, // Fluffy Lady, Godelieve
      'D-LBT01/105': 1, // Grinning Dragon Scale, Ilse
      'D-LBT02/073': 1, // Surreal Voice, Gilberta
      'D-LBT01/103': 1, // Original Style, Elshuka
      'D-LTD01/011': 1, // Astesice, Misa
      'D-PR/413': 1, // New Horizons, Yumenokessho POPY
      'D-LBT02/045': 3, // Snowskip, Palvi
      'D-LBT01/112': 1, // Peaceful Garden, Anika
      'D-LBT01/113': 1, // Soft Light, Pruel
      'D-LTD01/014': 1, // Astesice, Kanami
      'D-PR/414': 1, // New Horizons, Yumenokessho ROSE
    },
  },
  // 18th of 354 at BCS 26/27, Philadelphia: https://decklog-en.bushiroad.com/view/2GMCD
  {
    id: 'xceedance',
    line: 'xceedance',
    name: 'X-CeeDaNCe',
    nation: 'lyrical-monasterio',
    pitch: 'Bind more and more cards, and gain a drive check, a critical, and one more attacker.',
    style: 'Combo',
    difficulty: 2,
    strength: 68,
    tips: [
      'Bind another Crimson Moonlight every turn. Each one in the bind zone gives Impauldio one more effect: a drive check, a critical, or an attacker in the back row.',
      'Discard Valsheblan when you ride: for one Soul-Blast, it finds Crimson Moonlight. Play that order early, because Impauldio can still bind it from the drop zone.',
      'Put the first X-ceed NET marker in the middle of the back row for Vindschtar. Attack with it before Impauldio: for a card from hand, it makes your vanguard stronger, and it is bound after the battle.',
      'Every two AutoMOD gauges give the units on your markers 5,000 power. Impauldio adds one each turn for one Counter-Blast, and each damage in your opponent’s turn adds one for free.',
    ],
    cover: 'DZ-BT14/019',
    ride: ['DZ-BT14/125', 'DZ-BT14/122', 'DZ-BT14/119', 'DZ-BT14/019', 'DZ-TD01/005'],
    main: {
      'DZ-BT14/019': 3, // X-CeeDaNCe, Impauldio "Fantôme"
      'DZ-BT16/017': 4, // X-CeeDaNCe, Vindschtar
      'D-SS05/015': 1, // Moon-nestling Fantasia, Adelheid
      'DZ-BT14/042': 4, // X-CeeDaNCe, Rapi Grossa
      'DZ-BT13/019': 4, // Frostbitten Wish, Valsheblan
      'DZ-BT14/021': 2, // X-CeeDaNCe, Precee Forwatt
      'DZ-BT16/044': 4, // Une Chatte Nonchalante, Kolmiss
      'DZ-BT08/041': 2, // Audacious Princess, Cacomie
      'DZ-BT14/067': 1, // X-CeeDaNCe, Neui Erras
      'DZ-BT13/055': 4, // Crimson Moonlight
      'DZ-SS06/019': 1, // Sound of Wave
      'DZ-BT01/074': 3, // Best Served Hot, Warmia
      'D-SS08/023': 1, // Elementaria Sanctitude
      'DZ-SS01/002': 1, // Spiritual King of Nightsky, Nyxlaszelia
      'D-LBT04/086': 4, // Shocking Candy, Ouris
      'D-BT11/EX32': 4, // RAISE A SUILEN, LOCK
      'D-LBT02/045': 3, // Snowskip, Palvi
      'D-LBT03/029': 2, // Two Of Us, Rhyme
      'DZ-BT01/146': 2, // Wood Elemental, Leafy
    },
  },
  // 155th of 354 at BCS 26/27, Philadelphia: https://decklog-en.bushiroad.com/view/5HM7K
  {
    id: 'fenelle',
    line: 'fenelle',
    name: 'Fenelle',
    nation: 'lyrical-monasterio',
    pitch: 'Play the same order three times in a turn, with another effect each time.',
    style: 'Combo',
    difficulty: 2,
    strength: 65,
    tips: [
      'Once Fenelle is grade 3, play three Trick & Treat every turn. Only then does its attack give a critical to itself and a rear-guard, for one Counter-Blast.',
      'Let Crispina search your deck for Trick & Treat, not your drop zone: every copy there gives your front row 2,000 power when Fenelle attacks.',
      'Discard Snow & Sorrow and Strega when you ride. The order can be played from the drop zone as one of your three, and can call Strega from there.',
      'Attack with Fenelle before your rear-guards, which gain power from it. After a persona ride, let one of them attack earlier: with three orders played, Fenelle stands it up again.',
    ],
    cover: 'D-LBT04/005',
    ride: ['D-LBT04/083', 'D-LBT04/080', 'D-LBT04/060', 'D-LBT04/005', 'DZ-TD01/005'],
    main: {
      'DZ-LBT02/005': 4, // Sa!nt×N!ght×Tr!ck, Fenelle
      'D-LBT04/012': 4, // One Night Witch, Strega
      'DZ-LBT02/007': 2, // Go To the Light! Replei
      'D-LBT04/016': 3, // Prank Explorer, Crispina
      'DZ-LBT02/016': 2, // Joyance Delivery, Eldeel
      'D-LBT04/091': 12, // Trick & Treat!
      'DZ-LBT02/065': 2, // Snow & Sorrow
      'DZ-BT06/020': 1, // Fire Regalis
      'D-LBT01/051': 4, // Unwelcoming in Private, Desiel
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'D-LBT04/086': 3, // Shocking Candy, Ouris
      'D-LBT01/105': 3, // Grinning Dragon Scale, Ilse
      'DZ-LBT02/TGR03': 1, // Wrapping Service, Errage
      'D-LBT02/045': 4, // Snowskip, Palvi
      'D-LBT04/089': 4, // Love thy Cat, Lysanne
    },
  },
  // Bushiroad's recipe, October 2026: https://cf-vanguard.com/deckrecipe/deckrecipe_staff/dz-bt16_deckrecipe_8
  {
    id: 'unica',
    line: 'unica',
    name: 'Saint Almajestar',
    nation: 'lyrical-monasterio',
    pitch: 'Collect critical triggers as stars, and turn them over for one great turn.',
    style: 'Combo',
    difficulty: 3,
    strength: 46,
    tips: [
      'Keep critical triggers in hand. Almajest Celestage puts one into the order zone every turn, and you draw two cards or search for Crimson Moonlight.',
      'Each turn, turn critical triggers face down for Unica: one gives a critical, three strengthen your front row, and five weaken those your opponent guards with.',
      'After that, bind a Crimson Moonlight to turn three triggers face up again. Phonograph is then stronger, and Cuculhu guards with 10,000 more shield.',
      'Attack with Phonograph before Unica. After Unica’s battle it stands up again for one Counter-Blast, if your opponent’s vanguard is grade 3.',
    ],
    cover: 'DZ-BT16/018',
    ride: ['DZ-BT16/125', 'DZ-BT16/121', 'DZ-BT16/118', 'DZ-BT16/018', 'DZ-TD01/005'],
    main: {
      'DZ-BT16/018': 3, // Saint Almajestar, Astroea=Unica "Fantôme"
      'DZ-BT16/043': 4, // Starlit Opera, Phonograph
      'D-LBT04/012': 4, // One Night Witch, Strega
      'DZ-LBT02/013': 4, // Loving Pink, Francette
      'DZ-BT16/019': 4, // Star+Liner, Bifrons
      'DZ-BT16/070': 4, // After Class Starlet, Cuculhu
      'DZ-BT13/055': 4, // Crimson Moonlight
      'DZ-LBT02/019': 2, // Stille Nacht
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-BT13/102': 3, // Perfect Shade, Schirmun
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'D-SS05/062': 4, // Fluffy Lady, Godelieve
      'DZ-TD06/014': 4, // Cheerful Sunshine, Wallis
      'D-LBT02/045': 3, // Snowskip, Palvi
      'DZ-TD06/017': 4, // Talkative Hour, Tanmuz
    },
  },
  // Most wins with Lyrical Monasterio in the nation tournament of WGP Deluxe 2024 Season 1, Kokura: https://cf-vanguard.com/deckrecipe/events/vgfes2024_nation_lyrical_monasterio
  {
    id: 'sakuramiko',
    line: 'sakuramiko',
    name: 'Sakura Miko',
    nation: 'lyrical-monasterio',
    pitch: 'Fire a cannonball every turn, and trade places with a friend for a second attack.',
    style: 'Combo',
    difficulty: 3,
    strength: 27,
    tips: [
      'Your first ride puts All Set Up! into the order zone. Rest it every turn: it adds a card to the soul and puts a Cannonball card from your hand into the order zone for free, which draws a card.',
      'Put Flower Cannonball from the order zone into the drop zone before Miko attacks. For two Soul-Blasts, the attack then gives three of your units 10,000 power until the end of the turn.',
      'Place Hoshimachi Suisei behind Miko, and keep a card and one Counter-Blast for it. Against a grade 3 vanguard, the two trade places after Miko’s attack, and Suisei attacks as your vanguard.',
      'Put a Cannonball card into the drop zone before you call Milagros. It takes that card back to your hand for another one that goes into the soul, and has 10,000 more power for the rest of the turn.',
    ],
    cover: 'D-BT10/EX01',
    ride: ['D-BT10/EX05', 'D-BT10/EX03', 'D-BT10/EX02', 'D-BT10/EX01', 'DZ-TD01/005'],
    main: {
      'D-BT10/EX01': 3, // Where Sakura Dance, Sakura Miko
      'D-LBT04/021': 4, // Revere One, Milagros
      'D-LBT03/035': 3, // Schedule Coordinating, Remory
      'DZ-SS01/010': 4, // Seasong Dragon, Elestino
      'D-BT10/EX04': 4, // To Her Dream Stage, Hoshimachi Suisei
      'D-LBT03/014': 3, // Cooling Heart, Yuika
      'D-LBT03/050': 4, // Flower Cannonball
      'DZ-SS08/Re37': 3, // Beware The Sneeze of Fireworks
      'D-SS12/045': 1, // Bracing Angel Ladder
      'D-LBT03/108': 1, // All Set Up!
      'D-LBT04/056': 3, // Sturdy Sweets, Sameel
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'D-LBT02/043': 4, // Precious Tune, Edwige
      'D-BT11/EX17': 2, // Roselia, Sayo Hikawa
      'D-BT11/EX26': 2, // Morfonica, Mashiro Kurata
      'D-LBT02/044': 3, // Transparent Snowy Night, Beretoi
      'D-LBT04/089': 4, // Love thy Cat, Lysanne
    },
  },
];

export default decks;
