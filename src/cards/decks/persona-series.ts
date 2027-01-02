import type { StarterDeck } from './types.ts';

const decks: StarterDeck[] = [
  // 10th team in block C at Chihou Cup Deluxe 2026 Season 2, Takasaki: https://decklog.bushiroad.com/view/A2WQ4
  {
    id: 'p3',
    line: 'p3',
    name: 'P3 Protagonist',
    nation: 'persona-series',
    pitch: 'Give each friend a spirit that lends it power, and choose a skill for every attack.',
    style: 'Combo',
    difficulty: 3,
    strength: 70,
    tips: [
      'Keep Energy for the battle phase. Whenever a unit with a persona attacks, it can use one of its skills, and most of them cost one or two Energy. Mitsuru Kirijo’s Spirit Drain gives you three instead.',
      'Place Elizabeth behind P3 Protagonist, and use the vanguard’s ability for one Counter-Blast: Elizabeth then attacks from there with 18,001 power. After a persona ride, it has 38,000 for two Energy.',
      'Once both vanguards are at grade 3, SEES awakens the persona of one rear-guard each turn. For that, it binds a card with the same name from the soul or the drop zone, so discard second copies early.',
      'Each Pharos and Chihiro Fushimi that you call puts a marker into the order zone. With three of a kind, Pharos gives your vanguard a second persona, and Chihiro Triple Drive for a card from hand.',
    ],
    cover: 'DZ-TBP02/004',
    ride: ['DZ-TBP02/089', 'DZ-TBP02/087', 'DZ-TBP02/085', 'DZ-TBP02/004', 'DZ-TD01/005'],
    main: {
      'DZ-TBP02/004': 3, // P3 Protagonist: One Who Confronts "Death"
      'DZ-TBP02/006': 4, // Yukari Takeba: Searching for the Truth of Her Father's Death
      'DZ-TBP02/008': 4, // Aigis: Mechanical Maiden
      'DZ-TBP02/030': 4, // Mitsuru Kirijo: Peerless Student Council President
      'DZ-TBP02/002': 1, // P2:IS Protagonist: What Cannot Be Let Go
      'DZ-TBP02/010': 4, // Pharos: Mysterious Boy
      'DZ-TBP02/024': 4, // Elizabeth: One Who Seeks
      'DZ-TBP02/063': 4, // Chihiro Fushimi: Student Council Treasurer
      'DZ-TBP02/064': 1, // Ryoji Mochizuki: Mysterious Transfer Student
      'DZ-SS07/019': 1, // Shroud in Darkness
      'DZ-TBP02/060': 4, // Fuuka Yamagishi: Specialized Support
      'DZ-TBP02/025': 1, // Orpheus!
      'DZ-TBP02/065': 4, // Palladion, activate!
      'D-BT11/EX12': 1, // Pastel*Palettes, Hina Hikawa
      'D-BT11/EX15': 1, // Pastel*Palettes, Eve Wakamiya
      'D-BT11/EX28': 1, // Morfonica, Nanami Hiromachi
      'DZ-TBP02/035': 4, // Help me, Io!
      'DZ-BT12/EX49': 2, // 10th anniv Mugendai Mewtype, Miyako Fuji
      'DZ-TBP02/038': 2, // Juno
    },
  },
  // 30th at WGP 2026 Season 4, Thailand: https://decklog-en.bushiroad.com/ja/view/1MZQD
  {
    id: 'p3p',
    line: 'p3p',
    name: 'P3P Protagonist',
    nation: 'persona-series',
    pitch: 'Keep your opponent’s attackers from standing up, and send out four of your own.',
    style: 'Control',
    difficulty: 3,
    strength: 70,
    tips: [
      'For one Counter-Blast, P3P Protagonist lets a member of SEES behind it attack. Choose Aigis: for one Soul-Blast, it battles the whole front row of an opponent at grade 3 from there.',
      'Bebe, Mitsuru Kirijo, and Akihiko Sanada can each keep a rear-guard from standing up in your opponent’s next turn, for one or two Energy. Choose the strongest units that have just attacked you.',
      'At the end of your turn, put Mitsuru and Akihiko into the soul if they attacked, and draw a card or gain two Energy. SEES can bind them from there to awaken the persona of the next copy.',
      'P1 Protagonist finds the card for your first persona ride, once per match. On the turn of a persona ride, every marker in the order zone gives P3P Protagonist 1,000 power.',
    ],
    cover: 'DZ-TBP02/005',
    ride: ['DZ-TBP02/090', 'DZ-TBP02/088', 'DZ-TBP02/086', 'DZ-TBP02/005', 'DZ-TD01/005'],
    main: {
      'DZ-TBP02/005': 3, // P3P Protagonist: One Who Resists "Death"
      'DZ-TBP02/006': 4, // Yukari Takeba: Searching for the Truth of Her Father's Death
      'DZ-TBP02/030': 4, // Mitsuru Kirijo: Peerless Student Council President
      'DZ-TBP02/008': 3, // Aigis: Mechanical Maiden
      'DZ-TBP02/029': 2, // Akihiko Sanada: Undefeated Boxer
      'DZ-TBP02/001': 1, // P1 Protagonist: Another Self
      'DZ-TBP02/010': 4, // Pharos: Mysterious Boy
      'DZ-TBP02/024': 4, // Elizabeth: One Who Seeks
      'DZ-TBP02/099': 4, // Bebe: Foreign Exchange Student
      'DZ-SS07/019': 1, // Shroud in Darkness
      'DZ-TBP02/060': 4, // Fuuka Yamagishi: Specialized Support
      'DZ-TBP02/025': 1, // Orpheus!
      'DZ-TBP02/065': 4, // Palladion, activate!
      'DZ-TBP02/104': 2, // Let's go, Polydeuces!
      'DZ-TBP02/105': 1, // Castor!
      'DZ-TBP02/035': 4, // Help me, Io!
      'DZ-TBP02/038': 2, // Juno
      'DZ-TBP02/107': 2, // Come to me, Lucia!
    },
  },
  // 7th team in block C at Chihou Cup Deluxe 2026 Season 2, Takasaki: https://decklog.bushiroad.com/view/255WS0
  {
    id: 'p4',
    line: 'p4',
    name: 'P4 Protagonist',
    nation: 'persona-series',
    pitch: 'Build bonds with your friends, until the spirits beside them take on a stronger form.',
    style: 'Power',
    difficulty: 2,
    strength: 70,
    tips: [
      'Each member of the Investigation Team that you call adds a marker of its Arcana to the order zone. With three of a kind, its persona transfigures against a grade 3 vanguard, for 10,000 more power.',
      'Marie adds a marker for one of your rear-guards with a persona: choose the one that is closest to three. P4 Protagonist adds its own when you ride, and has three after the first persona ride.',
      'Yukiko Amagi lets another member retire at the end of your turn to draw a card. Call it again on the next turn with Yukiko’s skill Recarm for two Energy, because every call adds a marker.',
      'For one Counter-Blast, P4 Protagonist calls two units from the top seven cards of your deck, and the member of the team behind it can attack. After a persona ride, that one has 10,000 more power.',
    ],
    cover: 'DZ-TBP02/011',
    ride: ['DZ-TBP02/110', 'DZ-TBP02/109', 'DZ-TBP02/108', 'DZ-TBP02/011', 'DZ-TD01/005'],
    main: {
      'DZ-TBP02/011': 3, // P4 Protagonist: One Who Pursues the Truth
      'DZ-TBP02/013': 4, // Chie Satonaka: Kung-Fu Maniac
      'DZ-TBP02/014': 4, // Yukiko Amagi: The Amagi Inn's Next Proprietress
      'DZ-TBP02/039': 2, // Kanji Tatsumi: The Man's Way
      'DZ-TBP02/041': 2, // Naoto Shirogane: Detective Prince
      'DZ-TBP02/015': 4, // Nanako Dojima: Little Sis
      'DZ-TBP02/016': 4, // Marie: Velvet Room Apprentice
      'DZ-TBP02/058': 4, // Igor: Master of the Velvet Room
      'DZ-TBP02/024': 2, // Elizabeth: One Who Seeks
      'DZ-SS07/019': 1, // Shroud in Darkness
      'DZ-TBP02/067': 4, // Rise Kujikawa: High School Idol
      'DZ-TBP02/027': 1, // Izanagi!
      'DZ-TBP02/072': 4, // Do it, Tomoe!
      'DZ-TBP02/118': 4, // Let's go, Take-Mikazuchi!
      'DZ-TBP02/045': 3, // Let's go, Sukuna-Hikona!
      'DZ-TBP02/047': 2, // Kouzeon
      'DZ-TBP02/120': 2, // Let's do this, Himiko!
    },
  },
  // 2nd team at Chihou Cup Deluxe 2026 Season 2, Okinawa: https://cf-vanguard.com/deckrecipe/events/areacup2026_s2_okinawa_2nd
  {
    id: 'p5',
    line: 'p5',
    name: 'P5 Protagonist',
    nation: 'persona-series',
    pitch: 'Trade one masked thief for another, and strike from behind your vanguard as well.',
    style: 'Tricky',
    difficulty: 2,
    strength: 61,
    tips: [
      'Place a unit with a persona behind P5 Protagonist. For one Counter-Blast, it can attack from there, and after a persona ride, it has 10,000 more power and makes a drive check against a vanguard.',
      'Let Goro Akechi attack every turn: at the end of it, Goro is retired, and you draw a card and gain one Energy. Tae Takemi calls Goro back from the drop zone for one Soul-Blast.',
      'When you call Hifumi Togo, a grade 2 unit goes into the soul for a different one from your deck. Give up Haru Okumura or Morgana, which have already given you Energy or a card when you called them.',
      'Every member of the Phantom Thieves that you call adds a marker. With three of a kind, its persona transforms against a grade 3 vanguard: Goro then has one more critical for three Energy.',
    ],
    cover: 'DZ-TBP02/017',
    ride: ['DZ-TBP02/123', 'DZ-TBP02/122', 'DZ-TBP02/121', 'DZ-TBP02/017', 'DZ-TD01/005'],
    main: {
      'DZ-TBP02/017': 3, // P5 Protagonist (Joker): Take Your Heart
      'DZ-TBP02/020': 4, // Goro Akechi (Crow): The Next Detective Prince
      'DZ-TBP02/048': 4, // Morgana (Mona): The Phantom Thieves' Mentor
      'DZ-TBP02/051': 4, // Haru Okumura (Noir): The Phantom Thieves' Heiress
      'DZ-TBP02/052': 2, // Kasumi Yoshizawa (Violet): Trifling Luxury
      'DZ-TBP02/021': 4, // Tae Takemi: The Phantom Thieves' Back-Alley Doctor
      'DZ-TBP02/022': 4, // Hifumi Togo: Strategic Shogi Pro
      'DZ-TBP02/024': 4, // Elizabeth: One Who Seeks
      'DZ-SS07/019': 1, // Shroud in Darkness
      'DZ-TBP02/074': 4, // Futaba Sakura (Oracle): The Phantom Thieves' Genius Hacker
      'DZ-TBP02/028': 1, // Arsène!
      'DZ-TBP02/080': 4, // Get ready to ride, Johanna!
      'DZ-TBP02/128': 1, // Take that treasure, Kidd!
      'DZ-TBP02/130': 1, // Come now, Cendrillon!
      'DZ-TBP02/129': 1, // Bewitch them, Milady!
      'DZ-TBP02/054': 4, // Show them your might, Zorro!
      'DZ-TBP02/057': 2, // Al Azif
      'DZ-TBP02/132': 2, // Piece of cake!
    },
  },
];

export default decks;
