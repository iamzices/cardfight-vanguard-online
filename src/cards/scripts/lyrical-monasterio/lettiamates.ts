import { auto, cont, defineCards, when } from '#engine/abilities.ts';
import { bindMoons } from '../phrases.ts';
import { takeBack } from './common.ts';

/** Magnolia "Fantôme": her friends come home for the night and guard all the better. */
export default defineCards({
  // LettiaMateS, Magnolia "Fantôme"
  'DZ-BT13/017': {
    partly: true,
    abilities: [
      auto(when.turnEnds('VC'), { text: 2, cost: [bindMoons(1, 2)] }, function* (c) {
        const n = c.paid.bind.length;
        yield* takeBack(c, c.rears({ sentinel: false }), n);
        for (let i = 0; i < n; i++) c.grant(c.self, 'choir', 'opponentTurn');
      }),
    ],
    grants: {
      choir: cont('VC', (c) =>
        c.give([...c.allUnits({ has: 'LettiaMateS' }), ...c.guardians({ has: 'LettiaMateS' })], {
          shield: 5000,
        }),
      ),
    },
  },
});
