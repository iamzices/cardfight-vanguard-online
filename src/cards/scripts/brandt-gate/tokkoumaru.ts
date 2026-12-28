import { auto, defineCards, when } from '#engine/abilities.ts';
import { move } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import { sameName } from '../phrases.ts';

const TOKKOUMARU: Filter = { has: 'Tokkoumaru' };

/** Tokkoumaru: machines wait in the Toy Hangar until he overdrives. */
export default defineCards({
  // Tokkoumaru, Overdrive Stark
  'DZ-BT16/007': {
    partly: true,
    abilities: [
      auto(
        when.placed('VC', (e, c) => !!e.by && c.is(e.by.uid, TOKKOUMARU)),
        { text: 2 },
        function* (c) {
          const again = 'Stand once more after an attack';
          const three = 'Bind a copy from hand to attack up to three times';
          const copies: Filter = { where: (uid) => sameName(c, uid, c.self) };
          const canBind = c.personaRode && c.hand(copies).length > 0;
          const [pick] = yield* c.option(c.name(c.self), canBind ? [again, three] : [again]);
          if (pick === 0) c.grant(c.self, 'again', 'turn');
          else if (yield* c.mayPay([move(1, 'hand', 'bind', copies)])) {
            c.set(c.self, { drive: 1 }, 'turn');
            c.flag(c.self, 'attacksThrice', 'turn');
          }
        },
      ),
    ],
    grants: {
      again: auto(when.attackEnds('VC'), { limit: 'turn' }, (c) => {
        c.stand(c.self);
        c.give(c.self, { drive: -2 }, 'turn');
      }),
    },
  },
});
