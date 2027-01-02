import { auto, cont, defineCards, when } from '#engine/abilities.ts';
import { reveal, soulBlast, unless } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import { rodeFromHand } from '../phrases.ts';

const AICHI = { tag: 'aichi icon' } satisfies Filter;

/** Aichi Sendou's cards, which know each other by his icon. */
export default defineCards({
  // Little Sage, Marron
  'DZ-SS13/010': {
    partly: true,
    abilities: [
      auto(
        when.placed('VC'),
        {
          text: 1,
          cost: [unless(rodeFromHand, soulBlast(1)), reveal(1, 'rideDeck', { ...AICHI, grade: 3 })],
        },
        // Nobody is given an additional turn that early, so your next one comes after your opponent's.
        (c) => c.setMark(c.self, 'ridesFree', c.g.s.turn + 2),
      ),
      cont(
        'VC',
        (c) => {
          if (c.card(c.self).marks.ridesFree === c.g.s.turn) c.rule('me', { ridesFree: true });
        },
        { text: 1 },
      ),
    ],
  },
});
