/** Wordings that several Stoicheia lines share. */
import type { Ctx } from '#engine/ctx.ts';

/** The Plant token. */
export const PLANT_TOKEN = 'DZ-BT06/T01';
/** What Granfia's roses and Estacion's Blast token gather. */
export const PLANT_GAUGE = 'plant';

/** "Until end of turn, that unit can attack from the back row, and gets [Power] +N." */
export function strikeFromBack(c: Ctx, units: number[], power: number): void {
  c.flag(units, 'attacksFromBack', 'turn');
  c.give(units, { power }, 'turn');
}
