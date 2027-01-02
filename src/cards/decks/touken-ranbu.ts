import type { StarterDeck } from './types.ts';

const decks: StarterDeck[] = [
  // 1st at the Touken Ranbu ONLINE Cup of WGP Deluxe 2025 Season 2, Nagoya: https://cf-vanguard.com/deckrecipe/events/wgp_deluxe_2025_s2_nagoya_collab01
  {
    id: 'mikazuki',
    line: 'mikazuki',
    name: 'Mikazuki Munechika',
    nation: 'touken-ranbu',
    pitch: 'Forge a new swordsman every turn, and let those beside your vanguard attack twice.',
    style: 'Many attacks',
    difficulty: 2,
    strength: 50,
    tips: [
      'Collect Forges: for a card from the drop zone, they call a unit from the deck each turn, and every Forge gives you one more to choose from. Nankaitarouchouson finds one for one Counter-Blast.',
      'If a Forge calls the grade 4 Mikazuki, return it to your hand: against a grade 3 vanguard, you can ride it over the grade 3 Mikazuki at once, without waiting for your next ride phase.',
      'Attack with both front row rear-guards first. When Mikazuki attacks a grade 3 vanguard, it stands them up again for two cards from hand, or for one while Kogitsunemaru is in the front row.',
      'Put Imanotsurugi behind one of them: it stands up as well for two Energy. Keep the grade 3 Mikazuki in the soul, because it gives the grade 4 one a critical and your front row 5,000 power.',
    ],
    cover: 'D-TB04/001',
    ride: ['D-TB04/084', 'D-TB04/071', 'D-TB04/063', 'D-TB04/001', 'DZ-TD01/005'],
    main: {
      'DZ-TB02/001': 4, // Mikazuki Munechika Ceremonial Attire
      'DZ-TB02/021': 4, // Ishikirimaru Ceremonial Attire
      'DZ-TB02/070': 1, // Iwatooshi Ceremonial Attire
      'DZ-TB02/031': 4, // Nankaitarouchouson Ceremonial Attire
      'D-TB04/007': 4, // Kogitsunemaru Kiwame
      'DZ-TB02/016': 2, // Himetsuru Ichimonji Ceremonial Attire
      'DZ-TB02/041': 4, // Imanotsurugi Ceremonial Attire
      'D-TB01/026': 2, // Kenshin Kagemitsu
      'D-TB04/091': 4, // Forge
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-TB01/040': 3, // Hakusanyoshimitsu
      'DZ-SS01/004': 1, // Elementaria Sanctitude
      'D-TB04/036': 1, // Shichiseiken
      'D-TB01/053': 3, // Gotou Toushirou
      'D-TTD01/012': 2, // Atsushi Toushirou
      'DZ-TB02/068': 2, // Tatehei
      'D-TB04/056': 4, // Nukemaru
      'D-TB01/057': 4, // Yagen Toushirou
    },
  },
  // 1st at the Touken Ranbu ONLINE Cup of WGP Deluxe 2025 Season 2, Tokyo: https://cf-vanguard.com/deckrecipe/events/wgp_deluxe_2025_s2_tokyo_collab01
  {
    id: 'onimaru',
    line: 'onimaru',
    name: 'Onimaru Kunitsuna',
    nation: 'touken-ranbu',
    pitch: 'Open a treasure chest every turn, and turn coins into cards, power, and critical hits.',
    style: 'Combo',
    difficulty: 2,
    strength: 59,
    tips: [
      'Play an Underground Treasure Chest every turn: it finds a Toushirou, or Onimaru from the third one on. If you have none, call Shichiseiken to play one from the deck for a card from hand.',
      'When Onimaru attacks, leave a trigger on top of your deck, and put any other card into the soul. For one Counter-Blast, it attacks twice, with another drive check once you have three Treasure Chests.',
      'Put Hakata behind Onimaru and attack with your rear-guards last. For one Soul-Blast, each attack of Onimaru gives your front row 5,000 power until the end of the turn.',
      'With Hakata on the field and a Treasure Chest in the order zone, each Gold Coin Box in your drive checks also gives a critical, and it guards with 10,000. For three Energy, Hakata takes one back.',
    ],
    cover: 'DZ-TB02/002',
    ride: ['DZ-TB02/127', 'DZ-TB02/126', 'DZ-TB02/125', 'DZ-TB02/002', 'DZ-TD01/005'],
    main: {
      'DZ-TB02/002': 3, // Onimaru Kunitsuna Ceremonial Attire
      'DZ-TB02/075': 4, // Ichigo Hitofuri Ceremonial Attire
      'D-TB01/001': 1, // Mikazuki Munechika
      'D-TB01/004': 1, // Onimaru Kunitsuna
      'DZ-TB02/037': 4, // Shichiseiken Ceremonial Attire
      'DZ-TB02/080': 4, // Shinano Toushirou Ceremonial Attire
      'DZ-TB02/023': 3, // Hakata Toushirou Ceremonial Attire
      'D-TB04/082': 3, // Houchou Toushirou Kiwame
      'D-TB04/075': 1, // Shinano Toushirou Kiwame
      'DZ-TB02/165': 4, // Underground Treasure Chest
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-TB04/091': 1, // Forge
      'D-TB01/040': 3, // Hakusanyoshimitsu
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-TB04/036': 1, // Shichiseiken
      'D-TTD01/012': 2, // Atsushi Toushirou
      'D-TB01/053': 2, // Gotou Toushirou
      'DZ-TB02/161': 7, // Gold Coin Box
      'D-TB01/057': 2, // Yagen Toushirou
      'D-TB01/078': 2, // Mouri Toushirou
    },
  },
  // 8th team at Chihou Cup Deluxe 2025 Season 2, Matsuyama: https://decklog.bushiroad.com/view/1DZ2Z
  {
    id: 'kashuu',
    line: 'kashuu',
    name: 'Kashuu Kiyomitsu',
    nation: 'touken-ranbu',
    pitch: 'Set out on three missions, then attack with your vanguard three times in one turn.',
    style: 'Many attacks',
    difficulty: 2,
    strength: 80,
    tips: [
      'Play a Special Investigation every turn: it finds Ichimonji Norimune, and two of them can rest to give Kashuu 5,000 power. With three, Kashuu attacks a third time for two Soul-Blasts.',
      'Attack with Kashuu first. It stands up again for one Counter-Blast, and each of its attacks gives Izuminokami Kanesada and Ichimonji Norimune 5,000 power against a grade 3 vanguard.',
      'For one Counter-Blast, Horikawa Kunihiro calls Izuminokami Kanesada from the deck. After an attack from the same column, both can go into the soul: you draw a card and can pay for a third attack.',
      'Put Imanotsurugi behind Kashuu: for one Soul-Blast, its boost gives Kashuu 5,000 power until the end of the turn. From three damage on, retire it after that to turn a damage face up.',
    ],
    cover: 'DZ-TB02/004',
    ride: ['D-TTD01/004', 'D-TTD01/003', 'D-TTD01/002', 'DZ-TB02/004', 'DZ-TD01/005'],
    main: {
      'DZ-TB02/004': 3, // Kashuu Kiyomitsu Ceremonial Attire
      'DZ-TB02/015': 4, // Ichimonji Norimune Ceremonial Attire
      'DZ-TB02/027': 4, // Izuminokami Kanesada Ceremonial Attire
      'DZ-TB02/003': 3, // Shokudaikiri Mitsutada Ceremonial Attire
      'DZ-TB02/016': 1, // Himetsuru Ichimonji Ceremonial Attire
      'DZ-TB02/037': 4, // Shichiseiken Ceremonial Attire
      'D-TB04/014': 3, // Horikawa Kunihiro Kiwame
      'D-TB04/032': 2, // Imanotsurugi Kiwame
      'DZ-TB02/170': 4, // Special Investigation: Keiou Koufu
      'DZ-SS09/020': 1, // Union the Sky
      'D-TB04/091': 1, // Forge
      'D-TB01/040': 3, // Hakusanyoshimitsu
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-TB04/036': 1, // Shichiseiken
      'DZ-TB02/160': 8, // Konpeitou
      'D-TB04/057': 3, // Inabagou
      'DZ-TB02/163': 4, // Celebratory Layered Lunch Box
    },
  },
  // 2nd team at Chihou Cup Deluxe 2025 Season 2, Sendai: https://cf-vanguard.com/deckrecipe/events/areacup2025_s2_sendai_2nd
  {
    id: 'kasen',
    line: 'kasen',
    name: 'Kasen Kanesada',
    nation: 'touken-ranbu',
    pitch: 'Rest your units to make your vanguard stronger, then stand them up again for battle.',
    style: 'Power',
    difficulty: 2,
    strength: 52,
    tips: [
      'Let Kasen rest all your rear-guards in the main phase: each gives it 5,000 power. When your battle phase begins, every Special Investigation in the order zone stands one of them up again.',
      'Count the power with which Kasen attacks, boost included: 30,000 draw a card, 40,000 add a critical, and with 50,000 your opponent has to guard with three or more cards from hand at once.',
      'Let a Special Investigation stand up Kokindenjunotachi: for three Energy, you draw a card, and it and Kasen gain 5,000 power. When Kasen attacks, one Counter-Blast swaps it for one in the drop zone.',
      'Attack with Shokudaikiri Mitsutada before Kasen. When Kasen attacks with 33,000 or more, it stands up again for one Soul-Blast. Kotegirigou behind it adds 5,000 power to both attacks.',
    ],
    cover: 'DZ-TB02/005',
    ride: ['D-TB01/067', 'D-TB01/066', 'D-TB01/029', 'DZ-TB02/005', 'DZ-TD01/005'],
    main: {
      'DZ-TB02/005': 3, // Kasen Kanesada Ceremonial Attire
      'DZ-TB02/014': 4, // Kokindenjunotachi Ceremonial Attire
      'D-TB04/009': 4, // Shokudaikiri Mitsutada Kiwame
      'DZ-TB02/016': 3, // Himetsuru Ichimonji Ceremonial Attire
      'D-TB04/069': 2, // Ichimonji Norimune
      'DZ-TB02/037': 4, // Shichiseiken Ceremonial Attire
      'DZ-TB02/051': 4, // Kotegirigou Ceremonial Attire
      'DZ-TB02/167': 4, // Special Investigation: Keichou Kumamoto
      'DZ-BT06/020': 1, // Fire Regalis
      'D-TB04/091': 1, // Forge
      'D-TB01/040': 3, // Hakusanyoshimitsu
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-TB04/036': 1, // Shichiseiken
      'D-TTD01/012': 4, // Atsushi Toushirou
      'D-TB01/053': 4, // Gotou Toushirou
      'D-TB04/056': 3, // Nukemaru
      'D-TB01/057': 4, // Yagen Toushirou
    },
  },
  // Bushiroad's recipe, September 2025: https://cf-vanguard.com/deckrecipe/deckrecipe_staff/dz-tb02_deckrecipe_5
  {
    id: 'mutsunokami',
    line: 'mutsunokami',
    name: 'Mutsunokami Yoshiyuki',
    nation: 'touken-ranbu',
    pitch: 'Draw two extra cards every turn, and attack harder for as long as your hand is full.',
    style: 'Balanced',
    difficulty: 1,
    strength: 79,
    tips: [
      'Use both abilities of Mutsunokami every turn: for one Counter-Blast you draw two cards, and for three Energy you retire an opposing rear-guard and give your center column 5,000 power.',
      'While you hold five or more cards, every rear-guard attacks with 5,000 more power. If you hold three or four, attack with Mutsunokami first, because its drive checks fill your hand.',
      'Put Hizen Tadahiro behind Mutsunokami, where it can attack from the back row. After an attack or a boost, put it under the deck to draw a card.',
      'For one Counter-Blast, Nankaitarouchouson puts a Forge into the order zone, in addition to the order you play. With three Forges, it attacks a grade 3 vanguard with 10,000 more power.',
    ],
    cover: 'DZ-TB02/006',
    ride: ['D-TB01/069', 'D-TB01/068', 'D-TB01/030', 'DZ-TB02/006', 'DZ-TD01/005'],
    main: {
      'DZ-TB02/006': 3, // Mutsunokami Yoshiyuki Ceremonial Attire
      'DZ-TB02/016': 4, // Himetsuru Ichimonji Ceremonial Attire
      'DZ-TB02/031': 4, // Nankaitarouchouson Ceremonial Attire
      'DZ-TB02/003': 3, // Shokudaikiri Mitsutada Ceremonial Attire
      'D-TB01/001': 2, // Mikazuki Munechika
      'DZ-TB02/012': 4, // Hizen Tadahiro Ceremonial Attire
      'D-TB04/033': 4, // Monoyoshi Sadamune Kiwame
      'D-TB04/091': 3, // Forge
      'DZ-TB02/168': 2, // Special Investigation: Bunkyuu Tosahan
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-TB02/065': 3, // 10th Anniversary Cake
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-TB04/036': 1, // Shichiseiken
      'DZ-TB02/066': 4, // Stroll Candy
      'DZ-TB02/160': 4, // Konpeitou
      'DZ-TB02/068': 3, // Tatehei
      'DZ-TB02/163': 4, // Celebratory Layered Lunch Box
    },
  },
  // 55th of 173 at BCS 25/26, Sydney: https://decklog-en.bushiroad.com/view/33K2D
  {
    id: 'yamanbagiri',
    line: 'yamanbagiri',
    name: 'Yamanbagiri Kunihiro',
    nation: 'touken-ranbu',
    pitch: 'Keep a swordsman in reserve, and let him strike for double damage after your vanguard.',
    style: 'Aggressive',
    difficulty: 2,
    strength: 53,
    tips: [
      'After its attack, Yamanbagiri draws a card and calls a unit from hand with 10,000 more power and a critical, for another Yamanbagiri from hand or field, or for one Counter-Blast after a persona ride.',
      'With two grade 3 copies in the soul, Yamanbagiri has a critical and your front row 5,000 more power on your turn. Kenshin Kagemitsu finds copies for one Counter-Blast and a card from hand.',
      'Attack with Chougi first: if you pay one Counter-Blast when you call it, it has a drive check in that battle against a grade 3 vanguard. When Yamanbagiri attacks, it stands up for three Energy.',
      'Play Special Investigation: Jurakutei every turn. Each one finds a Chougi and gives a Chougi 5,000 power in every battle phase, and the third one also turns a damage face up.',
    ],
    cover: 'D-TB04/005',
    ride: ['D-TB01/071', 'D-TB01/070', 'D-TB01/031', 'D-TB04/005', 'DZ-TD01/005'],
    main: {
      'D-TB04/005': 3, // Yamanbagiri Kunihiro Kiwame Sentou
      'D-TB01/008': 2, // Yamanbagiri Kunihiro Kiwame
      'DZ-TB02/010': 4, // Yamanbagiri Chougi Ceremonial Attire
      'DZ-TB02/016': 3, // Himetsuru Ichimonji Ceremonial Attire
      'D-TB01/001': 3, // Mikazuki Munechika
      'D-TB04/012': 1, // Tsurumaru Kuninaga Kiwame
      'DZ-TB02/037': 3, // Shichiseiken Ceremonial Attire
      'D-TB04/015': 3, // Kenshin Kagemitsu Kiwame
      'D-TB04/032': 2, // Imanotsurugi Kiwame
      'DZ-TB02/166': 4, // Special Investigation: Jurakutei
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-TB04/091': 1, // Forge
      'D-TB01/040': 3, // Hakusanyoshimitsu
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-TB04/036': 1, // Shichiseiken
      'D-TB04/058': 4, // Sasanuki
      'D-TB01/053': 2, // Gotou Toushirou
      'D-TTD01/012': 2, // Atsushi Toushirou
      'D-TB04/057': 3, // Inabagou
      'D-TB01/078': 2, // Mouri Toushirou
      'D-TB01/057': 1, // Yagen Toushirou
      'D-TTD01/015': 1, // Gokotai
    },
  },
  // 7th team at Chihou Cup Deluxe 2025 Season 2, Hiroshima: https://decklog.bushiroad.com/view/3NLXP
  {
    id: 'hachisuka',
    line: 'hachisuka',
    name: 'Hachisuka Kotetsu',
    nation: 'touken-ranbu',
    pitch: 'Give your vanguard the strength of three units, and one column a second attack.',
    style: 'Power',
    difficulty: 2,
    strength: 65,
    tips: [
      'Against a grade 3 vanguard, let Hachisuka choose three rear-guards with Boost for three Energy. It gains the original power of all three and a third drive check.',
      'Before that, use every Special Investigation: Tenpou Edo in the order zone. Each gives a rear-guard Boost and 5,000 power, so that grade 2 units can be chosen as well.',
      'Attack with your stronger column before Hachisuka. For one Counter-Blast, its attack stands a rear-guard up again, and against a grade 3 vanguard the whole column.',
      'Put Urashima Kotetsu behind Hachisuka: after a boost, it goes into the soul, and you draw a card. Spend it on Koryuu Kagemitsu, which then calls a unit from the top five cards of the deck.',
    ],
    cover: 'DZ-TB02/008',
    ride: ['D-TB01/074', 'D-TB01/073', 'D-TB01/032', 'DZ-TB02/008', 'DZ-TD01/005'],
    main: {
      'DZ-TB02/008': 3, // Hachisuka Kotetsu Ceremonial Attire
      'DZ-TB02/013': 4, // Suishinshi Masahide Ceremonial Attire
      'D-TB04/010': 4, // Koryuu Kagemitsu Kiwame
      'D-TB04/012': 3, // Tsurumaru Kuninaga Kiwame
      'DZ-TB02/016': 2, // Himetsuru Ichimonji Ceremonial Attire
      'DZ-TB02/037': 4, // Shichiseiken Ceremonial Attire
      'DZ-TB02/047': 4, // Urashima Kotetsu Ceremonial Attire
      'DZ-TB02/169': 4, // Special Investigation: Tenpou Edo
      'DZ-BT03/043': 1, // Protection: Twincast
      'D-TB04/091': 1, // Forge
      'D-TB01/040': 3, // Hakusanyoshimitsu
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-TB04/036': 1, // Shichiseiken
      'D-TTD01/012': 4, // Atsushi Toushirou
      'D-TB01/053': 4, // Gotou Toushirou
      'D-TB04/057': 3, // Inabagou
      'D-TB01/057': 4, // Yagen Toushirou
    },
  },
  // Bushiroad's recipe, September 2025: https://cf-vanguard.com/deckrecipe/deckrecipe_staff/dz-tb02_deckrecipe_8
  {
    id: 'buzengou',
    line: 'buzengou',
    name: 'Buzengou',
    nation: 'touken-ranbu',
    pitch: 'Bring two attackers home in mid-battle, and send a fresh pair out to attack as one.',
    style: 'Combo',
    difficulty: 2,
    strength: 46,
    tips: [
      'Attack with both columns before Buzengou. For one Counter-Blast, its attack returns two rear-guards to your hand, and two cards from hand come into one column to attack together.',
      'Return Murakumogou, which fills your soul whenever you place it, or Kuwanagou, which draws a card for one Counter-Blast. Matsuigou can stay: another Counter-Blast stands it up when Buzengou attacks.',
      'Inabagou and Tomitagou are the strongest pair. With a Hidden Treasure Village in the order zone, both can boost and gain 5,000 power, and no card effect of your opponent retires them.',
      'Play a Hidden Treasure Village every turn to find another unit. Every copy in the order zone adds 5,000 power to each Gakkihei in your drive checks, which strengthens the whole front row.',
    ],
    cover: 'DZ-TB02/011',
    ride: ['DZ-TB02/145', 'DZ-TB02/144', 'DZ-TB02/143', 'DZ-TB02/011', 'DZ-TD01/005'],
    main: {
      'DZ-TB02/011': 3, // Buzengou Ceremonial Attire
      'DZ-TB02/033': 4, // Matsuigou Ceremonial Attire
      'DZ-TB02/112': 4, // Kuwanagou Ceremonial Attire
      'DZ-TB02/115': 2, // Samidaregou Ceremonial Attire
      'DZ-TB02/116': 2, // Murakumogou Ceremonial Attire
      'DZ-TB02/118': 2, // Inabagou Ceremonial Attire
      'DZ-TB02/122': 2, // Tomitagou Ceremonial Attire
      'DZ-TB02/037': 3, // Shichiseiken Ceremonial Attire
      'DZ-TB02/051': 3, // Kotegirigou Ceremonial Attire
      'DZ-TB02/171': 4, // Hidden Treasure Village ~Flower Gathering~
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-TB02/065': 4, // 10th Anniversary Cake
      'D-TB04/036': 1, // Shichiseiken
      'DZ-TB02/066': 3, // Stroll Candy
      'DZ-TB02/162': 8, // Gakkihei
      'DZ-TB02/163': 4, // Celebratory Layered Lunch Box
    },
  },
  // 9th team in block A at Chihou Cup Deluxe 2026 Season 1, Hakata: https://decklog.bushiroad.com/view/603TZ
  {
    id: 'kyougoku',
    line: 'kyougoku',
    name: 'Kyougoku Masamune',
    nation: 'touken-ranbu',
    pitch: 'Call two mighty brothers to your side, and take the edge off your opponent’s attacks.',
    style: 'Balanced',
    difficulty: 2,
    strength: 58,
    tips: [
      'For three Energy, Jiroutachi calls Taroutachi from the deck. Attack with Taroutachi first and with Jiroutachi last: each attack of Taroutachi gives itself 5,000 power and Jiroutachi 10,000.',
      'With Monoyoshi Sadamune on the field, put an Edo Castle Infiltration Investigation into the drop zone for Triple Drive. When Kyougoku attacks, one Counter-Blast stands Taroutachi up again.',
      'Let Monoyoshi Sadamune Ceremonial Attire boost a rear-guard in the first battle. If you have kept an Edo Castle in the order zone, one Counter-Blast then stands that whole column up again.',
      'Keep two "Masamune" cards in the soul: when Kyougoku is attacked, spend them to take 10,000 power from your opponent’s front row. Kuki Masamune goes into the soul after boosting Kyougoku.',
    ],
    cover: 'DZ-TB02/018',
    ride: ['DZ-TB02/151', 'DZ-TB02/150', 'DZ-TB02/149', 'DZ-TB02/018', 'DZ-TD01/005'],
    main: {
      'DZ-TB02/018': 3, // Kyougoku Masamune Ceremonial Attire
      'DZ-TB02/104': 4, // Taroutachi Ceremonial Attire
      'DZ-TB02/105': 4, // Jiroutachi Ceremonial Attire
      'DZ-TB02/037': 4, // Shichiseiken Ceremonial Attire
      'DZ-TB02/123': 4, // Kuki Masamune Ceremonial Attire
      'DZ-TB02/026': 3, // Monoyoshi Sadamune Ceremonial Attire
      'D-TB04/033': 2, // Monoyoshi Sadamune Kiwame
      'DZ-TB02/164': 4, // Edo Castle Infiltration Investigation
      'DZ-SS06/019': 1, // Sound of Wave
      'D-TB04/091': 1, // Forge
      'DZ-TB02/065': 3, // 10th Anniversary Cake
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-TB04/036': 1, // Shichiseiken
      'DZ-TB02/160': 4, // Konpeitou
      'DZ-TB02/066': 1, // Stroll Candy
      'DZ-TB02/068': 4, // Tatehei
      'DZ-TB02/067': 2, // Assist Tag
      'DZ-TB02/163': 4, // Celebratory Layered Lunch Box
    },
  },
  // 9th in block A of the single fights at New Year Vanguard Festival 2024: https://decklog.bushiroad.com/view/53UP2
  {
    id: 'koryuu',
    line: 'koryuu',
    name: 'Koryuu Kagemitsu',
    nation: 'touken-ranbu',
    pitch: 'Send a swordsman off to train, and see him return as a vanguard that attacks twice.',
    style: 'Tactical',
    difficulty: 2,
    strength: 52,
    tips: [
      'Ride grade 1 and grade 2 from the ride deck, without discarding a card. In your third turn, use Training Equipment instead of riding: Koryuu Kagemitsu Kiwame becomes your grade 3 vanguard.',
      'When your battle phase begins, Koryuu reveals your top card: a trigger retires an opposing rear-guard, and stays there for the drive check. Let Heshikiri Hasebe sort your top two cards for that.',
      'For two Counter-Blasts, Koryuu attacks twice. From three damage on, Tsurumaru Kuninaga turns a damage face up for one Soul-Blast when it attacks, and Imanotsurugi when you retire it after a boost.',
      'Keep your other copies of Koryuu Kagemitsu Kiwame in hand: once one of them is your vanguard, the others are persona rides. Gratias Gradale gives you one more in a turn in which you do not ride.',
    ],
    cover: 'D-TB04/010',
    ride: ['D-TB01/074', 'D-TB01/073', 'D-TB01/032', 'D-TB04/035', 'DZ-TD01/005'],
    partner: 'D-TB01/028', // Koryuu Kagemitsu
    main: {
      'D-TB04/010': 4, // Koryuu Kagemitsu Kiwame
      'D-TB04/012': 4, // Tsurumaru Kuninaga Kiwame
      'D-TB04/013': 4, // Himetsuru Ichimonji
      'D-TB01/001': 4, // Mikazuki Munechika
      'D-TTD01/008': 4, // Heshikiri Hasebe
      'D-TB04/007': 1, // Kogitsunemaru Kiwame
      'D-TB04/032': 4, // Imanotsurugi Kiwame
      'D-TB04/091': 4, // Forge
      'D-BT08/033': 1, // Gratias Gradale
      'D-TB01/040': 3, // Hakusanyoshimitsu
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-TB04/036': 1, // Shichiseiken
      'D-TB04/058': 4, // Sasanuki
      'D-TTD01/012': 4, // Atsushi Toushirou
      'D-TB04/056': 3, // Nukemaru
      'D-TTD01/015': 4, // Gokotai
    },
  },
];

export default decks;
