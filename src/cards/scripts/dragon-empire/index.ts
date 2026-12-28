import type { CardScript } from '#engine/abilities.ts';
import bavsargra from './bavsargra.ts';
import brawler from './brawler.ts';
import eugene from './eugene.ts';
import gandeeva from './gandeeva.ts';
import kai from './kai.ts';
import lisciafael from './lisciafael.ts';
import nirvana from './nirvana.ts';
import overlord from './overlord.ts';
import shiranui from './shiranui.ts';
import shojodoji from './shojodoji.ts';
import singles from './singles.ts';
import staples from './staples.ts';
import varga from './varga.ts';

/** Dragon Empire card scripts. */
const scripts: Record<string, CardScript> = {
  ...bavsargra,
  ...brawler,
  ...eugene,
  ...gandeeva,
  ...kai,
  ...lisciafael,
  ...nirvana,
  ...overlord,
  ...shiranui,
  ...shojodoji,
  ...singles,
  ...staples,
  ...varga,
};

export default scripts;
