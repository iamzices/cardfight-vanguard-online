/** What the tests of the reader have in common: whoever plays uses whatever is offered. */
import { CARDS } from '#cards';
import type { Scenario } from '../../support/scenario.ts';

/** Twelve [Critical] triggers, each with a name that no other has. */
export const CRITICALS = CARDS.filter(
  (card) => card.trigger === 'critical' && !card.text.join().includes('regarded as'),
)
  .slice(0, 12)
  .map((card) => card.id);

/** Uses whatever is offered, and takes the first of all there is to choose. */
export const through = (t: Scenario): Scenario => t.until('main', 'battle', 'guard');
export const act = (t: Scenario, id: string): Scenario => through(t.act(id));
export const call = (t: Scenario, id: string): Scenario => through(t.call(id, 'FL'));
export const endTurn = (t: Scenario): Scenario => through(t.endTurn());
export const attack = (t: Scenario, boost = false, from: 'FL' | 'V' = 'FL'): Scenario =>
  through(through(t.battle().attack(from, 'V', boost)).noGuard());

export const cards = (t: Scenario): number => t.me.count('hand');
export const power = (t: Scenario): number => t.me.power('FL');
