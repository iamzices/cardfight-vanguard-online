import { type AutoAbility, act, auto, cont, defineCards, when } from '#engine/abilities.ts';
import { counterBlast, reveal, soulBlast, unless } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import { chooseColumn, rodeFromHand } from '../phrases.ts';

/**
 * "When this unit attacks, choose a column, [Stand] all of your rear-guards in that column, and they get [Power] +5000
 * until end of turn. If you persona rode this turn, choose two instead of one."
 */
const standsColumns = (text: number): AutoAbility =>
  auto(when.attacks('VC'), { text, limit: 'turn' }, function* (c) {
    const all: number[] = [];
    for (let n = c.personaRode ? 2 : 1; n > 0; n--)
      all.push(...(yield* chooseColumn(c, c.rears({ where: (uid) => !all.includes(uid) }))));
    c.stand(all);
    c.give(all, { power: 5000 }, 'turn');
  });

const AICHI = { tag: 'aichi icon' } satisfies Filter;

/** Aichi Sendou's cards, which know each other by his icon. */
export default defineCards({
  // Soul Saver Dragon
  'DZ-SS13/006': {
    partly: true,
    abilities: [
      act(
        'VC',
        { text: 2, limit: 'turn', cost: [counterBlast(1), soulBlast(1, { ...AICHI, grade: 3 })] },
        (c) => {
          c.grant(c.self, 'columns', 'turn');
          c.give(c.allUnits({ row: 'front' }), { power: 5000 }, 'turn');
        },
      ),
    ],
    grants: { columns: standsColumns(2) },
  },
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
