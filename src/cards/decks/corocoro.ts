import type { StarterDeck } from './types.ts';

const decks: StarterDeck[] = [
  // Bushiroad's recipe, November 2024: https://cf-vanguard.com/deckrecipe/deckrecipe_staff/dz-ss04_deckrecipe_1
  {
    id: 'grandpa',
    line: 'grandpa',
    name: 'Dangerous Grandpa',
    nation: 'corocoro',
    pitch: 'Take a chance every turn: it may bring a second attack, a damage, or nothing at all.',
    style: 'Tricky',
    difficulty: 2,
    strength: 48,
    tips: [
      'Call your units before you use Grandpa’s ability. For one Counter-Blast, it binds a card from your deck and uses its Dangerous Skill, which may strengthen them, and then draws a card.',
      'When you ride to grade 3, ♫Grandpa’s Drawing Song♫ lets you bind a card from hand. Take Failure Grandpa: its Dangerous Skill does nothing, and no name that is bound already comes up again.',
      'Let Kazutoshi Soyama boost Mr. Strongest before your vanguard attacks. It can then go into the soul to stand Mr. Strongest up, which attacks a second time with 5,000 more power.',
      'Do not give up at five damage. If V Grandpa is bound then, the rear-guard you choose gains 15,000 power, and when its attack hits the vanguard, you win the match at once.',
    ],
    cover: 'DZ-SS05/001',
    ride: ['DZ-SS05/032', 'DZ-SS05/030', 'DZ-SS05/028', 'DZ-SS05/001', 'DZ-TD01/005'],
    main: {
      'DZ-SS05/001': 3, // The Strongest Grandpa Ever, Dangerous Grandpa
      'DZ-SS05/023': 3, // Mr. Strongest
      'DZ-SS05/024': 1, // Congrats G3 Grandpa
      'DZ-SS05/003': 4, // Failure Grandpa
      'DZ-SS05/025': 2, // V Grandpa
      'DZ-SS05/026': 2, // Gebe
      'DZ-SS05/029': 2, // UFO Grandpa
      'DZ-SS05/027': 1, // Principal
      'DZ-SS05/004': 4, // Kazutoshi Soyama (Author)
      'DZ-SS05/031': 3, // Grandchild
      'DZ-SS05/022': 4, // Legendary MC Assemble!
      'DZ-SS05/CR28': 1, // "Croket!" Croket
      'DZ-SS05/098': 3, // Nusa~~
      'DZ-SS05/CR30': 1, // "Usotsuki! Gokuoh-kun" Gokuoh
      'DZ-SS05/103': 1, // CoroCoro Comic
      'DZ-SS05/104A': 4, // Serious Match
      'DZ-SS05/033': 2, // Who Are These Guys...?
      'DZ-SS05/034': 2, // Cold Noodles Are Gone
      'DZ-SS05/105A': 3, // Toward the Dream
      'DZ-SS05/037': 4, // Are You Trying To Kill Me~~~~!!!!
    },
  },
  // Bushiroad's recipe, November 2024: https://cf-vanguard.com/deckrecipe/deckrecipe_staff/dz-ss04_deckrecipe_2
  {
    id: 'rewinder',
    line: 'rewinder',
    name: 'Chrono',
    nation: 'corocoro',
    pitch: 'Turn back time after an attack, and let the same unit strike once more.',
    style: 'Many attacks',
    difficulty: 2,
    strength: 44,
    tips: [
      'Play a Retry Eye whenever you have one. From grade 3 on, each can stand up a unit with Retry after its attack, once per turn for two Soul-Blasts: it gains 5,000 power, but has only one drive check.',
      'Fill the soul for Retry Eye. Goro puts a card there when you call it, and Sumahon goes there itself to look for another Retry Eye. When you ride Chrono, Sumahon comes back from the drop zone.',
      'After a persona ride, or from four damage on, Version Up makes your units stronger. Shirai and Akaba gain 10,000 power when they attack a grade 3 unit, and keep it if Retry Eye stands them up.',
      'With Version Up, a card from hand lets your vanguard call "Me in 3 Minutes", Chrono after its attack. It attacks from the middle of the back row with 25,000 power, and then goes into the soul.',
    ],
    cover: 'DZ-SS05/005',
    ride: ['DZ-SS05/046', 'DZ-SS05/042', 'DZ-SS05/041', 'DZ-SS05/005', 'DZ-TD01/005'],
    main: {
      'DZ-SS05/005': 3, // "Fate-Defying" Rewinder, Chrono
      'DZ-SS05/006': 4, // "Strongest" Rewinder, Shirai
      'DZ-SS05/008': 4, // "Calm and Collected Android" Rewinder, Lemon
      'DZ-SS05/040': 3, // "Quick-footed" Rewinder, Akaba
      'DZ-SS05/039': 2, // "Me in 3 Minutes", Chrono
      'DZ-SS05/045': 4, // "Mission Completion Rate 99.998%" Rewinder, Goro
      'DZ-SS05/043': 3, // Smartphone Model Ai, Sumahon
      'DZ-SS05/044': 3, // "Master of Infiltration" Rewinder, Chainu
      'DZ-SS05/052': 4, // Retry Eye
      'DZ-SS05/099': 3, // No Matter How Many Times, Always...
      'DZ-SS05/CR30': 1, // "Usotsuki! Gokuoh-kun" Gokuoh
      'DZ-SS05/103': 1, // CoroCoro Comic
      'DZ-SS05/104B': 4, // Serious Match
      'DZ-SS05/047': 2, // Second Class Rewinder, Chrono
      'DZ-SS05/048': 2, // Former Special Class Rewinder, Shirai
      'DZ-SS05/106B': 3, // Reliable Companions
      'DZ-SS05/051': 4, // Second Class Rewinder, Lemon
    },
  },
  // 4th team at Chihou Cup Deluxe 2025 Season 2, Matsuyama: https://cf-vanguard.com/deckrecipe/events/areacup2025_s2_matsuyama_4th
  {
    id: 'black',
    line: 'black',
    name: 'Black',
    nation: 'corocoro',
    pitch: 'Ride a demon king in the middle of your turn, and send your whole team in twice.',
    style: 'Swarm',
    difficulty: 2,
    strength: 40,
    tips: [
      'Your ride to grade 2 calls Satoshi: put it in the middle of the back row, where card effects cannot retire it. Once both players are at grade 3, it rides Demon King Black for one Counter-Blast.',
      'One Counter-Blast puts your rear-guards into the Deal state. Attack with them first: after its attack, Demon King Black can send a grade 3 Black from the soul to the drop zone to stand them all up.',
      'At the end of the turn, the units that stood up this way are retired. A single Void Black stays, because card effects cannot retire it, and Akane draws a card if you let it gain 5,000 power.',
      'Call JK Black first: for one Counter-Blast it draws a card, and for one Soul-Blast it calls a unit from your hand and draws another. For two Energy, Dekka-kun brings its lower half from the deck.',
    ],
    cover: 'DZ-SS05/011',
    ride: ['DZ-SS05/061', 'DZ-SS05/059', 'DZ-SS05/057', 'DZ-SS05/011', 'DZ-TD01/005'],
    main: {
      'DZ-SS05/009': 2, // Ruler of the Demon Realm, Demon King Black
      'DZ-SS05/011': 2, // Darkness-exposing Demon, Black
      'DZ-SS05/010': 2, // VERSE=XX66666, JK Black
      'DZ-SS05/054': 4, // Oni Leader, Akane
      'DZ-SS05/058': 4, // VERSE=XX00000, Void Black
      'DZ-SS05/069': 3, // Very "Big" Elementary Schooler, Dekka-kun (Upper Body)
      'DZ-SS05/006': 2, // "Strongest" Rewinder, Shirai
      'DZ-SS05/055': 1, // Ultimate Life Form, Nda
      'DZ-SS05/060': 2, // Elementary School YooTuber, Satoshi
      'DZ-SS05/071': 2, // Very "Big" Elementary Schooler, Dekka-kun (Lower Body)
      'DZ-SS05/022': 4, // Legendary MC Assemble!
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-SS05/067': 1, // Camera-chan
      'DZ-SS05/100': 4, // Price of the Contract
      'DZ-SS05/103': 1, // CoroCoro Comic
      'DZ-SS05/062': 4, // #GameCommentary
      'DZ-SS05/063': 4, // #MassiveScandal
      'DZ-SS05/105C': 3, // Toward the Dream
      'DZ-SS05/066': 4, // #UncoveringHumanSecrets
    },
  },
  // 8th of 150 at Summer Festival 2026, Melbourne: https://decklog-en.bushiroad.com/view/4GTHT
  {
    id: 'dekka',
    line: 'dekka',
    name: 'Dekka-kun',
    nation: 'corocoro',
    pitch: 'Build giants out of two halves each, too big for your opponent to single out.',
    style: 'Power',
    difficulty: 2,
    strength: 60,
    tips: [
      'Spend two Energy on the lower half of your vanguard if it is not there. Together, they are Oversized: your vanguard has a third drive check and 5,000 more power, even on your opponent’s turn.',
      'On a turn without a ride, the lower half of your vanguard can ride another Dekka-kun from the deck for one Counter-Blast. That activates a persona ride, which also gives your vanguard a critical.',
      'Attack with Dekka-kun Robo and its lower half first. When your vanguard attacks, one Counter-Blast stands both up again for a second attack, unless an ability has stood up a unit this turn.',
      'Keep a grade 3 Dekka-kun or two in hand on your opponent’s turn. While Galaxy Walker is Oversized, each of them guards with a shield of 20,000.',
    ],
    cover: 'DZ-SS15/Re42',
    ride: ['DZ-SS05/077', 'DZ-SS05/075', 'DZ-SS05/070', 'DZ-SS15/Re42', 'DZ-TD01/005'],
    main: {
      'DZ-SS15/Re42': 3, // Galaxy Walker, Dekka-kun (Upper Body)
      'DZ-SS05/068': 4, // "Big" Hearted! Dekka-kun (Upper Body)
      'DZ-SS05/013': 3, // The "Biggest" MC Ever, Dekka-kun (Upper Body)
      'DZ-SS05/014': 4, // "Big" Launch! Dekka-kun Robo (Upper Body)
      'DZ-SS05/016': 3, // Dekka-kun in a Tent (Upper Body)
      'DZ-SS05/073': 3, // The "Biggest" MC Ever, Dekka-kun (Lower Body)
      'DZ-SS05/072': 2, // "Big" Hearted! Dekka-kun (Lower Body)
      'DZ-SS05/074': 2, // "Big" Launch! Dekka-kun Robo (Lower Body)
      'DZ-SS05/076': 2, // Dekka-kun in a Tent (Lower Body)
      'DZ-SS05/022': 4, // Legendary MC Assemble!
      'DZ-SS05/101': 4, // "Big" Adventure with Everyone
      'DZ-SS05/103': 1, // CoroCoro Comic
      'DZ-SS05/079': 4, // "Big" Basketball Battle!
      'DZ-SS05/078': 2, // Studying on a Very "Big" Desk!
      'DZ-SS05/104D': 2, // Serious Match
      'DZ-SS05/106B': 1, // Reliable Companions
      'DZ-SS05/106C': 1, // Reliable Companions
      'DZ-SS05/106D': 1, // Reliable Companions
      'DZ-SS05/082': 4, // "Big" Hit in Class!
    },
  },
  // 1st at the CoroCoro Cup of Vanguard Festival 2025: https://cf-vanguard.com/deckrecipe/events/vgfes2025_collab02
  {
    id: 'bebebebe',
    line: 'bebebebe',
    name: 'Bebebebe',
    nation: 'corocoro',
    pitch: 'Let babies grow up for a single attack, then take the grown-ups back into your hand.',
    style: 'Combo',
    difficulty: 3,
    strength: 52,
    tips: [
      'Put Cute Younger Brother on a front row circle, and call Energetic Baby or No Regrets about This Birth onto it. After the attack, the grown unit returns to your hand, and the little one stays.',
      'While a grown unit is on the field, your front row has 10,000 more power. So attack with one of them before your vanguard, and leave the other standing until your vanguard has attacked.',
      'When your vanguard attacks, one Counter-Blast stands a little one up, and a unit from hand grows from it. No Regrets about This Birth deals a grade 3 vanguard two damage for another Counter-Blast.',
      'For one Soul-Blast, Advancing into Space! guards with two different Bebebebe cards from the drop zone, trigger units included. Takahashi Anii can rest to call Cute Younger Brother back from there.',
    ],
    cover: 'DZ-SS05/017',
    ride: ['DZ-SS05/091', 'DZ-SS05/086', 'DZ-SS05/085', 'DZ-SS05/017', 'DZ-TD01/005'],
    main: {
      'DZ-SS05/017': 3, // Unprecedented Newborn, Bebebebe (0 Years Old)
      'DZ-SS05/083': 3, // Takahashi Bebebebe, No Regrets about This Birth
      'DZ-SS05/019': 4, // Energetic Baby, Bebebebe
      'DZ-SS05/020': 4, // Morally Zero Taro
      'DZ-SS05/087': 4, // Takahashi Anii
      'DZ-SS05/088': 1, // Takahashi Family
      'DZ-SS05/090': 4, // Cute Younger Brother, Bebebebe
      'DZ-SS05/097': 4, // Advancing into Space!
      'DZ-SS05/022': 2, // Legendary MC Assemble!
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-SS05/102': 3, // It's a Breeze.
      'D-SS08/023': 1, // Elementaria Sanctitude
      'DZ-SS01/002': 1, // Spiritual King of Nightsky, Nyxlaszelia
      'DZ-SS05/092': 2, // Takahashi Bebebebe (Cancer)
      'DZ-SS05/093': 2, // Takahashi Bebebebe (Scorpio)
      'DZ-SS05/105C': 4, // Toward the Dream
      'DZ-SS05/094': 3, // Takahashi Bebebebe (Capricorn)
      'DZ-SS05/096': 4, // Takahashi Bebebebe (Virgo)
    },
  },
];

export default decks;
