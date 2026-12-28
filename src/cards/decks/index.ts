import brandtGate from './brandt-gate.ts';
import darkStates from './dark-states.ts';
import dragonEmpire from './dragon-empire.ts';
import keterSanctuary from './keter-sanctuary.ts';
import lyricalMonasterio from './lyrical-monasterio.ts';
import stoicheia from './stoicheia.ts';
import type { StarterDeck } from './types.ts';

export type { StarterDeck } from './types.ts';

/**
 * Every ready-made deck, grouped by nation in the usual order: one for each vanguard that people play. All of them are
 * real lists, and the comment above each says where it comes from: an official event, with the place its player took, or
 * a recipe by Bushiroad. "BCS" is the Bushiroad Championship Series. Two things may differ from the source: instead of a
 * crossover card there is the normal card with the same effect, and no deck goes without the Energy Generator.
 */
export const STARTER_DECKS: StarterDeck[] = [
  ...dragonEmpire,
  ...darkStates,
  ...brandtGate,
  ...keterSanctuary,
  ...stoicheia,
  ...lyricalMonasterio,
];

export const starterDeck = (id: string): StarterDeck | undefined => STARTER_DECKS.find((d) => d.id === id);
