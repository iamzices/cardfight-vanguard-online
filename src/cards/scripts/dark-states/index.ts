import type { CardScript } from '#engine/abilities.ts';
import artisaria from './artisaria.ts';
import astroea from './astroea.ts';
import baromagnes from './baromagnes.ts';
import blangdmire from './blangdmire.ts';
import bruce from './bruce.ts';
import chronojet from './chronojet.ts';
import drajeweled from './drajeweled.ts';
import greedon from './greedon.ts';
import harri from './harri.ts';
import odium from './odium.ts';
import ominagruzio from './ominagruzio.ts';
import prisoners from './prisoners.ts';
import singles from './singles.ts';
import staples from './staples.ts';

/** Dark States card scripts. */
const scripts: Record<string, CardScript> = {
  ...artisaria,
  ...astroea,
  ...baromagnes,
  ...blangdmire,
  ...bruce,
  ...chronojet,
  ...drajeweled,
  ...greedon,
  ...harri,
  ...odium,
  ...ominagruzio,
  ...prisoners,
  ...singles,
  ...staples,
};

export default scripts;
