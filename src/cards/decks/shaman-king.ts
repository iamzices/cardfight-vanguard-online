import type { StarterDeck } from './types.ts';

const decks: StarterDeck[] = [
  // 233rd of 338 at BCS 25/26, Houston: https://decklog-en.bushiroad.com/view/4PTJW
  {
    id: 'yoh',
    line: 'yoh',
    name: 'Yoh Asakura',
    nation: 'shaman-king',
    pitch: 'Join forces with the ghost of a samurai, and cut through a whole column in one blow.',
    style: 'Power',
    difficulty: 2,
    strength: 28,
    tips: [
      'Your grade 1 Yoh calls Amidamaru from the deck. Behind the grade 2 Yoh, it draws a card for one Counter-Blast, and for the OverSoul of the grade 3 Yoh, it goes into the soul and draws another.',
      'Ride Spirit of Sword over a grade 3 Yoh: it arrives with 10,000 more power and a critical. After an OverSoul, it battles a whole column, and your front row gains 10,000 power.',
      'Ten of your triggers are named Amidamaru as well, so call one of them to pay for the OverSoul. Legendary Samurai can then stay in the front row, where it attacks with a critical that turn.',
      'Attack with Ryu before Yoh, and put Anna behind Yoh. If Yoh’s attack hits, Ryu stands up again for two Soul-Blasts, and if it does not, Anna stands Yoh up again for one Counter-Blast.',
    ],
    cover: 'D-TTD03/001',
    ride: ['D-TTD03/004', 'D-TTD03/003', 'D-TTD03/002', 'D-TTD03/001', 'DZ-TD01/005'],
    main: {
      'D-TB03/001': 4, // Spirit of Sword, Yoh Asakura
      'D-TB03/004': 4, // Goddess of Victory, Anna Kyoyama
      'D-TB03/024': 4, // Enter the Ultra-Pompadour, "Wooden Sword" Ryu
      'D-TB03/012': 3, // I'll Sacrifice These Legs for Her Sake, Faust VIII
      'D-TB03/038': 3, // Becoming the World's Top Comedian, Joco
      'D-TB03/055': 3, // Jaguar, Mic
      'D-TTD03/008': 3, // Legendary Samurai, Amidamaru
      'D-TTD03/010': 3, // Stubborn Bandit, Tokageroh
      'D-TB03/081': 2, // Team Funbari Hot Springs
      'D-SS12/045': 1, // Bracing Angel Ladder
      'D-TB03/048': 3, // Deploying Defense! Yoh Asakura
      'DZ-SS01/004': 1, // Elementaria Sanctitude
      'D-TTD03/016': 1, // Over Soul Strike!
      'D-TB03/072': 4, // Sealed Ultra Senji Ryakketsu
      'D-TTD03/011': 4, // Unyielding Battle, Amidamaru
      'D-TTD03/013': 2, // Acting like Yoh? Amidamaru
      'D-TB03/073': 1, // Results of Hellacious Training
      'D-TB03/132': 4, // Complete Body-and-Soul Devotion, Amidamaru
    },
  },
];

export default decks;
