import { act, auto, defineCards, when } from '#engine/abilities.ts';
import { counterBlast, custom, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import { hasRitual, ritual, sameName } from '../phrases.ts';

/** What retired units count for: some of them may stand for two. */
const worth = (c: Ctx, uids: number[]): number =>
  uids.reduce((n, uid) => n + (c.g.has(uid, 'doubleRetire') ? 2 : 1), 0);
const upToFive = custom(
  'Retire up to 5 rear-guards',
  () => true,
  function* (c) {
    const options = { n: 5, upTo: true, distinct: 'name', intent: 'lose', verb: 'Retire' } as const;
    const cards = yield* c.choose(c.rears(), options);
    c.setMark(c.self, 'retired', worth(c, cards));
    c.paid.retire.push(...cards);
    c.g.retire(cards, c.cause);
  },
);

/** Luard: rituals that grow with the grade 1 cards in the drop zone. */
export default defineCards({
  // Draganger, Ogma
  'DZ-BT12/011': {
    partly: true,
    abilities: [
      act(
        'VC',
        {
          text: 1,
          limit: 'turn',
          if: (c) => c.generationBreak(3) && ritual(c, 5),
          cost: [soulBlast(1), upToFive],
        },
        function* (c) {
          const n = c.card(c.self).marks.retired ?? 0;
          c.retire(yield* c.choose(c.oppRears(), { n, by: 'opp', intent: 'lose', verb: 'Retire' }));
          if (n < 3) return;
          c.draw();
          c.grant(c.self, 'stands', 'turn');
        },
      ),
    ],
    grants: {
      stands: auto(when.attacks('VC'), { text: 1, cost: [counterBlast(1)] }, function* (c) {
        const [unit] = yield* c.choose(c.rears({ where: hasRitual(c) }), { intent: 'help', verb: 'Stand' });
        if (unit !== undefined) c.stand(unit);
        const n = c.gzone({ up: true, where: (uid) => sameName(c, uid, c.self) }).length;
        c.give([c.self, ...(unit === undefined ? [] : [unit])], { power: 5000 * n }, 'turn');
      }),
    },
  },
});
