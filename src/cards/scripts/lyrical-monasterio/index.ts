import type { CardScript } from '#engine/abilities.ts';
import clarissa from './clarissa.ts';
import kairi from './kairi.ts';
import krysrain from './krysrain.ts';
import lettiamates from './lettiamates.ts';
import mediell from './mediell.ts';
import michu from './michu.ts';
import siana from './siana.ts';
import singles from './singles.ts';
import staples from './staples.ts';
import wilista from './wilista.ts';
import xceedance from './xceedance.ts';

/** Lyrical Monasterio card scripts. */
const scripts: Record<string, CardScript> = {
  ...clarissa,
  ...kairi,
  ...krysrain,
  ...lettiamates,
  ...mediell,
  ...michu,
  ...siana,
  ...singles,
  ...staples,
  ...wilista,
  ...xceedance,
};

export default scripts;
