/** Oversized!: the upper and the lower body of one Dekka-kun, in front of each other (17.15.5). */
import { allOf } from './cards.ts';
import { define, say } from './phrases.ts';
import type { State } from './slots.ts';

define('state', [
  say(
    "if you have <a|an> {unit}, that unit and this unit become {statename} state, cannot be chosen by your opponent's card effects, and if they are both on (rc), when they would move to (gc), they move at the same time",
    ({ unit, statename }): State =>
      (c, s) => {
        const [other] = allOf(unit)(c, s);
        if (other === undefined) return false;
        const both = [other, c.self];
        c.state(both, statename);
        c.flag(both, 'resist');
        if (other !== c.vg) c.flag(both, 'guardsTogether');
      },
  ),
]);
