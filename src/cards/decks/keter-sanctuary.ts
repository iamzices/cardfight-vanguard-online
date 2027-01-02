import type { StarterDeck } from './types.ts';

const decks: StarterDeck[] = [
  // 165th of 504 at BCS 25/26, Duluth: https://decklog-en.bushiroad.com/view/4251D
  {
    id: 'blaster-blade',
    line: 'blaster',
    name: 'Majesty Lord Blaster',
    nation: 'keter-sanctuary',
    pitch: 'Let a swordsman of light and one of darkness lend their strength to your vanguard.',
    style: 'Balanced',
    difficulty: 1,
    strength: 36,
    tips: [
      'Attack with Blaster Blade and Blaster Dark first. When Majesty attacks the vanguard, both go into the soul beneath Majesty: Blade retires a unit of your opponent, and Dark adds a drive check.',
      'While both are in the soul, Majesty deals two damage. Blade is there from the start because you rode over it, so Dark is all you need. When a cost takes cards from the soul, choose others.',
      'Put Cordiela behind Majesty. After boosting, it calls Blade and Dark from the soul into one column for one Counter-Blast, ready for another attack.',
      'Keep Blaster Blade, The Vanguard in hand. After Majesty’s attack, ride it for one Counter-Blast and attack again. Then Majesty returns with 18,000 power.',
    ],
    cover: 'D-BT05/004',
    ride: ['D-BT05/083', 'D-BT05/051', 'D-BT05/005', 'D-BT05/004', 'DZ-TD01/005'],
    main: {
      'D-BT05/004': 3, // Majesty Lord Blaster
      'DZ-SS08/FFR12': 4, // Blaster Blade, The Vanguard!!!
      'D-SS05/Re44': 4, // Knight of Inheritance, Emmeline
      'D-BT02/046': 4, // Blaster Dark
      'DZ-BT02/031': 2, // Ghastliness Dragon
      'D-BT05/005': 1, // Blaster Blade
      'D-SS12/110': 4, // Knight of Old Fate, Cordiela
      'DZ-SS08/Re23': 4, // Ordeal Dragon
      'DZ-BT12/Re06': 2, // Cerrgaon
      'DZ-SS07/019': 1, // Shroud in Darkness
      'D-BT04/108': 1, // Blessing of the Hell Dragon
      'D-BT01/049': 3, // Aegismare Dragon
      'DZ-SS05/CR30': 1, // "Usotsuki! Gokuoh-kun" Gokuoh
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'D-BT03/047': 4, // Blade Feather Dragon
      'D-SD03/011': 4, // Knight of Heavenly Hammer, Gurgant
      'D-BT02/048': 3, // Bard of Heavenly Song, Alpacc
      'D-BT05/034': 3, // Invigorate Sage
      'D-SD03/014': 1, // Healer of Heavenly Staff, Arshes
    },
  },
  // 12th of 232 at BCS 26/27, Kissimmee: https://decklog-en.bushiroad.com/view/5BUDP
  {
    id: 'phantom-blaster',
    line: 'ren',
    name: 'Phantom Blaster',
    nation: 'keter-sanctuary',
    pitch: 'Give up your own units to retire your opponent’s, and win with one mighty blow.',
    style: 'Aggressive',
    difficulty: 2,
    strength: 61,
    tips: [
      'Each turn, for one Counter-Blast and two rear-guards with a Ren icon, Phantom Blaster Dragon retires a unit, gains 10,000 power, and deals two damage.',
      'Attack with Blaster Dark first. When the vanguard attacks, one Soul-Blast stands Dark up, with drive checks if the vanguard’s ability retired two units this turn.',
      'You want a Blaster Dark in the front row every turn. Javelin fetches one and Macha calls one, for one Counter-Blast each.',
      'Nemain counts as two units when you retire it for the vanguard. Charon comes back from the drop zone for one Soul-Blast, so discard it early.',
    ],
    cover: 'DZ-BT15/012',
    ride: ['D-BT02/106', 'DZ-BT15/090', 'DZ-BT15/034', 'DZ-BT15/012', 'DZ-TD01/005'],
    main: {
      'DZ-BT15/012': 3, // Phantom Blaster Dragon
      'DZ-BT15/014': 4, // Skull Witch, Nemain
      'DZ-BT15/013': 3, // Darkness Maiden, Macha
      'DZ-BT15/034': 3, // Blaster Dark
      'DZ-BT12/Re06': 4, // Cerrgaon
      'DZ-BT15/035': 3, // Black Sage, Charon
      'DZ-SS15/018': 3, // Knight of the Allnight, Ethnya
      'DZ-BT06/015': 3, // Battle Sister, Cocoa
      'DZ-BT12/Re07': 3, // The Nebula Knight's Path to Reach for the Stars
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-BT15/057': 3, // Dark Shield, Mac Lir
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'DZ-BT15/093': 4, // Grim Reaper
      'DZ-BT15/094': 4, // Darkside Trumpeter
      'D-BT02/048': 3, // Bard of Heavenly Song, Alpacc
      'DZ-BT15/096': 4, // Abyss Healer
    },
  },
  // 60th of 150 at Summer Festival 2026, Melbourne: https://decklog-en.bushiroad.com/view/61NPB
  {
    id: 'bastion',
    line: 'bastion',
    name: 'Bastion',
    nation: 'keter-sanctuary',
    pitch: 'Fill the field with heavy hitters, and stand them up again after they have attacked.',
    style: 'Power',
    difficulty: 1,
    strength: 61,
    tips: [
      'Attack with a rear-guard first and with Bastion Accord after it. Accord then stands that unit up, and it attacks a second time.',
      'Illtyyd behind that rear-guard stands up with it and boosts again, but goes into the soul at the end of the turn.',
      'Keep a Bastion card in hand. Against a grade 3 vanguard, the unit that Accord stands up can discard it, for one Counter-Blast, to perform drive checks.',
      'Ride Bastion Prime, a grade 4, over Accord. If its drive check shows grade 3 or greater, a Bastion card from hand or soul stands all grade 3 rear-guards up, even Balancy and Owl.',
    ],
    cover: 'D-BT12/010',
    ride: ['D-BT13/088', 'DZ-BT04/098', 'DZ-BT04/096', 'D-BT12/010', 'DZ-TD01/005'],
    main: {
      'D-BT04/010': 4, // Apex-surpassing Sword, Bastion Prime
      'D-BT12/010': 3, // Sword of the Nation, Bastion Accord
      'DZ-BT10/011': 4, // Perfect Surgery, Ascelael
      'DZ-SS15/Re24': 4, // Knight of True Shot, Illtyyd
      'D-SS05/008': 3, // Divine Knight of Deeply-laid Strategems, Sajess
      'DZ-BT10/032': 4, // Heavenly Staff Conjurer, Balancy
      'DZ-SS01/FFR08': 4, // Sapient Owl
      'DZ-BT12/Re07': 3, // The Nebula Knight's Path to Reach for the Stars
      'D-SS05/003': 1, // Forbidoll Surrogate
      'DZ-BT13/093': 4, // Knight of Enclasp Wings, Lapinio
      'D-BT06/WO01': 1, // True Arbiter Dragon of Hundred Swords, Duralvalse
      'D-SS05/051': 4, // Knight of Orderly Bow, Llyvarch
      'D-SD03/011': 4, // Knight of Heavenly Hammer, Gurgant
      'D-BT02/048': 3, // Bard of Heavenly Song, Alpacc
      'D-SD03/014': 4, // Healer of Heavenly Staff, Arshes
    },
  },
  // 2nd of 515 at BCS 26/27, Pasadena: https://decklog-en.bushiroad.com/view/4GUFB
  {
    id: 'rezael',
    line: 'rezael',
    name: 'Rezael',
    nation: 'keter-sanctuary',
    pitch: 'Bring fallen units back in the middle of the battle, and let your vanguard attack twice.',
    style: 'Many attacks',
    difficulty: 2,
    strength: 73,
    tips: [
      'Attack with your rear-guards first. When Rezael attacks, it calls two units from the drop zone in their place, so discard good units when you ride.',
      'Fated One calls two units of different grades, together no higher than your damage. Veritas, the grade 4 to ride next, calls any two different units of grade 2 or greater.',
      'Let Veritas call Hraesvelz into the front row. After the battle it can rest to stand Veritas up, if two other Mythisch cards lie in the drop zone.',
      'Once per match, the Divine Skill adds a drive check. Use it before you are close to defeat: afterwards a trigger in your damage check can save you from the sixth damage.',
    ],
    cover: 'DZ-BT01/010',
    ride: ['DZ-TD04/004', 'DZ-BT17/105', 'DZ-BT17/102', 'DZ-BT01/010', 'DZ-TD01/005'],
    main: {
      'DZ-BT17/010': 4, // Miracles of the Moon, Rezael Veritas
      'DZ-BT17/011': 3, // Mythisch of Twin Skies, Hraesvelz
      'DZ-BT14/014': 4, // Knight of Great Favor, Orcades
      'DZ-BT17/034': 3, // Flower Rain Angel
      'DZ-BT08/012': 2, // Mythisch of Miracles, Rifistor
      'DZ-BT01/011': 2, // Divine Sister, Biscotti
      'DZ-BT02/011': 1, // Knight of Bow Streaks, Nilberis
      'D-BT12/086': 1, // Knight of Lucidity, Blethyn
      'DZ-BT09/014': 4, // Dissection Angel
      'DZ-BT11/012': 2, // Wings of Lifebrook, Soel
      'D-BT12/012': 1, // Yellow Jeweled Beast, Tolpaz
      'DZ-BT12/Re07': 2, // The Nebula Knight's Path to Reach for the Stars
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT01/066': 3, // Bringer of Protection, Cethlan
      'DZ-SS01/004': 1, // Elementaria Sanctitude
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'D-BT03/047': 4, // Blade Feather Dragon
      'D-SD03/011': 3, // Knight of Heavenly Hammer, Gurgant
      'DZ-BT16/037': 4, // Sage of Index, Ideron
      'D-BT05/034': 2, // Invigorate Sage
      'DZ-TD04/017': 1, // Bringer of Distant Sounds, Araunus
      'D-SD03/014': 1, // Healer of Heavenly Staff, Arshes
    },
  },
  // 11th of 328 at Summer Festival 2026, Rosemont: https://decklog-en.bushiroad.com/view/2UJZ9
  {
    id: 'youthberk',
    line: 'youthberk',
    name: 'Youthberk',
    nation: 'keter-sanctuary',
    pitch: 'Attack, change into a new form in the middle of the turn, and attack again.',
    style: 'Combo',
    difficulty: 2,
    strength: 54,
    tips: [
      'After Rebuild has attacked, ride Exist from your hand. It stands, so your vanguard attacks a second time. At the end of the turn you change back.',
      'Attack with one rear-guard before Rebuild and save the other. Exist gives your front row 10,000 power and stands the first one up for three Energy.',
      'From the second time on, Exist gives 20,000 power instead of 10,000 and deals two damage, because the first one lies in your bind zone.',
      'You need an Exist every turn. Ednyfed looks for one, and Corino fetches one when you discard it, so pay for your rides with Corino.',
    ],
    cover: 'DZ-BT08/010',
    ride: ['DZ-BT08/098', 'DZ-BT08/096', 'DZ-BT08/092', 'DZ-BT08/010', 'DZ-TD01/005'],
    main: {
      'DZ-BT08/010': 3, // Youthberk "Skyfall Arms: Rebuild"
      'DZ-BT08/011': 4, // Youthberk "RevolForm: Exist"
      'DZ-BT11/010': 4, // Knight of Sworn Oath, Ednyfed
      'DZ-BT11/032': 3, // Knight of Breaking Roar, Beslutein
      'DZ-SS08/004': 1, // Knight of Divine White, Yscudyyd
      'DZ-BT12/Re06': 4, // Cerrgaon
      'D-BT13/032': 4, // Bard of Brave Instrument, Corino
      'DZ-BT09/014': 2, // Dissection Angel
      'D-BT12/012': 1, // Yellow Jeweled Beast, Tolpaz
      'D-BT09/FR28': 1, // Knight of Vanquish Bow, Sfilt
      'DZ-BT12/Re07': 2, // The Nebula Knight's Path to Reach for the Stars
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-BT06/050': 3, // Palladium Zeal Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'D-BT03/047': 4, // Blade Feather Dragon
      'D-SD03/011': 4, // Knight of Heavenly Hammer, Gurgant
      'D-BT02/048': 3, // Bard of Heavenly Song, Alpacc
      'D-SD03/014': 4, // Healer of Heavenly Staff, Arshes
    },
  },
  // 137th of 434 at Summer Festival 2026, Long Beach: https://decklog-en.bushiroad.com/view/500KH
  {
    id: 'alden',
    line: 'alden',
    name: 'Alden',
    nation: 'keter-sanctuary',
    pitch: 'Call fresh units over tired ones, and take the old ones back into your hand.',
    style: 'Combo',
    difficulty: 2,
    strength: 52,
    tips: [
      'Attack with a rear-guard first. When Alden attacks, call a fresh unit onto that circle: the old one returns to your hand, and the new one has 10,000 more power.',
      'Call onto Razionel if you can. The new unit gains another 10,000 power, and against a grade 3 vanguard one Soul-Blast stands a rear-guard up.',
      'Illtyyd in the back row stands up when Alden calls a unit during the battle, no matter in which column, and boosts again, but goes into the soul at the end of the turn.',
      'The Divine Skill calls two units from the top seven cards of your deck, once per match. Units on those circles return to your hand.',
    ],
    cover: 'DZ-BT04/010',
    ride: ['DZ-BT04/101', 'DZ-BT04/098', 'DZ-BT04/096', 'DZ-BT04/010', 'DZ-TD01/005'],
    main: {
      'DZ-BT04/010': 3, // Destined One of Protection, Alden
      'DZ-SS15/Re24': 4, // Knight of True Shot, Illtyyd
      'DZ-BT04/011': 3, // Heavenly Blade of Liaison, Razionel
      'DZ-BT11/033': 4, // Knight of Noble Grit, Aval
      'D-BT11/FFR12': 4, // Forefront Knight, Teithfallt
      'DZ-SS08/004': 1, // Knight of Divine White, Yscudyyd
      'DZ-BT12/Re06': 4, // Cerrgaon
      'D-BT12/012': 1, // Yellow Jeweled Beast, Tolpaz
      'D-BT08/049': 3, // Wisdom of Beginning That Cleared The World
      'DZ-BT12/Re07': 2, // The Nebula Knight's Path to Reach for the Stars
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-BT06/050': 3, // Palladium Zeal Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'D-BT03/047': 4, // Blade Feather Dragon
      'D-SS05/051': 4, // Knight of Orderly Bow, Llyvarch
      'D-BT02/048': 3, // Bard of Heavenly Song, Alpacc
      'D-SS05/054': 2, // Knight of Clarion Strings, Ricula
      'D-SS02/SP14': 1, // Heartiness Tear Sorceress
      'D-BT05/034': 1, // Invigorate Sage
    },
  },
  // 46th of 340 at Summer Festival 2026, Houston: https://decklog-en.bushiroad.com/view/2P15K
  {
    id: 'shinemon',
    line: 'shinemon',
    name: 'Uranus',
    nation: 'keter-sanctuary',
    pitch: 'Prepare a place in your back row, and call a giant deity down to it.',
    style: 'Power',
    difficulty: 3,
    strength: 47,
    tips: [
      'Each turn, two Soul-Blasts let Uranus take two cards from the drop zone: one becomes an Astral Plane gauge, the other is called. So discard Valkerion when you ride.',
      'Call Valkerion behind the vanguard, where no other unit can stand. It attacks from there with 70,000 power, and goes back into the deck at the end of the turn.',
      'With five gauges, Valkerion has as many drive checks as the grade of a card you discard from your deck. The checked cards go into the soul for your next Soul-Blasts.',
      'Uranus and Astraios are persona rides over each other. Ride Uranus if you have both, because only Uranus calls Valkerion from the drop zone, and call Astraios for a gauge.',
    ],
    cover: 'DZ-SS15/15thSP09',
    ride: ['DZ-SS15/15thSP12', 'DZ-SS15/15thSP11', 'DZ-SS15/15thSP10', 'DZ-SS15/15thSP09', 'DZ-TD01/005'],
    main: {
      'DZ-SS15/LG20': 4, // Giant Deity of Distant World, Valkerion
      'DZ-SS15/15thSP09': 3, // Gleaming Lord, Uranus
      'DZ-SS15/FFR14': 4, // Quaking Heavenly Dragon, Astraios Dragon
      'DZ-SS15/LG17': 4, // Phosphoros of Auspicious Light
      'DZ-SS15/FFR16': 4, // Astraia of the Full Heavens
      'DZ-BT06/015': 4, // Battle Sister, Cocoa
      'D-BT02/103': 2, // Knight of Heavenly Roar, Reedy
      'D-BT11/FR26': 1, // Magic of Colored Flame, Rerelihm
      'DZ-BT12/Re07': 3, // The Nebula Knight's Path to Reach for the Stars
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-SS15/LG34': 3, // Administrator of Hope, Pandora
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'DZ-SS15/LG36': 4, // Battle Maiden, Kukurihime
      'DZ-SS15/LG37': 4, // Cyber Tiger
      'D-BT02/048': 3, // Bard of Heavenly Song, Alpacc
      'DZ-SS15/LG39': 4, // Witch of Big Pots, Laurier
    },
  },
  // 5th of 434 at Summer Festival 2026, Long Beach: https://decklog-en.bushiroad.com/view/3KFPV
  {
    id: 'aichi',
    line: 'aichi',
    name: 'Alfred',
    nation: 'keter-sanctuary',
    pitch: 'Fill every circle around your king, then ride a dragon and let your knights attack twice.',
    style: 'Aggressive',
    difficulty: 1,
    strength: 69,
    tips: [
      'Alfred cannot be boosted. Fill all circles instead: every rear-guard gives it 2,000 power, and three of them add a drive check.',
      'Attack with one column first. When Alfred attacks, it calls two units with an Aichi icon from the deck, which can take the place of that column.',
      'Riding Soul Saver Dragon over Alfred is a persona ride. Pay for its ability with one Counter-Blast and that Alfred, attack with two columns, and both stand up when Soul Saver attacks.',
      'Discard Lien, which calls itself, or Gancelot, which fetches a Blaster Blade. Gallatin gives your attacked vanguard 10,000 power from the drop zone.',
    ],
    cover: 'DZ-SS13/001',
    ride: ['DZ-SS13/004', 'DZ-SS13/003', 'DZ-SS13/002', 'DZ-SS13/001', 'DZ-TD01/005'],
    main: {
      'DZ-SS13/001': 1, // King of Knights, Alfred
      'DZ-SS13/006': 4, // Soul Saver Dragon
      'DZ-BT12/012': 4, // Solitary Knight, Gancelot
      'DZ-SS13/002': 3, // Blaster Blade
      'DZ-SS13/007': 2, // Knight of Truth, Gordon
      'DZ-SS13/008': 2, // Knight of Silence, Gallatin
      'DZ-BT12/Re05': 2, // Knight of Starry Skies, Zero
      'DZ-SS13/011': 4, // Lake Maiden, Lien
      'DZ-BT12/Re06': 4, // Cerrgaon
      'DZ-BT12/Re07': 3, // The Nebula Knight's Path to Reach for the Stars
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-SS13/012': 3, // Flash Shield, Iseult
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'DZ-SS13/014': 4, // Bringer of Good Luck, Epona
      'DZ-SS13/015': 4, // Flogal
      'D-BT02/048': 3, // Bard of Heavenly Song, Alpacc
      'DZ-SS13/017': 3, // Yggdrasil Maiden, Elaine
      'D-BT05/034': 1, // Invigorate Sage
    },
  },
  // 97th of 434 at Summer Festival 2026, Long Beach: https://decklog-en.bushiroad.com/view/2SMZ9
  {
    id: 'luard',
    line: 'luard',
    name: 'Luard',
    nation: 'keter-sanctuary',
    pitch: 'Fill the drop zone with small units, and stride turn after turn without paying.',
    style: 'Swarm',
    difficulty: 3,
    strength: 58,
    tips: [
      'Discard grade 1 cards early. With three of them in the drop zone, Luard can return two normal units from there to the deck and stride without paying.',
      'Maple calls itself from the drop zone when you stride. Retire it for Luard’s ability, which calls two cards of grade 1 or less from the deck for one Counter-Blast.',
      'Choose your stride by the number of grade 1 cards in the drop zone: Dragdriver needs three, Ogma five, and Dragstrider seven. Dragstrider also needs five units with Ritual, itself included.',
      'Stride Dragdriver first. Its attack turns another G unit face up, and Ogma needs three of them, counting itself.',
    ],
    cover: 'D-SS10/001',
    ride: ['D-SS10/004', 'D-SS10/003', 'D-SS10/002', 'D-SS10/001', 'DZ-TD01/005'],
    main: {
      'D-SS10/001': 1, // Dragheart, Luard
      'DZ-BT03/074': 3, // Inflictor Dragon
      'D-BT05/018': 3, // Atrocious? Moth Girl, Maple
      'DZ-BT01/011': 2, // Divine Sister, Biscotti
      'DZ-SS13/011': 4, // Lake Maiden, Lien
      'DZ-BT09/014': 4, // Dissection Angel
      'D-SS10/008': 4, // Abyssal Owl
      'D-SS10/011': 4, // Luminosity Wizard
      'DZ-BT12/037': 1, // Dragwizard, Fuamnach
      'D-BT12/012': 1, // Yellow Jeweled Beast, Tolpaz
      'DZ-BT12/Re07': 2, // The Nebula Knight's Path to Reach for the Stars
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-SS10/007': 4, // Dragsaver, Esras
      'DZ-SS01/002': 1, // Spiritual King of Nightsky, Nyxlaszelia
      'D-SD03/011': 4, // Knight of Heavenly Hammer, Gurgant
      'D-BT11/EX05': 1, // Poppin'Party, Arisa Ichigaya
      'D-BT11/EX28': 1, // Morfonica, Nanami Hiromachi
      'D-BT11/EX29': 1, // Morfonica, Tsukushi Futaba
      'D-BT11/EX30': 1, // Morfonica, Rui Yashio
      'D-BT02/048': 3, // Bard of Heavenly Song, Alpacc
      'D-SD03/014': 4, // Healer of Heavenly Staff, Arshes
    },
    stride: {
      'DZ-BT12/011': 4, // Draganger, Ogma
      'D-SS10/017': 4, // Dragstrider, Luard
      'D-SS10/018': 4, // Dragdriver, Luard
    },
  },
  // 98th of 294 at Summer Festival 2026, Jakarta: https://decklog-en.bushiroad.com/view/13GNT
  {
    id: 'houndraiser',
    line: 'houndraiser',
    name: 'Hound Raiser',
    nation: 'keter-sanctuary',
    pitch: 'Let a beast attack from the back row, then stand it up to boost your vanguard.',
    style: 'Many attacks',
    difficulty: 2,
    strength: 43,
    tips: [
      'Put a High Beast of grade 1 or less behind Aoi. For one Counter-Blast, it attacks from the back row, stands up again, and can still boost.',
      'Attack with the High Beast behind Aoi first. Against a grade 3 vanguard, it has a drive check, and Hinami gives itself and another rear-guard 5,000 power.',
      'For two Soul-Blasts, Aoi calls a High Beast. Behind Aoi, Melgaon has 23,000 power, and Regaon has to be guarded with at least two cards from hand at once.',
      'Fill the whole back row with High Beasts. Their boosts make Seishin stronger, and against a grade 3 vanguard Mishiro too. With Seishin in front, they can also intercept.',
    ],
    cover: 'DZ-BT07/010',
    ride: ['DZ-BT07/131', 'DZ-BT07/129', 'DZ-BT07/127', 'DZ-BT07/010', 'DZ-TD01/005'],
    main: {
      'DZ-BT07/010': 3, // Hound Raiser, Aoi
      'DZ-BT07/042': 4, // Hound Raiser, Seishin
      'DZ-BT07/044': 4, // Hound Raiser, Mishiro
      'DZ-BT08/033': 3, // Hound Raiser, Hinami
      'D-SS01/036': 2, // Gold Gaon
      'DZ-BT12/Re06': 4, // Cerrgaon
      'DZ-BT07/085': 3, // Melgaon
      'DZ-BT07/130': 3, // Regaon
      'DZ-BT10/034': 2, // Virilgaon
      'DZ-BT01/118': 2, // A Warrior's Rest
      'D-SS10/007': 3, // Dragsaver, Esras
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/022': 1, // Light Dragon Deity of Honors, Amartinoa
      'DZ-TD04/014': 4, // Chivalmya
      'DZ-BT01/143': 3, // Light Elemental, Pachiri
      'D-SS05/053': 4, // Shargaon
      'DZ-BT01/146': 4, // Wood Elemental, Leafy
    },
  },
  // Bushiroad's recipe, November 2026: https://cf-vanguard.com/deckrecipe/deckrecipe_staff/dz-bt17_deckrecipe_4
  {
    id: 'infinity',
    line: 'infinity',
    name: 'Rishium Levidras',
    nation: 'keter-sanctuary',
    pitch: 'Place lenses on your circles, and gain power and Energy with every attack from there.',
    style: 'Combo',
    difficulty: 2,
    strength: 68,
    tips: [
      'Place a lens every turn for one Counter-Blast, first on the front row circles, then behind Levidras. Attacks and boosts from there gain 5,000 power and give you Energy.',
      'Attack with your rear-guards first. When Levidras attacks, Anotogaster on a lens stands up again for three Energy.',
      'Let Foxil boost Levidras from a lens. For one Counter-Blast, it stands up a unit that is on a lens in the front row.',
      'Play Crimson Moonlight, then bind it from the drop zone for the Fantôme Skill. Each bound copy shows you one card from the top of your deck: leave triggers there for your drive checks.',
    ],
    cover: 'DZ-BT17/012',
    ride: ['DZ-BT17/106', 'DZ-BT17/104', 'DZ-BT17/101', 'DZ-BT17/012', 'DZ-TD01/005'],
    main: {
      'DZ-BT17/012': 3, // Rishium Dragon of Infinity, Levidras "Fantôme"
      'DZ-BT17/033': 2, // Sage of Formosity, Charmnet
      'DZ-BT17/014': 4, // Rishium Dragon, Onfall Anotogaster
      'D-BT11/FFR12': 4, // Forefront Knight, Teithfallt
      'DZ-BT13/012': 3, // Knight of Ambitious Wings, Colgaflan
      'DZ-SS08/004': 1, // Knight of Divine White, Yscudyyd
      'DZ-BT16/036': 4, // Knight of Intense Hammer, Yusrah
      'DZ-BT17/035': 3, // Rishium Beast, Full Knowledge Foxil
      'DZ-BT17/060': 1, // Sage of Silent Illusion, Clarence
      'DZ-BT13/055': 4, // Crimson Moonlight
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT13/093': 3, // Knight of Enclasp Wings, Lapinio
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'D-BT03/047': 4, // Blade Feather Dragon
      'DZ-TD04/014': 4, // Chivalmya
      'D-BT02/048': 3, // Bard of Heavenly Song, Alpacc
      'DZ-TD04/017': 4, // Bringer of Distant Sounds, Araunus
    },
  },
  // 11th of 282 at Summer Festival 2026, Manchester: https://decklog-en.bushiroad.com/view/6QM65
  {
    id: 'amorta',
    line: 'amorta',
    name: 'Liael=Draconis',
    nation: 'keter-sanctuary',
    pitch: 'Ride a second copy of your vanguard in the middle of the battle, and attack again.',
    style: 'Combo',
    difficulty: 3,
    strength: 52,
    tips: [
      'Attack with a rear-guard first. When Draconis attacks, it binds that unit and calls one from the deck that shares its name with any bound card.',
      'Discard Kekeyl when you ride. Once Draconis has bound it for four Energy and a card from hand, every other Kekeyl has 20,000 power on your turn.',
      'Once per match, against a grade 3 vanguard, the Divine Skill rides a second Liael from soul or drop zone after the attack. Have one there in time.',
      'Keep Liael=Amorta in hand to guard. For another card from hand and two cards from the bind zone, your vanguard cannot be hit.',
    ],
    cover: 'DZ-BT10/010',
    ride: ['DZ-SS13/004', 'DZ-BT02/099', 'DZ-BT02/098', 'DZ-BT10/010', 'DZ-TD01/005'],
    main: {
      'DZ-BT10/010': 3, // Fated One of Sacred Time, Liael=Draconis
      'DZ-BT05/011': 3, // Blest Dragon, Gabwelius
      'DZ-BT02/010': 3, // Fated One of Time, Liael=Amorta
      'DZ-BT13/007': 4, // Sky-engraving Decree, Urut&Luael
      'D-PR/1086': 4, // Silver Key Magic, Kekeyl
      'DZ-BT12/Re06': 4, // Cerrgaon
      'DZ-BT09/014': 3, // Dissection Angel
      'DZ-SS13/011': 2, // Lake Maiden, Lien
      'DZ-BT02/033': 1, // Magic of Stimulants, Euphyuria
      'DZ-BT12/Re07': 2, // The Nebula Knight's Path to Reach for the Stars
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-BT06/050': 3, // Palladium Zeal Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'DZ-SS13/014': 4, // Bringer of Good Luck, Epona
      'DZ-TD04/014': 4, // Chivalmya
      'D-BT04/054': 3, // Protection Magic, Prorobi
      'DZ-SS13/017': 4, // Yggdrasil Maiden, Elaine
    },
  },
  // 28th of 196 at BCS 26/27, Ho Chi Minh City: https://decklog-en.bushiroad.com/view/30BCD
  {
    id: 'seraphicnotes',
    line: 'seraphicnotes',
    name: 'Seraphic Notes',
    nation: 'keter-sanctuary',
    pitch: 'Rest your whole team in battle, then stand one unit up on each side and attack again.',
    style: 'Combo',
    difficulty: 2,
    strength: 46,
    tips: [
      'All your rear-guards have to be at rest when Lianorn attacks. Then one of them stands up for one Counter-Blast, or one on each side against a grade 3 vanguard.',
      'The unit that stands up gains the power of the Fantôme unit in its column and can attack from the back row. So keep both outer columns full.',
      'Four units have a place where standing up does more: Feructess front left and Vertiena back left strengthen Lianorn, Sucuse front right and Sinceriete back right themselves.',
      'The Fantôme Skill calls one Seraphic Notes unit for every Crimson Moonlight you have bound. Bind one each turn to keep the columns full.',
    ],
    cover: 'DZ-BT16/011',
    ride: ['DZ-BT16/106', 'DZ-BT16/101', 'DZ-BT16/100', 'DZ-BT16/011', 'DZ-TD01/005'],
    main: {
      'DZ-BT16/011': 3, // Seraphic Notes, Lianorn "Fantôme"
      'DZ-BT16/013': 4, // Seraphic Notes, Sinceriete
      'DZ-BT16/034': 4, // Seraphic Notes, Sucuse
      'DZ-BT16/061': 4, // Seraphic Notes, Vertiena
      'DZ-BT16/060': 3, // Seraphic Notes, Feructess
      'DZ-BT13/012': 2, // Knight of Ambitious Wings, Colgaflan
      'DZ-BT16/102': 2, // Seraphic Notes, Telibeaut
      'DZ-BT13/013': 2, // Knight of Charity, Baadact
      'D-BT12/012': 1, // Yellow Jeweled Beast, Tolpaz
      'DZ-BT13/055': 4, // Crimson Moonlight
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT13/093': 3, // Knight of Enclasp Wings, Lapinio
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'DZ-SS15/LG36': 4, // Battle Maiden, Kukurihime
      'D-BT01/102': 4, // White Fang Witch, Disma
      'DZ-BT16/037': 3, // Sage of Index, Ideron
      'D-TD03/015': 3, // Recuperate Angel
      'D-PR/414': 1, // New Horizons, Yumenokessho ROSE
    },
  },
  // 116th of 196 at BCS 26/27, Ho Chi Minh City: https://decklog-en.bushiroad.com/view/4BDKF
  {
    id: 'thegrea',
    line: 'thegrea',
    name: 'Thegrea',
    nation: 'keter-sanctuary',
    pitch: 'Ride a swordswoman of light and one of darkness in turn, each as a persona ride.',
    style: 'Aggressive',
    difficulty: 3,
    strength: 46,
    tips: [
      'Ride Epee De Justice from your hand. It puts another Thegrea into the soul, which you ride as well for a card from hand: two persona rides in one turn.',
      'Ride Path of Light and Blooms in the Dark over each other: after its attack, the first can stand up a rear-guard, the second itself. Epee De Justice counts as the one beneath it and brings either back from the soul.',
      'Against a grade 3 vanguard, Meyrig rides Epee De Justice from the deck. From the drop zone, Encouragement of Times Past returns a bound one to your hand for three Energy.',
      'Have Nenerss on a circle before you persona ride. You then draw two cards instead of one, and your front row gains 15,000 power.',
    ],
    cover: 'D-BT05/010',
    ride: ['D-BT05/084', 'D-BT08/016', 'D-BT05/047', 'D-BT05/010', 'DZ-TD01/005'],
    main: {
      'D-BT11/FFR10': 3, // Epee De Justice, Thegrea
      'D-BT05/011': 2, // One Who Blooms in the Dark, Thegrea
      'D-BT10/012': 4, // Spiral Cutie Angel
      'D-PR/1233': 4, // Glittering Just Magic, Nenerss
      'D-BT11/FFR12': 3, // Forefront Knight, Teithfallt
      'D-BT05/018': 1, // Atrocious? Moth Girl, Maple
      'DZ-BT12/Re06': 4, // Cerrgaon
      'DZ-SS08/Re22': 3, // Knight of Evil Slash, Meyrig
      'DZ-BT06/038': 4, // Encouragement of Times Past
      'D-SS05/004': 1, // Evergreen Transphere
      'DZ-BT15/036': 1, // Forefront Oriflamme
      'DZ-BT01/066': 2, // Bringer of Protection, Cethlan
      'D-BT01/049': 1, // Aegismare Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'DZ-TD04/014': 4, // Chivalmya
      'D-SD03/011': 4, // Knight of Heavenly Hammer, Gurgant
      'D-BT02/048': 3, // Bard of Heavenly Song, Alpacc
      'DZ-TD04/017': 2, // Bringer of Distant Sounds, Araunus
      'D-BT06/096': 2, // Palpitation Angel
    },
  },
  // 130th of 451 at Summer Festival 2026, Manila: https://decklog-en.bushiroad.com/view/65HRV
  {
    id: 'ezel',
    line: 'ezel',
    name: 'Blond Ezel',
    nation: 'keter-sanctuary',
    pitch: 'Call lions from the top of your deck straight into the attack.',
    style: 'Aggressive',
    difficulty: 2,
    strength: 48,
    tips: [
      'When Ezel attacks a grade 3 vanguard, it calls two units, but only to open circles. So attack first with Slash Feather Dragon and Azaltus, which can leave afterwards.',
      'With Beaumains as your vanguard, discard a card in the main phase to ride Blond Ezel at once, a turn earlier than usual. Kyrph and Gareth have to be in the soul for it.',
      'Ride Platina Ezel next. It keeps the abilities of the Blond Ezel in the soul, and for one Counter-Blast it returns Reign Supreme to your hand.',
      'Let Azaltus attack first. It can give your front row rear-guards 5,000 power until the end of the turn, even those called later.',
    ],
    cover: 'D-BT11/SEC02',
    ride: ['D-BT11/091', 'D-BT11/090', 'D-BT11/086', 'D-BT11/SEC02', 'DZ-TD01/005'],
    main: {
      'D-BT11/SEC02': 3, // Incandescent Lion, Blond Ezel
      'DZ-BT09/011': 4, // Blazing Lion, Platina Ezel
      'DZ-BT09/034': 4, // Slash Feather Dragon
      'D-PR/310': 4, // Knight of Insightful Eyes, Azaltus
      'DZ-SS08/004': 1, // Knight of Divine White, Yscudyyd
      'DZ-BT03/037': 4, // Platinamane Stallion
      'D-BT11/FR27': 4, // Listener of Truth, Dindrane
      'DZ-BT12/Re06': 2, // Cerrgaon
      'DZ-BT09/059': 1, // Knowledgeable Eagle
      'D-BT11/FR31': 2, // Reign Supreme, King of Beasts!
      'DZ-BT06/020': 1, // Fire Regalis
      'D-SD03/009': 4, // Lifesaving Angel, Kurabiel
      'D-BT01/022': 1, // Light Dragon Deity of Honors, Amartinoa
      'D-SD03/011': 4, // Knight of Heavenly Hammer, Gurgant
      'D-BT06/093': 2, // Daring Knight, Sauel
      'D-BT01/102': 2, // White Fang Witch, Disma
      'D-SD03/013': 3, // Knight of Heavenly Rend, Lif
      'D-SD03/014': 4, // Healer of Heavenly Staff, Arshes
    },
  },
  // 6th of 340 at Summer Festival 2026, Houston: https://decklog-en.bushiroad.com/view/3MYQR
  {
    id: 'minerva',
    line: 'minerva',
    name: 'Minerva',
    nation: 'keter-sanctuary',
    pitch: 'Feed your soul with care, and spend it on a second attack.',
    style: 'Combo',
    difficulty: 2,
    strength: 47,
    tips: [
      'Put Regalia of Almighty into the soul when you ride. Against a grade 3 vanguard, a card from hand turns Minerva into it, and your front row gains 10,000 power.',
      'Regalia of Almighty attacks twice for one Counter-Blast and three Soul-Blasts. Pay with Melissa and Chamomile, because both can call themselves then, Chamomile for one more Counter-Blast.',
      'Attack with Viviney before Minerva. When Minerva attacks for the first time, one Counter-Blast stands Viviney up again.',
      'At the end of the turn, Regalia of Almighty goes to the drop zone. Viviney, called from hand, can put it back into the soul.',
    ],
    cover: 'D-BT08/007',
    ride: ['D-BT08/085', 'D-BT08/081', 'D-BT08/027', 'D-BT08/007', 'DZ-TD01/005'],
    main: {
      'DZ-BT09/010': 4, // Ultimate Regalia of Almighty, Minerva
      'D-BT08/008': 3, // Regalia of Wisdom, Angelica
      'DZ-BT09/013': 4, // Clear Magic, Viviney
      'DZ-BT01/011': 4, // Divine Sister, Biscotti
      'DZ-SS15/028': 3, // Dream Sky Mutual Love, Naama & Samaell
      'DZ-BT06/015': 4, // Battle Sister, Cocoa
      'DZ-BT09/014': 3, // Dissection Angel
      'D-BT11/FR26': 1, // Magic of Colored Flame, Rerelihm
      'DZ-BT12/Re07': 3, // The Nebula Knight's Path to Reach for the Stars
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-SS15/LG34': 3, // Administrator of Hope, Pandora
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'DZ-SS15/LG37': 4, // Cyber Tiger
      'DZ-SS15/LG36': 3, // Battle Maiden, Kukurihime
      'D-PR/742': 1, // Yumenokessho HALO
      'D-BT02/048': 3, // Bard of Heavenly Song, Alpacc
      'DZ-SS15/LG39': 3, // Witch of Big Pots, Laurier
      'D-BT05/034': 1, // Invigorate Sage
    },
  },
  // 23rd of 282 at Summer Festival 2026, Manchester: https://decklog-en.bushiroad.com/view/5AYBB
  {
    id: 'belfiore',
    line: 'belfiore',
    name: 'Bel-Fiore',
    nation: 'keter-sanctuary',
    pitch: 'Call maids from your garden every turn, and let all of them protect their lady.',
    style: 'Control',
    difficulty: 2,
    strength: 49,
    tips: [
      'Each turn the Garden engages two Bel-Fiore cards from your deck, and against a grade 3 vanguard Maier calls up to three with different names. Leave a Maier there to persona ride it next turn for a card from hand.',
      'Attack with Swera before Maier. For three Energy, it stands up when Maier attacks, and Sione behind it for one Soul-Blast.',
      'Let Maier call Meak: only when an ability calls it does a front row unit of your opponent go to the bottom of the deck.',
      'Once per turn, when Maier is attacked, one Soul-Blast moves any number of Bel-Fiore units in front of it. Noce engages two of them again from the drop zone.',
    ],
    cover: 'DZ-BT14/013',
    ride: ['DZ-BT14/107', 'DZ-BT14/103', 'DZ-BT14/100', 'DZ-BT14/013', 'DZ-TD01/005'],
    main: {
      'DZ-BT14/013': 3, // Bel-Fiore, Maier
      'DZ-BT14/034': 4, // Bel-Fiore, Meak
      'DZ-BT14/015': 4, // Bel-Fiore, Swera
      'DZ-BT14/059': 4, // Bel-Fiore, Pinesse
      'DZ-BT14/102': 4, // Bel-Fiore, Sione
      'DZ-BT14/104': 4, // Bel-Fiore, Noce
      'DZ-BT12/Re06': 3, // Cerrgaon
      'DZ-BT14/062': 2, // Bel-Fiore, Apprena
      'D-BT12/012': 1, // Yellow Jeweled Beast, Tolpaz
      'DZ-SS01/003': 1, // Radiance Caliburn
      'D-BT01/049': 3, // Aegismare Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/022': 1, // Light Dragon Deity of Honors, Amartinoa
      'D-BT01/102': 3, // White Fang Witch, Disma
      'D-BT11/EX11': 3, // Pastel*Palettes, Aya Maruyama
      'D-BT06/093': 1, // Daring Knight, Sauel
      'D-PR/795': 1, // Lyrial, Archer Throne
      'DZ-BT06/037': 3, // Divine Sister, Natilla
      'D-PR/741': 4, // Yumenokessho PASTEL
    },
  },
  // 78th of 163 at BCS 25/26, Mexico City: https://decklog-en.bushiroad.com/view/7NB2H
  {
    id: 'undercover',
    line: 'undercover',
    name: 'Mordalion',
    nation: 'keter-sanctuary',
    pitch: 'Hide agents beneath your orders, and reveal them when your vanguard strikes.',
    style: 'Combo',
    difficulty: 3,
    strength: 18,
    tips: [
      'Play a Monitored Tryst every turn from grade 2 on. Each one hides a card, and with three of them your Undercover units gain 5,000 power on your turn.',
      'Attack with Genics and a booster first. Both can go into the soul afterwards, and Mordalion’s attack calls two hidden Undercover cards in their place.',
      'For two Energy, Mordalion hides a card under every empty Monitored Tryst. Choose Undercover cards, because only those can be called.',
      'Obscudeid is worth hiding. For one Soul-Blast, it comes out behind Mordalion and attacks from there with 23,000 power.',
    ],
    cover: 'DZ-BT03/013',
    ride: ['DZ-BT03/119', 'DZ-BT03/116', 'DZ-BT03/112', 'DZ-BT03/013', 'DZ-TD01/005'],
    main: {
      'DZ-BT03/013': 3, // Poison Knight of Silence Undercover, Mordalion
      'DZ-BT03/033': 4, // Knight of Blackness of Yore Undercover, Obscudeid
      'DZ-BT06/035': 4, // Blade of Fast Chase Undercover, Genics
      'DZ-BT03/014': 4, // Knight of Abruptness Undercover, Deira
      'DZ-BT09/036': 4, // Fast Lightning of Dark Night Undercover, Wiola
      'DZ-BT03/115': 4, // Claw of Secret Schemes Undercover, Tigris
      'DZ-BT12/Re06': 2, // Cerrgaon
      'DZ-BT03/078': 4, // Monitored Tryst
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-SS10/007': 4, // Dragsaver, Esras
      'D-BT06/WO01': 1, // True Arbiter Dragon of Hundred Swords, Duralvalse
      'D-BT03/047': 4, // Blade Feather Dragon
      'DZ-TD04/014': 4, // Chivalmya
      'D-BT02/048': 3, // Bard of Heavenly Song, Alpacc
      'D-SD03/014': 4, // Healer of Heavenly Staff, Arshes
    },
  },
  // 9th of 294 at Summer Festival 2026, Jakarta: https://decklog-en.bushiroad.com/view/2NQ47
  {
    id: 'salvation',
    line: 'salvation',
    name: 'Zero of Salvation',
    nation: 'keter-sanctuary',
    pitch: 'Fill your bind zone seal by seal, and strengthen your front row with every step.',
    style: 'Power',
    difficulty: 2,
    strength: 67,
    tips: [
      'Let Blangdmire bind four cards from the drop zone each turn. Your front row gains 5,000 power, 10,000 with ten bound cards, and 15,000 with thirteen.',
      'Attack with a column first. When Blangdmire attacks, it calls a bound Zamuug, which gains 10,000 power against a grade 3 vanguard, and a bound Baadact can follow behind it.',
      'Do not worry about losing units early, since you bind cards from the drop zone. Vacant Fang can send two more there when you ride over it.',
      'The Fantôme Skill binds at least two Crimson Moonlights at once. Save the last two for a turn with a persona ride: with all four bound, Blangdmire deals two damage and heals one.',
    ],
    cover: 'DZ-BT13/011',
    ride: ['DZ-BT13/135', 'DZ-BT13/134', 'DZ-BT13/129', 'DZ-BT13/011', 'DZ-TD01/005'],
    main: {
      'DZ-BT13/011': 3, // Zero of Salvation, Blangdmire "Fantôme"
      'DZ-BT02/010': 1, // Fated One of Time, Liael=Amorta
      'DZ-BT13/012': 4, // Knight of Ambitious Wings, Colgaflan
      'D-BT11/FFR12': 4, // Forefront Knight, Teithfallt
      'DZ-BT13/045': 3, // Knight of Inscription, Zamuug
      'DZ-BT13/013': 4, // Knight of Charity, Baadact
      'DZ-BT12/Re06': 4, // Cerrgaon
      'DZ-BT13/055': 4, // Crimson Moonlight
      'DZ-BT12/Re07': 2, // The Nebula Knight's Path to Reach for the Stars
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT13/093': 3, // Knight of Enclasp Wings, Lapinio
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'DZ-TD04/014': 4, // Chivalmya
      'DZ-BT01/143': 2, // Light Elemental, Pachiri
      'D-BT11/EX26': 1, // Morfonica, Mashiro Kurata
      'D-BT11/EX30': 1, // Morfonica, Rui Yashio
      'D-BT02/048': 3, // Bard of Heavenly Song, Alpacc
      'DZ-TD04/017': 3, // Bringer of Distant Sounds, Araunus
      'D-BT05/034': 1, // Invigorate Sage
    },
  },
  // 20th of 451 at Summer Festival 2026, Manila: https://decklog-en.bushiroad.com/view/4EL6X
  {
    id: 'yotsuba',
    line: 'yotsuba',
    name: 'Yotsuba Nakano',
    nation: 'keter-sanctuary',
    pitch: 'Gather fourteen memories of your school days, and win the match without a last attack.',
    style: 'Tactical',
    difficulty: 2,
    strength: 21,
    tips: [
      'With fourteen cards and all seven names in your memory, you win the match at the beginning of your turn. The crest looks for another card every turn, for one Soul-Blast.',
      'With your first ride, put The Quintessential Quintuplets into memory, as the deck has only one. With six different names there, the attack of Yotsuba draws a card for one Counter-Blast.',
      'Let Shining Smile attack rear-guards, which are rarely guarded. For one Counter-Blast and a Quintuplet from the drop zone, each hit brings any Quintuplet from the deck into memory.',
      'Play Memories of School Festival with two cards of the same name in the drop zone: one goes into memory. With seven names there, a Quintuplet also makes a drive check and follows after its attack.',
    ],
    cover: 'DZ-BT02/EX07',
    ride: ['D-PR/291', 'DZ-BT02/EX24', 'DZ-BT02/EX23', 'DZ-BT02/EX07', 'DZ-TD01/005'],
    main: {
      'DZ-BT02/EX07': 3, // The Quintessential Quintuplets, Yotsuba Nakano
      'DZ-BT02/EX08': 4, // Shining Smile, Yotsuba Nakano
      'DZ-BT01/011': 4, // Divine Sister, Biscotti
      'DZ-BT02/EX23': 3, // The Bride's Letter, Yotsuba Nakano
      'DZ-BT02/EX25': 4, // Day of School Festival! Yotsuba Nakano
      'DZ-BT02/032': 3, // Obligator Dragon
      'DZ-BT02/EX24': 3, // Night After School Festival, Yotsuba Nakano
      'D-PR/291': 1, // The Quintessential Quintuplets
      'DZ-BT02/EX26': 4, // Memories of School Festival for "Yotsuba Nakano"
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-BT01/049': 3, // Aegismare Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'DZ-SS01/002': 1, // Spiritual King of Nightsky, Nyxlaszelia
      'D-BT02/048': 4, // Bard of Heavenly Song, Alpacc
      'DZ-BT06/037': 3, // Divine Sister, Natilla
      'D-BT04/054': 4, // Protection Magic, Prorobi
      'D-BT05/034': 2, // Invigorate Sage
      'DZ-TD04/017': 1, // Bringer of Distant Sounds, Araunus
      'D-BT06/096': 1, // Palpitation Angel
    },
  },
  // 9th at WGP Deluxe 2025 Season 2, Tokyo: https://decklog.bushiroad.com/view/4C1SE
  {
    id: 'fern',
    line: 'fern',
    name: 'Fern',
    nation: 'keter-sanctuary',
    pitch: 'Play the same spell every turn, and strike before the battle has even begun.',
    style: 'Aggressive',
    difficulty: 2,
    strength: 75,
    tips: [
      'Play a Zoltraak in every main phase. For one Counter-Blast, Fern attacks at once and stands up again for the battle phase. Against a grade 3 vanguard, this extra attack has a drive check, too.',
      'Discard Zoltraaks and Stark when you ride, or for the card that Fern looks for every turn. You can play Zoltraak from the drop zone for one Energy as well, and Stark then comes back from there.',
      'Attack with Stark first in the battle phase, because it can then stand up again for two Soul-Blasts. Every two Zoltraaks that you have played give your front row 5,000 power on your turn.',
      'Call Mage of a Peaceful Era after the Zoltraak: for one Soul-Blast, it then looks for another card. On such a turn, Einsam Extermination attacks with 20,000 power once your opponent is at grade 3.',
    ],
    cover: 'DZ-BT13/EX01',
    ride: ['DZ-BT13/EX21', 'DZ-BT13/EX17', 'DZ-BT13/EX09', 'DZ-BT13/EX01', 'DZ-TD01/005'],
    main: {
      'DZ-BT13/EX01': 3, // First-Class Mage, Fern
      'DZ-BT13/EX04': 4, // Einsam Extermination, Fern
      'DZ-BT13/EX06': 4, // Confrontation With the Lord of the Mountain, Stark
      'DZ-BT13/EX05': 3, // Mage of a Peaceful Era, Frieren
      'DZ-BT13/EX07': 4, // Barrier Analysis, Frieren
      'DZ-BT13/EX08': 3, // Priest With Innate Talent, Sein
      'DZ-BT13/EX28': 8, // Zoltraak
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT13/EX20': 3, // Defensive Magic
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'D-BT03/047': 4, // Blade Feather Dragon
      'D-SD03/011': 4, // Knight of Heavenly Hammer, Gurgant
      'D-BT02/048': 3, // Bard of Heavenly Song, Alpacc
      'D-BT05/034': 4, // Invigorate Sage
    },
  },
  // 2nd team at Chihou Cup Deluxe 2025 Season 2, Sapporo: https://cf-vanguard.com/deckrecipe/events/areacup2025_s2_sapporo_2nd
  {
    id: 'frieren',
    line: 'frieren',
    name: 'Frieren',
    nation: 'keter-sanctuary',
    pitch: 'Collect eight little spells on a long journey, and use them all again in one turn.',
    style: 'Combo',
    difficulty: 3,
    strength: 45,
    tips: [
      'Call Fern, Stark, Sein, or another Frieren in each of your main phases. The first of them brings a Grimoire from the deck into your order zone, and so does every Frieren you ride.',
      'Once per turn, Frieren can use as many Grimoires again as you pay Energy. Spend at least one every turn, because Magic That Produces Shaved Ice then draws a card.',
      'For one Counter-Blast each turn, three Grimoires draw a card. Five of them also give your front row 5,000 power, and with seven, Frieren has a third drive check.',
      'Keep two Energy for Judradjim once your opponent is at grade 3. It retires a whole column, gives Frieren a critical and your front row 5,000 power, and brings Stark back from the drop zone.',
    ],
    cover: 'DZ-BT13/EX02',
    ride: ['DZ-BT13/EX22', 'DZ-BT13/EX18', 'DZ-BT13/EX10', 'DZ-BT13/EX02', 'DZ-TD01/005'],
    main: {
      'DZ-BT13/EX02': 3, // Journey to the Resting Place of Souls, Frieren
      'DZ-BT13/EX04': 4, // Einsam Extermination, Fern
      'DZ-BT13/EX06': 4, // Confrontation With the Lord of the Mountain, Stark
      'DZ-BT13/EX08': 4, // Priest With Innate Talent, Sein
      'DZ-BT13/EX07': 2, // Barrier Analysis, Frieren
      'DZ-BT13/EX23': 4, // Judradjim
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT13/EX25': 1, // Magic That Turns Sweet Grapes Into Sour Ones
      'DZ-BT13/EX26': 1, // Magic That Controls Rocks Like Puppets
      'DZ-BT13/EX27': 1, // Magic That Produces Shaved Ice
      'DZ-BT13/EX29': 1, // Magic That Removes Rust From Bronze Statues
      'DZ-BT13/EX30': 1, // Magic for Finding Lost Accessories
      'DZ-BT13/EX31': 1, // Magic to Create a Field of Flowers
      'DZ-BT13/EX32': 1, // Mikheit
      'DZ-BT13/EX33': 1, // Magic to Levitate Objects
      'D-BT01/049': 3, // Aegismare Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'DZ-BT03/EX37': 4, // MyGO!!!!! Anon Chihaya
      'DZ-BT03/EX40': 4, // MyGO!!!!! Taki Shiina
      'D-BT02/048': 3, // Bard of Heavenly Song, Alpacc
      'DZ-BT12/EX43': 4, // 10th anniv Ave Mujica, Timoris
    },
  },
  // 342nd of 451 at Summer Festival 2026, Manila: https://decklog-en.bushiroad.com/view/7R9N7
  {
    id: 'stark',
    line: 'stark',
    name: 'Stark',
    nation: 'keter-sanctuary',
    pitch: 'Stand one hero up again and again, and survive the blow that should have been the last.',
    style: 'Comeback',
    difficulty: 2,
    strength: 71,
    tips: [
      'Discard a grade 2 Stark early: it comes back when you play an order. Attack with it first. It can then stand up for two Soul-Blasts, and once more for one Counter-Blast when your vanguard attacks.',
      'Discard Dragon Slaying Strike when you ride, because you can play it from the drop zone. Against a grade 3 vanguard it gives your own 10,000 power, and every hit of your vanguard then draws a card.',
      'Against the strongest attack of each turn, a card from hand gives your vanguard 15,000 power. And if the sixth damage is a Dragon Slaying Strike or a Stark, you heal one and go on, once per match.',
      'Discard Lien when you ride: it calls itself, and you can exchange a card from hand. On a turn with an order, Cerrgaon boosts with 13,000 power, and you can then trade it for one of your top two cards.',
    ],
    cover: 'DZ-BT13/EX03',
    ride: ['DZ-BT13/EX21', 'DZ-BT13/EX17', 'DZ-BT13/EX09', 'DZ-BT13/EX03', 'DZ-TD01/005'],
    main: {
      'DZ-BT13/EX03': 3, // Village Hero, Stark
      'DZ-BT03/074': 2, // Inflictor Dragon
      'DZ-BT13/EX06': 4, // Confrontation With the Lord of the Mountain, Stark
      'DZ-BT13/EX05': 3, // Mage of a Peaceful Era, Frieren
      'DZ-BT12/Re06': 4, // Cerrgaon
      'DZ-SS13/011': 4, // Lake Maiden, Lien
      'DZ-BT13/EX15': 2, // Taciturn "Warrior", Eisen
      'DZ-BT13/EX24': 7, // Dragon Slaying Strike
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-BT13/EX20': 3, // Defensive Magic
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'DZ-SS13/014': 4, // Bringer of Good Luck, Epona
      'DZ-SS13/015': 4, // Flogal
      'DZ-BT06/037': 3, // Divine Sister, Natilla
      'DZ-SS13/017': 4, // Yggdrasil Maiden, Elaine
    },
  },
];

export default decks;
