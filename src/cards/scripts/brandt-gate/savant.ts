import { auto, defineCards, when } from '#engine/abilities.ts';
import { counterBlast } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';

const BODY: Filter = { name: 'Demonic Beast Alchemix Body, Ubermensch', token: true };
const GENOMEGEL: Filter = { race: 'Genomegel' };

/** Zorga, with beasts that become one body (Alchemix). */
export default defineCards({
  // Savant of Taboo, Zorga "Fantôme"
  'DZ-BT13/008': {
    partly: true,
    abilities: [
      auto(
        when.attacks('VC'),
        {
          text: 1,
          idle: (c) =>
            !c.bind({ tag: 'crimson moon' }).length &&
            (!c.rears(BODY).length || c.choosable(c.rears(GENOMEGEL), 'name') < 2),
          cost: [counterBlast(1)],
        },
        function* (c) {
          const parts = yield* c.choose(c.rears(GENOMEGEL), {
            any: true,
            distinct: 'name',
            intent: 'help',
            verb: 'Choose',
            prompt: 'Choose what becomes one body',
          });
          const [body] = parts.length >= 2 ? yield* c.choose(c.rears(BODY), { intent: 'help' }) : [];
          if (body !== undefined) c.alchemix(parts, body);
          const moons = c.bind({ tag: 'crimson moon' }).length;
          const strong = [c.self, ...(body === undefined ? [] : [body])];
          if (moons) c.give(strong, { power: moons >= 3 ? 10_000 : 5000 }, 'turn');
        },
      ),
    ],
  },
});
