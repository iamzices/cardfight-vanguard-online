/** Corrections for entries that the sources get wrong, by card name. Each nation keeps its own list. */
import bangDream from './bang-dream.ts';
import brandtGate from './brandt-gate.ts';
import buddyfight from './buddyfight.ts';
import corocoro from './corocoro.ts';
import darkStates from './dark-states.ts';
import dragonEmpire from './dragon-empire.ts';
import keterSanctuary from './keter-sanctuary.ts';
import lyricalMonasterio from './lyrical-monasterio.ts';
import recordOfRagnarok from './record-of-ragnarok.ts';
import shamanKing from './shaman-king.ts';
import stoicheia from './stoicheia.ts';
import toukenRanbu from './touken-ranbu.ts';
import type { Overrides } from './types.ts';

const anyNation: Overrides = {
  'Elementaria Sanctitude': {
    text: [
      '[CONT]:Sentinel (You may only have up to four cards with "[CONT]:Sentinel" in a deck)',
      '[CONT]:You may only have one "Elementaria Sanctitude" in a deck.',
      'If your opponent\'s vanguard has "Triple Drive", this ability can be played without paying the cost. (Your vanguard must be grade 3 or less)\nPlay this with [COST][discard a card from hand] if your vanguard is grade 3 or less!\nChoose one of your units, and it cannot be hit until end of that battle. Remove this card.',
    ],
  },
  'Evergreen Transphere': {
    text: [
      '[Regalis Piece] (You may only have one Regalis Piece in your deck, and use it a total of one time in a fight)',
      'Play this with [COST][Soul-Blast 1]!\nChoose one of your units, and it gets [Power] +25000 until end of that battle. Choose one of your vanguards, and it gets "[CONT](VC):All of your opponent\'s units with [Power] 100 Million or more get [Critical] -1." until end of turn.',
    ],
  },
};

export const OVERRIDES: Overrides = {
  ...anyNation,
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
  ...buddyfight,
  ...corocoro,
};
