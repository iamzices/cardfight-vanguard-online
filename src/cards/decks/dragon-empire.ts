import type { StarterDeck } from './types.ts';

const decks: StarterDeck[] = [
  // 4th of 451 at Summer Festival 2026, Manila: https://decklog-en.bushiroad.com/view/1C7EX
  {
    id: 'overlord',
    line: 'kai',
    name: 'Dragonic Overlord',
    nation: 'dragon-empire',
    pitch: 'Stand your dragon up again after its attack, and strike a second time every turn.',
    style: 'Aggressive',
    difficulty: 1,
    strength: 74,
    tips: [
      'For one Counter-Blast, Overlord stands up again after its first attack, hit or not. If you persona rode this turn, put a card from hand into the soul to keep Twin Drive.',
      'Let Conroe find Scarlet Flamme and play it early. From the turn after you reach grade 3, it activates a persona ride from the drop zone for three Energy and a card from hand.',
      'Soul-Blast Bahr and Nehalem for Berserk Dragon: when you ride the next Overlord, Nehalem returns from the drop zone, and Falhart can call Bahr to boost both attacks.',
      'Attack with your rear-guards last: every attack of Overlord gives Bellicosity Dragon 5,000 power until the end of the turn.',
    ],
    cover: 'DZ-SS14/001',
    ride: ['DZ-SS14/004', 'DZ-SS14/003', 'DZ-SS14/002', 'DZ-SS14/001', 'DZ-TD01/005'],
    main: {
      'DZ-SS14/001': 3, // Dragonic Overlord
      'DZ-SS14/008': 4, // Berserk Dragon
      'DZ-BT12/003': 4, // Dragonvortex, Belligeacro
      'DZ-BT06/004': 3, // Bellicosity Dragon
      'DZ-SS14/002': 2, // Dragon Knight, Nehalem
      'DZ-BT01/003': 2, // Dragritter, Falhart
      'D-PR/1002': 4, // Festival Cannon Dragon, Dinofest
      'DZ-SS14/010': 3, // Dragon Monk, Gojo
      'D-PR/904': 4, // Scarlet Flamme
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-SS14/012': 3, // Wyvern Guard, Barri
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/013': 1, // Dragon Deity King of Resurgence, Dragveda
      'DZ-SS14/014': 4, // Demonic Dragon Mage, Rakshasa
      'DZ-SS14/015': 4, // Embodiment of Spear, Tahr
      'D-BT02/030': 3, // Blaze Maiden, Parama
      'DZ-SS14/017': 3, // Dragon Monk, Genjo
      'D-BT05/022': 1, // Stealth Fiend, Amaviera
    },
  },
  // 1st of 232 at BCS 26/27, Kissimmee: https://decklog-en.bushiroad.com/view/1Z94H
  {
    id: 'nirvana',
    line: 'nirvana',
    name: 'Nirvana',
    nation: 'dragon-empire',
    pitch: 'Stack units on top of each other into one giant attacker and let it attack twice.',
    style: 'Combo',
    difficulty: 3,
    strength: 30,
    tips: [
      'Ars, Baur, Mirrors, and Vils go on top of a Trickstar and a Prayer Dragon. Trickstar & Suendi counts as both, and later it can guard from beneath the stack.',
      'Discard Ars when you ride, because it puts Trickstar & Suendi into the drop zone. From there Nirvana calls a Trickstar and a Prayer Dragon every turn, for a card from hand.',
      'Place Ars last: it takes your whole drop zone beneath itself, and each of those cards gives it 1,000 power when it attacks.',
      'Attack with the stacked units before Nirvana. For one Counter-Blast, it stands one of them up again, or one of each name on a turn with a persona ride.',
    ],
    cover: 'DZ-SS15/15thSP01',
    ride: ['DZ-SS15/15thSP04', 'DZ-SS15/15thSP03', 'DZ-SS15/15thSP02', 'DZ-SS15/15thSP01', 'DZ-TD01/005'],
    main: {
      'DZ-SS15/15thSP01': 3, // Chakrabarthi Deity Dragon, Nirvana Bagarvan
      'DZ-BT11/001': 4, // Judgment Blades Equip, Ars Vairina
      'D-BT13/001': 1, // Blazing Holy Sword Equip, Stravairina
      'D-BT07/001': 1, // Flaring Cannon Equip, Baur Vairina
      'D-BT13/003': 4, // Blazing Heavenly Render Equip Dragon, Aparajea
      'D-BT10/003': 1, // Mirror Reflection Equip, Mirrors Vairina
      'D-BT06/021': 1, // Sturdy Wall Equip, Vils Vairina
      'DZ-BT13/034': 4, // Blaze Maiden, Blessia
      'DZ-SS08/FFR03': 3, // Blaze Maiden, Cindi
      'DZ-BT02/022': 2, // Piercing Equip Dragon, Argneas
      'DZ-SS15/Re06': 1, // Spin Equip Dragon, Buzzsaw
      'DZ-BT11/003': 4, // Trickstar & Suendi
      'D-BT02/067': 1, // Flame Dragon Bombardment
      'D-PR/WO01': 3, // Stealth Fiend, Souko
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/013': 1, // Dragon Deity King of Resurgence, Dragveda
      'DZ-SS15/LGTR05': 4, // The Legendary Vanguard, Yu-yu Kondo
      'D-PR/501': 4, // will+Dress Season2, Yu-yu Kondo
      'D-PR/503': 3, // overDress, Yu-yu Kondo
      'D-SD01/014': 4, // Blaze Maiden, Rona
    },
  },
  // 3rd of 354 at BCS 26/27, Philadelphia: https://decklog-en.bushiroad.com/view/5GMC5
  {
    id: 'varga',
    line: 'varga',
    name: 'Varga Dragres',
    nation: 'dragon-empire',
    pitch: 'Sweep both front rows away with one attack, then stand up and strike again.',
    style: 'Aggressive',
    difficulty: 2,
    strength: 82,
    tips: [
      'Attack with your rear-guards first. When Varga attacks the vanguard, every rear-guard in both front rows is retired, your own included.',
      'Put one Shuura of each kind in front. Against a grade 3 vanguard, both return at once with 10,000 more power: Ashen Flower for three Energy, the other for one Counter-Blast. A single Zalva Dragnia is not retired at all.',
      'Once per turn, for a Varga from hand or soul, Heavenwake calls up to two units of different grades from the drop zone, together no higher than your damage.',
      'Once per match the Divine Skill allows a third attack against a grade 3 vanguard. With Heavenwake it needs four damage on either side or a persona ride this turn.',
    ],
    cover: 'DZ-BT17/001',
    ride: ['DZ-BT02/074', 'DZ-BT17/079', 'DZ-BT17/074', 'DZ-BT17/001', 'DZ-TD01/005'],
    main: {
      'DZ-BT17/001': 3, // Unparalleled Rakshasa Dragon, Varga Dragres "Heavenwake"
      'DZ-BT05/001': 1, // Unparalleled Drekasleif, Varga Dragres "Rakshasa"
      'DZ-BT17/002': 4, // Dragritter of Ashen Flower, Shuura
      'DZ-BT12/003': 3, // Dragonvortex, Belligeacro
      'DZ-BT01/002': 3, // Dragritter, Shuura
      'DZ-BT14/003': 2, // Mythisch of Unparalleled, Zalva Dragnia
      'DZ-BT17/049': 1, // Dragritter, Nabilla
      'DZ-SS14/010': 4, // Dragon Monk, Gojo
      'DZ-BT02/003': 4, // Battle Monk of Raging Flames, Rokusei
      'D-PR/1002': 3, // Festival Cannon Dragon, Dinofest
      'D-BT04/003': 1, // Trickmoon
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT01/054': 3, // Guardian Monk of Raging Flames, Monju
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'DZ-SS14/014': 3, // Demonic Dragon Mage, Rakshasa
      'D-BT03/030': 2, // Burning Flail Dragon
      'DZ-SS14/015': 1, // Embodiment of Spear, Tahr
      'DZ-SS09/021': 1, // Zero Tendo
      'DZ-BT03/EX36': 1, // MyGO!!!!! Tomori Takamatsu
      'DZ-BT16/024': 3, // Dragritter, Misbaah
      'DZ-BT01/146': 2, // Wood Elemental, Leafy
      'D-BT05/022': 1, // Stealth Fiend, Amaviera
      'D-PR/970': 1, // Mini-chara, Mirei Minae
    },
  },
  // 81st of 434 at Summer Festival 2026, Long Beach: https://decklog-en.bushiroad.com/view/6FLSP
  {
    id: 'gandeeva',
    line: 'gandeeva',
    name: 'Gandeeva',
    nation: 'dragon-empire',
    pitch: 'Retire units with a rain of arrows, and make your front row stronger with each of them.',
    style: 'Control',
    difficulty: 2,
    strength: 46,
    tips: [
      'For each opposing rear-guard retired on your turn, bind a card from your drop zone face down. Each gives your front row 2,000 power, and five give Gandeeva a critical.',
      'For one Counter-Blast, Gandeeva retires one unit of each grade among your top five cards. Play Best Harvest first to draw a card for each of them.',
      'Use Gandeeva’s ability before you ride Masques with Masque of Hydragrum: Masques can remove that Gandeeva from the soul to use it again. Torikei Qimrud finds both cards.',
      'Keep Dirgham until your opponent has no rear-guards. For one Soul-Blast and three Energy, it then draws a card, and stands up a front row rear-guard after your vanguard’s attack.',
    ],
    cover: 'D-BT10/001',
    ride: ['D-BT10/064', 'D-BT10/062', 'D-BT10/060', 'D-BT10/001', 'DZ-TD01/005'],
    main: {
      'D-BT10/001': 2, // Scarlet Flame Marshal Dragon, Gandeeva
      'DZ-BT06/002': 3, // Scarlet Flame Ash Dragon, Gandeeva Masques
      'D-BT12/FFR01': 2, // Scarlet Flame War General, Bravaldin
      'DZ-BT06/022': 4, // Dragontree Wretch, Torikei Qimrud
      'D-BT10/017': 4, // Dragritter, Alfaqaar
      'DZ-BT12/003': 3, // Dragonvortex, Belligeacro
      'DZ-BT02/002': 3, // Dragritter, Dirgham
      'DZ-SS14/010': 3, // Dragon Monk, Gojo
      'DZ-BT05/023': 1, // Dragritter, Ghaanim
      'D-BT10/036': 2, // Masque of Hydragrum
      'D-BT03/031': 2, // Best Harvest
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-BT13/078': 3, // Dragritter, Amina
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/013': 1, // Dragon Deity King of Resurgence, Dragveda
      'DZ-SS14/014': 4, // Demonic Dragon Mage, Rakshasa
      'DZ-SS14/015': 4, // Embodiment of Spear, Tahr
      'D-BT02/030': 3, // Blaze Maiden, Parama
      'DZ-SS14/017': 4, // Dragon Monk, Genjo
    },
  },
  // 20th of 340 at Summer Festival 2026, Houston: https://decklog-en.bushiroad.com/view/3LF4V
  // The Sephirogila on the list stand for Adagitsune, as its title says.
  {
    id: 'shojodoji',
    line: 'shojodoji',
    name: 'Shojodoji',
    nation: 'dragon-empire',
    pitch: 'Make units vanish for a turn, and swap tired attackers for fresh ones in mid-battle.',
    style: 'Tricky',
    difficulty: 3,
    strength: 30,
    tips: [
      'Once per turn, for three Energy, Shojodoji binds three "Stealth" cards from your soul, everything on two opposing circles, and a card from your opponent’s hand.',
      'Your opponent’s cards return to hand at the end of the turn. To remove three of them for good, put Ougijishi and Izasaou into the soul when Shojodoji attacks.',
      'Attack with your rear-guards first. When Shojodoji attacks, it trades two of them for two units from your bind zone, one for each row. Unpreceden then gains 10,000 power.',
      'When Shojodoji is attacked, it can make the same trade, and both units come to guard. Raidon Kunai guards from the bind zone even without it, so keep a few cards bound.',
    ],
    cover: 'DZ-BT03/001',
    ride: ['D-BT08/060', 'D-BT08/058', 'D-BT08/055', 'DZ-BT03/001', 'DZ-TD01/005'],
    main: {
      'DZ-BT03/001': 3, // Cloudwater Flitfoot Stealth Rogue, Shojodoji
      'D-BT08/002': 3, // Stealth Dragon, Unpreceden
      'DZ-BT03/003': 4, // Stealth Dragon, Ougijishi
      'DZ-SS01/Re02': 4, // Stealth Dragon, Tsukuyodachi
      'D-BT11/FR02': 2, // Stealth Fiend, Izasaou
      'DZ-BT03/061': 4, // Fulgent Stealth Rogue, Kinran
      'D-PR/1098': 3, // Stealth Beast, Adagitsune
      'D-PR/296': 3, // Stealth Dragon, Raidon Kunai
      'DZ-SS01/Re37': 2, // Stealth Fiend, Shenryi
      'D-BT11/SECP01': 1, // Stealth Fiend, Kodama
      'DZ-BT06/020': 1, // Fire Regalis
      'D-PR/WO01': 3, // Stealth Fiend, Souko
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/013': 1, // Dragon Deity King of Resurgence, Dragveda
      'D-SD01/011': 4, // Blaze Maiden, Zonne
      'D-SS05/033': 4, // Stealth Dragon, Madowazu
      'D-BT04/034': 2, // Flare Veil Dragon
      'D-PR/502': 1, // overDress Season2, Mirei Minae
      'D-SD01/014': 2, // Blaze Maiden, Rona
      'D-BT05/022': 1, // Stealth Fiend, Amaviera
      'D-PR/970': 1, // Mini-chara, Mirei Minae
    },
  },
  // 15th of 59 at Summer Festival 2026, Caguas: https://decklog-en.bushiroad.com/view/40E47
  {
    id: 'shiranui',
    line: 'shiranui',
    name: 'Shiranui',
    nation: 'dragon-empire',
    pitch: 'Take control of your opponent’s rear-guards and let them attack their own vanguard.',
    style: 'Tricky',
    difficulty: 3,
    strength: 29,
    tips: [
      'Stride as often as you can. Each time Shiranui dominates a rear-guard: it stands up, gains power, and attacks its own vanguard or another unit for you.',
      'Pay for the first stride with Bliorvis to draw a card, and choose Maguntenbu: it turns another G unit face up, which is enough for Mujinlord on your next stride. Mukuro needs a Shiranui from hand as its cost.',
      'An empty field does not protect your opponent: at the beginning of your ride phase Shiranui makes them call a card of your choice from their drop zone.',
      'Attack with Sekiei and Fuurai before your vanguard. If a dominated unit has attacked this turn, both then stand up again for one Soul-Blast each.',
    ],
    cover: 'D-SS09/001',
    ride: ['D-SS09/004', 'D-SS09/003', 'D-SS09/002', 'D-SS09/001', 'DZ-TD01/005'],
    main: {
      'D-BT04/001': 2, // Vairina Esperaridea
      'D-SS09/001': 2, // Demon Stealth Dragon, Shiranui "Oboro"
      'D-BT13/002': 2, // Pealing Dragon, Bliorvis
      'DZ-BT09/022': 4, // Lizard Soldier, Yenjun
      'D-SS09/006': 4, // Stealth Dragon, Sekiei
      'DZ-BT12/020': 3, // Stealth Beast, Tamahagane "Metsu"
      'DZ-BT12/003': 2, // Dragonvortex, Belligeacro
      'DZ-BT01/003': 1, // Dragritter, Falhart
      'D-SS09/007': 1, // Stealth Dragon, Fuurai
      'D-PR/1002': 4, // Festival Cannon Dragon, Dinofest
      'DZ-SS01/Re37': 2, // Stealth Fiend, Shenryi
      'DZ-SS15/Re12': 2, // O Forbidden Evil-eye, Open
      'D-SS05/003': 1, // Forbidoll Surrogate
      'D-SS09/008': 4, // Stealth Dragon, Utsuroi
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'D-BT03/030': 4, // Burning Flail Dragon
      'D-SS05/033': 4, // Stealth Dragon, Madowazu
      'D-BT02/030': 3, // Blaze Maiden, Parama
      'D-BT05/022': 2, // Stealth Fiend, Amaviera
      'D-SS05/036': 2, // Stealth Dragon, Shikintan
    },
    stride: {
      'DZ-BT12/001': 4, // Enma Stealth Rogue, Mujinlord
      'D-SS09/017': 4, // Evil-eye Hades Emperor, Shiranui "Mukuro"
      'D-SS09/018': 4, // Enma Stealth Dragon, Maguntenbu
    },
  },
  // 20th of 232 at BCS 26/27, Kissimmee: https://decklog-en.bushiroad.com/view/5X4JV
  {
    id: 'draegforce',
    line: 'draegforce',
    name: 'Drægforce Youthberk',
    nation: 'dragon-empire',
    pitch: 'Ride from one form into another in the middle of the battle and attack again.',
    style: 'Combo',
    difficulty: 3,
    strength: 35,
    tips: [
      'Keep a Dynast and a Counter-Blast for every turn. After its attack Drægforce becomes Dynast and attacks again, and at the end of the turn it changes back.',
      'Discard dragons whenever you may. Each one in the drop zone gives every attack of your vanguard 1,000 power, and Defiance Dragon also looks for a Dynast.',
      'Play Crimson Moonlight early. When Dynast attacks, bind up to two copies from the drop zone: each retires a rear-guard, and your front row gains 5,000 power.',
      'Attack with your rear-guards last: when Drægforce becomes Dynast against a grade 3 vanguard, those in the front row gain 10,000 power.',
    ],
    cover: 'DZ-BT14/001',
    ride: ['DZ-BT14/080', 'DZ-BT14/079', 'DZ-BT14/074', 'DZ-BT14/001', 'DZ-TD01/005'],
    main: {
      'DZ-BT14/001': 3, // Youthberk "Drægforce Arms: Fantôme"
      'DZ-BT14/002': 4, // Youthberk "DrægForm: Dynast"
      'DZ-BT16/002': 4, // Exacerbate Dragon
      'DZ-BT13/003': 3, // Dragritter, Habitable Zone
      'DZ-BT14/023': 1, // Obliterate Dragon
      'DZ-BT14/024': 1, // Forlorn Hope Dragon
      'DZ-BT16/022': 4, // Defiance Dragon
      'DZ-BT16/023': 4, // Stealth Dragon, Henyeytrack
      'DZ-BT13/055': 4, // Crimson Moonlight
      'D-BT02/067': 1, // Flame Dragon Bombardment
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-BT01/031': 4, // Twin Buckler Dragon
      'D-BT01/013': 1, // Dragon Deity King of Resurgence, Dragveda
      'D-BT03/030': 4, // Burning Flail Dragon
      'D-BT01/063': 4, // Conduct Spark Dragon
      'D-BT04/034': 3, // Flare Veil Dragon
      'D-BT01/066': 4, // White Light Dragon, Parasolace
    },
  },
  // 1st of 515 at BCS 26/27, Pasadena: https://decklog-en.bushiroad.com/view/6GKH7
  {
    id: 'lisciafael',
    line: 'lisciafael',
    name: 'Lisciafael "Fantôme"',
    nation: 'dragon-empire',
    pitch: 'Put rear-guards that have attacked into the soul, and call fresh ones from your deck.',
    style: 'Combo',
    difficulty: 2,
    strength: 55,
    tips: [
      'Attack with your rear-guards first. When Lisciafael attacks, every two you put into the soul call a Moonflower from the deck and give your front row 5,000 power.',
      'Let Lisciafael call Albellina from the deck. Only then can Albellina stand up again for three Energy after it attacked a grade 3 vanguard.',
      'Rivesal is the best unit to put into the soul: it draws a card, and on your opponent’s turn it guards from there with 15,000.',
      'Once per turn, when Lisciafael is attacked, bind Crimson Moonlight from the drop zone to guard with Moonflowers from the soul. Each name counts only once.',
    ],
    cover: 'DZ-BT16/001',
    ride: ['DZ-BT16/080', 'DZ-BT16/077', 'DZ-BT16/074', 'DZ-BT16/001', 'DZ-TD01/005'],
    main: {
      'DZ-BT16/001': 3, // Moonflower Stealth Princess, Lisciafael "Fantôme"
      'DZ-BT17/048': 1, // Moonflower Stealth Fiend, Miyfa
      'DZ-BT16/003': 4, // Moonflower Stealth Fiend, Albellina
      'DZ-BT16/021': 4, // Moonflower Stealth Fiend, Cernacika
      'DZ-BT13/003': 4, // Dragritter, Habitable Zone
      'DZ-SS08/001': 1, // Dragritter, Miqdard
      'DZ-BT16/023': 4, // Stealth Dragon, Henyeytrack
      'DZ-BT16/050': 4, // Moonflower Stealth Rogue, Rivesal
      'DZ-BT13/055': 3, // Crimson Moonlight
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-BT13/104': 1, // Enveloping the Planet is a Crimson Disease
      'DZ-BT01/054': 3, // Guardian Monk of Raging Flames, Monju
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/013': 1, // Dragon Deity King of Resurgence, Dragveda
      'D-PR/747': 4, // The Ancient Magus' Bride
      'D-BT03/030': 3, // Burning Flail Dragon
      'DZ-BT16/024': 4, // Dragritter, Misbaah
      'D-SS05/036': 2, // Stealth Dragon, Shikintan
      'D-BT05/022': 2, // Stealth Fiend, Amaviera
    },
  },
  // 161st of 434 at Summer Festival 2026, Long Beach: https://decklog-en.bushiroad.com/view/WRU5
  {
    id: 'alphard',
    line: 'alphard',
    name: 'Alphard',
    nation: 'dragon-empire',
    pitch: 'Grow stronger with every damage you take, then deal three damage with a single attack.',
    style: 'Comeback',
    difficulty: 2,
    strength: 65,
    tips: [
      'Do not guard every early attack. From three damage on, Alphard can retire a rear-guard each turn, or cost your opponent a card from hand if there is none.',
      'Discard Recurrence Dragon when you ride: it returns from the drop zone for three Energy when Alphard’s ability takes a unit or a card from your opponent.',
      'Bind Crimson Moonlight only when you have all four copies, for Triple Drive and three critical against a grade 3 vanguard. If you persona rode this turn, no sentinel can be called from hand.',
      'Attack with Gamma Rays Dragon before Alphard. When Alphard attacks, one copy stands up again for one Counter-Blast, together with Epicyl behind it.',
    ],
    cover: 'DZ-BT13/001',
    ride: ['DZ-BT13/112', 'DZ-BT13/111', 'DZ-BT13/107', 'DZ-BT13/001', 'DZ-TD01/005'],
    main: {
      'DZ-BT13/001': 3, // Piercing Thunder Dragon, Alphard "Fantôme"
      'DZ-BT13/031': 4, // Recurrence Dragon
      'DZ-BT13/002': 4, // Gamma Rays Dragon
      'DZ-BT13/003': 4, // Dragritter, Habitable Zone
      'DZ-BT13/076': 4, // Dragritter, Epicyl
      'DZ-SS01/Re37': 4, // Stealth Fiend, Shenryi
      'DZ-BT13/110': 3, // Dragritter, Redome
      'DZ-BT13/055': 4, // Crimson Moonlight
      'DZ-BT13/078': 3, // Dragritter, Amina
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/013': 1, // Dragon Deity King of Resurgence, Dragveda
      'D-BT03/030': 4, // Burning Flail Dragon
      'D-BT01/063': 3, // Conduct Spark Dragon
      'D-BT02/030': 4, // Blaze Maiden, Parama
      'DZ-TD01/017': 4, // Refreshing Wind Dragon, Dinobreeze
    },
  },
  // 91st of 187 at Summer Festival 2026, Mexico City: https://decklog-en.bushiroad.com/view/2BFLR
  {
    id: 'vyrgilla',
    line: 'vyrgilla',
    name: 'Vyrgilla',
    nation: 'dragon-empire',
    pitch: 'Bring your grade 2 units back from the drop zone and let them attack twice.',
    style: 'Many attacks',
    difficulty: 2,
    strength: 47,
    tips: [
      'Discard Ezerwur and Flare Cosmor early. Each turn, for three Energy, Vyrgilla binds an opposing rear-guard and calls Ezerwur back, and Flare Cosmor comes along for free.',
      'Attack with Ezerwur before Vyrgilla. For one Counter-Blast, Ezerwur then stands up again, together with Flare Cosmor behind it.',
      'Alfknights needs a grade 3 vanguard on the other side. Use Vyrgilla’s own ability before you ride it: for one Counter-Blast, the attack of Alfknights then stands up both front row rear-guards.',
      'Call Fanvare after Ezerwur: for one Soul-Blast, both gain 10,000 power against a grade 3 vanguard until the end of the turn.',
    ],
    cover: 'DZ-BT02/043',
    ride: ['DZ-BT02/074', 'DZ-BT02/072', 'DZ-BT02/069', 'DZ-BT02/043', 'DZ-TD01/005'],
    main: {
      'DZ-BT02/043': 3, // Rewrite the Star, Vyrgilla
      'DZ-SS04/005': 3, // Flag-raising of Courage, Fanvare
      'DZ-SS08/007': 2, // Vyrgilla, "Rewrite Form: Alfknights"
      'DZ-SS04/006': 4, // Ezerwur
      'DZ-SS09/009': 3, // Opening of the End, Enwing
      'DZ-SS08/001': 1, // Dragritter, Miqdard
      'DZ-SS14/010': 2, // Dragon Monk, Gojo
      'DZ-SS01/Re37': 2, // Stealth Fiend, Shenryi
      'DZ-SS09/011': 2, // Flare Cosmor
      'DZ-BT05/003': 2, // Summit Flare Dragon
      'DZ-BT02/021': 2, // Dancing Princess of Elegant Flames, Justina
      'DZ-BT02/077': 3, // Stardust Blade
      'DZ-SS09/020': 1, // Union the Sky
      'DZ-SS14/012': 4, // Wyvern Guard, Barri
      'D-BT01/013': 1, // Dragon Deity King of Resurgence, Dragveda
      'DZ-TD01/014': 3, // Rogue Beast, Sunegosuri
      'D-BT06/065': 3, // Blaze War Monk, Sougyou
      'D-BT02/030': 3, // Blaze Maiden, Parama
      'D-BT04/034': 2, // Flare Veil Dragon
      'DZ-TD01/017': 4, // Refreshing Wind Dragon, Dinobreeze
    },
  },
  // 111th of 282 at Summer Festival 2026, Manchester: https://decklog-en.bushiroad.com/view/7K0TK
  {
    id: 'venatiol',
    line: 'venatiol',
    name: 'Venatiol',
    nation: 'dragon-empire',
    pitch: 'Give up your whole team for a single huge attack of your vanguard.',
    style: 'Power',
    difficulty: 2,
    strength: 32,
    tips: [
      'Attack with all rear-guards before Dhinbarada. When it attacks, it retires two to five of them: each adds 5,000 power, and three or more add a drive check.',
      'Retire four or more against a grade 3 vanguard, and your opponent has to guard with three or more cards from hand at once. Hakusui&Remred and Bunyip help you fill the field.',
      'Retire units that still help you: Uchel returns to hand for one Soul-Blast, and Lugeila draws a card, for free if Dhinbarada called it this turn.',
      'Retire Sploosh Cutter Dragon with all the others. For one Counter-Blast, it comes back, gains 5,000 power for each of your open circles, and attacks after Dhinbarada.',
    ],
    cover: 'DZ-BT10/001',
    ride: ['DZ-BT04/075', 'DZ-BT10/069', 'DZ-BT02/069', 'DZ-BT10/001', 'DZ-TD01/005'],
    main: {
      'DZ-BT10/001': 3, // Venatiol, Dhinbarada
      'DZ-BT10/002': 4, // Sploosh Cutter Dragon
      'DZ-BT01/002': 4, // Dragritter, Shuura
      'DZ-SS01/015': 3, // Flame Leaf Chaotic Dance, Hakusui&Remred
      'DZ-BT14/048': 4, // Venatiol, Uchel
      'DZ-SS14/010': 4, // Dragon Monk, Gojo
      'DZ-BT11/021': 4, // Venatiol, Lugeila
      'DZ-BT10/070': 2, // Skillful Explosive Dragon, Eudimolauncher
      'D-BT12/FFR03': 1, // Red Jeweled Beast, Galnet
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT01/054': 3, // Guardian Monk of Raging Flames, Monju
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'D-BT06/065': 3, // Blaze War Monk, Sougyou
      'D-SD01/011': 3, // Blaze Maiden, Zonne
      'D-BT02/030': 3, // Blaze Maiden, Parama
      'D-BT04/034': 2, // Flare Veil Dragon
      'D-BT06/068': 4, // Blaze Maiden, Reony
    },
  },
  // 27th of 434 at Summer Festival 2026, Long Beach: https://decklog-en.bushiroad.com/view/40LT1
  {
    id: 'bavsargra',
    line: 'bavsargra',
    name: 'Bavsargra',
    nation: 'dragon-empire',
    pitch: 'Collect sealed weapons and wield two of them at once.',
    style: 'Combo',
    difficulty: 3,
    strength: 55,
    tips: [
      'Once per turn, for a card from hand, Bavsargra takes up an Arms card from the drop zone. When you ride it, Halibadra Balaht puts two there and arms one at once.',
      'With two Arms Bavsargra can retire your opponent’s front row and gain a critical each turn. One has to be Bowdhanath, because Dyaava and Suriiya replace each other.',
      'Discard Ars when you ride to put Trickstar & Suendi into the drop zone. Arming calls it for the next Ars. Arm first, because Ars takes every card from the drop zone.',
      'Attack with Yyugmashad before Bavsargra. After Bavsargra’s battle Yyugmashad stands up again for one Counter-Blast, if your opponent has a grade 3 vanguard.',
    ],
    cover: 'DZ-BT07/001',
    ride: ['DZ-BT07/104', 'DZ-BT07/101', 'DZ-BT07/099', 'DZ-BT07/001', 'DZ-TD01/005'],
    main: {
      'DZ-BT07/001': 3, // Sealed Blaze of Arbitration, Bavsargra Aksayya
      'DZ-BT11/001': 4, // Judgment Blades Equip, Ars Vairina
      'D-BT07/001': 1, // Flaring Cannon Equip, Baur Vairina
      'DZ-BT07/003': 4, // Sealed Blaze Dragon, Yyugmashad
      'DZ-SS08/001': 1, // Dragritter, Miqdard
      'DZ-SS14/010': 4, // Dragon Monk, Gojo
      'DZ-SS08/FFR03': 4, // Blaze Maiden, Cindi
      'D-BT12/FFR02': 1, // Vairlord
      'DZ-BT11/003': 2, // Trickstar & Suendi
      'D-BT04/003': 1, // Trickmoon
      'DZ-BT07/071': 2, // Sealed Blaze Shield, Bowdhanath
      'DZ-BT07/033': 1, // Sealed Blaze Sword, Dyaava
      'DZ-BT06/020': 1, // Fire Regalis
      'D-BT12/BSR01': 1, // Sealed Blaze Hammer, Suriiya
      'D-PR/WO01': 3, // Stealth Fiend, Souko
      'D-SS08/023': 1, // Elementaria Sanctitude
      'DZ-SS01/002': 1, // Spiritual King of Nightsky, Nyxlaszelia
      'D-PR/803': 3, // Having Fun at Round1, Nao Inabe
      'D-BT11/EX16': 1, // Roselia, Yukina Minato
      'D-BT11/EX17': 1, // Roselia, Sayo Hikawa
      'D-BT11/EX18': 1, // Roselia, Lisa Imai
      'D-BT11/EX19': 1, // Roselia, Ako Udagawa
      'D-BT11/EX20': 1, // Roselia, Rinko Shirokane
      'D-BT02/030': 3, // Blaze Maiden, Parama
      'D-BT05/022': 2, // Stealth Fiend, Amaviera
      'D-PR/466': 2, // Divinez, Nao Inabe
    },
  },
  // 122nd of 451 at Summer Festival 2026, Manila: https://decklog-en.bushiroad.com/view/6FDFR
  {
    id: 'aelquilibra',
    line: 'aelquilibra',
    name: 'Aelquilibra',
    nation: 'dragon-empire',
    pitch: 'Deal damage without an attack, and make your rear-guards as strong as vanguards.',
    style: 'Aggressive',
    difficulty: 2,
    strength: 64,
    tips: [
      'Once per turn, for two Soul-Blasts, Aelquilibra chooses three rear-guards. Only chosen units can use Overcharge, and if you choose two or more with it, you draw a card.',
      'Attack with your front row rear-guards first. When Aelquilibra attacks a grade 3 vanguard, use Shalhuub after Feuer Frei Dragon, which only works if no ability has stood up a rear-guard this turn.',
      'Discard units with Overcharge when you ride. To Equilibrize the Scales of the World calls two with different names back for one Counter-Blast.',
      'Once per match the Divine Skill deals one damage if your opponent has a grade 3 vanguard and at most four damage. It also chooses two more rear-guards for Overcharge.',
    ],
    cover: 'DZ-BT04/002',
    ride: ['DZ-BT09/073', 'DZ-BT04/074', 'DZ-BT04/068', 'DZ-BT04/002', 'DZ-TD01/005'],
    main: {
      'DZ-BT04/002': 3, // Destined One of Scales, Aelquilibra
      'DZ-BT04/043': 1, // Panzerschreck Dragon
      'DZ-BT05/002': 4, // Dragritter, Badiia
      'DZ-BT04/003': 4, // Dragritter, Shalhuub
      'DZ-BT07/031': 3, // Searcannon Dragon, Vasgolmimus
      'DZ-BT05/071': 1, // Beideschiessen Dragon
      'DZ-BT04/022': 4, // Dragritter, Eadil
      'DZ-BT04/045': 3, // Dragritter, Fariiza
      'DZ-SS15/Re09': 3, // Feuer Frei Dragon
      'DZ-BT04/046': 3, // To Equilibrize the Scales of the World
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-BT01/031': 2, // Twin Buckler Dragon
      'DZ-BT01/054': 1, // Guardian Monk of Raging Flames, Monju
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/013': 1, // Dragon Deity King of Resurgence, Dragveda
      'DZ-BT01/143': 4, // Light Elemental, Pachiri
      'D-BT06/065': 2, // Blaze War Monk, Sougyou
      'D-SS05/033': 2, // Stealth Dragon, Madowazu
      'D-BT02/030': 1, // Blaze Maiden, Parama
      'D-BT04/034': 2, // Flare Veil Dragon
      'D-SD01/014': 4, // Blaze Maiden, Rona
    },
  },
  // 45th of 328 at Summer Festival 2026, Rosemont: https://decklog-en.bushiroad.com/view/5U18K
  {
    id: 'brawler',
    line: 'brawler',
    name: 'Big Bang Knuckle',
    nation: 'dragon-empire',
    pitch: 'Fuse two brawlers into one, and battle the whole front row with a single attack.',
    style: 'Aggressive',
    difficulty: 2,
    strength: 62,
    tips: [
      'The fusion needs a grade 3 vanguard on the other side and four cards in your drop zone. At most two may be triggers, and heal and over triggers do not count.',
      'On the turn of the fusion, one attack battles your opponent’s whole front row. Hits on rear-guards count for Ethan and Spark Spike Dragon as well.',
      'Use the reveal of Big Bang Knuckle Dragon every turn: for one Soul-Blast, you take the card into hand, and one with "Brawler" in its name always gives a critical.',
      'Attack with Wildfist Dragon before the vanguard. When the vanguard attacks, one copy stands up again for one Counter-Blast and gains 10,000 power.',
    ],
    cover: 'DZ-BT12/002',
    ride: ['DZ-BT12/074', 'DZ-BT12/069', 'DZ-BT12/021', 'DZ-BT12/002', 'DZ-TD01/005'],
    main: {
      'DZ-BT12/002': 3, // Brawler, Big Bang Knuckle Dragon
      'DZ-BT12/003': 4, // Dragonvortex, Belligeacro
      'DZ-BT12/004': 4, // Brawler, Wildfist Dragon
      'DZ-BT12/021': 3, // Brawler, Big Bang Slash Dragon
      'D-BT03/028': 3, // Steel Bullet of Dust Storm, Ethan
      'DZ-SS14/010': 4, // Dragon Monk, Gojo
      'DZ-BT12/023': 4, // Threatening Brawler, Kohmei
      'DZ-BT03/023': 4, // Spark Spike Dragon
      'DZ-SS01/003': 1, // Radiance Caliburn
      'D-SS09/008': 3, // Stealth Dragon, Utsuroi
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/013': 1, // Dragon Deity King of Resurgence, Dragveda
      'D-SS05/033': 4, // Stealth Dragon, Madowazu
      'D-BT02/030': 4, // Blaze Maiden, Parama
      'DZ-BT06/024': 3, // Stealth Fiend, Futakuchiyo
      'D-BT09/039': 4, // Stealth Fiend, Temarihime
    },
  },
  // 82nd of 328 at Summer Festival 2026, Rosemont: https://decklog-en.bushiroad.com/view/7T67H
  {
    id: 'sybilt',
    line: 'sybilt',
    name: 'Sybilt',
    nation: 'dragon-empire',
    pitch: 'Drive your own units mad and let them attack twice before they fall.',
    style: 'Many attacks',
    difficulty: 3,
    strength: 59,
    tips: [
      'Sybilt puts Mental Pollution on as many rear-guards as the grade of the opposing vanguard. Let all of them attack or boost before Sybilt attacks, as they are retired at the end of the turn.',
      'After its attack on a grade 3 vanguard, Sybilt and a rear-guard with Mental Pollution can stand up again. With Dragresonance your front row then gains 10,000 power.',
      'Begin your main phase with a normal order: Conflagrate Dragon then returns from the drop zone, and you find another unit or order when you place Gebe and Owner.',
      'The order Who We Once Were returns a retired unit to your hand. Soul-Blast it for Mental Pollution: from the drop zone it can give Sybilt’s second attack a drive check, for a card from hand.',
    ],
    cover: 'DZ-BT09/001',
    ride: ['DZ-BT09/073', 'DZ-BT09/070', 'DZ-BT09/068', 'DZ-BT09/001', 'DZ-TD01/005'],
    main: {
      'DZ-BT09/001': 3, // Malwyrm, Sybilt
      'DZ-BT12/003': 4, // Dragonvortex, Belligeacro
      'DZ-BT09/002': 4, // Desolate Flare Dragon
      'DZ-SS05/002': 4, // Gebe and Owner
      'DZ-SS01/Re37': 4, // Stealth Fiend, Shenryi
      'DZ-BT12/022': 3, // Conflagrate Dragon
      'DZ-BT09/003': 1, // Battle Monk of Water Scales, Ryuutou
      'DZ-BT09/045': 4, // Sperod and Sybilt, Who We Once Were
      'DZ-BT02/076': 2, // Dragresonance
      'DZ-SS07/019': 1, // Shroud in Darkness
      'DZ-BT01/054': 3, // Guardian Monk of Raging Flames, Monju
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/013': 1, // Dragon Deity King of Resurgence, Dragveda
      'D-BT03/030': 4, // Burning Flail Dragon
      'D-SD01/011': 4, // Blaze Maiden, Zonne
      'D-BT02/030': 3, // Blaze Maiden, Parama
      'D-SD01/014': 4, // Blaze Maiden, Rona
    },
  },
  // Bushiroad's recipe, February 2025: https://en.cf-vanguard.com/deckrecipe/detail/dz-bt06-dragonic-kaiser-vermillion
  {
    id: 'vermillion',
    line: 'vermillion',
    name: 'Vermillion',
    nation: 'dragon-empire',
    pitch: 'Strike a whole row at once like lightning, and deal extra damage after the attack.',
    style: 'Aggressive',
    difficulty: 2,
    strength: 44,
    tips: [
      'For one Soul-Blast, the attack of THE BLOOD battles two circles and the vanguard at once. Boost it, because a sentinel saves only one of them.',
      'Play a normal order every turn: only then can Vermillion deal one damage after its attack, for a card from hand. Eternal Thunderbolt serves twice: from hand and from the drop zone.',
      'Let Kasin put a Dragonic Kaiser Vermillion into the soul, and keep it there. Against a grade 3 vanguard, THE BLOOD then gains a critical, and your front row 5,000 power.',
      'Attack with the vanguard first. The extra damage comes only while your opponent has four or less, and Bellicosity Dragon gains 5,000 power.',
    ],
    cover: 'DZ-BT06/001',
    ride: ['D-BT11/064', 'D-BT11/063', 'D-BT11/058', 'DZ-BT06/001', 'DZ-TD01/005'],
    main: {
      'DZ-BT06/001': 3, // Dragonic Kaiser Vermillion "THE BLOOD"
      'D-BT11/SEC01': 3, // Dragonic Kaiser Vermillion
      'DZ-SS01/Re01': 3, // Roughkur Hammer Dragon
      'DZ-BT06/004': 4, // Bellicosity Dragon
      'DZ-BT06/021': 4, // Demonic Dragon Nymph, Kasin
      'DZ-BT01/003': 1, // Dragritter, Falhart
      'D-BT11/062': 4, // Rising Phoenix
      'DZ-BT03/023': 4, // Spark Spike Dragon
      'D-BT11/FR07': 3, // Eternal Thunderbolt
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-BT06/038': 3, // Sparkle Rejector Dragon
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-BT01/013': 1, // Dragon Deity King of Resurgence, Dragveda
      'D-BT03/030': 4, // Burning Flail Dragon
      'DZ-TD01/014': 4, // Rogue Beast, Sunegosuri
      'D-BT04/034': 3, // Flare Veil Dragon
      'DZ-TD01/017': 4, // Refreshing Wind Dragon, Dinobreeze
    },
  },
  // Bushiroad's recipe, April 2025: https://en.cf-vanguard.com/deckrecipe/detail/dz-bt07-sephirogila
  {
    id: 'sephirogila',
    line: 'sephirogila',
    name: 'Sephirogila',
    nation: 'dragon-empire',
    pitch: 'Grow a seed for three turns, and see it turn into a whole forest.',
    style: 'Power',
    difficulty: 3,
    strength: 63,
    tips: [
      'This deck does not ride as usual. Sephirosid takes a Blessing each turn, grows by itself, and turns into Sephirogila with the third one.',
      'First pay three Energy for a marker and a unit, then bind a Dragontree card or a Masque of Hydragrum: each marked circle gives 5,000 power and one Energy.',
      'Mark another circle whenever you can, because five give Triple Drive: with Draco Batical, Torikei Qimrud, and on your opponent’s turn Corrosive Smoke Signals.',
      'Attack with Esperaridea before Sephirogila. For one Soul-Blast, it stands up again when the vanguard attacks.',
    ],
    cover: 'DZ-BT07/019',
    ride: ['DZ-BT07/151', 'DZ-BT07/158', 'DZ-BT07/157', 'DZ-BT07/156', 'DZ-TD01/005'],
    main: {
      'DZ-BT07/019': 4, // Dragontree of Advent, Sephirogila
      'D-BT04/001': 4, // Vairina Esperaridea
      'DZ-BT06/022': 4, // Dragontree Wretch, Torikei Qimrud
      'D-BT09/003': 4, // Dragontree Wretch, Draco Batical
      'DZ-SS01/Re37': 4, // Stealth Fiend, Shenryi
      'D-BT04/032': 2, // Blaze Pole Monk, Retsuji
      'D-BT11/FR41': 4, // Corrosive Smoke Signals
      'D-BT10/036': 3, // Masque of Hydragrum
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT01/054': 4, // Guardian Monk of Raging Flames, Monju
      'D-BT01/013': 1, // Dragon Deity King of Resurgence, Dragveda
      'D-BT03/030': 4, // Burning Flail Dragon
      'DZ-BT01/143': 4, // Light Elemental, Pachiri
      'D-BT02/030': 3, // Blaze Maiden, Parama
      'DZ-BT01/146': 4, // Wood Elemental, Leafy
    },
  },
  // 2nd of 232 at BCS 26/27, Kissimmee: https://decklog-en.bushiroad.com/view/2306V
  {
    id: 'kiryu',
    line: 'kiryu',
    name: 'Kazuma Kiryu',
    nation: 'dragon-empire',
    pitch: 'Gather a whole clan in your soul, and strike twice with the strength of every member.',
    style: 'Combo',
    difficulty: 3,
    strength: 65,
    tips: [
      'Do not ride in your first three turns: each puts a card from the ride deck into the soul, and the third one brings Kiryu. Choose Morning Glory first, because it also puts Kashiwagi there.',
      'For one Counter-Blast, Kiryu attacks twice, and Tanaka behind it boosts both attacks. Each turn, put a Yakuza into the soul to look for another: every one there gives Kiryu 1,000 power.',
      'Put Mine in the front row on the left and Kanda behind it. Attack with Kanda from there first and with Mine last, because Mine gains 15,000 power when Kiryu stands up again.',
      'For a card from hand, Haruka returns from the soul to the ride deck and finds your next persona ride. When Kiryu is attacked, bind Kashiwagi from the soul or Tanaka for 10,000 power each.',
    ],
    cover: 'DZ-BT16/EX01',
    ride: ['DZ-BT16/EX37', 'DZ-BT16/EX35', 'DZ-BT16/EX29', 'DZ-BT16/EX32', 'DZ-TD01/005'],
    main: {
      'DZ-BT16/EX01': 4, // Kazuma Kiryu
      'DZ-BT16/EX09': 1, // Shintaro Kazama
      'DZ-BT16/EX07': 4, // Yoshitaka Mine
      'DZ-BT16/EX33': 4, // Tsuyoshi Kanda
      'DZ-BT16/EX04': 2, // Goro Majima
      'DZ-BT16/EX08': 2, // Daigo Dojima
      'DZ-BT16/EX02': 1, // Akira Nishikiyama
      'DZ-BT16/EX11': 1, // Jo Amon
      'DZ-BT16/EX13': 1, // Kazuki
      'DZ-BT16/EX21': 4, // Shinji Tanaka
      'DZ-BT16/EX24': 2, // Yuya
      'DZ-BT16/EX16': 1, // Osamu Kashiwagi
      'DZ-BT02/076': 1, // Dragresonance
      'DZ-BT15/023': 1, // Elegant Flames Sword Dance, "Sairei"
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT16/EX36': 3, // Komaki Fist Reversal
      'D-SS08/023': 1, // Elementaria Sanctitude
      'DZ-BT16/EX38': 1, // Dragon Style: Unmatched Strength
      'DZ-BT16/EX39': 4, // Beast Style: Overwhelming Suppression
      'DZ-BT16/EX40': 4, // Rush Style: Splendid Footwork
      'D-BT02/030': 3, // Blaze Maiden, Parama
      'DZ-BT16/EX43': 4, // The Gourmet of Kamurocho
    },
  },
];

export default decks;
