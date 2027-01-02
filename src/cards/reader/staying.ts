/** Units that stay on their circle, for a price, when something would remove them. */
import { define, say } from './phrases.ts';
import type { State } from './slots.ts';

define('state', [
  say(
    'when a unit with this card as its {gaugename} gauge would leave a (rc) other than for cost, you may {cost}. if you do, that unit stays on the (rc)',
    ({ gaugename, cost }): State =>
      (c) => {
        const { gauge } = c.card(c.self);
        if (gauge?.name === gaugename) c.mayStay(c.rears({ where: (uid) => uid === gauge.of }), cost);
      },
  ),
  say(
    "when your {unit} would be retired from <a |>(rc)<| during your opponent's turn>, you may {cost}. if you do, that unit stays on the (rc)",
    ({ unit, cost }, _, said): State => {
      const always = !/during your opponent's turn/i.test(said);
      return (c, s) => {
        if (always || !c.myTurn) c.mayStay(c.rears(unit.which(c, s)), cost, { ifRetired: true });
      };
    },
  ),
]);
