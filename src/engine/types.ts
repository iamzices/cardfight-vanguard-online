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
  'touken-ranbu',
  'record-of-ragnarok',
  'shaman-king',
  'bang-dream',
  'corocoro',
  'buddyfight',
  'persona-series',
] as const;
export type Nation = (typeof NATIONS)[number];

export type TriggerKind = 'critical' | 'draw' | 'front' | 'heal' | 'over';
/** Some tokens are neither unit nor order: markers of the order zone, and gauges that no card has to be put for. */
export type CardKind = 'unit' | 'order' | 'crest' | 'marker' | 'gauge';
export type OrderKind = 'normal' | 'set' | 'blitz' | 'trigger';

/** A printed card. Everything here is immutable and safe to share between matches. */
export interface CardDef {
  /** Collector number of the representative printing, e.g. `D-SD01/001`. */
  id: string;
  /** The id of the printed card, if this is what has become of that one in a match. */
  printed?: string;
  name: string;
  /** `null` for cards that any nation may play. */
  nation: Nation | null;
  /** A few cards are from two nations, and can be in a deck of either. */
  secondNation?: Nation;
  kind: CardKind;
  /** Tokens never start in a deck. */
  token?: true;
  order?: OrderKind;
  /** Printed marks and order types in lower case: `world`, `prison`, `glitter`, `regalis piece`… */
  tags?: string[];
  grade: number;
  power: number;
  /** `null` when the card has no shield. An order that can guard has the one that its text gives it for that. */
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
  /** The World of a Buddyfight card, or both of a few, which it only shows as icons. Texts name it like a race. */
  world?: string;
  /** Printed text, one entry per ability or note, in printed order. */
  text: string[];
  rarity: string;
  /** Ride lines this card belongs to. Empty for generic staples. */
  lines: string[];
}

/** The nation of this name, which cards print like a race: "all <Dark States> in your soul". */
const nationNamed = (name: string): Nation | undefined =>
  NATIONS.find((nation) => nation === name.toLowerCase().replaceAll(' ', '-').replace('!', ''));
const ALSO_FROM = /^\[CONT\]: ?This card is also from <(.+)>\.?$/;
/** Whether a card is from a nation: its own, the second one of a few cards, or one it is "also from". */
export const isFrom = ({ nation, secondNation, text }: CardDef, of: Nation): boolean =>
  nation === of ||
  secondNation === of ||
  text.some((entry) => nationNamed(entry.match(ALSO_FROM)?.[1] ?? '') === of);
/** Whether a card is from this nation and no other. A crest prints no nation at all. */
export const isOnlyFrom = ({ kind, nation, secondNation }: CardDef, of: Nation): boolean =>
  kind !== 'crest' && nation === of && !secondNation;
/** Whether what a card prints in angle brackets, a race, a World, or a nation, is true of another one. */
export const isOfRace = (def: CardDef, race: string): boolean => {
  if (racesOf(def).includes(race) || def.world?.split('/').includes(race)) return true;
  const nation = nationNamed(race);
  return nation !== undefined && isFrom(def, nation);
};
/** Whether a card "has <Dragon> in its race", as an Armordragon does. */
export const isInRace = ({ race }: CardDef, part: string): boolean =>
  race?.toLowerCase().includes(part.toLowerCase()) ?? false;

/**
 * "When you would ride a card with only <Buddyfight>, call it, or play its ability, if that is a <Dragon World> or
 * <Generic> card, …": what a Flag lets its player use (17.16.3).
 */
const FLAG =
  /with only <([^>]+)>, call(?: it)?, or play its ability, if that is an? <([^>]+)> or <([^>]+)> card(?:, or that card has <([^>]+)> in its race)?,/;
type Allows = (card: CardDef) => boolean;
function allowanceOf({ text }: CardDef): Allows {
  const [, from = '', world = '', anywhere = '', part] = text.join('\n').match(FLAG) ?? [];
  const nation = nationNamed(from);
  if (!nation) return () => true;
  return (card) =>
    !isOnlyFrom(card, nation) ||
    isOfRace(card, world) ||
    isOfRace(card, anywhere) ||
    (part !== undefined && isInRace(card, part));
}
/** What each Flag allows, worked out once per printed card. */
const allowances = new WeakMap<CardDef, Allows>();
/** Whether a Flag lets its player ride, call, and use a card. It says nothing about cards of other nations. */
export function isAllowedBy(flag: CardDef, card: CardDef): boolean {
  let allows = allowances.get(flag);
  if (!allows) {
    allows = allowanceOf(flag);
    allowances.set(flag, allows);
  }
  return allows(card);
}

/** Whether a card can be called to the guardian circle from hand: any unit, and a few orders (17.16.13). */
export const canGuard = ({ kind, shield }: CardDef): boolean => kind === 'unit' || shield !== null;

/** Nothing else has a grade: neither crests and markers nor what is only ever a gauge. */
export const hasGrade = ({ kind }: CardDef): boolean => kind === 'unit' || kind === 'order';

/** A few cards have two races, printed with a stroke between them (2.3.4). */
export const racesOf = ({ race }: CardDef): string[] => race?.split('/') ?? [];

/**
 * Names that are part of a longer word, where they have lost their capital letter, and one that two cards print with
 * small letters. Others only look like it: there is no "Eva" in Gandeeva.
 */
const INSIDE: Record<string, string> = {
  Almajestar: 'Dualmajestar',
  Aundra: 'Grhyaundra',
  Vairina: 'Stravairina',
  'X-LAWS': 'X-Laws',
};
/** Names that other words only begin like: Adamas is not Adam, Michael is not Mic, and Severing is not Severin. */
const WHOLE: Record<string, RegExp> = { Adam: /\bAdam\b/, Mic: /\bMic\b/, Severin: /\bSeverin\b/ };
/** Whether this is "in its card name" (2.1.1.2). */
export const isInName = (part: string, name: string): boolean =>
  WHOLE[part]?.test(name) ??
  (name.includes(part) || (INSIDE[part] !== undefined && name.includes(INSIDE[part])));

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
/** What the cards call them. */
export const CIRCLE_NAMES: Record<RearCircle, string> = {
  FL: 'front row left',
  FR: 'front row right',
  BL: 'back row left',
  BC: 'back row center',
  BR: 'back row right',
};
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

/** A [Power] of ∞ (17.16.12). Whatever is added to it still counts between two of them. */
export const INFINITE = 1e12;
export const isInfinite = (power: number): boolean => power > INFINITE / 2;

/** How long a temporary effect lasts. 'standPhase' is over when the player whose units have it has stood them. */
export type Until = 'battle' | 'turn' | 'opponentTurn' | 'standPhase' | 'fight';

/** An order that lies on a circle once it has been played, but is no unit there (17.4). */
export const isMusic = ({ tags }: CardDef): boolean => tags?.includes('music') === true;

/** The only units that an Astral Plane carries, and that have to be on one (17.3). */
export const isDeity = (def: CardDef): boolean => racesOf(def).includes('Astral Deity');
