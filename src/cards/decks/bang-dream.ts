import type { StarterDeck } from './types.ts';

const decks: StarterDeck[] = [
  // 50th of 196 at BCS 26/27, Ho Chi Minh City: https://decklog-en.bushiroad.com/view/6E8WM
  {
    id: 'poppinparty',
    line: 'poppinparty',
    name: "Poppin'Party",
    nation: 'bang-dream',
    pitch: 'Bring the whole band on stage, and hit twice as hard while all of you play together.',
    style: 'Combo',
    difficulty: 2,
    strength: 40,
    tips: [
      'Call Tae Hanazono, Rimi Ushigome, Saya Yamabuki, and Arisa Ichigaya. With all four, Kasumi has 5,000 more power and one more critical on your turns, and after a persona ride one more drive check.',
      'Keep the circle behind Kasumi free, because Music lies there until the end of the turn. If you have not played an order, Kasumi plays Music from your deck or the drop zone for one Counter-Blast.',
      'Ultimate☆Song calls a member that is missing, or two after a persona ride. Once all four are there, play Live Beyond!!: Kasumi has Triple Drive this turn for a card from hand that goes into the soul.',
      'With Live Beyond!!, attack with Tae first. Against a grade 3 vanguard, Kasumi’s attack stands Tae up again, and for one Soul-Blast each, the triggers that Kasumi reveals make Tae stronger.',
    ],
    cover: 'DZ-TBP01/001',
    ride: ['DZ-TBP01/069', 'DZ-TBP01/068', 'DZ-TBP01/067', 'DZ-TBP01/001', 'DZ-TD01/005'],
    main: {
      'DZ-TBP01/001': 3, // Kasumi Toyama [Our CiRCLE]
      'DZ-TBP01/002': 4, // Tae Hanazono [Better Sound]
      'DZ-TBP01/003': 4, // Rimi Ushigome [Toy Friends]
      'D-PR/412': 2, // Light Elemental, Popowa
      'DZ-TBP01/004': 4, // Saya Yamabuki [Poster Girl]
      'DZ-TBP01/005': 4, // Arisa Ichigaya [Unstoppable Force!]
      'DZ-TBP01/045': 4, // Drive Your Heart
      'DZ-TBP01/043': 2, // Live Beyond!!
      'DZ-TBP01/044': 2, // Ultimate☆Song
      'DZ-SS09/020': 1, // Union the Sky
      'DZ-BT01/EX10': 3, // Irreplaceable Memories
      'DZ-SS01/004': 1, // Elementaria Sanctitude
      'DZ-SS05/CR26': 1, // "Fiery Dodgeball Girl, Dodge Danko" Danko Ichigeki
      'DZ-BT01/EX22': 4, // Overflowing Thoughts and Song
      'DZ-BT01/EX25': 3, // Thoughts Spun Out
      'DZ-BT01/EX24': 4, // A Dream-like Moment
      'DZ-BT01/EX28': 4, // A Little Happiness
    },
  },
  // 2nd team at Chihou Cup Deluxe 2026 Season 1, Kanazawa: https://cf-vanguard.com/deckrecipe/events/areacup2026_s1_kanazawa_2nd
  {
    id: 'afterglow',
    line: 'afterglow',
    name: 'Afterglow',
    nation: 'bang-dream',
    pitch: 'Let the whole band boost your singer, then send every member out to attack once more.',
    style: 'Many attacks',
    difficulty: 2,
    strength: 63,
    tips: [
      'Once per turn, Ran calls one Afterglow card from the drop zone for every Energy you pay. Give up Tomoe Udagawa freely: from your hand, it gives an attacked Afterglow unit 10,000 power.',
      'Moca Aoba belongs front left, Himari Uehara front right, and Tomoe Udagawa and Tsugumi Hazawa behind them. ONE OF US needs all four of them, and a grade 3 vanguard on your opponent’s side.',
      'With ONE OF US, attack with your rear-guards first. When Ran attacks, all four stand up to boost it, and after the battle they stand up once more. If you persona rode this turn, so does Ran.',
      'Until your opponent reaches grade 3, play Sansan, which calls a member from your deck. When your grade 3 Ran attacks, one column of your choice stands up again and can attack a second time.',
    ],
    cover: 'DZ-TBP01/006',
    ride: ['DZ-TBP01/072', 'DZ-TBP01/071', 'DZ-TBP01/070', 'DZ-TBP01/006', 'DZ-TD01/005'],
    main: {
      'DZ-TBP01/006': 3, // Ran Mitake [A Vow at the End]
      'DZ-TBP01/007': 4, // Moca Aoba [Bread from a Hero]
      'DZ-TBP01/008': 4, // Himari Uehara [Shout]
      'DZ-BT01/EX15': 1, // Scene that lies Beyond Advancing without Escaping, Anon Chihaya
      'DZ-TBP01/009': 4, // Tomoe Udagawa [Clear and Vivid Orange]
      'DZ-TBP01/010': 4, // Tsugumi Hazawa [In My Own Words]
      'DZ-TBP01/042': 4, // Michelle Sticker
      'DZ-TBP01/046': 2, // ONE OF US
      'DZ-TBP01/047': 2, // Sansan
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-TBP01/048': 1, // Part of the Life
      'DZ-BT01/EX10': 3, // Irreplaceable Memories
      'D-SS08/023': 1, // Elementaria Sanctitude
      'DZ-TBP01/041': 1, // Our Band Life continues to resonate!
      'DZ-BT01/EX22': 4, // Overflowing Thoughts and Song
      'D-BT11/EX24': 4, // Hello, Happy World! Kanon Matsubara
      'DZ-BT01/EX24': 3, // A Dream-like Moment
      'DZ-BT12/EX24': 4, // 10th anniv Hello, Happy World! Kanon Matsubara
    },
  },
  // 1st at the Girls Band Party League of Vanguard Festival 2026: https://cf-vanguard.com/deckrecipe/events/vgfes2026_bdt_1st
  {
    id: 'roselia',
    line: 'roselia',
    name: 'Roselia',
    nation: 'bang-dream',
    pitch: 'Play a song every turn, and let your singer stand up for a second attack.',
    style: 'Aggressive',
    difficulty: 1,
    strength: 72,
    tips: [
      'Play Music every turn, from hand or for one Counter-Blast from your deck. Yukina then stands up again after its attack for a Roselia card from hand, and keeps Twin Drive if you persona rode.',
      'Save Sprechchor until Sayo Hikawa, Lisa Imai, Ako Udagawa, and Rinko Shirokane are all on the field. Attack with your rear-guards first: Yukina gains 5,000 power for every attack on the same unit.',
      'Sayo Hikawa may well go to the drop zone. When you play Music with a grade 3 vanguard, it returns to the front row for two Soul-Blasts, and then intercepts with 10,000 on your opponent’s turn.',
      'Ako Udagawa belongs back right, and Rinko Shirokane back left. For three Energy, Ako turns a damage face up every turn, and Rinko draws a card for one Counter-Blast when you play Music.',
    ],
    cover: 'DZ-TBP01/016',
    ride: ['DZ-TBP01/078', 'DZ-TBP01/077', 'DZ-TBP01/076', 'DZ-TBP01/016', 'DZ-TD01/005'],
    main: {
      'DZ-TBP01/016': 3, // Yukina Minato [Unshakable Trust]
      'DZ-TBP01/017': 4, // Sayo Hikawa [One Note at a Time]
      'DZ-TBP01/018': 4, // Lisa Imai [This Is Destiny!]
      'DZ-TBP01/019': 4, // Ako Udagawa [To the Peak Beyond Heights]
      'DZ-TBP01/020': 4, // Rinko Shirokane [Conveying Tones]
      'DZ-BT09/EX21': 1, // Timoris the Intelligent
      'DZ-TBP01/042': 4, // Michelle Sticker
      'DZ-TBP01/052': 2, // Sprechchor
      'DZ-TBP01/054': 2, // Violet Flame
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-TBP01/053': 1, // FLASHLIGHT
      'DZ-BT01/EX10': 3, // Irreplaceable Memories
      'D-SS08/023': 1, // Elementaria Sanctitude
      'DZ-TBP01/041': 1, // Our Band Life continues to resonate!
      'DZ-BT01/EX22': 4, // Overflowing Thoughts and Song
      'DZ-BT01/EX25': 4, // Thoughts Spun Out
      'DZ-BT01/EX24': 3, // A Dream-like Moment
      'DZ-BT12/EX17': 2, // 10th anniv Roselia, Sayo Hikawa
      'DZ-BT12/EX20': 2, // 10th anniv Roselia, Rinko Shirokane
    },
  },
  // 4th at the Girls Band Party League of Vanguard Festival 2026: https://cf-vanguard.com/deckrecipe/events/vgfes2026_bdt_4th
  {
    id: 'morfonica',
    line: 'morfonica',
    name: 'Morfonica',
    nation: 'bang-dream',
    pitch: 'Guard with the units in your back row, and call them back for your next attack.',
    style: 'Balanced',
    difficulty: 2,
    strength: 43,
    tips: [
      'Fill your back row, and intercept with it on your opponent’s turn. With Mashiro, Morfonica units can do that from there, each with 5,000 more shield, and your Music calls them back afterwards.',
      'For one Counter-Blast, Mashiro plays the Music "beauty for" from your deck or the drop zone. It calls two members back that are not on the field, and each of them uses its ability again.',
      'Call Toko Kirigaya to give Mashiro 18,000 original power until the end of your opponent’s next turn. Tsukushi Futaba gives it Triple Drive for a Morfonica card from hand that goes into the soul.',
      'Attack with your rear-guards first. After Mashiro’s attack, the one that you chose for Nanami Hiromachi stands up again, and for three Energy the unit in front of it or behind it does as well.',
    ],
    cover: 'DZ-TBP01/026',
    ride: ['DZ-TBP01/084', 'DZ-TBP01/083', 'DZ-TBP01/082', 'DZ-TBP01/026', 'DZ-TD01/005'],
    main: {
      'DZ-TBP01/026': 3, // Mashiro Kurata [Fallin' → Wonder]
      'DZ-TBP01/027': 4, // Toko Kirigaya [Drawing the Future Closer]
      'DZ-TBP01/030': 2, // Rui Yashio [This World is Full of Colors]
      'DZ-BT01/EX09': 2, // Genius Brimming with Elegance, Rui Yashio
      'DZ-TBP01/028': 4, // Nanami Hiromachi [Call of the Secret!]
      'DZ-TBP01/029': 4, // Tsukushi Futaba [In a Shining School]
      'DZ-BT01/EX08': 2, // Hardworking Leader, Tsukushi Futaba
      'DZ-TBP01/042': 4, // Michelle Sticker
      'DZ-TBP01/058': 3, // beauty for
      'DZ-BT06/020': 1, // Fire Regalis
      'DZ-TBP01/059': 1, // The Circle Of Butterflies
      'DZ-BT01/EX10': 3, // Irreplaceable Memories
      'D-SS08/023': 1, // Elementaria Sanctitude
      'DZ-TBP01/041': 1, // Our Band Life continues to resonate!
      'D-BT11/EX26': 4, // Morfonica, Mashiro Kurata
      'D-BT11/EX27': 1, // Morfonica, Toko Kirigaya
      'D-BT11/EX28': 1, // Morfonica, Nanami Hiromachi
      'D-BT11/EX29': 1, // Morfonica, Tsukushi Futaba
      'D-BT11/EX30': 1, // Morfonica, Rui Yashio
      'DZ-BT01/EX24': 3, // A Dream-like Moment
      'DZ-BT12/EX26': 4, // 10th anniv Morfonica, Mashiro Kurata
    },
  },
  // 231st of 232 at BCS 26/27, Kissimmee: https://decklog-en.bushiroad.com/view/2NE0D
  {
    id: 'raiseasuilen',
    line: 'raiseasuilen',
    name: 'RAISE A SUILEN',
    nation: 'bang-dream',
    pitch: 'Mix three songs in a single turn, and let your band stand up again for an encore.',
    style: 'Combo',
    difficulty: 3,
    strength: 47,
    tips: [
      'With LAYER, you can play three Music cards with different names in a turn. Bind them when they leave: for one Counter-Blast, LAYER’s attack stands up one rear-guard for every two in the bind zone.',
      'CHU² belongs back left. For two Energy, it rests to call a unit or to find Music, from your deck or the drop zone. Use it again in the same turn when PAREO or CORUSCATE -DNA- stands it up.',
      'Discard PAREO when you ride. Once you have a grade 3 vanguard, it returns from the drop zone when you play Music, once per turn, and it stands up CHU² if you have it on the field.',
      'Play CORUSCATE -DNA- last, because your front row only has the power from it while it lies behind LAYER. The drive check from !NVADE SHOW! stays until the end of the turn.',
    ],
    cover: 'DZ-TBP01/031',
    ride: ['DZ-TBP01/087', 'DZ-TBP01/086', 'DZ-TBP01/085', 'DZ-TBP01/031', 'DZ-TD01/005'],
    main: {
      'DZ-TBP01/031': 3, // LAYER [You've Always Been]
      'DZ-TBP01/032': 4, // LOCK [All-in]
      'DZ-TBP01/034': 4, // PAREO [A Morning That Changed It All]
      'DZ-TBP01/033': 4, // MASKING [If You're Gonna Take The Step]
      'DZ-TBP01/035': 4, // CHU² [I Won't Leave You]
      'DZ-TBP01/061': 4, // CORUSCATE -DNA-
      'DZ-TBP01/062': 3, // !NVADE SHOW!
      'DZ-TBP01/063': 3, // 'FIGHT' ADDICT
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT01/EX10': 3, // Irreplaceable Memories
      'D-SS08/023': 1, // Elementaria Sanctitude
      'DZ-TBP01/041': 1, // Our Band Life continues to resonate!
      'D-BT11/EX31': 4, // RAISE A SUILEN, LAYER
      'D-BT11/EX32': 4, // RAISE A SUILEN, LOCK
      'DZ-BT01/EX24': 3, // A Dream-like Moment
      'DZ-BT12/EX31': 4, // 10th anniv RAISE A SUILEN, LAYER
    },
  },
  // 1st team at Summer Fest 2025, Sevilla: https://decklog-en.bushiroad.com/view/5346Q
  {
    id: 'mygo',
    line: 'mygo',
    name: 'MyGO!!!!!',
    nation: 'bang-dream',
    pitch: 'Let band members rest behind the scenes, and bring two of them back every turn.',
    style: 'Tactical',
    difficulty: 3,
    strength: 40,
    tips: [
      'Your first ride binds Innocent Cry, whose abilities your grade 3 Tomori then has. For one Soul-Blast, it calls a unit from the bind zone every turn, or two different ones against a grade 3 vanguard.',
      'Anon Chihaya belongs front right: after its attack, it goes to the bind zone and draws a card. Taki Shiina goes there when Tomori is attacked, for 10,000 power. Tomori calls both back next turn.',
      'Play Hitoshizuku early: for three Energy, it binds another member from your deck every turn. With Anon, Rana, Soyo, and Taki in the bind zone, Tomori has 5,000 more power against a grade 3 vanguard.',
      'Rana belongs front left. Play Mayoiuta once all four members are on the field: they stand up after Tomori’s attack for a card from hand. Against a grade 3 vanguard, Rana then makes a drive check.',
    ],
    cover: 'DZ-BT09/EX01',
    ride: ['DZ-BT09/EX04', 'DZ-BT09/EX03', 'DZ-BT09/EX02', 'DZ-BT09/EX01', 'DZ-TD01/005'],
    main: {
      'DZ-BT09/EX01': 3, // Crying Heart, Tomori Takamatsu
      'DZ-BT01/EX11': 1, // Innocent Cry, Tomori Takamatsu
      'DZ-BT09/EX05': 4, // Spotlight Seeking Moodmaker, Anon Chihaya
      'DZ-BT01/EX16': 3, // Place that was Found, Rana Kaname
      'DZ-BT09/EX06': 2, // Breathing Space, Rana Kaname
      'DZ-BT01/EX15': 2, // Scene that lies Beyond Advancing without Escaping, Anon Chihaya
      'DZ-BT09/EX08': 4, // Dry But Passionate, Taki Shiina
      'DZ-BT01/EX17': 4, // As Her True Self, Soyo Nagasaki
      'DZ-BT01/EX18': 2, // Overprotective Loner, Taki Shiina
      'DZ-BT09/EX44': 1, // Ichijitsusenshu
      'DZ-BT01/EX41': 1, // Mayoiuta
      'DZ-BT09/EX43': 1, // Tanebi
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT09/EX42': 1, // Hitoshizuku
      'DZ-BT01/EX10': 3, // Irreplaceable Memories
      'D-SS08/023': 1, // Elementaria Sanctitude
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'DZ-BT03/EX39': 3, // MyGO!!!!! Soyo Nagasaki
      'DZ-BT03/EX38': 2, // MyGO!!!!! Rana Kaname
      'DZ-BT03/EX40': 2, // MyGO!!!!! Taki Shiina
      'DZ-BT03/EX37': 1, // MyGO!!!!! Anon Chihaya
      'DZ-BT01/EX24': 3, // A Dream-like Moment
      'DZ-BT01/EX28': 4, // A Little Happiness
    },
  },
  // 1st team of 102 at Summer Festival 2026, Jakarta: https://decklog-en.bushiroad.com/view/2ESP1
  {
    id: 'avemujica',
    line: 'avemujica',
    name: 'Ave Mujica',
    nation: 'bang-dream',
    pitch: 'Let each member fall silent after its attack, then wake them all to attack again.',
    style: 'Many attacks',
    difficulty: 2,
    strength: 55,
    tips: [
      'Attack with all your rear-guards before Oblivionis, because each one is locked after its battle. If you played Ave Mujica Music this turn, the attack of Oblivionis unlocks them, and they attack again.',
      'Doloris belongs front right, Mortis front left, Timoris back right, and Amoris back left. Only in these places does each of them gain something from being unlocked in the battle phase.',
      'Let Oblivionis play Musica Caelestis for one Counter-Blast. Its attack then gains a critical if it unlocks two different units, and with four against a grade 3 vanguard a drive check as well.',
      'Doloris puts one of the top five cards of your deck into the drop zone when you call it. Once you have a grade 3 vanguard, Timoris calls a different unit from there every turn for three Energy.',
    ],
    cover: 'DZ-BT09/EX15',
    ride: ['DZ-BT01/EX14', 'DZ-BT01/EX13', 'DZ-BT09/EX16', 'DZ-BT09/EX15', 'DZ-TD01/005'],
    main: {
      'DZ-BT09/EX15': 3, // Oblivionis the Noble
      'DZ-BT09/EX19': 4, // Doloris the Kindhearted
      'DZ-BT09/EX20': 4, // Mortis the Obedient
      'DZ-BT09/EX21': 4, // Timoris the Intelligent
      'DZ-BT09/EX22': 4, // Amoris the Merciful
      'DZ-BT01/EX19': 2, // Formation of a Common Destiny, Sakiko Togawa
      'DZ-BT01/EX08': 1, // Hardworking Leader, Tsukushi Futaba
      'DZ-BT09/EX47': 2, // Musica Caelestis
      'DZ-BT09/EX45': 2, // KiLLKiSS
      'DZ-BT01/EX39': 2, // Haruhikage
      'DZ-BT09/EX46': 1, // Crucifix X
      'DZ-BT03/043': 1, // Protection: Twincast
      'DZ-BT01/EX10': 4, // Irreplaceable Memories
      'D-SS05/002': 1, // Spiritual King of Aquatics, Idosfaro
      'DZ-BT01/EX22': 4, // Overflowing Thoughts and Song
      'DZ-BT01/EX25': 3, // Thoughts Spun Out
      'DZ-BT12/EX52': 1, // Ave Mujica, Mortis
      'DZ-BT01/EX24': 3, // A Dream-like Moment
      'DZ-BT01/EX28': 4, // A Little Happiness
    },
  },
];

export default decks;
