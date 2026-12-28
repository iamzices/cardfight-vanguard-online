import { auto, cont, defineCards, later, play, when } from '#engine/abilities.ts';
import { counterBlast, either, energyBlast, moveSelf, unless } from '#engine/costs.ts';
import { callIfPossible, hasClan, hasDivineSkill, playedOrder, replacesItself } from '../phrases.ts';

/** Cards of Lyrical Monasterio that fit into many decks. */
export default defineCards({
  // Dazzle Bubble Paradise, Precia
  'DZ-BT01/018': {
    abilities: [
      ...replacesItself(),
      auto(
        when.placed('RC'),
        { if: (c) => c.personaRode, cost: [either([counterBlast(1)], [energyBlast(3)])] },
        function* (c) {
          const unit = yield* c.choose(c.units(), { intent: 'help' });
          c.give(unit, { power: 5000 }, 'turn');
          c.later(
            'turnEnd',
            'toHand',
            unit.filter((uid) => uid !== c.vg),
          );
        },
      ),
    ],
    grants: { toHand: later((c) => c.toHand(c.targets)) },
  },
  // Joyance Delivery, Eldeel. Her first ability gives her the other two, unless the vanguard has a clan icon.
  'DZ-LBT02/016': [
    cont('RC', (c) => {
      if (hasClan(c)) c.flag(c.self, 'noAuto');
    }),
    auto(when.boosts(), { if: (c) => playedOrder(c) }, (c) => c.give(c.self, { power: 5000 }, 'battle')),
    auto(
      when.boostEnds(),
      { if: (c) => c.vgIs({ tag: 'dressup' }) || playedOrder(c), cost: [moveSelf('soul')] },
      (c) => void c.draw(),
    ),
  ],
  // High Five!
  'DZ-SS15/Re38': {
    abilities: [
      cont('drop', (c) => c.flag(c.self, 'playableFromPile'), { text: 0 }),
      play(
        {
          cost: [unless((c) => c.vgIs({ where: hasDivineSkill(c) }), counterBlast(1))],
        },
        function* (c) {
          c.toBind(c.self);
          c.draw();
          const called = yield* callIfPossible(c);
          if (c.vgGrade < 3) return;
          c.grant(called, 'farewell', 'turn');
          c.give(called, { power: 5000 }, 'turn');
        },
      ),
    ],
    grants: {
      farewell: auto(
        when.own('moved', (e) => e.from === 'circle'),
        function* (c) {
          c.give(yield* c.choose(c.units(), { intent: 'help' }), { power: 5000 }, 'turn');
        },
      ),
    },
  },
});
