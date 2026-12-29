/**
 * The official ban list and G decks for the Standard format, from the deck construction rules on the English site of the
 * game: https://en.cf-vanguard.com/howto/fighters_rules/deckrules/. Read on December 28, 2026, when it had last been
 * updated on December 1, 2026.
 */
import { checkDeck, type DeckList, type DeckProblem, type Restrictions } from '#engine/deck.ts';
import { findCard } from './pool.ts';

export const RESTRICTIONS: Restrictions = {
  limits: {
    'Defensing Roar': 0,
    'Aurora Battle Princess, Derii Violet': 0,
    'Bustling Bleachers': 0,
    'Knight of Excision, Diorruing': 0,
    'Magic of Cycling Wind, Parryris': 0,
    'Hymn Brimming With Mercy': 0,
    'Sleeve Tugging Belle': 0,
    'Strange Food Preparation': 0,
    'Flowering Sweet Shop': 0,
    'Stealth Dragon, Fuurai': 1,
    Vairlord: 1,
    Trickmoon: 1,
    'Lightning Heat Monster, Moeflash': 1,
    'Magic of Colored Flame, Rerelihm': 1,
    'Stealth Fiend, Izasaou': 2,
    'Vyrgilla, "Rewrite Form: Alfknights"': 2,
    'Summon Crow Mage, Corvoll': 2,
  },
  pairs: [
    ['Demon Stealth Dragon, Shiranui "Oboro"', 'Dragon Deity King of Resurgence, Dragveda'],
    ['Dragon Deity King of Resurgence, Dragveda', 'Sealed Blaze of Arbitration, Bavsargra Aksayya'],
    ['Rewrite the Star, Vyrgilla', 'Dragritter, Nirmihn'],
    ['Sugary and Scary Land, Heartluru', 'Spiritual King of Ignition, Valnout'],
    ['Aiding Monster, Tectien', 'Aux Machine Monster, Savoied'],
    ['Dragheart, Luard', 'Cerrgaon'],
    ['Cerrgaon', 'Fated One of Miracles, Rezael'],
    ['Harvest Elf', 'Rotting Usurp Dragon'],
  ],
  // G decks.
  needs: [
    {
      cards: [
        'Chronodragon Nextage',
        'Interdimensional Dragon, Faterider Dragon',
        'Interdimensional Dragon, Chronoscommand Dragon',
        'Interdimensional Dragon, Mystery-flare Dragon',
      ],
      ride: ['Chronojet Dragon', 'Smokegear Dragon', 'Masergear Dragon', 'Chrono Dran'],
    },
    {
      cards: [
        'Genesis Dragon, Excelics Messiah',
        'Genesis Dragon, Amnesty Messiah',
        'Genesis Dragon, Trans-else Messiah',
      ],
      ride: ['Alter Ego Messiah', 'Awaking Messiah', 'Asleep Messiah', 'Neon Messiah'],
    },
    {
      cards: [
        'Evil-eye Hades Emperor, Shiranui "Mukuro"',
        'Enma Stealth Dragon, Maguntenbu',
        'Enma Stealth Rogue, Mujinlord',
      ],
      ride: [
        'Demon Stealth Dragon, Shiranui "Oboro"',
        'Stealth Dragon, Genkai',
        'Stealth Dragon, Seizui',
        'Stealth Dragon, Madoi',
      ],
    },
    {
      cards: ['Dragstrider, Luard', 'Dragdriver, Luard', 'Draganger, Ogma'],
      ride: ['Dragheart, Luard', 'Dragwizard, Liafail', 'Dragwizard, Knies', 'Dragprince, Rute'],
    },
    {
      cards: [
        'Dragon Masquerade, Harri',
        'Jester Demonic Dragon, Lunatec Dragon',
        'Parallel Megatrick, Fairfield',
      ],
      ride: [
        'Masked Magician, Harri',
        'Card Dealer, Jacqueline',
        'Moonlight Melody Tamer, Betty',
        'Happiness Collector',
      ],
    },
    {
      cards: [
        'Mist Phantasm Pirate King, Nightrose',
        'Ghostie Great King, Obadiah',
        'Pirate King of Redemption, Dragut',
      ],
      ride: [
        'Vampire Princess of Night Fog, Nightrose',
        'Pirate Swordsman, Colombard',
        'Parting Shade',
        'Undying Departed, Grenache',
      ],
    },
  ],
};

/**
 * What is wrong with a deck: by the rules, and by the ban list as well unless that does not count. The builder and the
 * room of two friends both go by it.
 */
export const problemsOf = (deck: DeckList, banList = true): DeckProblem[] =>
  checkDeck(deck, findCard, RESTRICTIONS).filter(({ kind }) => banList || kind !== 'ban');
