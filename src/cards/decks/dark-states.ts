import type { StarterDeck } from './types.ts';

const decks: StarterDeck[] = [
  // 142nd of 294 at Summer Festival 2026, Jakarta: https://decklog-en.bushiroad.com/view/2E18B
  {
    id: 'bruce',
    line: 'bruce',
    name: 'Bruce',
    nation: 'dark-states',
    pitch: 'Stand a whole column of brawlers up in mid-battle, stronger than before.',
    style: 'Aggressive',
    difficulty: 2,
    strength: 26,
    tips: [
      'Put only Diabolos units on the field. Then each battle phase begins with the Final Rush, and against a grade 3 vanguard with the Final Burst.',
      'Attack with both columns before Bruce: in the Final Burst, it stands one up again for one Counter-Blast. With four damage, Geno can stand up its own as well.',
      'Discard Orlindo when you ride: for three Energy, it comes to the back row at once. With six Energy, the same works when Eli puts it into the soul from the deck.',
      'Both states last through your opponent’s next turn: in the Final Burst, both Jamil and Grady then guard with 10,000 instead of 5,000.',
    ],
    cover: 'D-BT09/005',
    ride: ['D-SD02/004', 'D-SD02/003', 'D-SD02/002', 'D-BT09/005', 'DZ-TD01/005'],
    main: {
      'D-BT09/005': 3, // Diabolos, "Viamance" Bruce
      'D-BT06/004': 3, // Diabolos Diver, Julian
      'DZ-BT04/006': 4, // Diabolos Playmaker, Eli
      'D-BT09/024': 4, // Diabolos Knuckler, Jamil
      'D-BT12/020': 3, // Diabolos Rapid-carrier, Geno
      'D-BT10/020': 2, // Diabolos Heavy Launcher, Patrick
      'DZ-SS08/Re09': 4, // Diabolos Striker, Orlindo
      'DZ-SS15/Re16': 4, // Diabolos Boys, Hines
      'DZ-BT07/037': 2, // Diabolos Defenseliner, Grady
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-BT06/043': 3, // Repelled Malice Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'D-SD02/011': 4, // Diabolos Girls, Maimai
      'D-BT02/035': 3, // Diabolos Girls, Natalia
      'D-BT04/041': 4, // Rouse Wildmaster, Riley
      'D-SD02/014': 3, // Diabolos Girls, Arianna
      'D-BT05/025': 1, // Incorruptible Holy Light, Eufha
    },
  },
  // 153rd of 294 at Summer Festival 2026, Jakarta: https://decklog-en.bushiroad.com/view/1VGM5
  {
    id: 'baromagnes',
    line: 'baromagnes',
    name: 'Baromagnes',
    nation: 'dark-states',
    pitch: 'Pile up a huge soul, then trade your tired attackers for fresh ones.',
    style: 'Power',
    difficulty: 1,
    strength: 26,
    tips: [
      'Call units to fill your soul, as most of them put cards there. With ten, the attack of Baromagnes draws a card and adds a critical. Aim for that on its first turn and for fifteen soon after.',
      'Discard Flauros when you ride, as it then goes into the soul. Bind each Finley that lies there: two cards from the deck take its place.',
      'Attack with your rear-guards first. With fifteen in the soul, one Counter-Blast lets Baromagnes swap them for two fresh attackers and put your opponent’s into their soul.',
      'Every Baromagnes in the soul gives it 5,000 power on your turn, so riding a second copy pays off for the rest of the match.',
    ],
    cover: 'DZ-BT04/004',
    ride: ['D-BT01/076', 'DZ-BT04/083', 'DZ-BT04/078', 'DZ-BT04/004', 'DZ-TD01/005'],
    main: {
      'DZ-BT04/004': 3, // Providence Disorder, Baromagnes
      'DZ-BT02/024': 4, // Hardening Insight
      'DZ-SS11/008': 4, // Phantom Aria Demonic Lady, Flauros
      'D-BT07/019': 3, // Lilac Lasher
      'DZ-SS08/002': 1, // Depravity Funeral Judgment, Valack
      'DZ-BT09/006': 4, // Direful Doll, Finley
      'D-BT06/006': 4, // Direful Doll, Amandine
      'D-BT04/006': 4, // Brainwash Swirler
      'DZ-BT10/025': 3, // Binding Threads of Light, Saosi
      'D-SS03/008': 4, // Steam Maiden, Arlim
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'D-BT03/036': 4, // Stem Deviate Dragon
      'D-BT01/077': 4, // Flinty Slasher
      'D-BT04/041': 3, // Rouse Wildmaster, Riley
      'D-BT05/WO01': 4, // Sensuality Elixir, Faevronia
    },
  },
  // 66th of 434 at Summer Festival 2026, Long Beach: https://decklog-en.bushiroad.com/view/608SB
  {
    id: 'greedon',
    line: 'greedon',
    name: 'Greedon',
    nation: 'dark-states',
    pitch: 'Feed your own units to your vanguard, so that it attacks twice in a turn.',
    style: 'Aggressive',
    difficulty: 2,
    strength: 40,
    tips: [
      'Ride Greedon Masques over Greedon: you then lose at seven damage instead of six. With Masque of Hydragrum in the drop zone, both rides fit into one turn.',
      'Attack with Greedon Masques first. With three Desire Devils in the soul, it can then put three standing rear-guards there and attack again.',
      'Keep a Mousheen in the soul: when your vanguard makes the second attack of the turn, it is called and can attack as well.',
      'Let Araakre call Gouman from the soul. When the vanguard puts it back, one Counter-Blast makes an opponent with a grade 3 vanguard guard with two or more cards at once.',
    ],
    cover: 'D-BT03/003',
    ride: ['D-BT03/080', 'D-BT03/078', 'D-BT03/034', 'D-BT03/003', 'DZ-TD01/005'],
    main: {
      'D-BT11/FFR04': 4, // Avaricious Demonic Dragon King, Greedon Masques
      'D-BT13/021': 2, // Desire Devil, Mousheen
      'DZ-BT05/025': 4, // Desire Devil, Akuenn
      'DZ-BT01/006': 4, // Desire Devil, Araakre
      'D-BT10/022': 2, // Dragontree Wretch, Skull Chemdah
      'D-BT11/FR14': 1, // Desire Devil, Saasyou
      'DZ-BT12/017': 4, // Dragontree Wretch, Eleme Daat
      'DZ-BT10/026': 4, // Desire Devil, Omonel
      'DZ-BT13/038': 2, // Desire Devil, Shuchakku
      'D-BT10/036': 2, // Masque of Hydragrum
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-BT01/058': 3, // Ridicule Disrupter
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/016': 1, // Hades Dragon Deity of Resentment, Gallmageheld
      'D-BT03/036': 4, // Stem Deviate Dragon
      'D-SD02/011': 4, // Diabolos Girls, Maimai
      'D-BT02/035': 3, // Diabolos Girls, Natalia
      'D-BT05/025': 2, // Incorruptible Holy Light, Eufha
      'D-SD02/014': 2, // Diabolos Girls, Arianna
    },
  },
  // 42nd of 282 at Summer Festival 2026, Manchester: https://decklog-en.bushiroad.com/view/2ZLAD
  {
    id: 'astroea',
    line: 'astroea',
    name: 'Astroea=Bico Stella',
    nation: 'dark-states',
    pitch: 'Collect critical triggers and copies of your vanguard for ever bigger attacks.',
    style: 'Combo',
    difficulty: 3,
    strength: 41,
    tips: [
      'Pay for Bico Stella’s attack with critical triggers and any Astroea from the soul. They stay bound: three add a critical and a drive check, five stand up a rear-guard.',
      'Once a Bico Stella is bound, skip the ride phase: at the start of the main phase, a card from hand lets you ride that one, with persona ride.',
      'Critical triggers in the drop zone are not lost: Almajest Celesphere puts three triggers back into the soul, Turan=Dyna two, and Montmegantiec one.',
      'Discard Zelriteous early: once per turn, binding another rear-guard calls it from the drop zone. Stood up by Bico Stella, it attacks with one more critical.',
    ],
    cover: 'DZ-BT07/004',
    ride: ['D-BT09/072', 'D-BT09/070', 'D-BT09/067', 'DZ-BT07/004', 'DZ-TD01/005'],
    main: {
      'DZ-BT07/004': 3, // Dualmajestar, Astroea=Bico Stella
      'DZ-BT07/034': 2, // Arcetri Chimaera
      'D-BT10/005': 1, // Xeno Almajestar, Astroea=Bico Masques
      'D-BT09/004': 1, // Almajestar, Astroea=Unica
      'DZ-BT13/035': 4, // Mage of Self-virtue, Zelriteous
      'DZ-BT02/049': 4, // Griffith Chimaera
      'DZ-SS08/002': 1, // Depravity Funeral Judgment, Valack
      'DZ-BT02/006': 4, // Clerical Star Demonic Lady, Bifrons
      'DZ-SS08/Re11': 3, // Plutonic Prospector
      'DZ-BT03/008': 3, // Illusory Lantern Demonic Lady, Forcalor
      'DZ-BT14/029': 2, // Montmegantiec Chimaera
      'DZ-BT06/020': 1, // Fire Regalis
      'D-BT12/044': 1, // Almajest Celesphere
      'DZ-BT01/058': 3, // Ridicule Disrupter
      'D-SS08/023': 1, // Elementaria Sanctitude
      'DZ-SS05/CR26': 1, // "Fiery Dodgeball Girl, Dodge Danko" Danko Ichigeki
      'D-SS05/040': 4, // Swanky Enthraller
      'DZ-TD02/014': 4, // Direful Doll, Bethany
      'D-BT02/035': 3, // Diabolos Girls, Natalia
      'D-BT05/WO01': 4, // Sensuality Elixir, Faevronia
    },
  },
  // 33rd of 191 at Summer Festival 2026, Kuala Lumpur: https://decklog-en.bushiroad.com/view/76E5V
  {
    id: 'drajeweled',
    line: 'drajeweled',
    name: 'Drajeweled',
    nation: 'dark-states',
    pitch: 'Collect a card of every grade, then take all power from your opponent’s vanguard.',
    style: 'Combo',
    difficulty: 3,
    strength: 64,
    tips: [
      'Magnus pays for its attack with four cards of different grades from the soul. At the start of your ride phase it puts two from the drop zone there: choose the missing grades.',
      'Attack with Lithosargour before Magnus. When Magnus spends its four cards, Lithosargour can stand up again for one Counter-Blast.',
      'Carvuneil can stand up a front row rear-guard at the same moment, but only if none has stood up yet: use it before Lithosargour’s ability.',
      'Once Magnus has paid, your opponent’s vanguard has 0 power for the rest of the turn, and no shield raises it. Keep attacking: now only a sentinel can stop even a small unit.',
    ],
    cover: 'DZ-BT10/004',
    ride: ['DZ-BT10/084', 'DZ-BT10/083', 'DZ-BT10/080', 'DZ-BT10/004', 'DZ-TD01/005'],
    main: {
      'D-BT13/004': 1, // Demonic Jewel True Dragon, Drajeweled Ignis
      'DZ-BT10/004': 3, // Demonic Jewel Dragon Emperor, Drajeweled Magnus
      'DZ-BT10/005': 3, // Demonic Jewel Dragon, Geodrahl
      'DZ-BT11/006': 1, // Demonic Jewel Dragon, Lavenajader
      'DZ-BT08/005': 4, // Demonic Stone Dragon, Lithosargour
      'D-TD02/016': 4, // Ultrasound Sirie
      'DZ-BT01/005': 3, // Steam Gunner, Tizkar
      'DZ-SS08/002': 1, // Depravity Funeral Judgment, Valack
      'DZ-BT13/005': 4, // Mythisch of Purple Flames, Carvuneil
      'DZ-BT11/050': 3, // Direful Doll, Corinna
      'D-BT03/075': 1, // Evil Eye of Prohibition, Quen Lu
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-BT12/027': 1, // Stacked Grand Erudition
      'DZ-BT01/058': 3, // Ridicule Disrupter
      'D-SS08/023': 1, // Elementaria Sanctitude
      'BSF2025/01A': 1, // Sword Emperor Dragon of Supremacy, Mordigarrah
      'DZ-BT01/143': 4, // Light Elemental, Pachiri
      'D-BT03/036': 4, // Stem Deviate Dragon
      'D-PR/801': 2, // will+Dress, Michiru Hazama
      'D-BT04/041': 1, // Rouse Wildmaster, Riley
      'DZ-BT01/146': 3, // Wood Elemental, Leafy
      'D-PR/972': 1, // Mini-chara, Michiru Hazama
    },
  },
  // 21st of 340 at Summer Festival 2026, Houston: https://decklog-en.bushiroad.com/view/1Z44H
  {
    id: 'blangdmire',
    line: 'blangdmire',
    name: 'Blangdmire',
    nation: 'dark-states',
    pitch: 'Send your own soul into the void until you can silence your opponent’s vanguard.',
    style: 'Control',
    difficulty: 3,
    strength: 56,
    tips: [
      'When Fated One attacks the vanguard, bind four cards from the soul: your opponent then loses two rear-guards. Eight cards bound face down open the Divine Skill.',
      'Ride Nexus next, and keep Fated One in the soul for its Divine Skill. Nexus binds four more cards. Draw instead of calling a bound one, so that you keep eight.',
      'The Divine Skill works once per match: no sentinels from hand this turn, and your opponent’s vanguard has no abilities until the end of their next turn, unless they ride a new one.',
      'After the Divine Skill, Grivardhy can stand up its whole column for three Energy once your vanguard has attacked, but only if no rear-guard has stood up before.',
    ],
    cover: 'DZ-BT02/004',
    ride: ['DZ-TD02/004', 'DZ-BT02/083', 'DZ-BT02/079', 'DZ-BT02/004', 'DZ-TD01/005'],
    main: {
      'DZ-BT08/004': 4, // One Who Walks From Zero, Blangdmire Nexus
      'DZ-BT02/047': 3, // Single Strike Shatter Colossus
      'DZ-BT14/007': 4, // Mythisch of Zero, Grivardhy
      'DZ-BT04/005': 4, // Veidrock Dragon
      'DZ-BT02/005': 3, // Steam Raider, Zamuug
      'DZ-SS08/002': 1, // Depravity Funeral Judgment, Valack
      'DZ-BT08/006': 3, // Elaborate Wizard
      'D-PR/722': 3, // Opener of Heart, Philya
      'DZ-BT02/026': 2, // Evoke Alchemist
      'DZ-SS08/Re10': 1, // Netherworld Butcher
      'DZ-BT12/027': 2, // Stacked Grand Erudition
      'DZ-BT01/058': 4, // Ridicule Disrupter
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'D-BT03/036': 4, // Stem Deviate Dragon
      'D-TD02/012': 4, // Connected Rampage, Clenn
      'D-BT02/035': 3, // Diabolos Girls, Natalia
      'DZ-TD02/017': 3, // Joyful Songstar
      'D-BT05/025': 1, // Incorruptible Holy Light, Eufha
    },
  },
  // 19th of 207 at BCS 26/27, Surakarta: https://decklog-en.bushiroad.com/view/1SGYV
  {
    id: 'chronojet',
    line: 'chrono',
    name: 'Chronojet',
    nation: 'dark-states',
    pitch: 'Stride every turn, until your opponent can hardly guard against you.',
    style: 'Control',
    difficulty: 2,
    strength: 66,
    tips: [
      'Stride every turn from the moment you can, and pay with a grade 3 card: Noctursio then draws a card, and Balih can come to the field.',
      'After its attack, Nextage can go back for one Counter-Blast, a card from hand, and a second Nextage turned face up. Chronojet then attacks again, and from hand only grade 0 cards can guard against it.',
      'Mystery-flare turns up a card in the G zone. If five are face up there then, it gives you an additional turn for four cards of different grades from hand. Steam Breath Dragon counts as any grade from 0 to 3.',
      'Ignis cannot be ridden in this deck, but keep it in hand: when you reveal it, Noctursio guards with 15,000.',
    ],
    cover: 'DZ-SS15/15thSP05',
    ride: ['D-SS03/004', 'DZ-SS15/15thSP07', 'DZ-SS15/15thSP06', 'DZ-SS15/15thSP05', 'DZ-TD01/005'],
    main: {
      'D-BT13/004': 1, // Demonic Jewel True Dragon, Drajeweled Ignis
      'D-SS03/001': 2, // Chronojet Dragon
      'D-BT13/005': 4, // Soul Funeral Dragon, Noctursio
      'DZ-SS15/LG13': 2, // Steam Fighter, Balih
      'D-BT10/006': 4, // Black Sky Thunder Quaking Queen, Leimina
      'DZ-SS15/FFR09': 3, // Upstream Dragon
      'DZ-SS15/031': 2, // Corpse Hunting Rend Cataclysm, Roveena & Zuin
      'DZ-SS15/LG14': 1, // Steam Fighter, Amber
      'DZ-SS15/LG16': 4, // Steam Breath Dragon
      'DZ-SS15/LG15': 3, // Steam Scara, Gigi
      'DZ-SS01/006': 2, // Timeturner Dragon, Clockwize
      'D-SS05/003': 1, // Forbidoll Surrogate
      'DZ-BT15/027': 1, // Mystery Creepy Artillery
      'D-SS03/008': 4, // Steam Maiden, Arlim
      'D-BT07/WO01': 1, // Terrifying Wicked Dragon King, Vamfrieze
      'DZ-SS15/LG28': 4, // Steam Battler, Dadasig
      'DZ-SS15/LG29': 3, // Stomach Clock Gear Rabbit
      'D-BT11/EX07': 1, // Afterglow, Moca Aoba
      'D-BT02/035': 3, // Diabolos Girls, Natalia
      'DZ-SS15/LG31': 4, // Steam Maiden, Uluru
    },
    stride: {
      'DZ-SS15/FFR07': 4, // Chronodragon Nextage
      'DZ-SS15/LG12': 3, // Interdimensional Dragon, Mystery-flare Dragon
      'D-SS03/018': 2, // Interdimensional Dragon, Faterider Dragon
    },
  },
  // 24th of 451 at Summer Festival 2026, Manila: https://decklog-en.bushiroad.com/view/2TDVM
  {
    id: 'harri',
    line: 'harri',
    name: 'Harri',
    nation: 'dark-states',
    pitch: 'Pull attackers out of your soul like rabbits out of a hat, and make them vanish again.',
    style: 'Many attacks',
    difficulty: 3,
    strength: 48,
    tips: [
      'Pay for Lunatec with Megatrick: Harri then calls a unit from the soul without a Counter-Blast, and you can still play Megatrick from the drop zone.',
      'Stride Lunatec first, because Dragon Masquerade needs a second G unit face up. Keep a Harri in hand, as only that pays for Dragon Masquerade.',
      'Attack with your rear-guards first. Dragon Masquerade then trades two of them for two units from the soul and puts two of your opponent’s into their soul.',
      'Units called by Magia go back into the soul at the end of the turn. From there, Fancy Night Parade can call one as a guardian for two Energy.',
    ],
    cover: 'DZ-SS02/001',
    ride: ['DZ-SS02/004', 'DZ-SS02/003', 'DZ-SS02/002', 'DZ-SS02/001', 'DZ-TD01/005'],
    main: {
      'DZ-SS02/001': 2, // Masked Magician, Harri
      'DZ-SS02/005': 2, // Flying Manticore
      'DZ-BT03/024': 2, // Showered Applause Dragon
      'DZ-SS01/Re09': 3, // Steam Performer, Tougue
      'DZ-SS01/Re08': 2, // Servant Falcracia
      'DZ-BT01/005': 2, // Steam Gunner, Tizkar
      'D-BT10/006': 2, // Black Sky Thunder Quaking Queen, Leimina
      'DZ-BT09/006': 3, // Direful Doll, Finley
      'D-PR/722': 3, // Opener of Heart, Philya
      'D-BT03/075': 1, // Evil Eye of Prohibition, Quen Lu
      'D-PR/1016': 4, // Sparkling Megatrick of the Crescent Moon
      'DZ-BT01/096': 3, // Fancy Night Parade!
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-SS02/011': 3, // Darkside Mirror Master
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'D-SS05/040': 4, // Swanky Enthraller
      'DZ-TD02/014': 4, // Direful Doll, Bethany
      'D-BT02/035': 3, // Diabolos Girls, Natalia
      'D-SS05/043': 3, // Gambling Juggler
      'D-BT05/025': 1, // Incorruptible Holy Light, Eufha
    },
    stride: {
      'DZ-SS02/017': 4, // Dragon Masquerade, Harri
      'DZ-SS02/018': 4, // Jester Demonic Dragon, Lunatec Dragon
    },
  },
  // 29th of 282 at Summer Festival 2026, Manchester: https://decklog-en.bushiroad.com/view/4YN6R
  {
    id: 'dollmaster',
    line: 'dollmaster',
    name: 'Direful Dolls',
    nation: 'dark-states',
    pitch: 'Call a crowd of dolls from your soul, and send them to protect you later on.',
    style: 'Swarm',
    difficulty: 2,
    strength: 51,
    tips: [
      'Androld calls as many dolls from the soul as the grade of your opponent’s vanguard. Have three there first, as three at once add a drive check.',
      'Fill the soul with dolls: Consolata puts one there from the deck, Giliola one from hand, and the set order two from the drop zone.',
      'Let Giliola and Tarquinia be bound after their attacks for 10,000 power. Each time Androld is attacked, a bound doll guards it at no cost.',
      'Keep a doll in the soul for Provvidenza. After its attack, bind it for three Energy to call a different doll, which can attack as well.',
    ],
    cover: 'DZ-BT01/004',
    ride: ['DZ-BT01/094', 'DZ-BT01/091', 'DZ-BT01/088', 'DZ-BT01/004', 'DZ-TD01/005'],
    main: {
      'DZ-BT01/004': 2, // Direful Doll Master, Androld
      'D-PR/1074': 1, // Direful Doll, Ethelreda
      'DZ-BT14/052': 4, // Direful Doll, Giliola
      'DZ-BT01/032': 4, // Direful Doll, Provvidenza
      'DZ-SS08/Re08': 2, // Direful Doll, Tarquinia
      'DZ-BT09/006': 4, // Direful Doll, Finley
      'DZ-BT08/025': 4, // Direful Doll, Consolata
      'DZ-BT14/027': 3, // Direful Doll, Concetta
      'DZ-BT05/027': 2, // Direful Doll, Bartolomea
      'DZ-SS15/Re17': 4, // For Now, Forget the Passage of Time
      'DZ-BT13/083': 3, // Steam Maiden, Zaktu
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'D-SS05/040': 4, // Swanky Enthraller
      'DZ-TD02/014': 4, // Direful Doll, Bethany
      'D-BT02/035': 3, // Diabolos Girls, Natalia
      'D-SD02/014': 4, // Diabolos Girls, Arianna
    },
  },
  // 4th of 340 at Summer Festival 2026, Houston: https://decklog-en.bushiroad.com/view/2H5SR
  {
    id: 'odium',
    line: 'odium',
    name: 'Liael=Odium',
    nation: 'dark-states',
    pitch: 'Collect gauges until the clock stops, then take a second turn in a row.',
    style: 'Combo',
    difficulty: 3,
    strength: 52,
    tips: [
      'Attack with your rear-guards first. When Odium attacks, it can put one of them down as a gauge and gets Triple Drive, for one Soul-Blast.',
      'Put down Distorted Bane as a gauge whenever you can. Each one gives your front row rear-guards 5,000 power on your turn.',
      'With five gauges the Divine Skill gives you an additional turn for two cards from hand. It has no main phase: leave good attackers on the field.',
      'Riding Animus over Odium counts as a persona ride and keeps Odium’s abilities. Once the additional turn is over, it can stand up a rear-guard on each of your turns for three Energy.',
    ],
    cover: 'DZ-BT05/005',
    ride: ['D-BT09/072', 'DZ-BT05/082', 'DZ-BT05/080', 'DZ-BT05/005', 'DZ-TD01/005'],
    main: {
      'DZ-BT05/004': 4, // Anachronous Dragon
      'DZ-BT13/006': 3, // One Who Bears Resolve and Sin, Liael=Animus
      'DZ-BT13/007': 4, // Sky-engraving Decree, Urut&Luael
      'DZ-BT07/005': 3, // Colorful Magician, Rayvos
      'DZ-SS15/028': 2, // Dream Sky Mutual Love, Naama & Samaell
      'DZ-BT10/006': 3, // Tickdown Dragon
      'DZ-SS15/009': 2, // Eldritch Dragon, Miderotgd
      'DZ-BT13/037': 2, // Steam Performer, La-era
      'DZ-BT02/025': 2, // Avarice Wrester
      'DZ-BT05/051': 4, // Distorted Bane
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-BT06/043': 3, // Repelled Malice Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'DZ-SS01/002': 1, // Spiritual King of Nightsky, Nyxlaszelia
      'D-BT03/036': 4, // Stem Deviate Dragon
      'D-SD02/011': 4, // Diabolos Girls, Maimai
      'D-BT02/035': 3, // Diabolos Girls, Natalia
      'D-BT05/WO01': 4, // Sensuality Elixir, Faevronia
    },
  },
  // 67th of 168 at BCS 26/27, Malpensa: https://decklog-en.bushiroad.com/view/11QS1
  {
    id: 'artisaria',
    line: 'artisaria',
    name: 'Artisaria "Fantôme"',
    nation: 'dark-states',
    pitch: 'Play a second battle phase in the same turn when the show already seems over.',
    style: 'Many attacks',
    difficulty: 3,
    strength: 36,
    tips: [
      'The whole front row has to be at rest after Artisaria’s attack, or there is no second battle phase: attack with all of them before it.',
      'Rest a rear-guard every turn to put a FuzzTiMeR into the order zone. When a battle phase begins, each FuzzTiMeR stands up a rested rear-guard.',
      'With three FuzzTiMeRs in the order zone, one of them can stand up Artisaria instead, so that it attacks in both battle phases.',
      'Each second battle phase takes one Counter-Blast and one of your four Crimson Moonlights. Play it first, as it can be bound from the drop zone.',
    ],
    cover: 'DZ-BT16/004',
    ride: ['DZ-BT16/089', 'DZ-BT16/085', 'DZ-BT16/082', 'DZ-BT16/004', 'DZ-TD01/005'],
    main: {
      'DZ-BT16/004': 3, // Steam Diva, Artisaria "Fantôme"
      'DZ-BT16/006': 4, // Steam Blader, Shrikt
      'DZ-BT14/006': 3, // Steam Maiden, Spiral Cutie
      'DZ-BT16/053': 2, // Steam Fighter, Pilial
      'DZ-BT16/026': 4, // Steam Fighter, Marbity
      'DZ-BT16/028': 4, // Ice Frost Mage, Laron
      'DZ-BT13/055': 4, // Crimson Moonlight
      'DZ-BT16/054': 4, // TicK-TacK, FuzzTiMeR
      'DZ-BT15/027': 1, // Mystery Creepy Artillery
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-SS03/008': 3, // Steam Maiden, Arlim
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'D-BT11/EX14': 4, // Pastel*Palettes, Maya Yamato
      'D-BT11/EX24': 4, // Hello, Happy World! Kanon Matsubara
      'DZ-BT16/029': 3, // Sneering Puppeteer
      'D-BT05/025': 2, // Incorruptible Holy Light, Eufha
      'DZ-BT12/EX12': 2, // 10th anniv Pastel*Palettes, Hina Hikawa
    },
  },
  // 22nd of 232 at BCS 26/27, Kissimmee: https://decklog-en.bushiroad.com/view/1HURP
  {
    id: 'gabwelius',
    line: 'gabwelius',
    name: 'Gabwelius',
    nation: 'dark-states',
    pitch: 'Trade rear-guards that have attacked for better ones from the drop zone.',
    style: 'Combo',
    difficulty: 3,
    strength: 65,
    tips: [
      'Attack with two rear-guards first. Gabwelius then trades them for two units from the drop zone in one column: an attacker and one to boost it.',
      'Discard Resilience Dragon when you ride, or guard with it. When Gabwelius calls it from the drop zone, it attacks with one more critical.',
      'Play a Crimson Moonlight every turn and bind it from the drop zone for the Fantôme Skill. Fruition Dragon and Spiral Cutie search for one.',
      'The Fantôme Skill takes the power or the critical from the next critical trigger in your opponent’s drive checks. Your vanguard gets it on your next turn.',
    ],
    cover: 'DZ-BT14/005',
    ride: ['DZ-BT14/089', 'DZ-BT14/088', 'DZ-BT14/082', 'DZ-BT14/005', 'DZ-TD01/005'],
    main: {
      'DZ-BT14/005': 3, // Demonic Lord Dragon, Gabwelius "Fantôme"
      'DZ-BT16/005': 4, // Resilience Dragon
      'D-BT11/FFR06': 3, // Famed Blazing Demonic Lady, Oriens
      'DZ-BT14/008': 3, // Reverent Dagger Dragon
      'DZ-BT14/006': 2, // Steam Maiden, Spiral Cutie
      'D-PR/722': 4, // Opener of Heart, Philya
      'DZ-BT16/025': 3, // Virtuous Dragon
      'DZ-BT16/028': 3, // Ice Frost Mage, Laron
      'DZ-BT13/055': 4, // Crimson Moonlight
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT13/083': 3, // Steam Maiden, Zaktu
      'DZ-BT01/058': 1, // Ridicule Disrupter
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'DZ-SS15/LG28': 4, // Steam Battler, Dadasig
      'DZ-SS15/LG29': 4, // Stomach Clock Gear Rabbit
      'D-BT02/035': 3, // Diabolos Girls, Natalia
      'DZ-SS15/LG31': 4, // Steam Maiden, Uluru
    },
  },
  // 209th of 451 at Summer Festival 2026, Manila: https://decklog-en.bushiroad.com/view/2LMKM
  {
    id: 'luquier',
    line: 'luquier',
    name: 'Luquier',
    nation: 'dark-states',
    pitch: 'Call a whole circus out of your soul for one great parade.',
    style: 'Swarm',
    difficulty: 2,
    strength: 20,
    tips: [
      'Venus Luquier calls one unit of every grade from the soul for three Energy and a card from hand. Jovial Juggler can be chosen as the grade 0.',
      'Attack with two rear-guards first, as they pay for the attack of Venus Luquier. It draws a card and has one more critical against a grade 3 vanguard.',
      'Keep a Dragon Tamer Luquier in the soul, which Tougue can fetch: against a grade 3 vanguard, it gives your whole front row 5,000 power.',
      'Pay for Venus Luquier with Silver Thorn Servants, as it can be played from the soul. When your vanguard attacks, the chosen rear-guard then changes places with a Pale Moon unit there.',
    ],
    cover: 'DZ-BT03/007',
    ride: ['D-BT08/069', 'D-BT11/FR11', 'D-BT08/004', 'DZ-BT03/007', 'DZ-TD01/005'],
    main: {
      'DZ-BT03/007': 3, // Silver Thorn Dragon Empress, Venus Luquier
      'DZ-BT03/024': 4, // Showered Applause Dragon
      'D-BT08/003': 2, // Silver Thorn Dragon Tamer, Luquier
      'DZ-SS01/Re09': 4, // Steam Performer, Tougue
      'D-BT08/004': 2, // Silver Thorn, Rising Dragon
      'DZ-SS15/Re15': 4, // Stab Magician, Knilfade
      'DZ-BT06/008': 3, // Doreen the Thruster
      'D-BT08/020': 3, // Silver Thorn, Breathing Dragon
      'D-BT11/FR11': 1, // Jovial Juggler
      'D-BT08/041': 3, // Hurry and Join, Silver Thorn Servants
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT01/058': 4, // Ridicule Disrupter
      'D-BT01/016': 1, // Hades Dragon Deity of Resentment, Gallmageheld
      'DZ-TD02/014': 4, // Direful Doll, Bethany
      'D-TD02/012': 4, // Connected Rampage, Clenn
      'D-BT02/035': 1, // Diabolos Girls, Natalia
      'D-BT04/041': 2, // Rouse Wildmaster, Riley
      'DZ-TD02/017': 4, // Joyful Songstar
    },
  },
  // 39th of 232 at BCS 26/27, Kissimmee: https://decklog-en.bushiroad.com/view/71C6D
  {
    id: 'alcasal',
    line: 'alcasal',
    name: 'Alcasal',
    nation: 'dark-states',
    pitch: 'Play orders from the queen, and call guests from your soul for a second wave of attacks.',
    style: 'Combo',
    difficulty: 2,
    strength: 45,
    tips: [
      'Each ride of the grade 3 Alcasal finds a Queen’s Order, a persona ride two. Call Emilie first, and Signalize Queen’s Order costs no Counter-Blast.',
      'Put Orzeil into the soul with the Queen’s Fort. When you ride a grade 3 Alcasal, it comes to the field for three Energy, and its boost adds a drive check.',
      'Attack with your rear-guards first. Alcasal’s attack then calls units from the soul to their circles: two against a grade 3 vanguard, but only with different names.',
      'Let Alcasal’s attack call Lielua to the column of Venesgalza, which can become its Arma gauge and adds up to 2,000 power for every card in the soul.',
    ],
    cover: 'DZ-BT12/005',
    ride: ['DZ-BT12/085', 'DZ-BT12/084', 'DZ-BT12/079', 'DZ-BT12/005', 'DZ-TD01/005'],
    main: {
      'DZ-BT12/005': 3, // Eternal Idea Alcasal
      'DZ-BT16/052': 4, // Crimson Glower, Emilie
      'DZ-BT12/006': 3, // Demonic Sword of Awakening, Welkaina
      'DZ-BT12/047': 2, // Lielua
      'DZ-SS08/002': 1, // Depravity Funeral Judgment, Valack
      'D-BT01/069': 1, // Selfish Engraver
      'D-PR/722': 4, // Opener of Heart, Philya
      'DZ-BT16/027': 3, // Rose Flame Demonic Lady, Orzeil
      'DZ-BT12/026': 3, // Penetration Gargoyle, Venesgalza
      'DZ-BT12/049': 3, // Signalize Queen's Order
      'DZ-BT12/050': 2, // Vitalize Queen's Shield
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-BT01/058': 3, // Ridicule Disrupter
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'D-BT03/036': 4, // Stem Deviate Dragon
      'D-SD02/011': 4, // Diabolos Girls, Maimai
      'DZ-BT06/028': 3, // Strange Noise of Ruin, Aduro
      'D-BT05/025': 2, // Incorruptible Holy Light, Eufha
      'D-BT05/WO01': 2, // Sensuality Elixir, Faevronia
    },
  },
  // 115th of 515 at BCS 26/27, Pasadena: https://decklog-en.bushiroad.com/view/5JCMP
  {
    id: 'favrneel',
    line: 'favrneel',
    name: 'Favrneel',
    nation: 'dark-states',
    pitch: 'Make your opponent retire their own units, and stand up again once your soul is full.',
    style: 'Control',
    difficulty: 2,
    strength: 63,
    tips: [
      'Put a Rheingold into the soul: at the end of your turn it rides itself over Favrneel. Your front row then gets 10,000 power against a grade 3 vanguard.',
      'Discard Gnidalheiz when you ride, so that it goes into the soul. Once Favrneel is your vanguard, bind it to ride Rheingold from the deck at once.',
      'Bring the grades in the soul to thirteen, and your vanguard can stand up after its attack for two Counter-Blasts. Margars and Hrodis go there after attacking.',
      'Keep thirteen in your opponent’s turn as well: when your vanguard is attacked, a Margars bound from the soul takes 10,000 power from a rear-guard.',
    ],
    cover: 'D-SS07/001',
    ride: ['D-BT09/072', 'DZ-BT15/076', 'DZ-BT15/071', 'D-SS07/001', 'DZ-TD01/005'],
    main: {
      'DZ-BT15/005': 4, // Aegisvelm Dragon
      'DZ-BT06/007': 4, // Purgatory Great Dragon Emperor, Favrneel Rheingold
      'D-SS07/008': 2, // Purgatory Baron, Hrodis
      'DZ-BT15/026': 4, // Fatale Demonic Spearman, Margars
      'DZ-BT15/045': 4, // Gnidalheiz Chimera
      'DZ-SS08/002': 1, // Depravity Funeral Judgment, Valack
      'D-PR/722': 4, // Opener of Heart, Philya
      'DZ-BT12/027': 4, // Stacked Grand Erudition
      'DZ-BT15/027': 2, // Mystery Creepy Artillery
      'DZ-BT06/020': 1, // Fire Regalis
      'D-BT06/043': 3, // Repelled Malice Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'DZ-SS01/002': 1, // Spiritual King of Nightsky, Nyxlaszelia
      'D-BT03/036': 3, // Stem Deviate Dragon
      'D-BT11/EX28': 1, // Morfonica, Nanami Hiromachi
      'D-BT02/035': 3, // Diabolos Girls, Natalia
      'DZ-BT16/029': 4, // Sneering Puppeteer
      'D-BT06/078': 3, // Direful Doll, Alexandra
      'D-SD02/014': 1, // Diabolos Girls, Arianna
    },
  },
  // Bushiroad's recipe, August 2026: https://en.cf-vanguard.com/deckrecipe/detail/dzbt15-amon
  {
    id: 'amon',
    line: 'amon',
    name: 'Amon',
    nation: 'dark-states',
    pitch: 'Fill your soul without end, and gain power with every card in it.',
    style: 'Power',
    difficulty: 2,
    strength: 29,
    tips: [
      'Fill the soul before you use Amon’s ability: ten cards add a drive check, fifteen take a card from your opponent’s hand, and twenty strengthen your front row rear-guards.',
      'Each Saraqael, Stil Vampir, Doreen, and Amon you call as a rear-guard lets your vanguard put a card from the drop zone into the soul. Choose Inferno Ritual, as it can be played from there next turn.',
      'Pay three Energy once to let Saraqael attack. Against a grade 3 vanguard, attack with it before Amon: for one Counter-Blast, it then stands up again.',
      'Against a grade 3 vanguard, Stil Vampir puts a weak rear-guard on your opponent’s vanguard circle for a turn. It needs a second copy in the soul or drop zone.',
    ],
    cover: 'DZ-BT15/007',
    ride: ['DZ-BT15/077', 'DZ-BT15/073', 'DZ-BT15/070', 'DZ-BT15/007', 'DZ-TD01/005'],
    main: {
      'DZ-BT15/007': 3, // Demon World Marquis, Amon
      'DZ-BT15/006': 4, // Stil Vampir
      'DZ-BT07/005': 4, // Colorful Magician, Rayvos
      'DZ-BT15/025': 4, // Imprisoned Fallen Angel, Saraqael
      'D-BT11/FFR06': 4, // Famed Blazing Demonic Lady, Oriens
      'DZ-BT06/008': 4, // Doreen the Thruster
      'D-BT06/006': 4, // Direful Doll, Amandine
      'DZ-BT15/049': 2, // Inferno Ritual
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT01/058': 3, // Ridicule Disrupter
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/016': 1, // Hades Dragon Deity of Resentment, Gallmageheld
      'D-BT03/036': 4, // Stem Deviate Dragon
      'DZ-TD02/014': 3, // Direful Doll, Bethany
      'DZ-BT06/028': 4, // Strange Noise of Ruin, Aduro
      'DZ-TD02/017': 4, // Joyful Songstar
    },
  },
  // 9th of 328 at Summer Festival 2026, Rosemont: https://decklog-en.bushiroad.com/view/4TPY7
  {
    id: 'heartluru',
    line: 'heartluru',
    name: 'Heartluru',
    nation: 'dark-states',
    pitch: 'Bring toys to life and let them stand up for another round.',
    style: 'Swarm',
    difficulty: 2,
    strength: 76,
    tips: [
      'Play Toys Are Made for Children every turn. With two in the order zone, Heartluru’s attack stands up one toy in the front row, with four both.',
      'Attack with both front row toys before Heartluru. Each one that it stands up has 10,000 more power.',
      'Blavyloss belongs front left, Giant Fluffy front right, Sparkly Bunny back left, and Block Horse back right. Only there do all their abilities work.',
      'For three Energy, Heartluru calls as many toys from the soul as you have set orders. When you play the orders, toys can go there.',
    ],
    cover: 'DZ-BT09/004',
    ride: ['DZ-BT09/081', 'DZ-BT09/076', 'DZ-BT09/075', 'DZ-BT09/004', 'DZ-TD01/005'],
    main: {
      'DZ-BT09/004': 3, // Sugary and Scary Land, Heartluru
      'DZ-BT09/024': 4, // Giant Fluffy
      'DZ-BT09/005': 4, // Toys Monster, Blavyloss
      'DZ-BT09/048': 4, // Block Horse
      'DZ-BT09/080': 4, // Sparkly Bunny
      'DZ-BT12/007': 3, // Fashion Doll, Ruby Rouge
      'D-PR/722': 2, // Opener of Heart, Philya
      'DZ-BT02/025': 1, // Avarice Wrester
      'DZ-BT09/050': 4, // Toys Are Made for Children
      'DZ-BT06/020': 1, // Fire Regalis
      'D-BT01/036': 3, // Recusal Hate Dragon
      'DZ-SS01/004': 1, // Elementaria Sanctitude
      'DZ-SS01/002': 1, // Spiritual King of Nightsky, Nyxlaszelia
      'D-SD02/011': 4, // Diabolos Girls, Maimai
      'D-BT01/077': 4, // Flinty Slasher
      'D-BT02/035': 3, // Diabolos Girls, Natalia
      'D-BT05/025': 2, // Incorruptible Holy Light, Eufha
      'D-BT05/WO01': 2, // Sensuality Elixir, Faevronia
    },
  },
  // 102nd of 354 at BCS 26/27, Philadelphia: https://decklog-en.bushiroad.com/view/5UDUM
  {
    id: 'seza',
    line: 'seza',
    name: 'Seza',
    nation: 'dark-states',
    pitch: 'Trade your prisoners for cards and power, and attack twice with your vanguard.',
    style: 'Combo',
    difficulty: 2,
    strength: 57,
    tips: [
      'Once per turn, put a Prisoner from the field into the soul to draw two cards. Take Myun if the soul has none, otherwise Chentro or Mamen, which have already helped when you called them.',
      'Keep different Prisoners in the soul, above all Myun. When Seza attacks, it can Soul-Blast Myun: for three Energy, an opposing rear-guard attacks its own vanguard and then goes to the bottom of the deck.',
      'Discarded Prisoners are not lost. Pasia calls one from the drop zone for two Soul-Blasts, and that one goes into the soul at the end of the turn. Flauros puts one there at once: attack the vanguard with it before Seza.',
      'For one Counter-Blast, Seza stands up after its attack, but without drive checks. Ima on the field can go into the soul then and gives it one. Bind two Seza cards from the drop zone to call Ima from there.',
    ],
    cover: 'DZ-BT17/004',
    ride: ['DZ-BT17/089', 'DZ-BT17/087', 'DZ-BT17/084', 'DZ-BT17/004', 'DZ-TD01/005'],
    main: {
      'DZ-BT17/004': 3, // Torrent of Great Sin, Seza
      'DZ-BT17/019': 4, // Secret Great Sin Heroine, Myun
      'DZ-BT17/026': 4, // Rookie Jailer, Pasia
      'DZ-BT17/025': 3, // Mamen of Flagellation Sin
      'DZ-SS11/008': 2, // Phantom Aria Demonic Lady, Flauros
      'DZ-BT17/006': 4, // Utopia Fragment, Ima
      'D-BT04/006': 4, // Brainwash Swirler
      'DZ-BT17/054': 3, // Chentro of Severed Beginnings Sin
      'DZ-BT17/088': 2, // Enkalo of Pulverizing Sin
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-BT13/083': 3, // Steam Maiden, Zaktu
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/016': 1, // Hades Dragon Deity of Resentment, Gallmageheld
      'D-BT01/077': 4, // Flinty Slasher
      'D-PR/1039': 3, // Divine Skill! Hikari Myodo
      'D-BT03/036': 1, // Stem Deviate Dragon
      'D-BT02/035': 2, // Diabolos Girls, Natalia
      'D-PR/1043': 1, // Divinez, Hikari Myodo (Current)
      'D-BT01/080': 2, // Steam Scara, Mal-Nigal
      'D-BT05/025': 2, // Incorruptible Holy Light, Eufha
    },
  },
  // 157th of 434 at Summer Festival 2026, Long Beach: https://decklog-en.bushiroad.com/view/6ZL2X
  {
    id: 'crowind',
    line: 'crowind',
    name: 'Crowind',
    nation: 'dark-states',
    pitch: 'Swap two rear-guards for others from your deck at the very moment you need them.',
    style: 'Combo',
    difficulty: 3,
    strength: 53,
    tips: [
      'Attack with two rear-guards first. Crowind’s attack binds them and calls units with the same total grade from the deck: two grade 2 units bring Eternal Overload Colossus.',
      'Count the grades in the bind zone: at ten, Eternal Overload Colossus gains 20,000 power, at twenty it can attack twice, and at thirty it has another critical.',
      'Do not keep Eternal Overload Colossus in hand. Bind it for three Energy: that draws two cards and adds four to the grades in the bind zone.',
      'Once per turn, bind a card from the soul to put an opposing rear-guard on the bottom of the deck. For three Energy, Bilalama then comes from the drop zone.',
    ],
    cover: 'DZ-BT11/005',
    ride: ['DZ-BT11/084', 'DZ-BT11/081', 'DZ-BT11/076', 'DZ-BT11/005', 'DZ-TD01/005'],
    main: {
      'DZ-BT11/004': 4, // Eternal Overload Colossus
      'DZ-BT11/005': 3, // Temporal Fist Dragon, Crowind Dragon
      'DZ-BT11/047': 3, // Steam Gunner, Bilalama
      'DZ-BT13/004': 4, // All-crushing Revolution Colossus
      'DZ-SS11/008': 2, // Phantom Aria Demonic Lady, Flauros
      'DZ-SS08/002': 1, // Depravity Funeral Judgment, Valack
      'DZ-SS08/FFR05': 1, // Gear Goat of Aperture Leaping
      'DZ-SS08/023': 4, // Gear Parrot of Eternal Glory
      'DZ-BT11/026': 3, // Steam Shooter, Amytis
      'DZ-BT03/008': 3, // Illusory Lantern Demonic Lady, Forcalor
      'D-BT12/FFR06': 1, // Purple Jeweled Beast, Almethys
      'D-SS05/003': 1, // Forbidoll Surrogate
      'DZ-BT01/058': 3, // Ridicule Disrupter
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'DZ-TD02/014': 4, // Direful Doll, Bethany
      'D-BT06/075': 3, // Lively Breath Dragon
      'DZ-BT01/143': 1, // Light Elemental, Pachiri
      'D-BT02/035': 3, // Diabolos Girls, Natalia
      'D-BT06/078': 4, // Direful Doll, Alexandra
    },
  },
  // 151st of 163 at BCS 25/26, Mexico City: https://decklog-en.bushiroad.com/view/17Q6E
  {
    id: 'nino',
    line: 'nino',
    name: 'Nino Nakano',
    nation: 'dark-states',
    pitch: 'Attack again each time your opponent manages to guard against you.',
    style: 'Many attacks',
    difficulty: 2,
    strength: 49,
    tips: [
      'If the attack of Nino does not hit, one Counter-Blast stands it up again, with one drive check. Love Means Full Speed Ahead does so for one Counter-Blast and a Quintuplet from the drop zone.',
      'Attack with Honeymooning with Everyone last. The first attack of a Quintuplet that does not hit gives it 5,000 power until the end of the turn, or 10,000 with five different names in your memory.',
      'With six different names in your memory, the first attack of Nino deals two damage. Opening Act looks for another card when you call it, and the crest does so every turn for one Soul-Blast.',
      'Play Memories of School Festival with three different names in your memory: it then calls a Quintuplet from the drop zone. With seven, the Quintuplets beside Nino gain 15,000 power that turn.',
    ],
    cover: 'DZ-BT02/EX03',
    ride: ['D-PR/291', 'DZ-BT02/EX16', 'DZ-BT02/EX15', 'DZ-BT02/EX03', 'DZ-TD01/005'],
    main: {
      'DZ-BT02/EX03': 3, // The Quintessential Quintuplets, Nino Nakano
      'DZ-BT02/EX04': 4, // Love Means Full Speed Ahead, Nino Nakano
      'DZ-BT02/EX15': 3, // Honeymooning with Everyone, Nino Nakano
      'DZ-BT02/EX17': 4, // Opening Act, Nino Nakano
      'DZ-BT02/EX16': 3, // Night After School Festival, Nino Nakano
      'D-BT07/021': 2, // Falcate Performer
      'D-TD02/017': 2, // Friend of the Netherworld, Ling
      'D-PR/291': 3, // The Quintessential Quintuplets
      'DZ-BT02/EX18': 4, // Memories of School Festival for "Nino Nakano"
      'D-BT08/033': 1, // Gratias Gradale
      'DZ-BT03/068': 1, // Walk the Dark!
      'D-BT01/036': 3, // Recusal Hate Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT07/WO01': 1, // Terrifying Wicked Dragon King, Vamfrieze
      'DZ-TD02/014': 4, // Direful Doll, Bethany
      'D-SD02/011': 2, // Diabolos Girls, Maimai
      'D-BT06/075': 1, // Lively Breath Dragon
      'DZ-TD02/016': 3, // Leaping Gear Lynx
      'D-BT02/035': 1, // Diabolos Girls, Natalia
      'DZ-TD02/017': 2, // Joyful Songstar
      'D-BT09/FR15': 1, // Direful Doll, Charmaine
      'D-SS02/SP12': 1, // Brilliant Floral, Uania
    },
  },
];

export default decks;
