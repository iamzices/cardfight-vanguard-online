import { auto, defineCards, when } from '#engine/abilities.ts';
import { counterBlast, custom } from '#engine/costs.ts';
import { chooseAmong } from '../phrases.ts';

/** Lisciafael "Fantôme": two rear-guards go into the soul for every new one. */
export default defineCards({
  // Moonflower Stealth Princess, Lisciafael "Fantôme"
  'DZ-BT16/001': {
    partly: true,
    abilities: [
      auto(
        when.attacks('VC'),
        {
          text: 1,
          limit: 'turn',
          cost: [
            counterBlast(1),
            custom(
              'Put 2 or more rear-guards into soul',
              (c) => c.rears().length >= 2,
              function* (c) {
                const units = yield* c.choose(c.rears(), {
                  n: 5,
                  min: 2,
                  intent: 'lose',
                  prompt: 'Which units go into your soul?',
                });
                c.paid.toSoul.push(...units);
                c.toSoul(units);
              },
            ),
          ],
        },
        function* (c) {
          const pairs = Math.floor(c.paid.toSoul.length / 2);
          const found = yield* chooseAmong(c, c.deck(), { unit: true, has: 'Moonflower' }, { n: pairs });
          yield* c.call(found, { sameColumn: true });
          c.shuffle();
          c.give(c.allUnits({ row: 'front' }), { power: 5000 * pairs }, 'turn');
        },
      ),
    ],
  },
});
