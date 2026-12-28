import type { Nation } from '#engine/types.ts';

/** What a player reads about each nation. Its colours are in `styles/tokens.css`. */
interface NationInfo {
  title: string;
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
};
