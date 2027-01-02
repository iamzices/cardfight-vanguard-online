import type { StarterDeck } from './types.ts';

const decks: StarterDeck[] = [
  // 111th of 379 at Summer Festival 2026, Duluth: https://decklog-en.bushiroad.com/view/4412D
  {
    id: 'welstra',
    line: 'welstra',
    name: 'Welstra',
    nation: 'brandt-gate',
    pitch: 'Set up giant weapons, and fire one of them whenever your vanguard attacks.',
    style: 'Control',
    difficulty: 2,
    strength: 30,
    tips: [
      'Play the Product that Strazer finds on your grade 2 turn. With one in the order zone, Uber finds two more for Welstra’s Divine Skill.',
      'Get Euryanthe into the order zone early. From the next turn on, Welstra’s attack can operate it for one damage, up to your opponent’s fifth.',
      'Attack with Welstra first: once it operates Euryanthe, your opponent’s vanguard has 10,000 less power for the rest of the turn.',
      'Discard Stil to pay for rides and abilities. It goes into the soul and gives two Energy or turns a damage face up.',
    ],
    cover: 'DZ-BT01/007',
    ride: ['DZ-TD03/004', 'DZ-BT01/104', 'DZ-BT01/101', 'DZ-BT01/007', 'DZ-TD01/005'],
    main: {
      'DZ-BT01/007': 2, // Fated One of Guiding Star, Welstra "Blitz Arms"
      'DZ-BT11/009': 4, // Blitz Neo Mobile, Heldentatt
      'D-BT09/008': 4, // Operate Master, Freiheit
      'DZ-SS08/Re19': 4, // Blitz Sales, Stil
      'DZ-BT08/009': 3, // Blitz Security, Varnest
      'DZ-BT04/009': 3, // Blitz Publicist, Fentlichta
      'DZ-BT01/062': 3, // Extreme Satellite Weaponry, Euryanthe
      'D-BT09/FR23': 3, // Assault Flight Carrier, Lubetzal
      'D-BT07/042': 2, // Mobile Fortress of Obliteration, Freischutz Maximum
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-SS01/Re20': 1, // Mobile Kennel, Eingarten
      'D-BT01/042': 3, // Violate Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/019': 1, // Star Dragon Deity of Infinitude, Eldobreath
      'DZ-TD03/014': 4, // Blitz Pilot, Jagt
      'D-BT01/088': 4, // Cardinal Draco, Barbizonde
      'D-BT04/046': 3, // Ameliorate Connector
      'DZ-TD03/017': 2, // Blitz Doctor, Gesund
      'D-BT05/027': 2, // Lady Healer of the Creaking World
    },
  },
  // 19th of 168 at BCS 26/27, Malpensa: https://decklog-en.bushiroad.com/view/6QDU9
  {
    id: 'avantgarda',
    line: 'avantgarda',
    name: 'Avantgarda',
    nation: 'brandt-gate',
    pitch: 'Prepare battle plans, carry one out each turn, and stand up for a second attack.',
    style: 'Aggressive',
    difficulty: 3,
    strength: 55,
    tips: [
      'Get a Strategy into the order zone every turn. Its effect comes when Avantgarda sends it into the soul. If you remove Skyrender or Eleme Daat, Skyrenspecter can send a second one with a different name.',
      'Never pay a Soul-Blast with Sora Period, your very first vanguard. Avantgarda’s main ability needs it in the soul.',
      'Discard Masque of Hydragrum for your ride to grade 3: from the drop zone, it lets you ride Skyrenspecter from hand. Kaiz Kaitwool can find both.',
      'Against a grade 3 vanguard, use Raging Strike and attack with a rear-guard first. For two Counter-Blasts and a card from hand, it and Skyrenspecter both stand up again.',
    ],
    cover: 'D-BT09/007',
    ride: ['D-BT09/078', 'D-BT09/076', 'D-BT09/075', 'D-BT09/007', 'DZ-TD01/005'],
    main: {
      'DZ-BT12/009': 4, // Blue Deathster, "Skyrenspecter" Avantgarda Masques
      'DZ-BT12/031': 4, // Blue Deathster, Klar Zielen
      'DZ-BT12/032': 3, // Dragontree Wretch, Kaiz Kaitwool
      'D-SS12/063': 3, // Ala Dargente
      'DZ-BT12/017': 3, // Dragontree Wretch, Eleme Daat
      'DZ-BT10/030': 3, // Blue Deathster, Macy Distance
      'D-BT10/009': 2, // Blue Deathster, Hanada Halfway
      'D-BT10/036': 2, // Masque of Hydragrum
      'DZ-BT12/055': 2, // Slaying Strategy: Raging Strike
      'D-BT09/080': 2, // Bomber Strategy: Dusting
      'D-BT09/079': 1, // Shock Strategy: Death Winds
      'D-BT09/FR24': 1, // Disruption Strategy: Killshroud
      'DZ-BT01/061': 3, // Strong-arm Conversion, Strogalmars
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/019': 1, // Star Dragon Deity of Infinitude, Eldobreath
      'D-SS05/044': 4, // Chain-like Cluster
      'D-BT06/083': 4, // Star Agression Dragon
      'DZ-BT16/033': 3, // White Star Bow of Cometlight, Brumsta
      'D-SS05/047': 4, // Waving Hand of Vacuum Discharge
    },
  },
  // 5th of 294 at Summer Festival 2026, Jakarta: https://decklog-en.bushiroad.com/view/6QNY7
  {
    id: 'seraph',
    line: 'seraph',
    name: 'Seraph Clearlight',
    nation: 'brandt-gate',
    pitch: 'Lock your opponent’s units in a prison, and grow stronger the fuller it gets.',
    style: 'Control',
    difficulty: 1,
    strength: 64,
    tips: [
      'Kyanite Blue finds Galactolus, your only Prison. Play it on the same turn: without it, nothing can be imprisoned.',
      'Imprison new cards every turn, because your opponent can pay to call some back. With three, Clearlight gains 10,000 power and a drive check.',
      'Attack with Corner Citrus before Seraph. With five cards in the Prison, one Counter-Blast stands it up again when Seraph attacks.',
      'On a turn without a ride, Security Upgrader lets you ride Purelight. That imprisons up to seven cards, and every two give your front row 5,000 power.',
    ],
    cover: 'DZ-BT11/007',
    ride: ['DZ-BT11/092', 'D-SD05/003', 'DZ-BT11/086', 'DZ-BT11/007', 'DZ-TD01/005'],
    main: {
      'D-BT04/007': 3, // Aurora Fierce Princess, Seraph Purelight
      'DZ-BT11/007': 1, // Aurora Battle Princess, Seraph Clearlight
      'DZ-BT11/008': 4, // Aurora Battle Princess, Flawless Lila
      'DZ-BT02/008': 4, // Aurora Battle Princess, Corner Citrus
      'DZ-SS08/003': 1, // Veirmeil Exordia
      'DZ-BT05/030': 1, // Aurora Battle Princess, Capture Cherrino
      'D-BT03/084': 1, // Aurora Battle Princess, Cuff Spring
      'D-BT12/026': 4, // Aurora Battle Princess, Lifle Royar
      'DZ-SS01/Re15': 4, // Security Upgrader
      'DZ-SS01/FFR06': 4, // Blitz Staff, Muna
      'DZ-SS07/019': 1, // Shroud in Darkness
      'D-BT11/FR23': 1, // Fluctuate Buster Barrage
      'D-SD05/015': 1, // Galaxy Central Prison, Galactolus
      'DZ-BT01/061': 3, // Strong-arm Conversion, Strogalmars
      'DZ-SS01/004': 1, // Elementaria Sanctitude
      'D-BT01/019': 1, // Star Dragon Deity of Infinitude, Eldobreath
      'DZ-TD03/014': 4, // Blitz Pilot, Jagt
      'D-BT06/083': 3, // Star Agression Dragon
      'D-BT01/088': 1, // Cardinal Draco, Barbizonde
      'D-BT04/046': 3, // Ameliorate Connector
      'DZ-TD03/017': 2, // Blitz Doctor, Gesund
      'D-BT05/027': 2, // Lady Healer of the Creaking World
    },
  },
  // 6th of 183 at Summer Festival 2026, Ho Chi Minh City: https://decklog-en.bushiroad.com/view/6AHHX
  {
    id: 'bhero',
    line: 'bhero',
    name: 'Galactic B-Hero',
    nation: 'brandt-gate',
    pitch: 'Hide heroes in your secret bases, and call the right one at the right moment.',
    style: 'Tactical',
    difficulty: 3,
    strength: 37,
    tips: [
      'Aim for three Bases: Nychia then gains 10,000 power and Dianos a critical. Take A.I.A.S. with Paseel, because you can play it right away.',
      'Call Vrontia or Darngia before you play a Base from hand. They only add one if none came into the order zone this turn.',
      'Let Elkys scout Dianos early, and attack with Crozard last. Two of your heroes then go into the soul, and you ride Dianos for one more attack.',
      'Leave one A.E.G.I.S. standing for your opponent’s turn. For one Soul-Blast, it calls a scouted hero to guard.',
    ],
    cover: 'DZ-BT08/007',
    ride: ['D-SS04/004', 'D-BT06/080', 'DZ-BT11/053', 'DZ-BT08/007', 'DZ-TD01/005'],
    main: {
      'DZ-BT08/007': 2, // Galactic B-Hero, Stately Crozard
      'D-BT06/007': 2, // Galactic B-Hero, Unite Dianos
      'DZ-BT05/028': 1, // Galactic B-Hero, Icy Teichos
      'DZ-BT08/027': 4, // Galactic B-Hero, Levin Vrontia
      'DZ-BT11/028': 3, // Galatic B-Hero, Combinate Nychia
      'D-BT13/025': 3, // Galactic B-Hero, Amass Darngia
      'D-PR/284': 2, // Galactic B-Hero, Broad Felvis
      'D-BT09/027': 1, // Galactic B-Hero, Bold Salos
      'DZ-BT02/029': 3, // Galactic B-Hero, Sender Faris
      'D-BT06/009': 2, // Galactic B-Hero, Direct Foriel
      'DZ-SS08/Re16': 1, // Galactic B-Hero, Bedash Bersten
      'D-SS12/068': 4, // Galactic Base "A.E.G.I.S."
      'DZ-SS15/Re22': 2, // Galactic Base "A.I.A.S."
      'DZ-BT01/061': 3, // Strong-arm Conversion, Strogalmars
      'DZ-SS05/CR30': 1, // "Usotsuki! Gokuoh-kun" Gokuoh
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'D-SD05/011': 4, // Aurora Battle Princess, Lourus Yellow
      'D-BT03/042': 3, // Patrol Robo, Dekarcop
      'D-BT01/088': 1, // Cardinal Draco, Barbizonde
      'D-BT02/042': 2, // Cardinal Draco, Enpyro
      'D-BT04/046': 1, // Ameliorate Connector
      'D-BT05/027': 2, // Lady Healer of the Creaking World
      'DZ-BT01/146': 2, // Wood Elemental, Leafy
    },
  },
  // 38th of 282 at Summer Festival 2026, Manchester: https://decklog-en.bushiroad.com/view/4KP1K
  {
    id: 'orfist',
    line: 'orfist',
    name: 'Orfist',
    nation: 'brandt-gate',
    pitch: 'Turn the world to darkness, and send shadow soldiers into the middle of the battle.',
    style: 'Swarm',
    difficulty: 3,
    strength: 55,
    tips: [
      'Take Twilight Boundary with Routis: played right away, it draws a card. Orfist Regis needs two World cards in the order zone for each token.',
      'Discard Masque of Hydragrum for your ride to grade 3: from the drop zone, it lets you ride Orfist Masques from hand. Kaiz Kaitwool can find both.',
      'Attack with your rear-guards first. When Orfist Masques attacks, its tokens take their circles and attack too, and two of them add a drive check.',
      'Pay for tokens with other World cards than Overcoming an Eternity: in the order zone, it gives each token you call 5,000 power.',
    ],
    cover: 'D-SS02/SSR02',
    ride: ['D-BT01/087', 'D-BT01/084', 'DZ-BT10/027', 'D-SS02/SSR02', 'DZ-TD01/005'],
    main: {
      'D-BT12/FFR07': 4, // Cardinal Mors, Orfist Masques
      'DZ-BT12/032': 4, // Dragontree Wretch, Kaiz Kaitwool
      'D-SS08/008': 3, // Polarxis Dragon
      'DZ-SS08/003': 1, // Veirmeil Exordia
      'DZ-BT14/011': 3, // Sporadic Cerro Dragon
      'DZ-BT08/030': 3, // Cardinal Draco, Delcomanis
      'DZ-BT12/017': 2, // Dragontree Wretch, Eleme Daat
      'DZ-SS15/Re21': 4, // Twilight Boundary
      'D-BT10/036': 2, // Masque of Hydragrum
      'D-BT03/043': 2, // Overcoming an Eternity
      'D-BT01/043': 1, // Hollowing Moonlit Night
      'D-BT02/094': 1, // Eclipsed Moonlight
      'D-BT01/042': 3, // Violate Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/019': 1, // Star Dragon Deity of Infinitude, Eldobreath
      'D-BT03/042': 4, // Patrol Robo, Dekarcop
      'D-BT01/088': 3, // Cardinal Draco, Barbizonde
      'D-BT11/EX25': 1, // Hello, Happy World! Michelle
      'D-BT02/042': 2, // Cardinal Draco, Enpyro
      'D-BT04/046': 1, // Ameliorate Connector
      'D-BT01/091': 4, // Cardinal Prima, Nabilem
    },
  },
  // 181st of 207 at BCS 26/27, Surakarta: https://decklog-en.bushiroad.com/view/3GKY5
  {
    id: 'daiyusha',
    line: 'daiyusha',
    name: 'Daiyusha',
    nation: 'brandt-gate',
    pitch: 'Keep a hangar of giant robots in your soul, and launch one after another.',
    style: 'Combo',
    difficulty: 2,
    strength: 45,
    tips: [
      'For two Energy, Daibase calls the robot you need from the soul: Daibattles for an extra critical against a grade 3 vanguard, or Daimariner to stop intercepts.',
      'Get Daimariner and Daibattles into the soul by your grade 2 turn. If your opponent is at grade 2 or higher, you can ride Daiyusha right away.',
      'Attack with Daiyusha first: against a grade 3 vanguard, robots with different names gain 5,000 power for the turn. A card from hand stands it up again.',
      'Rest every Daibase on your own turn. On your opponent’s turn, each rested one adds 10,000 power to Freezing Wave.',
    ],
    cover: 'DZ-BT03/011',
    ride: ['DZ-BT03/110', 'DZ-BT03/108', 'DZ-BT03/069', 'DZ-BT03/011', 'DZ-TD01/005'],
    main: {
      'DZ-BT03/011': 3, // Super Dimensional Robo, Daiyusha
      'DZ-BT06/030': 3, // Super Dimensional Robo, Daiwing
      'DZ-BT03/012': 4, // Super Dimensional Robo, Dailady
      'DZ-BT06/011': 4, // Glory Maker
      'DZ-BT03/031': 3, // Dimensional Robo, Daimariner
      'DZ-BT03/107': 3, // Dimensional Robo, Daibattles
      'D-BT09/Re03': 3, // Detonation Monster, Bobalmine
      'DZ-BT03/073': 4, // Super Dimensional Fortress, Daibase
      'DZ-BT02/095': 3, // Freezing Wave
      'DZ-TD03/013': 3, // Craggy Monster, Girgrand
      'DZ-BT01/061': 1, // Strong-arm Conversion, Strogalmars
      'D-BT01/019': 1, // Star Dragon Deity of Infinitude, Eldobreath
      'D-BT03/042': 4, // Patrol Robo, Dekarcop
      'DZ-TD03/014': 4, // Blitz Pilot, Jagt
      'D-BT04/046': 3, // Ameliorate Connector
      'DZ-TD03/017': 4, // Blitz Doctor, Gesund
    },
  },
  // 116th of 451 at Summer Festival 2026, Manila: https://decklog-en.bushiroad.com/view/6ABT5
  {
    id: 'messiah',
    line: 'messiah',
    name: 'Messiah',
    nation: 'brandt-gate',
    pitch: 'Lock rear-guards on both sides, and gain from every one that comes free again.',
    style: 'Control',
    difficulty: 3,
    strength: 35,
    tips: [
      'Discard Marstoge for the ride to grade 3 or for a stride: it then draws a card. Torquedum Dragon and Destiny Dealer count as grade 3 for strides.',
      'Awaking Messiah comes from the soul when you stride. Lock it to lock a rear-guard of your opponent, which is then bound at the end of the turn.',
      'Use Arrester Messiah and Sacrifice Messiah first. They lock themselves, but the attack of Amnesty or Excelics unlocks them, and they stand up again.',
      'Stride Amnesty first, because it turns another G unit face up. Excelics costs Alter Ego Messiah from hand: let Destiny Dealer find it a turn earlier.',
    ],
    cover: 'D-SS04/001',
    ride: ['D-SS04/004', 'D-SS04/003', 'D-SS04/002', 'D-SS04/001', 'DZ-TD01/005'],
    main: {
      'D-SS04/001': 1, // Alter Ego Messiah
      'D-BT13/007': 4, // Macrocosmic Dragon, Marstoge
      'D-BT04/043': 2, // Aurora Battle Princess, Tazer Lage
      'D-SS04/007': 4, // Arrester Messiah
      'DZ-BT12/030': 2, // Torquedum Dragon
      'DZ-SS01/013': 2, // Gallant Mechanical Agility, Valtrossa&Liel
      'DZ-BT06/031': 2, // Lady Battler of the Black Dwarf
      'DZ-BT01/008': 2, // Bullet of Creation, Pansmermia
      'D-SS04/010': 4, // Sacrifice Messiah
      'D-SS04/009': 2, // Destiny Dealer
      'DZ-SS01/007': 2, // Silverstar Dragon, Seyferd
      'D-BT12/009': 1, // White Jeweled Beast, Synthetica
      'D-SS12/045': 1, // Bracing Angel Ladder
      'D-PR/350': 1, // Prelude of Genesis
      'D-SS04/008': 3, // Flowers in Vacuum, Cosmo Wreath
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/019': 1, // Star Dragon Deity of Infinitude, Eldobreath
      'DZ-BT01/143': 4, // Light Elemental, Pachiri
      'D-BT03/042': 3, // Patrol Robo, Dekarcop
      'D-PR/507': 1, // will+Dress Season2, Samuel Fredson
      'D-BT02/042': 3, // Cardinal Draco, Enpyro
      'D-SS02/SP13': 2, // Whistling Arrow of Recursion, Obifold
      'D-BT05/027': 2, // Lady Healer of the Creaking World
    },
    stride: {
      'DZ-BT06/009': 4, // Genesis Dragon, Trans-else Messiah
      'D-SS04/017': 4, // Genesis Dragon, Excelics Messiah
      'D-SS04/018': 4, // Genesis Dragon, Amnesty Messiah
    },
  },
  // 4th of 38 at BCS 26/27, San José: https://decklog-en.bushiroad.com/view/3M3KX
  {
    id: 'starvader',
    line: 'starvader',
    name: 'Chaos Breaker',
    nation: 'brandt-gate',
    pitch: 'Lock your opponent’s units for a turn, and see to it that they never come back.',
    style: 'Control',
    difficulty: 2,
    strength: 65,
    tips: [
      'Use the lock every turn: on a front row unit to stop its next attack, or on a back row unit to draw a card and give Chaos Breaker 10,000 power.',
      'Keep Star-vader cards in the soul. For one of them, Chaos Breaker retires your opponent’s units unlocked at the end of a turn and draws a card.',
      'Attack with your rear-guards first. When Chaos Breaker attacks, Infinite Zero can stand up again, and Palladium can stand up another Star-vader.',
      'With four or more damage or a persona ride, a lock also gives Chaos Breaker a critical. On a turn without a ride, Primordial Heartblaze activates persona ride.',
    ],
    cover: 'DZ-BT15/010',
    ride: ['DZ-BT15/085', 'DZ-BT15/084', 'DZ-BT15/081', 'DZ-BT15/010', 'DZ-TD01/005'],
    main: {
      'DZ-BT15/010': 3, // Star-vader, Chaos Breaker Dragon
      'DZ-BT15/009': 3, // Star-vader, Infinite Zero Dragon
      'DZ-BT15/011': 4, // Star-vader, Colony Maker
      'DZ-BT15/028': 3, // Furious Claw Star-vader, Niobium
      'DZ-SS15/027': 3, // Break Fang Evil Bond, Alrest & Volgamort
      'DZ-BT15/029': 4, // Prison Gate Star-vader, Palladium
      'DZ-SS15/011': 3, // Frenetic Blaze Monster, Blaazelgas
      'DZ-BT06/011': 2, // Glory Maker
      'DZ-BT15/052': 1, // Demon Claw Star-vader, Lanthanum
      'DZ-BT15/031': 2, // Go! Blitz Securities!
      'DZ-BT09/018': 1, // Primordial Heartblaze
      'D-BT11/FR23': 1, // Fluctuate Buster Barrage
      'D-SS04/008': 4, // Flowers in Vacuum, Cosmo Wreath
      'D-BT01/019': 1, // Star Dragon Deity of Infinitude, Eldobreath
      'D-SS05/044': 4, // Chain-like Cluster
      'D-BT01/088': 2, // Cardinal Draco, Barbizonde
      'D-BT06/083': 1, // Star Agression Dragon
      'DZ-BT06/033': 4, // Endearing Vendor, Mateyna
      'DZ-TD03/017': 3, // Blitz Doctor, Gesund
      'D-BT05/027': 1, // Lady Healer of the Creaking World
    },
  },
  // 11th of 187 at Summer Festival 2026, Mexico City: https://decklog-en.bushiroad.com/view/5ANJD
  {
    id: 'librate',
    line: 'librate',
    name: 'Librate Aelquilibra',
    nation: 'brandt-gate',
    pitch: 'Fire a whole arsenal of weapons at once, and overcharge your team with it.',
    style: 'Combo',
    difficulty: 3,
    strength: 45,
    tips: [
      'Reveal Products from hand every turn to put them into the order zone. Then operate them: against a grade 3 vanguard, three with different names.',
      'Discard Sporadic Cerro Dragon for a ride to look for a Product, or Margaret to find the Crimson Moonlight that the Fantôme Skill needs.',
      'Attack with Waverlis before Aelquilibra: if the Fantôme Skill chose it, it can stand up again. With three chosen units, Aelquilibra gains a drive check.',
      'On a persona ride turn, let the Fantôme Skill choose Roubroy in the middle of the back row. It deals one damage once per match, up to the fifth.',
    ],
    cover: 'DZ-BT14/010',
    ride: ['DZ-BT14/098', 'DZ-BT14/097', 'DZ-BT14/092', 'DZ-BT14/010', 'DZ-TD01/005'],
    main: {
      'DZ-BT14/010': 3, // Librate Battalion Commander, Aelquilibra "Fantôme"
      'DZ-BT13/009': 3, // Piercing Lover, Margaret
      'DZ-BT14/011': 4, // Sporadic Cerro Dragon
      'DZ-BT14/012': 4, // Librate Battalion, Ferbeseuss Dragon
      'D-BT13/028': 2, // Blitz Assistant, Sortien
      'DZ-SS01/Re16': 1, // Molecular Clause Dragon
      'DZ-BT13/055': 4, // Crimson Moonlight
      'DZ-BT14/057': 3, // Librate Wingman, Trisdia
      'DZ-BT14/033': 3, // Librate Wingman, Waverlis
      'DZ-BT14/058': 2, // Librate Wingman, Roubroy
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-SS04/008': 3, // Flowers in Vacuum, Cosmo Wreath
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'D-BT06/083': 4, // Star Agression Dragon
      'D-BT01/088': 2, // Cardinal Draco, Barbizonde
      'D-SD05/011': 2, // Aurora Battle Princess, Lourus Yellow
      'D-BT02/042': 3, // Cardinal Draco, Enpyro
      'D-BT05/027': 2, // Lady Healer of the Creaking World
      'D-BT06/086': 2, // Alter Rate Sphere Dragon
    },
  },
  // 31st of 515 at BCS 26/27, Pasadena: https://decklog-en.bushiroad.com/view/1J4F3
  {
    id: 'savant',
    line: 'savant',
    name: 'Savant of Taboo, Zorga',
    nation: 'brandt-gate',
    pitch: 'Build one monstrous body out of all the beasts that have attacked.',
    style: 'Combo',
    difficulty: 3,
    strength: 36,
    tips: [
      'Rest the Research Lab every turn to call an Ubermensch token with 5,000 power for each grade of your vanguard. It is retired at the end of the turn.',
      'Let Shadoweater put Cranial Wring and Bite Engraver into the drop zone. One comes back with each token, the other for three Energy: two beasts every turn.',
      'Let the token boost a beast from the back row. When Zorga attacks, two different beasts go under it: it stands up again and attacks from the front row.',
      'Bind a Crimson Moonlight for the Fantôme Skill every turn. It calls one beast from the drop zone for each one bound so far.',
    ],
    cover: 'DZ-BT13/008',
    ride: ['D-BT05/072', 'DZ-BT13/125', 'DZ-BT13/122', 'DZ-BT13/008', 'DZ-TD01/005'],
    main: {
      'DZ-BT13/008': 3, // Savant of Taboo, Zorga "Fantôme"
      'DZ-BT17/029': 3, // Blitz Sales, Selwust
      'DZ-BT14/031': 3, // Creation Demonic Beast, Uproarious Scream
      'DZ-BT13/123': 2, // Regrain Researcher, Eddy Probe
      'DZ-BT13/039': 1, // Creation Demonic Beast, Cranial Wring
      'DZ-BT17/009': 4, // Operator Girl, Aisha
      'DZ-BT13/086': 4, // Creation Demonic Beast, Shadoweater Running Dog
      'DZ-BT13/010': 2, // Regrain Researcher, Bone Flesh Ripper
      'DZ-BT17/058': 1, // Blitz Security, Kluglie
      'DZ-BT13/087': 1, // Creation Demonic Beast, Bite Engraver
      'DZ-BT13/042': 1, // Regrain Researcher, Hendrina
      'DZ-BT13/055': 4, // Crimson Moonlight
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT13/088': 1, // Durable Pacifist
      'D-BT06/047': 1, // Planet Wall Dragon
      'D-BT01/042': 1, // Violate Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/019': 1, // Star Dragon Deity of Infinitude, Eldobreath
      'D-BT03/042': 4, // Patrol Robo, Dekarcop
      'D-BT06/083': 4, // Star Agression Dragon
      'D-BT02/042': 2, // Cardinal Draco, Enpyro
      'D-PR/509': 1, // overDress Season2, Zakusa Ishigame
      'D-SD05/014': 2, // Aurora Battle Princess, Treuse Green
      'D-BT05/027': 1, // Lady Healer of the Creaking World
      'D-BT01/091': 1, // Cardinal Prima, Nabilem
    },
  },
  // 23rd of 354 at BCS 26/27, Philadelphia: https://decklog-en.bushiroad.com/view/2KT3T
  {
    id: 'veissrugr',
    line: 'veissrugr',
    name: 'Veissrugr',
    nation: 'brandt-gate',
    pitch: 'Open a gate in the order zone, and call legends through it straight into battle.',
    style: 'Tactical',
    difficulty: 3,
    strength: 55,
    tips: [
      'From grade 3 on, Moon Gate can work twice a turn: for three Energy, and through Veissrugr for two Soul-Blasts. It fills the order zone with Mythisch units.',
      'Attack with the rear-guards of one column first. When Veissrugr attacks, two Mythisch units from the order zone take their places for another attack.',
      'Play a normal order every turn, because Garzorums then has at least 30,000 power against a grade 3 vanguard. Alfini Svatobogi can even be played from the drop zone.',
      'When Veissrugr attacks, put Roztnir, Garzorums, and Helgvarr from the field and the drop zone under your deck to call Angrbold from the order zone with 28,000 power.',
    ],
    cover: 'DZ-BT07/007',
    ride: ['DZ-BT07/121', 'DZ-BT07/119', 'DZ-BT07/117', 'DZ-BT07/007', 'DZ-TD01/005'],
    main: {
      'DZ-BT07/007': 3, // Keeper of the Moon Gate, Veissrugr
      'DZ-BT14/009': 2, // Mythisch Machine Deity, "Mondgestirn" Angrbold
      'DZ-BT08/008': 4, // The Second Mythisch, "Midgardsormr" Garzorums
      'DZ-BT07/009': 4, // The First Mythisch, "Wolfszahn" Roztnir
      'DZ-BT07/116': 4, // Crowring Mythisch, Ravnorowg
      'DZ-BT10/009': 4, // The Third Mythisch, "Heljasstvinr" Helgvarr
      'DZ-BT10/054': 3, // Alfini Svatobogi
      'DZ-BT07/080': 2, // Eilift Gullmani
      'D-BT11/FR23': 2, // Fluctuate Buster Barrage
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-BT07/081': 1, // Moon Gate
      'DZ-BT01/061': 3, // Strong-arm Conversion, Strogalmars
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/019': 1, // Star Dragon Deity of Infinitude, Eldobreath
      'D-BT03/042': 4, // Patrol Robo, Dekarcop
      'D-BT06/083': 4, // Star Agression Dragon
      'D-BT04/046': 3, // Ameliorate Connector
      'D-BT06/086': 4, // Alter Rate Sphere Dragon
    },
  },
  // 5th of 187 at Summer Festival 2026, Mexico City: https://decklog-en.bushiroad.com/view/1AVQR
  {
    id: 'eva',
    line: 'eva',
    name: 'Eva',
    nation: 'brandt-gate',
    pitch: 'Do research to look ever deeper into your deck, and take the best card you see.',
    style: 'Combo',
    difficulty: 3,
    strength: 56,
    tips: [
      'Each Research card lets Eva look one card deeper, so play one every turn. Find Torrential Energy Research at grade 1 and Imprisoning Past at grade 2.',
      'On a turn without a ride, put Imigrar into the soul to ride Poison in Paradise and activate persona ride. Use Fountain of Knowledge’s ability before that.',
      'Attack with a front row rear-guard first: when Eva attacks, an Obscudeid from the deck can take its circle. With three Research cards, the grade 3 one gains a critical.',
      'Pay for Imprisoning Past with a used Poison in Paradise: the same ability puts it back into the deck, where Imigrar can find it again.',
    ],
    cover: 'D-BT05/009',
    ride: ['D-BT05/072', 'D-BT05/070', 'D-BT05/044', 'D-BT05/009', 'DZ-TD01/005'],
    main: {
      'D-BT05/017': 4, // Knight of Blackness, Obscudeid
      'D-BT11/FFR08': 2, // Poison in Paradise, Eva
      'DZ-BT10/008': 4, // Magnetism Monster, Magnides
      'DZ-SS08/003': 1, // Veirmeil Exordia
      'D-BT08/015': 1, // Great Sword of Fierce Black Flame, Obscudeid
      'DZ-SS08/Re17': 4, // Examination Monster, Imigrar
      'DZ-BT09/009': 2, // Spatless Cleaner, Regelia
      'DZ-SS15/Re20': 2, // Pollution Monster, Polpollute
      'DZ-BT02/095': 2, // Freezing Wave
      'D-BT08/025': 2, // The World is a Blue Research Lab
      'DZ-BT06/034': 2, // Imprisoning Past
      'D-BT08/045': 2, // Torrential Energy Research
      'DZ-BT06/020': 1, // Fire Regalis
      'D-SS12/106': 1, // Result of the Experiment Henceforth
      'DZ-TD03/013': 4, // Craggy Monster, Girgrand
      'D-BT01/019': 1, // Star Dragon Deity of Infinitude, Eldobreath
      'D-SS05/044': 4, // Chain-like Cluster
      'D-BT01/088': 4, // Cardinal Draco, Barbizonde
      'D-BT02/042': 3, // Cardinal Draco, Enpyro
      'D-BT05/027': 2, // Lady Healer of the Creaking World
      'D-SS05/047': 2, // Waving Hand of Vacuum Discharge
    },
  },
  // 103rd of 149 at Summer Festival 2026, Malpensa: https://decklog-en.bushiroad.com/view/2RC9H
  {
    id: 'nordlinger',
    line: 'nordlinger',
    name: 'Nordlinger',
    nation: 'brandt-gate',
    pitch: 'Gather Meteorites for a while, then let them all fall in a single attack.',
    style: 'Power',
    difficulty: 2,
    strength: 36,
    tips: [
      'Wells finds Meteorites at grade 1. Play one every turn, and let Madler put up to three more into the order zone for three Energy.',
      'Save Meteorites for one attack: three give Nordlinger a critical, and five make your trigger effects work twice. Falling Hellhazard counts as two.',
      'Attack with Nordlinger first. Each Meteorite it gives up retires one of your opponent’s rear-guards, and after three, Bacubirito gains a critical.',
      'With Scheiner in the front row, one Soul-Blast lets you look at the top card of your deck before Nordlinger’s drive checks and put it on the bottom.',
    ],
    cover: 'D-BT03/005',
    ride: ['D-BT03/092', 'D-BT03/090', 'D-BT03/038', 'D-BT03/005', 'DZ-TD01/005'],
    main: {
      'D-BT03/005': 3, // Gravidia Nordlinger
      'D-BT04/009': 4, // Gravidia Bacubirito
      'DZ-BT01/097': 4, // Gravidia Scheiner
      'D-BT04/023': 1, // Gravidia Shergo
      'DZ-SS08/025': 4, // Intent Disseminator
      'DZ-BT01/036': 3, // Gravidia Madler
      'D-BT03/094': 7, // Neatness Meteor Shower
      'D-BT04/048': 4, // Falling Hellhazard
      'D-BT01/042': 4, // Violate Dragon
      'D-BT01/019': 1, // Star Dragon Deity of Infinitude, Eldobreath
      'D-BT06/083': 4, // Star Agression Dragon
      'D-BT01/088': 4, // Cardinal Draco, Barbizonde
      'D-SS05/046': 3, // Analysis Thrashing, Brightrim
      'D-BT01/091': 4, // Cardinal Prima, Nabilem
    },
  },
  // 14th of 515 at BCS 26/27, Pasadena: https://decklog-en.bushiroad.com/view/1R3MB
  {
    id: 'malefics',
    line: 'malefics',
    name: 'Malefics Ominagruzio',
    nation: 'brandt-gate',
    pitch: 'Hold your opponent’s rear-guards down, and attack twice with your vanguard.',
    style: 'Control',
    difficulty: 2,
    strength: 75,
    tips: [
      'Take a different trigger as a gauge with each ride: a critical, a front, and a heal. Against a grade 3 vanguard, these kinds then give 15,000 power.',
      'Attack with Ominagruzio first, and keep one Counter-Blast to stand it up again. Each Misery Wing Dragon on the field then gains 5,000 power.',
      'Let the Fantôme Skill choose units that have attacked, so they stay rested in your opponent’s next turn. Each Crimson Moonlight you bind holds one more.',
      'Call Reudbeckia early to look for Margaret. When you discard Margaret for a ride, it finds a Crimson Moonlight for the Fantôme Skill.',
    ],
    cover: 'DZ-BT17/007',
    ride: ['DZ-BT17/098', 'DZ-BT17/097', 'DZ-BT17/092', 'DZ-BT17/007', 'DZ-TD01/005'],
    main: {
      'DZ-BT17/007': 3, // Malefics, Ominagruzio "Fantôme"
      'D-BT04/043': 3, // Aurora Battle Princess, Tazer Lage
      'DZ-BT17/055': 2, // Malefics, Untoward Dragon
      'DZ-BT17/008': 4, // Malefics, Misery Wing Dragon
      'DZ-BT13/009': 4, // Piercing Lover, Margaret
      'DZ-SS01/013': 2, // Gallant Mechanical Agility, Valtrossa&Liel
      'DZ-SS08/003': 1, // Veirmeil Exordia
      'DZ-BT16/032': 4, // Operator Girl, Reudbeckia
      'DZ-BT17/031': 2, // Malefics, Ill-boding Spinne
      'DZ-BT13/055': 4, // Crimson Moonlight
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-BT01/042': 3, // Violate Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/019': 1, // Star Dragon Deity of Infinitude, Eldobreath
      'D-BT03/042': 4, // Patrol Robo, Dekarcop
      'DZ-TD03/014': 2, // Blitz Pilot, Jagt
      'D-BT02/042': 4, // Cardinal Draco, Enpyro
      'DZ-BT06/033': 1, // Endearing Vendor, Mateyna
      'D-BT06/086': 4, // Alter Rate Sphere Dragon
    },
  },
  // 80th of 328 at Summer Festival 2026, Rosemont: https://decklog-en.bushiroad.com/view/61BZ5
  {
    id: 'impauldio',
    line: 'impauldio',
    name: 'Impauldio',
    nation: 'brandt-gate',
    pitch: 'Tune your machines until the vanguard shifts into quadruple drive.',
    style: 'Power',
    difficulty: 2,
    strength: 72,
    tips: [
      'For one Counter-Blast every turn, Impauldio adds a gauge, calls a unit, and gives your front row 5,000 power for every two gauges.',
      'Damage on your opponent’s turn adds gauges too. With four, against a grade 3 vanguard, the Divine Skill gives two more drive checks and a critical, once per match.',
      'Against a grade 3 vanguard, attack with Veardol Heady first and without a boost, because only then can it stand up again.',
      'Four gauges help other units too: Vindschtar can make a drive check when it attacks, and Nebula Invoke Dragon guards with a shield of 20,000.',
    ],
    cover: 'DZ-BT04/008',
    ride: ['DZ-BT04/092', 'DZ-BT04/088', 'DZ-BT04/087', 'DZ-BT04/008', 'DZ-TD01/005'],
    main: {
      'DZ-BT04/008': 3, // Destined One of Exceedance, Impauldio
      'DZ-BT04/007': 4, // Sky-leap Conversion, Vindschtar
      'DZ-BT10/007': 4, // Veardol Heady
      'DZ-BT07/008': 4, // Wandel Regenbork
      'DZ-BT04/029': 3, // Nebula Invoke Dragon
      'DZ-BT01/008': 3, // Bullet of Creation, Pansmermia
      'D-BT09/Re03': 4, // Detonation Monster, Bobalmine
      'DZ-BT05/009': 3, // Headway Router Dragon
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-BT11/FR23': 1, // Fluctuate Buster Barrage
      'D-SS04/008': 3, // Flowers in Vacuum, Cosmo Wreath
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/019': 1, // Star Dragon Deity of Infinitude, Eldobreath
      'D-BT06/083': 4, // Star Agression Dragon
      'D-BT01/088': 4, // Cardinal Draco, Barbizonde
      'D-BT02/042': 3, // Cardinal Draco, Enpyro
      'D-SS02/SP13': 2, // Whistling Arrow of Recursion, Obifold
      'D-BT05/027': 2, // Lady Healer of the Creaking World
    },
  },
  // 12th of 515 at BCS 26/27, Pasadena: https://decklog-en.bushiroad.com/view/4S6K3
  {
    id: 'arkhite',
    line: 'arkhite',
    name: 'Arkhite',
    nation: 'brandt-gate',
    pitch: 'Store monsters in the order zone, and let them out twice as strong.',
    style: 'Swarm',
    difficulty: 2,
    strength: 55,
    tips: [
      'The Arkhites of grade 1 and 2 each find a Torrential Energy Research. Rest it every turn to move a monster from the drop zone to the order zone.',
      'When you call a monster, give up its copy in the order zone for 10,000 power. For two Energy, Arkhite puts up to three monsters there from the drop zone.',
      'Attack with your monsters first. When Arkhite attacks the vanguard, two different ones from the order zone take their places and attack too.',
      'Let Arkhite’s attack call Rayviris: against a grade 3 vanguard, it gains 10,000 power and a critical, and on top of a Bzztviris another 10,000.',
    ],
    cover: 'DZ-BT03/009',
    ride: ['D-BT08/077', 'D-BT08/075', 'D-BT08/071', 'DZ-BT03/009', 'DZ-TD01/005'],
    main: {
      'DZ-BT03/009': 2, // Innocent Monster in Paradise, Arkhite
      'DZ-BT03/010': 3, // Light Ray Monster, Rayviris
      'DZ-BT10/008': 4, // Magnetism Monster, Magnides
      'DZ-BT03/104': 4, // Thunder Claw Monster, Relamgarra
      'D-PR/1225': 3, // Electric Arc Monster, Bzztviris
      'DZ-SS01/Re14': 2, // Aux Machine Monster, Savoied
      'DZ-SS15/011': 3, // Frenetic Blaze Monster, Blaazelgas
      'DZ-BT02/009': 3, // Great Sickle of White Flash, Baldareid
      'D-BT09/Re03': 2, // Detonation Monster, Bobalmine
      'D-BT08/045': 4, // Torrential Energy Research
      'DZ-TD03/013': 3, // Craggy Monster, Girgrand
      'D-BT01/042': 1, // Violate Dragon
      'D-BT01/019': 1, // Star Dragon Deity of Infinitude, Eldobreath
      'DZ-BT01/143': 4, // Light Elemental, Pachiri
      'D-BT03/042': 3, // Patrol Robo, Dekarcop
      'D-BT02/042': 4, // Cardinal Draco, Enpyro
      'DZ-BT01/146': 4, // Wood Elemental, Leafy
    },
  },
  // Bushiroad's recipe, October 2026: https://cf-vanguard.com/deckrecipe/deckrecipe_staff/dz-bt16_deckrecipe_3
  {
    id: 'tokkoumaru',
    line: 'tokkoumaru',
    name: 'Tokkoumaru',
    nation: 'brandt-gate',
    pitch: 'Dock machines in your hangar, and change into the strongest one when it counts.',
    style: 'Combo',
    difficulty: 3,
    strength: 52,
    tips: [
      'The Toy Hangar docks a card at the start of every main phase. Discard Hayabusamaru early: each time a card is docked, one Counter-Blast can call Hayabusamaru from the drop zone.',
      'Before you use Overdrive, let Ultimweapon call a docked machine for one Soul-Blast. The vanguard that replaces it cannot do that.',
      'Strike stands up a rear-guard that attacked before it. Stark attacks twice, or three times if you bind a second copy from hand on a persona ride turn.',
      'Rest the Toy Hangar to call a docked Enjishimaru, and attack with it last: after two attacks of your vanguard, it has 25,000 power.',
    ],
    cover: 'DZ-BT16/008',
    ride: ['DZ-BT16/098', 'DZ-BT16/097', 'DZ-BT16/093', 'DZ-BT16/008', 'DZ-TD01/005'],
    main: {
      'DZ-BT16/008': 3, // Ultimweapon, Tokkoumaru
      'DZ-BT16/007': 4, // Tokkoumaru, Overdrive Stark
      'DZ-BT16/030': 2, // Tokkoumaru, Overdrive Strike
      'DZ-BT16/055': 4, // Battle Beast Machine, Enjishimaru
      'D-PR/1279': 4, // Battle Beast Machine, Hayabusamaru
      'DZ-BT01/008': 3, // Bullet of Creation, Pansmermia
      'DZ-BT16/096': 4, // Battle Beast Machine, Kujakumaru
      'DZ-BT16/056': 3, // Battle Beast Machine, Seiroumaru
      'DZ-BT16/057': 2, // Scramble!!!
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-BT01/042': 3, // Violate Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/019': 1, // Star Dragon Deity of Infinitude, Eldobreath
      'D-BT03/042': 4, // Patrol Robo, Dekarcop
      'D-SS05/044': 4, // Chain-like Cluster
      'DZ-BT16/033': 3, // White Star Bow of Cometlight, Brumsta
      'DZ-TD03/017': 4, // Blitz Doctor, Gesund
    },
  },
  // 16th of 515 at BCS 26/27, Pasadena: https://decklog-en.bushiroad.com/view/46SL9
  {
    id: 'eledglema',
    line: 'eledglema',
    name: 'Eledglema',
    nation: 'brandt-gate',
    pitch: 'Fill the order zone with experiments, until your giant monster attacks twice.',
    style: 'Combo',
    difficulty: 3,
    strength: 17,
    tips: [
      'Collect set orders with different names. When Eledglema has attacked, three of them stand up a rear-guard, and five stand up Eledglema as well.',
      'The World is a Blue Research Lab and Three Sisters of Cleaning cannot be played here. Eledglema’s ride, Moeflash, or Polpollute puts them into the order zone.',
      'Discard Polpollute and set orders when you ride. Torrential Energy Research puts Polpollute into the order zone, where you exchange it for a discarded set order.',
      'Attack with Jumboscrusher first, while five different set orders lie in the order zone. It keeps its critical when Eledglema stands it up again.',
    ],
    cover: 'D-SS05/Re43',
    ride: ['D-BT08/077', 'D-BT08/075', 'D-BT08/071', 'D-SS05/Re43', 'DZ-TD01/005'],
    main: {
      'D-SS05/Re43': 2, // Quaking Ripple Monster, Eledglema
      'DZ-BT10/008': 4, // Magnetism Monster, Magnides
      'DZ-BT05/031': 2, // Bonding Monster, Jumboscrusher
      'DZ-SS01/Re14': 2, // Aux Machine Monster, Savoied
      'DZ-SS15/Re20': 4, // Pollution Monster, Polpollute
      'DZ-BT05/093': 1, // Lightning Heat Monster, Moeflash
      'DZ-BT15/053': 4, // Rest! Three Sisters of Cleaning!
      'D-BT08/045': 4, // Torrential Energy Research
      'D-BT08/025': 3, // The World is a Blue Research Lab
      'D-BT03/093': 3, // Refablishment Dock
      'D-BT01/043': 3, // Hollowing Moonlit Night
      'DZ-BT06/020': 1, // Fire Regalis
      'D-BT03/094': 1, // Neatness Meteor Shower
      'D-BT01/019': 1, // Star Dragon Deity of Infinitude, Eldobreath
      'DZ-TD03/014': 4, // Blitz Pilot, Jagt
      'D-SD05/011': 4, // Aurora Battle Princess, Lourus Yellow
      'DZ-BT06/033': 3, // Endearing Vendor, Mateyna
      'D-BT01/091': 3, // Cardinal Prima, Nabilem
      'D-SD05/014': 1, // Aurora Battle Princess, Treuse Green
    },
  },
  // 16th of 207 at BCS 26/27, Surakarta: https://decklog-en.bushiroad.com/view/24TNM
  {
    id: 'daikaiser',
    line: 'daikaiser',
    name: 'Daikaiser',
    nation: 'brandt-gate',
    pitch: 'Combine two giant robots, and destroy the units that guard against them.',
    style: 'Power',
    difficulty: 3,
    strength: 49,
    tips: [
      'If your opponent is at grade 2 or higher when you ride Kaizard, discard a card to ride Daikaiser on the same turn. Kaizard then boosts as a rear-guard.',
      'Do not boost Daikaiser: for three Energy, it then retires a guardian before its drive checks. Once per match, bind Corekaiser, and even a sentinel loses its effect.',
      'Against a grade 3 vanguard, D-Legion puts four cards from the drop zone back into the deck and adds Daiyusha. A card from hand then stands up both for a second attack.',
      'Get Daicrawler into the soul by discarding it and resting Daibase. If you bind it when both vanguards stand up, their second attack has a drive check.',
    ],
    cover: 'DZ-BT09/008',
    ride: ['DZ-BT09/088', 'DZ-BT09/086', 'DZ-BT09/027', 'DZ-BT09/008', 'DZ-TD01/005'],
    main: {
      'DZ-BT09/008': 1, // Super Dimensional Robo, Daikaiser
      'DZ-BT03/011': 2, // Super Dimensional Robo, Daiyusha
      'DZ-BT09/007': 1, // Super Dimensional Robo, Shadowkaiser
      'D-PR/1018': 3, // Dimensional Robo, Daicrawler
      'DZ-BT09/028': 2, // Dimensional Robo, Daiwrecking
      'DZ-BT03/012': 2, // Super Dimensional Robo, Dailady
      'DZ-SS01/012': 2, // Dark Bond Abyss, Surga&Dargage
      'DZ-BT01/008': 2, // Bullet of Creation, Pansmermia
      'DZ-BT02/009': 3, // Great Sickle of White Flash, Baldareid
      'DZ-BT14/011': 2, // Sporadic Cerro Dragon
      'DZ-BT03/107': 2, // Dimensional Robo, Daibattles
      'DZ-BT06/011': 1, // Glory Maker
      'DZ-BT03/031': 1, // Dimensional Robo, Daimariner
      'DZ-BT03/073': 4, // Super Dimensional Fortress, Daibase
      'DZ-BT02/095': 2, // Freezing Wave
      'D-BT01/042': 3, // Violate Dragon
      'DZ-BT01/061': 1, // Strong-arm Conversion, Strogalmars
      'D-BT01/019': 1, // Star Dragon Deity of Infinitude, Eldobreath
      'D-BT03/042': 3, // Patrol Robo, Dekarcop
      'D-SD05/011': 3, // Aurora Battle Princess, Lourus Yellow
      'D-BT01/088': 1, // Cardinal Draco, Barbizonde
      'D-BT02/042': 4, // Cardinal Draco, Enpyro
      'D-BT05/027': 2, // Lady Healer of the Creaking World
      'D-SD05/014': 2, // Aurora Battle Princess, Treuse Green
    },
  },
  // 1st team in block B at Chihou Cup Deluxe 2025 Season 2, Tsukuba: https://cf-vanguard.com/deckrecipe/events/areacup2025_s2_tsukuba_b_1st
  {
    id: 'bravern',
    line: 'bravern',
    name: 'Bravern',
    nation: 'brandt-gate',
    pitch: 'Turn your robot into a mightier one for a single turn, and do it again as soon as you can.',
    style: 'Combo',
    difficulty: 3,
    strength: 50,
    tips: [
      'Your ride to grade 3 calls Bang Dragon from the deck. Put it into the soul to ride Bang Bravern, with a third drive check that turn. Pay a Soul-Blast with it later, so that Bang Dragon finds it again.',
      'With four cards in the drop zone, use D-Legion against a grade 3 vanguard: Bravern then attacks twice for one Counter-Blast and a card from hand. Next turn, three Energy turn it into Big Bravern.',
      'With Big Bravern, let Allied Task Force call Rising Orthus and Lewis Smith into one column. After their attack on a grade 3 vanguard, another Bravern can take their place and attack as well.',
      'Discard the TS when you ride: Brave Knights Assemble! calls one back every turn for three Energy. Fluctuate Buster Barrage guards with two of them from the drop zone, each with a shield of 10,000.',
    ],
    cover: 'DZ-BT11/EX02',
    ride: ['DZ-BT11/EX25', 'DZ-BT11/EX19', 'DZ-BT11/EX16', 'DZ-BT11/EX02', 'DZ-TD01/005'],
    main: {
      'DZ-BT11/EX01': 2, // Beyond Bang Brave!! Bang Brave Big Bravern
      'DZ-BT11/EX02': 1, // World Savior, Bravern
      'DZ-BT11/EX09': 1, // Bursting Bravery, Bang Bravern
      'DZ-BT11/EX04': 2, // Brother-in-Arms, Superbia (Deathdrives)
      'DZ-BT11/EX10': 2, // Assault "TS", Dingo
      'DZ-BT11/EX13': 2, // Next-Gen "TS", Rising Orthus
      'DZ-BT01/008': 2, // Bullet of Creation, Pansmermia
      'DZ-BT11/EX12': 1, // Guerilla "TS", Rekka (Akira-Customized)
      'DZ-BT11/EX14': 1, // Support "TS", Rekka (Guided Missiles)
      'DZ-BT11/EX21': 2, // Free-Spirited Lady, Shelley Rolen (Brave Knights)
      'DZ-BT11/EX23': 2, // Brave Combination, Bang Dragon
      'DZ-BT11/EX05': 2, // Hero of Justice, Lewis Smith (Brave Knights)
      'DZ-BT11/EX17': 1, // Fearless Maiden, Akira Mishima (Brave Knights)
      'DZ-BT11/EX22': 1, // Caring Older Sister, Hibiki Rio (Brave Knights)
      'DZ-BT11/EX07': 4, // Allied Task Force
      'D-BT11/FR23': 3, // Fluctuate Buster Barrage
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT11/EX24': 4, // Everything Will Be OK. For I... Am Bravern!
      'DZ-SS01/002': 1, // Spiritual King of Nightsky, Nyxlaszelia
      'D-BT01/088': 2, // Cardinal Draco, Barbizonde
      'D-BT02/042': 3, // Cardinal Draco, Enpyro
      'D-BT04/046': 4, // Ameliorate Connector
      'DZ-TD03/015': 2, // Blitz Designer, Geed
      'D-SS05/047': 2, // Waving Hand of Vacuum Discharge
      'D-BT05/027': 2, // Lady Healer of the Creaking World
    },
  },
  // 477th of 504 at BCS 25/26, Duluth: https://decklog-en.bushiroad.com/view/4CMJB
  {
    id: 'superbia',
    line: 'superbia',
    name: 'Superbia',
    nation: 'brandt-gate',
    pitch: 'Strike up to three units with one blow, and survive the one that should finish you.',
    style: 'Aggressive',
    difficulty: 2,
    strength: 54,
    tips: [
      'Keep the Lulu that returns to your hand at grade 1. At grade 2 it goes back into the soul, which brings you Hero of the Future and puts Soul-Stirring Clash into the order zone.',
      'Put Hero of the Future behind Brother-in-Arms: its ability gives 5,000 power and stands it up again. For one Soul-Blast, Superbia then attacks a grade 3 vanguard and both rear-guards beside it.',
      'Attack with Brother-in-Arms first: one Counter-Blast draws a card and, against a grade 3 vanguard, gives your front row 5,000 power. When Superbia attacks, another one stands the whole column up.',
      'Discard Verum Vita early, or let Pansmermia find it on a turn with a persona ride. From the drop zone, it can become your vanguard at the sixth damage, and you then lose at seven instead of six.',
    ],
    cover: 'DZ-BT11/EX03',
    ride: ['DZ-BT11/EX26', 'DZ-BT11/EX18', 'DZ-BT11/EX15', 'DZ-BT11/EX03', 'DZ-TD01/005'],
    main: {
      'DZ-BT11/EX08': 1, // True Life, Verum Vita (Deathdrives)
      'DZ-BT11/EX03': 3, // Lone Warrior, Superbia (Deathdrives)
      'DZ-BT11/EX04': 4, // Brother-in-Arms, Superbia (Deathdrives)
      'DZ-BT11/EX15': 3, // Brandished Passion, Superbia (Deathdrives)
      'DZ-BT07/008': 3, // Wandel Regenbork
      'DZ-BT01/008': 3, // Bullet of Creation, Pansmermia
      'DZ-BT11/EX06': 4, // Hero of the Future, Lulu
      'DZ-SS05/CR06': 3, // "A Penguin's Troubles" Beckham Kinoshita
      'DZ-BT02/009': 3, // Great Sickle of White Flash, Baldareid
      'D-BT04/045': 2, // Rough Trample Monster, Megagrago
      'DZ-SS07/019': 1, // Shroud in Darkness
      'DZ-BT11/EX24': 3, // Everything Will Be OK. For I... Am Bravern!
      'DZ-SS05/CR30': 1, // "Usotsuki! Gokuoh-kun" Gokuoh
      'D-BT01/019': 1, // Star Dragon Deity of Infinitude, Eldobreath
      'DZ-BT11/EX27': 4, // Shout It with Me! Brave SLAAAAASH!
      'DZ-BT11/EX28': 4, // Brave Blade Technique! Brave ZUBAAAASH!
      'D-BT02/042': 3, // Cardinal Draco, Enpyro
      'DZ-BT11/EX31': 4, // A Brief Respite
    },
  },
];

export default decks;
