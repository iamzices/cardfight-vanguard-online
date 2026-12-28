import { auto, defineCards, when } from '#engine/abilities.ts';
import { counterBlast, custom } from '#engine/costs.ts';
import type { Query } from '#engine/query.ts';
import { hasAbility } from '#engine/text.ts';
import { spendSoul } from '../phrases.ts';

const LANES = [
  ['FL', 'BL'],
  ['FR', 'BR'],
] as const;
/** Rear-guards with an Unmoor ability. */
const moored = (c: Query): number[] => c.rears({ where: (uid) => hasAbility(c.def(uid), 'Unmoor') });

/** Welstra "Fantôme": his fleet unmoors before the battle, and changes rows in the middle of it. */
export default defineCards({
  // Blitz Fleet Admiral, Welstra "Fantôme"
  'DZ-BT16/015': {
    partly: true,
    abilities: [
      auto(
        when.phaseStarts('battle', 'VC'),
        {
          text: 1,
          if: (c) => moored(c).length > 0,
          cost: [
            custom(
              'Soul-Blast for every unit to unmoor',
              (c) => c.soul().length > 0 && c.oppVgGrade > 0,
              function* (c) {
                const n = Math.min(c.oppVgGrade, moored(c).length);
                const cards = yield* c.choose(c.soul(), { n, min: 1, intent: 'lose', verb: 'Soul-Blast' });
                spendSoul(c, cards, cards.length);
              },
            ),
          ],
        },
        function* (c) {
          const units = yield* c.choose(moored(c), { n: c.paid.soul.length, intent: 'help' });
          for (const uid of units) c.raise('unmoored', uid);
        },
      ),
      auto(when.attacks('VC'), { text: 2, cost: [counterBlast(1)] }, function* (c) {
        const full = LANES.filter((lane) => c.rears({ at: [...lane] }).length === 2);
        const picks = full.length
          ? yield* c.option(
              'Which columns change rows?',
              full.map(([front]) => (front === 'FL' ? 'Left column' : 'Right column')),
              { min: 0, max: 2 },
            )
          : [];
        for (const pick of picks) {
          const [front, back] = full[pick]!;
          c.swap(c.units({ at: front })[0]!, c.units({ at: back })[0]!);
        }
        if (c.oppVgGrade >= 3) c.give(c.allUnits({ row: 'front' }), { power: 5000 }, 'turn');
      }),
    ],
  },
});
