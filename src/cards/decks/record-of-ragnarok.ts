import type { StarterDeck } from './types.ts';

const decks: StarterDeck[] = [
  // 46th team of 54 at Summer Festival 2026, Mexico City: https://decklog-en.bushiroad.com/view/777XT
  {
    id: 'kojirosasaki',
    line: 'kojirosasaki',
    name: 'Kojiro Sasaki',
    nation: 'record-of-ragnarok',
    pitch: 'Turn a stopped attack into a second one, and grow stronger with your opponent’s losses.',
    style: 'Comeback',
    difficulty: 2,
    strength: 9,
    tips: [
      'Play Second Valkyrie Sister, Hrist as the Arms of Kojiro, and keep another copy in hand. If Kojiro’s attack does not hit, bind it for one Counter-Blast and one Soul-Blast to attack again.',
      'Once per turn, for one Counter-Blast and a rear-guard, your opponent has to bind a card from the drop zone. Kojiro gains 5,000 power, or 10,000 with three bound cards, and a critical with seven.',
      'Attack with Singular Counterstrike before Kojiro, boosted by Devoting Herself, Hrist. Each boost binds one more card of your opponent, and from the third on you may fill your soul as well.',
      'Keep one card in the soul for Kojiro to stand up. With the rest, two Soul-Blasts give your front row rear-guards 5,000 power, and one lets nobody intercept Singular Counterstrike.',
    ],
    cover: 'D-TB02/006',
    ride: ['D-TTD02/004', 'D-TTD02/003', 'D-TB02/046', 'D-TB02/006', 'DZ-TD01/005'],
    main: {
      'D-TB02/006': 3, // History's Strongest Loser, Kojiro Sasaki
      'D-TB02/027': 4, // Singular Counterstrike, Kojiro Sasaki
      'D-TTD02/005': 4, // Seeking the Strongest Opponent, Lü Bu
      'D-TTD02/006': 4, // Prodigious Love, Adam
      'D-TB02/016': 3, // Unrivalled, Kojiro Sasaki
      'D-TB02/019': 4, // Second Valkyrie Sister, Hrist
      'D-TB02/028': 4, // Devoting Herself, Hrist
      'D-TTD02/008': 2, // Devoting Herself, Randgriz
      'D-TTD02/009': 2, // Devoting Herself, Reginleif
      'D-TB02/029': 4, // Youngest Valkyrie Sister, Göll
      'D-SS05/001': 1, // Spiritual King of Ignition, Valnout
      'D-TTD02/012': 3, // The "Strongest" by Nature
      'D-TB02/040': 4, // A Rush Bordering on Overheating
      'D-TB02/042': 4, // Underpinning Style
      'D-TTD02/015': 4, // Adoring Gaze
    },
  },
];

export default decks;
