/** Printed cards only. Screens import this file, which keeps the card scripts out of the page. */
import type { CardDef } from '#engine';
import { canLoseText, withoutText } from '#engine/deck.ts';
import anyNation from './data/any-nation.json' with { type: 'json' };
import brandtGate from './data/brandt-gate.json' with { type: 'json' };
import darkStates from './data/dark-states.json' with { type: 'json' };
import dragonEmpire from './data/dragon-empire.json' with { type: 'json' };
import keterSanctuary from './data/keter-sanctuary.json' with { type: 'json' };
import lyricalMonasterio from './data/lyrical-monasterio.json' with { type: 'json' };
import stoicheia from './data/stoicheia.json' with { type: 'json' };
import { MARKER_CARDS, TOKENS } from './tokens.ts';

/** Every card of the Standard format. */
export const CARDS = [
  ...dragonEmpire,
  ...darkStates,
  ...brandtGate,
  ...keterSanctuary,
  ...stoicheia,
  ...lyricalMonasterio,
  ...anyNation,
] as unknown as CardDef[];

/** Everything that has a printed face: cards, those that a match may take the text from, tokens and markers. */
export const FACES: CardDef[] = [
  ...CARDS,
  ...CARDS.filter(canLoseText).map(withoutText),
  ...TOKENS,
  ...MARKER_CARDS,
];

const byId = new Map(FACES.map((card) => [card.id, card]));
const byName = new Map(CARDS.map((card) => [card.name, card]));

export const findCard = (id: string): CardDef | undefined => byId.get(id);
export const cardNamed = (name: string): CardDef | undefined => byName.get(name);

const markers = new Map(MARKER_CARDS.map((card) => [card.name, card]));
/** The printed card of a marker on a circle. Some names end in "#" and the side whose marker it is. */
export const markerCard = (name: string): CardDef | undefined => markers.get(name.replace(/#[01]$/, ''));
