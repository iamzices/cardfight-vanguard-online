import type { Nation } from '#engine/types.ts';
import any from './emblems/any.svg';
import brandtGate from './emblems/brandt-gate.svg';
import darkStates from './emblems/dark-states.svg?inline';
import dragonEmpire from './emblems/dragon-empire.svg';
import keterSanctuary from './emblems/keter-sanctuary.svg';
import lyricalMonasterio from './emblems/lyrical-monasterio.svg';
import stoicheia from './emblems/stoicheia.svg';

const EMBLEMS: Record<Nation, string> = {
  'dragon-empire': dragonEmpire,
  'dark-states': darkStates,
  'brandt-gate': brandtGate,
  'keter-sanctuary': keterSanctuary,
  stoicheia,
  'lyrical-monasterio': lyricalMonasterio,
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
