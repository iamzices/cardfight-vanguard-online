import type { CardScript } from '#engine/abilities.ts';
import avantgarda from './avantgarda.ts';
import bhero from './bhero.ts';
import daikaiser from './daikaiser.ts';
import daiyusha from './daiyusha.ts';
import librate from './librate.ts';
import malefics from './malefics.ts';
import orfist from './orfist.ts';
import rotovisor from './rotovisor.ts';
import savant from './savant.ts';
import seraph from './seraph.ts';
import singles from './singles.ts';
import staples from './staples.ts';
import starvader from './starvader.ts';
import tokkoumaru from './tokkoumaru.ts';
import veissrugr from './veissrugr.ts';
import welstra from './welstra.ts';

/** Brandt Gate card scripts. */
const scripts: Record<string, CardScript> = {
  ...avantgarda,
  ...bhero,
  ...daikaiser,
  ...daiyusha,
  ...librate,
  ...malefics,
  ...orfist,
  ...rotovisor,
  ...savant,
  ...seraph,
  ...singles,
  ...staples,
  ...starvader,
  ...tokkoumaru,
  ...veissrugr,
  ...welstra,
};

export default scripts;
