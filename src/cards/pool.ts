/** Printed cards only. Screens import this file, which keeps the card scripts out of the page. */
import type { CardDef } from '#engine';
import { changedBy } from '#engine/become.ts';
import { canLoseText, withoutText } from '#engine/deck.ts';
import anyNation from './data/any-nation.json' with { type: 'json' };
import bangDream from './data/bang-dream.json' with { type: 'json' };
import brandtGate from './data/brandt-gate.json' with { type: 'json' };
import buddyfight from './data/buddyfight.json' with { type: 'json' };
import corocoro from './data/corocoro.json' with { type: 'json' };
import darkStates from './data/dark-states.json' with { type: 'json' };
import dragonEmpire from './data/dragon-empire.json' with { type: 'json' };
import keterSanctuary from './data/keter-sanctuary.json' with { type: 'json' };
import lyricalMonasterio from './data/lyrical-monasterio.json' with { type: 'json' };
import personaSeries from './data/persona-series.json' with { type: 'json' };
import recordOfRagnarok from './data/record-of-ragnarok.json' with { type: 'json' };
import shamanKing from './data/shaman-king.json' with { type: 'json' };
import stoicheia from './data/stoicheia.json' with { type: 'json' };
import toukenRanbu from './data/touken-ranbu.json' with { type: 'json' };
import { crestOf, MARKER_CARDS, TOKENS } from './tokens.ts';

/** Every card of the Standard format. */
export const CARDS = [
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
  ...anyNation,
] as unknown as CardDef[];

/** What becomes of a card whose player gets the crest of its race. */
const withCrest = (card: CardDef): CardDef | undefined => {
  const crest = crestOf(card);
  return crest && changedBy(crest, card);
};
/** Everything that has a printed face: cards, what may become of them in a match, tokens and markers. */
export const FACES: CardDef[] = [
  ...CARDS,
  ...CARDS.filter(canLoseText).map(withoutText),
  ...CARDS.flatMap((card) => withCrest(card) ?? []),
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
