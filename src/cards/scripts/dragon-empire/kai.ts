import { auto, defineCards, when } from '#engine/abilities.ts';
import { counterBlast, either, moveSelf, soulBlast, unless } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import { isNewName, mayCallThis, perform, retireOne, rodeFromHand, vanguardPlaced } from '../phrases.ts';

const KAI = { tag: 'kai icon' } satisfies Filter;

/** Toshiki Kai's cards, which know each other by his icon. */
export default defineCards({
  // Berserk Dragon
  'DZ-SS14/008': {
    partly: true,
    abilities: [
      auto(
        when.placed('VC/RC', (_, c) => c.vgIs(KAI)),
        { text: 1, cost: [unless(rodeFromHand, either([counterBlast(1)], [soulBlast(2)]))] },
        function* (c) {
          yield* perform(c, {
            'Draw a card': () => void c.draw(),
            'Retire a rear-guard': () => retireOne(c),
          });
          if (c.vgGrade >= 3) c.give(c.self, { power: 5000 }, 'turn');
        },
      ),
    ],
  },
  // Dragon Knight, Nehalem
  'DZ-SS14/002': {
    partly: true,
    abilities: [
      auto(vanguardPlaced('drop', { ...KAI, minGrade: 3 }), { text: 2 }, function* (c) {
        const bindIt = moveSelf('bind');
        yield* perform(c, {
          'Call this card':
            isNewName(c) &&
            function* () {
              if (!(yield* mayCallThis(c)).length) return;
              c.give([c.vg, c.self], { power: 5000 }, 'turn');
            },
          'Bind this card to reduce a cost':
            bindIt.can(c) &&
            function* () {
              if (yield* c.mayPay([bindIt]))
                c.discount(c.vg, { counter: 1, kind: 'auto', once: true }, 'turn');
            },
        });
      }),
    ],
  },
});
