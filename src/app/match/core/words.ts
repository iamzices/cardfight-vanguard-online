/** The words the match screen uses for things in the game, in one place so that they stay consistent. */
import type { Circle, Flag, Phase, SideView, TriggerKind, Zone } from '#engine';

/** `A`, `A and B`, `A, B and C`. */
export const listed = (items: string[]): string =>
  items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

export const PHASES: readonly { phase: Phase; label: string }[] = [
  { phase: 'stand', label: 'Stand' },
  { phase: 'draw', label: 'Draw' },
  { phase: 'ride', label: 'Ride' },
  { phase: 'main', label: 'Main' },
  { phase: 'battle', label: 'Battle' },
  { phase: 'end', label: 'End' },
];

export const CIRCLE_NAMES: Record<Circle, string> = {
  V: 'vanguard circle',
  FL: 'front left',
  FR: 'front right',
  BL: 'back left',
  BC: 'back centre',
  BR: 'back right',
};

const ZONE_NAMES: Record<Zone, string> = {
  deck: 'deck',
  ride: 'ride deck',
  hand: 'hand',
  circle: 'field',
  under: 'field',
  gc: 'guardian circle',
  soul: 'soul',
  drop: 'drop',
  damage: 'damage',
  bind: 'bind zone',
  order: 'order zone',
  crest: 'crest zone',
  gzone: 'G zone',
  heart: 'heart',
  beside: 'vanguard circle',
  gauge: 'gauge zone',
  trigger: 'trigger zone',
  removed: 'removed cards',
  play: 'table',
};
/** What a zone of a player is called. The order zone is memory for some. */
export const zoneName = (zone: Zone, { memory }: SideView): string =>
  zone === 'order' && memory ? 'memory' : ZONE_NAMES[zone];

export const TRIGGER_NAMES: Record<TriggerKind, string> = {
  critical: 'Critical trigger',
  draw: 'Draw trigger',
  front: 'Front trigger',
  heal: 'Heal trigger',
  over: 'Over trigger',
};

/** By how many drive checks a vanguard performs for an attack. One goes without saying. */
export const DRIVE_NAMES: Partial<Record<number, string>> = { 2: 'Twin drive', 3: 'Triple drive' };

/** What the engine's flags mean to a player. Ones that only restate a printed icon are left out. */
export const FLAGS: Partial<Record<Flag, string>> = {
  cannotBeHit: 'Cannot be hit this battle',
  powerIsSet: 'Shields add nothing to its power',
  resist: 'Cannot be chosen by the opponent’s effects',
  cannotBeRetired: 'Cannot be retired by the opponent’s effects',
  staysWhenHit: 'Does not retire when it is hit',
  cannotAttack: 'Cannot attack',
  attacksOnFirstTurn: 'Can attack on the first turn of the match',
  cannotAttackVanguards: 'Cannot attack the vanguard',
  attacksFromBack: 'Can attack from the back row',
  attacksFromCenterBack: 'Can attack from the back row center',
  attacksFrontRearsFromBack: 'Can attack front row rear-guards from the back row',
  attacksBackFromBack: 'Can attack back row units from the back row',
  attacksAll: 'Attacks all units at once',
  attacksIntoBack: 'Can attack units in the back row',
  attacksAllFront: 'Attacks the whole front row at once',
  attacksColumn: 'Attacks a whole column at once',
  cannotBoost: 'Cannot boost',
  interceptsFromBack: 'Can intercept from the back row',
  cannotIntercept: 'Cannot intercept',
  cannotMoveToGuard: 'Cannot guard',
  drives: 'Performs drive checks',
  doesNotStand: 'Does not stand in the stand phase',
  driveCannotDrop: 'Its drive cannot be reduced',
  cannotBeRidden: 'Cannot be ridden',
  cannotMove: 'Cannot be moved',
  noOriginal: 'Has lost its original abilities',
  noOriginalCont: 'Has lost its original continuous abilities',
  immovableOnce: 'Stays on the field once against the opponent’s effects',
  noCont: 'Has lost its continuous abilities',
  noAuto: 'Its automatic abilities do not activate',
  noAct: 'Its activated abilities cannot be used',
  freeAuto: 'Its automatic abilities cost nothing',
  doubleDiscard: 'Counts as two cards when discarded for a cost',
};

/** What is said of a card with such a mark, wherever it lies. */
export const MARKS: Partial<Record<string, string>> = { training: 'Conducting Training' };
