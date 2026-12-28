import { auto, defineCards, when } from '#engine/abilities.ts';
import type { Filter } from '#engine/filter.ts';

const BEL_FIORE: Filter = { has: 'Bel-Fiore' };

/** Bel-Fiore: flowers that wait in the Garden until they are called. */
export default defineCards({
  // Bel-Fiore, Meak
  'DZ-BT14/034': [
    auto(
      when.placed('RC', (e, c) => e.by?.side === c.me),
      { if: (c) => c.vgIs(BEL_FIORE) },
      function* (c) {
        // Only a circle with a unit makes any difference.
        const taken = (['FL', 'FR'] as const).filter((at) => c.g.unitAt(c.opp, at) !== null);
        const circle = yield* c.chooseCircle('opp', "Choose one of your opponent's front row circles", taken);
        const unit = circle && c.g.unitAt(c.opp, circle);
        if (!unit) return;
        const shield = c.def(unit).shield ?? 0;
        c.give(c.self, { power: shield, shield }, 'opponentTurn');
        c.toBottom(unit);
      },
    ),
  ],
});
