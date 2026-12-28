import type { CardScript } from '#engine/abilities.ts';
import aichi from './aichi.ts';
import alden from './alden.ts';
import bastion from './bastion.ts';
import belfiore from './belfiore.ts';
import blaster from './blaster.ts';
import hexaorb from './hexaorb.ts';
import luard from './luard.ts';
import ren from './ren.ts';
import rezael from './rezael.ts';
import seraphicnotes from './seraphicnotes.ts';
import singles from './singles.ts';
import staples from './staples.ts';
import youthberk from './youthberk.ts';

/** Keter Sanctuary card scripts. */
const scripts: Record<string, CardScript> = {
  ...aichi,
  ...alden,
  ...bastion,
  ...belfiore,
  ...blaster,
  ...hexaorb,
  ...luard,
  ...ren,
  ...rezael,
  ...seraphicnotes,
  ...singles,
  ...staples,
  ...youthberk,
};

export default scripts;
