import type { CardScript } from '#engine/abilities.ts';
import admiral from './admiral.ts';
import berucrea from './berucrea.ts';
import estacion from './estacion.ts';
import flagburg from './flagburg.ts';
import granfia from './granfia.ts';
import levidras from './levidras.ts';
import lianorn from './lianorn.ts';
import maelstrom from './maelstrom.ts';
import magnolia from './magnolia.ts';
import nightrose from './nightrose.ts';
import singles from './singles.ts';
import staples from './staples.ts';
import zerith from './zerith.ts';
import zorga from './zorga.ts';

/** Stoicheia card scripts. */
const scripts: Record<string, CardScript> = {
  ...admiral,
  ...berucrea,
  ...estacion,
  ...flagburg,
  ...granfia,
  ...levidras,
  ...lianorn,
  ...maelstrom,
  ...magnolia,
  ...nightrose,
  ...singles,
  ...staples,
  ...zerith,
  ...zorga,
};

export default scripts;
