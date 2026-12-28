import { act, auto, cont, defineCards, when } from '#engine/abilities.ts';
import { soulBlast } from '#engine/costs.ts';
import { mayRevealGrade3 } from '../phrases.ts';

const KNUCKLE = 'Big Bang Knuckle';

/** Brawler: two dragons that fight as one. */
export default defineCards({
  // Brawler, Big Bang Knuckle Dragon
  'DZ-BT12/002': {
    partly: true,
    abilities: [
      act('VC', { text: 2, cost: [soulBlast(1)], limit: 'turn' }, (c) => {
        c.give(c.self, { power: 5000 }, 'turn');
        const [mine] = c.reveal(c.top(1));
        const them = c.asOpponent();
        const [theirs] = them.reveal(them.top(1));
        if (
          mine !== undefined &&
          (c.is(mine, { has: 'Brawler' }) || theirs === undefined || c.grade(mine) >= c.grade(theirs))
        )
          c.give(c.self, { critical: 1 }, 'turn');
        if (mine !== undefined) c.toHand(mine);
        if (theirs !== undefined) them.toBottom(theirs);
      }),
    ],
  },
  // Brawler, Big Bang Slash Dragon
  'DZ-BT12/021': {
    partly: true,
    abilities: [
      auto(
        when.placed('VC/RC', (e) => e.circle === 'V'),
        { text: 1 },
        function* (c) {
          if ((yield* mayRevealGrade3(c, { has: KNUCKLE })) && (yield* c.mayPay([soulBlast(1)]))) c.draw();
          if (c.card(c.self).beside !== 'mate') return;
          const open = c.oppOpen('front');
          const [unit] = yield* c.choose(c.oppRears({ row: 'back' }), {
            by: 'opp',
            intent: 'arrange',
            verb: 'Move',
          });
          if (unit !== undefined && open.length) {
            const circle = yield* c.asOpponent().chooseCircle('me', `Where does ${c.name(unit)} go?`, open);
            if (circle) c.asOpponent().shift(unit, circle as (typeof open)[number]);
          }
          c.gain('row', 'turn');
        },
      ),
    ],
    grants: { row: cont('VC/RC', (c) => c.give(c.allUnits({ row: 'front' }), { power: 5000 })) },
  },
});
