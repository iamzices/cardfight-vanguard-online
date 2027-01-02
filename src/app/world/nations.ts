import type { Nation } from '#engine/types.ts';

/** What a player reads about each nation. Its colours are in `styles/tokens.css`. */
interface NationInfo {
  title: string;
  /** From another title that is a guest in Vanguard, and not from planet Cray. */
  crossover?: true;
}

export const NATION_INFO: Record<Nation, NationInfo> = {
  'dragon-empire': {
    title: 'Dragon Empire',
  },
  'dark-states': {
    title: 'Dark States',
  },
  'brandt-gate': {
    title: 'Brandt Gate',
  },
  'keter-sanctuary': {
    title: 'Keter Sanctuary',
  },
  stoicheia: {
    title: 'Stoicheia',
  },
  'lyrical-monasterio': {
    title: 'Lyrical Monasterio',
  },
  'touken-ranbu': {
    title: 'Touken Ranbu',
    crossover: true,
  },
  'record-of-ragnarok': {
    title: 'Record of Ragnarok',
    crossover: true,
  },
  'shaman-king': {
    title: 'SHAMAN KING',
    crossover: true,
  },
  'bang-dream': {
    title: 'BanG Dream!',
    crossover: true,
  },
  corocoro: {
    title: 'CoroCoro',
    crossover: true,
  },
  buddyfight: {
    title: 'Buddyfight',
    crossover: true,
  },
  'persona-series': {
    title: 'Persona Series',
    crossover: true,
  },
};

export const isCrossover = (nation: Nation): boolean => NATION_INFO[nation].crossover === true;
