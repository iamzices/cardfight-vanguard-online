/** The words the match screen uses for things in the game, in one place so that they stay consistent. */
import type { Circle, Flag, Phase, TriggerKind, Zone } from '#engine';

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

export const ZONE_NAMES: Record<Zone, string> = {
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
  cannotAttack: 'Cannot attack',
  attacksFromBack: 'Can attack from the back row',
  attacksAllFront: 'Attacks the whole front row at once',
  cannotBoost: 'Cannot boost',
  interceptsFromBack: 'Can intercept from the back row',
  cannotIntercept: 'Cannot intercept',
  cannotMoveToGuard: 'Cannot guard',
  drives: 'Performs drive checks',
  doesNotStand: 'Does not stand in the stand phase',
  driveCannotDrop: 'Its drive cannot be reduced',
  cannotBeRidden: 'Cannot be ridden',
  cannotMove: 'Cannot be moved',
  noCont: 'Has lost its continuous abilities',
  noAuto: 'Its automatic abilities do not activate',
  doubleDiscard: 'Counts as two cards when discarded for a cost',
};
