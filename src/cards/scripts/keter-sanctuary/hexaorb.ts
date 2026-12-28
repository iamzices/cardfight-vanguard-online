import { auto, cont, defineCards, when } from '#engine/abilities.ts';
import { soulBlast } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import { standRears } from '../phrases.ts';

const HEXAORB = { name: 'Hexaorb Sorceress' } satisfies Filter;

/** Hexaorb Sorceress: arrange the top of the deck, then let the drive checks do the work. */
export default defineCards({
  // Hexaorb Sorceress, "Aquamarine"
  'D-BT10/011': [
    cont('VC', (c) => c.alsoNamed(c.self, HEXAORB.name)),
    cont('VC', (c) => {
      if (!c.personaRode) return;
      c.give(c.self, { drive: 1 });
      c.rule('me', { triggerBonus: 10_000 });
    }),
    auto(
      when.driveChecks('VC', (e, c) => e.trigger !== null && e.attacker === c.self),
      { cost: [soulBlast(1)] },
      standRears,
    ),
  ],
});
