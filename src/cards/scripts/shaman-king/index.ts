import type { CardScript } from '#engine/abilities.ts';
import singles from './singles.ts';

/** Shaman King card scripts. */
const scripts: Record<string, CardScript> = {
  ...singles,
};

export default scripts;
