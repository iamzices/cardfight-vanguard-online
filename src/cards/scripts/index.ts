import type { CardScript } from '#engine/abilities.ts';
import anyNation from './any-nation.ts';
import brandtGate from './brandt-gate/index.ts';
import buddyfight from './buddyfight.ts';
import darkStates from './dark-states/index.ts';
import dragonEmpire from './dragon-empire/index.ts';
import griphogila from './griphogila.ts';
import keterSanctuary from './keter-sanctuary/index.ts';
import lyricalMonasterio from './lyrical-monasterio/index.ts';
import personas from './personas.ts';
import shamanKing from './shaman-king/index.ts';
import stoicheia from './stoicheia/index.ts';

/** Every card script, by card id. The reader takes care of the cards that are not here. */
export const SCRIPTS: Record<string, CardScript> = {
  ...anyNation,
  ...griphogila,
  ...personas,
  ...buddyfight,
  ...dragonEmpire,
  ...darkStates,
  ...brandtGate,
  ...keterSanctuary,
  ...stoicheia,
  ...lyricalMonasterio,
  ...shamanKing,
};
