import { act, additionalEffect, auto, defineCards, when } from '#engine/abilities.ts';
import { counterBlast, either, energyBlast, moveSelf, soulBlast } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import {
  anyOf,
  duringMy,
  hasGrade3,
  otherName,
  replacesItself,
  revealGrade3,
  sendsOrderAhead,
  takeFromDrop,
} from '../phrases.ts';

const LIANORN_OR_MAGNOLIA: Filter = { has: ['Lianorn', 'Magnolia'] };

/** Cards of Stoicheia that fit into many decks. */
export default defineCards({
  // Source Dragon Deity of Blessings, Blessfavor
  'D-BT01/025': [
    additionalEffect(function* (c) {
      c.draw();
      c.give(yield* c.choose(c.units(), { intent: 'help' }), { critical: 1 }, 'turn');
      c.give(c.allUnits({ row: 'front' }), { power: 10_000 }, 'turn');
      if (c.damageCount > c.oppDamageCount) yield* c.heal();
    }),
  ],
  // Sea Rumble Brave Shooter
  'DZ-BT01/014': [
    ...replacesItself(),
    auto(
      when.placed('RC'),
      { if: (c) => c.personaRode, cost: [either([counterBlast(1)], [energyBlast(3)])] },
      function* (c) {
        const unit: Filter = { normal: true, maxGrade: 2, sentinel: false, where: otherName(c) };
        yield* takeFromDrop(c, anyOf(c, { order: true }, unit));
        yield* c.discard(1);
      },
    ),
  ],
  // Honest Rendition, Sinceriete
  'DZ-BT08/015': [
    auto(
      when.discarded(duringMy('ride')),
      { if: hasGrade3(LIANORN_OR_MAGNOLIA), cost: [either([soulBlast(1)], [energyBlast(3)])] },
      (c) => {
        revealGrade3(c, LIANORN_OR_MAGNOLIA);
        c.draw();
      },
    ),
    act(
      'drop',
      {
        if: (c) => c.vgIs({ ...LIANORN_OR_MAGNOLIA, minGrade: 3 }) && c.oppVgGrade >= 3,
        cost: [moveSelf('bottom')],
      },
      function* (c) {
        const units = yield* c.choose(c.rears(), { intent: 'help' });
        c.original(units, { power: c.personaRode ? 20_000 : 15_000 }, 'turn');
      },
    ),
  ],
  // Fairy of Flower-nectar, Coutir
  'DZ-BT02/037': [sendsOrderAhead()],
});
