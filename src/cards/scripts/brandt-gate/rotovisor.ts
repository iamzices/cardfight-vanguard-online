import { act, auto, defineCards, when } from '#engine/abilities.ts';
import { energyBlast } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import { REAR_CIRCLES } from '#engine/types.ts';

const ROTOVISOR: Filter = { has: 'Rotovisor' };

/** Rotovisor: an arena for every battle. */
export default defineCards({
  // Trabant Rotovisor
  'DZ-BT05/007': {
    partly: true,
    abilities: [
      // "The cost of that unit's original [AUTO] abilities becomes "[Counter-Blast 1]"": one less than what it is.
      act('RC', { text: 1, idle: (c) => !c.vgIs(ROTOVISOR), cost: [energyBlast(3)], limit: 'turn' }, (c) => {
        if (!c.vgIs(ROTOVISOR)) return;
        if (!c.turn('own trabant')) c.discount(c.vg, { counter: 1, kind: 'auto' }, 'turn');
        c.count('own trabant');
      }),
    ],
  },
  // Schenheit Rotovisor
  'DZ-BT10/028': {
    partly: true,
    abilities: [
      auto(when.placed('RC'), { text: 2, if: (c) => c.vgIs({ ...ROTOVISOR, minGrade: 3 }) }, function* (c) {
        const circle = yield* c.chooseCircle('opp', 'Which circle does it attack as well?', REAR_CIRCLES);
        if (circle) c.flag(c.self, `attacksVanguardAnd${circle}`, 'turn');
        if (c.oppVgGrade >= 3) c.give(c.self, { power: 5000 }, 'turn');
      }),
    ],
  },
});
