import bangDream from './bang-dream.ts';
import brandtGate from './brandt-gate.ts';
import buddyfight from './buddyfight.ts';
import corocoro from './corocoro.ts';
import darkStates from './dark-states.ts';
import dragonEmpire from './dragon-empire.ts';
import keterSanctuary from './keter-sanctuary.ts';
import lyricalMonasterio from './lyrical-monasterio.ts';
import personaSeries from './persona-series.ts';
import recordOfRagnarok from './record-of-ragnarok.ts';
import shamanKing from './shaman-king.ts';
import stoicheia from './stoicheia.ts';
import toukenRanbu from './touken-ranbu.ts';
import type { StarterDeck } from './types.ts';

export type { StarterDeck } from './types.ts';

/**
 * Every ready-made deck, grouped by nation in the usual order: one for each vanguard that people play. All of them are
 * real lists, and the comment above each says where it comes from: an official event, with the place its player took, or
 * a recipe by Bushiroad. "BCS" is the Bushiroad Championship Series. Two things may differ from the source: instead of a
 * crossover card there may be the normal card with the same effect, and no deck goes without the Energy Generator, or
 * the Gauge Zone in Buddyfight.
 */
export const STARTER_DECKS: StarterDeck[] = [
  ...dragonEmpire,
  ...darkStates,
  ...brandtGate,
  ...keterSanctuary,
  ...stoicheia,
  ...lyricalMonasterio,
  ...toukenRanbu,
  ...recordOfRagnarok,
  ...shamanKing,
  ...bangDream,
  ...corocoro,
  ...buddyfight,
  ...personaSeries,
];

export const starterDeck = (id: string): StarterDeck | undefined => STARTER_DECKS.find((d) => d.id === id);
