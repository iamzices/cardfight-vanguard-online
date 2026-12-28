import { auto, cont, defineCards, when } from '#engine/abilities.ts';
import { counterBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Flow } from '#engine/questions.ts';

const NOTES = { has: 'Seraphic Notes' } satisfies Filter;

/** "[Stand] it, and increase its power by that of your other <Fantôme> rear-guards in the same column …" */
function encore(c: Ctx, uid: number): void {
  const partners = c.rears({ race: 'Fantôme', where: (u) => u !== uid && c.sameColumn(uid).includes(u) });
  c.stand(uid);
  c.give(uid, { power: partners.reduce((sum, u) => sum + c.power(u), 0) }, 'turn');
  c.grant(uid, 'afterglow', 'opponentTurn');
}

/** Lianorn "Fantôme": when all her rear-guards rest, one of each side column plays once more. */
export default defineCards({
  // Seraphic Notes, Lianorn "Fantôme"
  'DZ-BT16/011': {
    partly: true,
    abilities: [
      auto(
        when.attacks('VC'),
        {
          text: 2,
          if: (c) => c.rears().length > 0 && !c.rears({ stand: true }).length,
          idle: (c) => !c.rears(NOTES).length,
          cost: [counterBlast(1)],
        },
        function* (c): Flow {
          const sides = [c.rears({ ...NOTES, at: ['FL', 'BL'] }), c.rears({ ...NOTES, at: ['FR', 'BR'] })];
          if (c.oppVgGrade < 3) {
            for (const uid of yield* c.choose(sides.flat(), { intent: 'help' })) encore(c, uid);
            return;
          }
          const chosen: number[] = [];
          for (const side of sides)
            if (side.length) chosen.push(...(yield* c.choose(side, { upTo: true, intent: 'help' })));
          for (const uid of chosen) encore(c, uid);
        },
      ),
    ],
    grants: { afterglow: cont('RC', (c) => c.flag(c.self, 'resist', 'attacksFromBack')) },
  },
});
