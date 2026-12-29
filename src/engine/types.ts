/**
 * Vocabulary shared by every part of the game: printed cards, zones, sides and phases.
 * Nothing in this file knows about a running match; see `state.ts` for that.
 */

export type Side = 0 | 1;
export const other = (side: Side): Side => (side === 0 ? 1 : 0);

export const NATIONS = [
  'dragon-empire',
  'dark-states',
  'brandt-gate',
  'keter-sanctuary',
  'stoicheia',
  'lyrical-monasterio',
] as const;
export type Nation = (typeof NATIONS)[number];

export type TriggerKind = 'critical' | 'draw' | 'front' | 'heal' | 'over';
export type CardKind = 'unit' | 'order' | 'crest';
export type OrderKind = 'normal' | 'set' | 'blitz';

/** A printed card. Everything here is immutable and safe to share between matches. */
export interface CardDef {
  /** Collector number of the representative printing, e.g. `D-SD01/001`. */
  id: string;
  /** The id of the printed card, if this is that one without its text and icons. */
  printed?: string;
  name: string;
  /** `null` for cards that any nation may play. */
  nation: Nation | null;
  /** A few cards are from two nations, and can be in a deck of either. */
  secondNation?: Nation;
  kind: CardKind;
  /** Tokens are units that never start in a deck. */
  token?: true;
  order?: OrderKind;
  /** Printed marks and order types in lower case: `world`, `prison`, `glitter`, `regalis piece`… */
  tags?: string[];
  grade: number;
  power: number;
  /** `null` when the card has no shield and so cannot be called to the guardian circle. */
  shield: number | null;
  critical: number;
  boost?: true;
  intercept?: true;
  /** Number of drive checks printed on the card: 1, 2 (twin drive) or 3 (triple drive). */
  drive: number;
  trigger?: TriggerKind;
  sentinel?: true;
  persona?: true;
  /** A G unit: it waits in the G zone until the vanguard strides. */
  stride?: true;
  race?: string;
  /** Printed on some cards that carry over from the older formats. */
  clan?: string;
  /** Printed text, one entry per ability or note, in printed order. */
  text: string[];
  rarity: string;
  /** Ride lines this card belongs to. Empty for generic staples. */
  lines: string[];
}

/** The nation of this name, which cards print like a race: "all <Dark States> in your soul". */
const nationNamed = (name: string): Nation | undefined =>
  NATIONS.find((nation) => nation === name.toLowerCase().replaceAll(' ', '-'));
const ALSO_FROM = /^\[CONT\]: ?This card is also from <(.+)>\.?$/;
/** Whether a card is from a nation: its own, the second one of a few cards, or one it is "also from". */
export const isFrom = ({ nation, secondNation, text }: CardDef, of: Nation): boolean =>
  nation === of ||
  secondNation === of ||
  text.some((entry) => nationNamed(entry.match(ALSO_FROM)?.[1] ?? '') === of);
/** Whether what a card prints in angle brackets, a race or a nation, is true of another one. */
export const isOfRace = (def: CardDef, race: string): boolean => {
  if (racesOf(def).includes(race)) return true;
  const nation = nationNamed(race);
  return nation !== undefined && isFrom(def, nation);
};

/** A few cards have two races, printed with a stroke between them (2.3.4). */
export const racesOf = ({ race }: CardDef): string[] => race?.split('/') ?? [];

/**
 * Names that are part of a longer word, where they have lost their capital letter. Others only look like it: there is no
 * "Eva" in Gandeeva.
 */
const INSIDE: Record<string, string> = {
  Almajestar: 'Dualmajestar',
  Aundra: 'Grhyaundra',
  Vairina: 'Stravairina',
};
/** Whether this is "in its card name" (2.1.1.2). */
export const isInName = (part: string, name: string): boolean =>
  name.includes(part) || (INSIDE[part] !== undefined && name.includes(INSIDE[part]));

/**
 * Zones that hold any number of cards in some order. Everything else that knows all of them goes by this list.
 * A heart is the vanguard that a G unit has been placed on; it is in no zone by the rules, but still on its circle.
 * Beside the vanguard are its Arms, the units attached to it, and the mate of a legion, all of them on that circle too.
 */
export const LIST_ZONES = [
  'deck',
  'ride',
  'hand',
  'gc',
  'soul',
  'drop',
  'damage',
  'bind',
  'order',
  'crest',
  'gauge',
  'gzone',
  'heart',
  'beside',
  'trigger',
  'removed',
  'play',
] as const;
export type ListZone = (typeof LIST_ZONES)[number];
/** On a circle there is one card, and beneath a unit lie those of its originalDress. */
export type Zone = ListZone | 'circle' | 'under';

/** Something for each of those lists. */
export const forLists = <T>(make: (zone: ListZone) => T): Record<ListZone, T> =>
  Object.fromEntries(LIST_ZONES.map((zone) => [zone, make(zone)])) as Record<ListZone, T>;

/** Circles as their owner sees them: front left/right, back left/centre/right, and the vanguard. */
export const CIRCLES = ['V', 'FL', 'FR', 'BL', 'BC', 'BR'] as const;
export type Circle = (typeof CIRCLES)[number];
export type RearCircle = Exclude<Circle, 'V'>;
export const REAR_CIRCLES: readonly RearCircle[] = ['FL', 'FR', 'BL', 'BC', 'BR'];
export const FRONT_ROW: readonly Circle[] = ['FL', 'V', 'FR'];

const BEHIND: Record<Circle, Circle | null> = { V: 'BC', FL: 'BL', FR: 'BR', BL: null, BC: null, BR: null };
export const behind = (circle: Circle): Circle | null => BEHIND[circle];
export const isFront = (circle: Circle): boolean => FRONT_ROW.includes(circle);

/** The columns as their owner sees them. An opponent sees them the other way round (4.9.1.2). */
type Column = 'L' | 'C' | 'R';
export const columnOf = (circle: Circle): Column =>
  circle === 'FL' || circle === 'BL' ? 'L' : circle === 'FR' || circle === 'BR' ? 'R' : 'C';
export const FACING: Record<Column, Column> = { L: 'R', C: 'C', R: 'L' };

export type Phase = 'setup' | 'stand' | 'draw' | 'ride' | 'main' | 'battle' | 'end' | 'over';
export type BattleStep = 'attack' | 'guard' | 'drive' | 'damage' | 'close';

/** How long a temporary effect lasts. */
export type Until = 'battle' | 'turn' | 'opponentTurn' | 'fight';

/** The only units that an Astral Plane carries, and that have to be on one (17.3). */
export const isDeity = (def: CardDef): boolean => racesOf(def).includes('Astral Deity');
