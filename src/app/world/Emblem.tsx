import type { Nation } from '#engine/types.ts';
import any from './emblems/any.svg';
import bangDream from './emblems/bang-dream.svg';
import brandtGate from './emblems/brandt-gate.svg';
import buddyfight from './emblems/buddyfight.svg';
import corocoro from './emblems/corocoro.svg';
import darkStates from './emblems/dark-states.svg?inline';
import dragonEmpire from './emblems/dragon-empire.svg';
import keterSanctuary from './emblems/keter-sanctuary.svg';
import lyricalMonasterio from './emblems/lyrical-monasterio.svg';
import personaSeries from './emblems/persona-series.svg';
import recordOfRagnarok from './emblems/record-of-ragnarok.svg';
import shamanKing from './emblems/shaman-king.svg';
import stoicheia from './emblems/stoicheia.svg';
import toukenRanbu from './emblems/touken-ranbu.svg';

const EMBLEMS: Record<Nation, string> = {
  'dragon-empire': dragonEmpire,
  'dark-states': darkStates,
  'brandt-gate': brandtGate,
  'keter-sanctuary': keterSanctuary,
  stoicheia,
  'lyrical-monasterio': lyricalMonasterio,
  'touken-ranbu': toukenRanbu,
  'record-of-ragnarok': recordOfRagnarok,
  'shaman-king': shamanKing,
  'bang-dream': bangDream,
  corocoro,
  buddyfight,
  'persona-series': personaSeries,
};

interface EmblemProps {
  /** `null` gives the bare steel frame of cards that any nation may play. */
  nation: Nation | null;
  /** Read out by screen readers. Leave it out when the nation's name stands beside the emblem. */
  title?: string;
  className?: string;
}

/** A nation's emblem, as it stands behind the grade on its cards. Square; fills its container. */
export function Emblem({ nation, title = '', className }: EmblemProps) {
  return (
    <img
      src={nation ? EMBLEMS[nation] : any}
      alt={title}
      width="100%"
      height="100%"
      className={className}
      draggable={false}
    />
  );
}
