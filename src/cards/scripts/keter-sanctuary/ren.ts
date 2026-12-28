import { auto, defineCards, when } from '#engine/abilities.ts';
import { counterBlast, either, energyBlast, soulBlast } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import { rearStood, retireOne } from '../phrases.ts';

const REN = { tag: 'ren icon' } satisfies Filter;
const led = (c: Query): boolean => c.vgIs(REN);
const LOOKED = 'own looked by Badhabh';

/** Ren Suzugamori's cards, which know each other by his icon. */
export default defineCards({
  // Blaster Dark
  'DZ-BT15/034': {
    partly: true,
    abilities: [
      auto(
        when.placed('VC/RC'),
        { text: 1, if: led, cost: [either([counterBlast(1)], [energyBlast(3)])] },
        function* (c) {
          yield* retireOne(c);
          if (c.on('placed').circle === 'V') c.draw();
          c.rule('me', { rideOnly: [{ tag: REN.tag }] }, 'fight');
        },
      ),
      auto(
        when.vanguardAttacks('RC', (_, c) => c.vgIs({ ...REN, minGrade: 3 })),
        {
          text: 2,
          if: (c) => !rearStood(c, 'battle'),
          idle: (c) => c.is(c.self, { stand: true }),
          cost: [soulBlast(1)],
        },
        (c) => {
          const stood = c.stand(c.self).length > 0;
          const retired = c.past(
            'retired',
            (e) => e.circle !== null && e.by?.side === c.me && e.by.uid === c.vg,
          );
          if (stood && retired.length >= 2) c.flag(c.self, 'drives', 'turn');
        },
      ),
    ],
  },
  // Dark Mage, Badhabh Caar
  'DZ-BT15/054': {
    partly: true,
    abilities: [
      auto(
        when.placedFrom('hand', 'VC/RC'),
        { text: 3, if: (c) => led(c) && !c.turn(LOOKED) },
        function* (c) {
          c.count(LOOKED);
          yield* c.dig({ look: 5, filter: { ...REN, unit: true }, into: 'call', others: 'shuffle' });
        },
      ),
    ],
  },
});
