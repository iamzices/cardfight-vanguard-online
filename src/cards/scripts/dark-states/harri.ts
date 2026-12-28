import { act, auto, defineCards, later, when } from '#engine/abilities.ts';
import { counterBlast, moveSelf, soulBlastSome, turnUp } from '#engine/costs.ts';
import { otherName, sameName } from '../phrases.ts';

/** Harri and his G units, whose troupe comes out of the soul for a single turn. */
export default defineCards({
  // Parallel Megatrick, Fairfield
  'DZ-BT15/004': {
    partly: true,
    abilities: [
      act(
        'VC',
        {
          text: 1,
          limit: 'turn',
          cost: [soulBlastSome(0, 2), turnUp(1, (c) => ({ where: (uid) => sameName(c, uid, c.self) }))],
        },
        function* (c) {
          const called = yield* c.callFrom(c.soul({ unit: true }), {
            n: c.paid.soul.length,
            upTo: true,
            distinct: 'name',
            give: { power: 5000 },
          });
          if (!called.length) return;
          if (c.gzone({ up: true }).length >= 3) {
            const [unit] = yield* c.choose(called, { intent: 'help' });
            if (unit !== undefined) c.give(unit, { power: 10_000, critical: 1 }, 'turn');
          }
          c.later('turnEnd', 'returns', called);
        },
      ),
    ],
    grants: { returns: later((c) => c.toSoul(c.targets)) },
  },
  // Flying Manticore
  'DZ-SS02/005': {
    partly: true,
    abilities: [
      auto(
        when.attackEnds('RC'),
        {
          text: 2,
          if: (c) =>
            c.vgIs({ has: 'Harri', minGrade: 3 }) &&
            c.generationBreak(1) &&
            !c.past('placed', (e, { phase }) => e.side === c.me && e.from === 'soul' && phase === 'battle')
              .length,
          cost: [counterBlast(1), moveSelf('soul')],
        },
        function* (c) {
          const from = c.soul({ where: otherName(c) });
          const called = yield* c.callFrom(from, { upTo: true });
          if (called.length) c.later('turnEnd', 'returns', called);
        },
      ),
    ],
    grants: { returns: later((c) => c.toSoul(c.targets)) },
  },
});
