import { act, defineCards } from '#engine/abilities.ts';
import { counterBlast, custom, soulBlast } from '#engine/costs.ts';
import { hasAbility } from '#engine/text.ts';
import { bindMoons } from '../phrases.ts';

/** Aelquilibra "Fantôme": Products become units, and three of them give him another drive. */
export default defineCards({
  // Librate Battalion Commander, Aelquilibra "Fantôme"
  'DZ-BT14/010': [
    act(
      'VC',
      {
        limit: 'turn',
        cost: [
          custom(
            'Reveal up to 3 Products from hand',
            (c) => c.hand({ tag: 'product' }).length > 0,
            function* (c) {
              const cards = yield* c.choose(c.hand({ tag: 'product' }), {
                n: 3,
                min: 1,
                intent: 'gain',
                verb: 'Reveal',
              });
              c.reveal(cards);
              c.paid.reveal.push(...cards);
            },
          ),
        ],
      },
      (c) => {
        c.toOrderZone(c.paid.reveal);
        c.draw();
        if (c.paid.reveal.length >= 2) c.give(c.self, { power: 5000 }, 'turn');
      },
    ),
    act('VC', { cost: [counterBlast(1), soulBlast(1)], limit: 'turn' }, function* (c) {
      const products = yield* c.choose(c.orderZone({ tag: 'product', has: 'Librate' }), {
        n: c.oppVgGrade,
        upTo: true,
        distinct: 'name',
        intent: 'gain',
        verb: 'Operate',
      });
      for (const uid of products) c.raise('operated', uid, { by: c.self });
    }),
    act('VC', { cost: [bindMoons()], limit: 'turn' }, function* (c) {
      const units = yield* c.choose(c.rears({ where: (uid) => hasAbility(c.def(uid), 'Overcharge') }), {
        n: c.oppVgGrade,
        upTo: true,
        distinct: 'name',
        intent: 'help',
      });
      c.give(units, { power: 5000 }, 'turn');
      if (units.length >= 3) c.give(c.self, { drive: 1 }, 'turn');
    }),
  ],
});
