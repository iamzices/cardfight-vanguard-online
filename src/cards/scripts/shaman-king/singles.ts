import { auto, defineCards, when } from '#engine/abilities.ts';
import { restFrom } from '../phrases.ts';

/** Single cards of Shaman King: too few of a line for a file of their own, or of no line at all. */
export default defineCards({
  // Archangel, Michael
  'D-TB03/056': [
    auto(
      when.placed('RC'),
      {
        if: (c) => c.oppVgGrade >= 3,
        cost: [
          restFrom('Rest a unit with "Marco" in its card name', (c) =>
            c.units({ has: 'Marco', stand: true }),
          ),
        ],
      },
      function* (c) {
        const given = yield* c.choose([...c.asOpponent().hand(), ...c.oppRears()], {
          upTo: true,
          by: 'opp',
          intent: 'lose',
          verb: 'To drop',
          prompt: 'Put a card from your hand or a rear-guard into your drop, or take one damage instead?',
        });
        c.toDrop(given);
        const dropped = given.some((uid) =>
          (['discarded', 'retired'] as const).some((how) => c.pastOf(uid, how).length > 0),
        );
        if (!dropped) yield* c.dealDamage('opp', 1);
      },
    ),
  ],
});
