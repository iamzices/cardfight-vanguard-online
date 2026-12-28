import { act, auto, defineCards, when } from '#engine/abilities.ts';
import { counterBlast, energyBlast, move, restSelf } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import { searchDeckOr } from '../phrases.ts';
import { BASE, enteredThisTurn } from './common.ts';

const ROBO: Filter = { has: 'Dimensional Robo' };
const DAIYUSHA_3: Filter = { has: 'Daiyusha', minGrade: 3 };
const DAIKAISER_3: Filter = { has: 'Daikaiser', minGrade: 3 };
const DAIYUSHA: Filter = { name: 'Super Dimensional Robo, Daiyusha' };
const GOYUSHA: Filter = { name: 'Dimensional Robo, Goyusha' };

/** "When this unit is placed on (RC) from soul by your card's ability". */
const fromSoul = when.placedFrom('soul', 'RC', (e, c) => e.by?.side === c.me);

/** Dimensional Robo: fill the soul with robots and call them out of it when they matter. */
export default defineCards({
  // Super Dimensional Robo, Daiyusha
  'DZ-BT03/011': [
    auto(when.attacks('VC'), { cost: [counterBlast(1)], limit: 'turn' }, function* (c) {
      c.draw();
      if (c.oppVgGrade < 3) return;
      const team = yield* c.choose(c.allUnits(ROBO), {
        any: true,
        distinct: 'name',
        intent: 'help',
        prompt: 'Choose any number of Dimensional Robos with different names',
      });
      c.give(team, { power: 5000 }, 'turn');
    }),
    auto(when.attackEnds('VC'), { cost: [move(1, 'hand', 'soul')], limit: 'turn' }, function* (c) {
      c.stand(c.self);
      c.give(c.self, { drive: -2 }, 'turn');
      if (c.bind(GOYUSHA).length || !c.personaRode) return;
      if (yield* c.mayPay([move(1, 'soul', 'bind', GOYUSHA)])) c.give(c.self, { drive: 1 }, 'turn');
    }),
  ],
  // Super Dimensional Fortress, Daibase
  'DZ-BT03/073': [
    act('order', { if: (c) => c.vgIs(ROBO), cost: [restSelf()] }, function* (c) {
      c.energyCharge(1);
      const small = { ...ROBO, maxGrade: 2 };
      if (enteredThisTurn(c, (e) => e.uid === c.self)) yield* searchDeckOr(c, ['drop'], small, 'soul');
      else c.toSoul(yield* c.choose(c.drop(small), { upTo: true, intent: 'gain' }));
    }),
    act(
      'order',
      {
        if: (c) => c.vgIs(ROBO),
        idle: (c) => !c.soul({ ...ROBO, unit: true, maxGrade: 2 }).length,
        cost: [energyBlast(2), restSelf()],
      },
      (c) => c.callFrom(c.soul({ ...ROBO, maxGrade: 2 }), { upTo: true }),
    ),
  ],
  // Dimensional Robo, Daibattles
  'DZ-BT03/107': [
    act(
      'soul',
      {
        if: (c) =>
          c.vgIs({ name: 'Dimensional Robo, Daidragon' }) &&
          c.oppVgGrade >= 2 &&
          c.rideDeck(DAIYUSHA).length > 0 &&
          ['Dimensional Robo, Goyusha', 'Dimensional Robo, Dailander', 'Dimensional Robo, Daimariner'].every(
            (name) => c.soul({ name }).length > 0,
          ),
        cost: [move(1, 'hand', 'soul')],
        limit: 'turn',
      },
      function* (c) {
        const prompt = 'Ride Daiyusha?';
        const card = yield* c.chooseOne(c.rideDeck(DAIYUSHA), {
          upTo: true,
          intent: 'gain',
          verb: 'Ride',
          prompt,
        });
        if (card !== null) c.ride(card);
      },
    ),
    auto(fromSoul, { if: (c) => c.vgIs(DAIYUSHA_3) && c.oppVgGrade >= 3 }, (c) =>
      c.original(c.vg, { critical: 2 }, 'turn'),
    ),
  ],
  // Dimensional Robo, Dailander
  'DZ-BT03/108': [
    auto(when.placed('VC'), (c) => c.search({ filter: BASE, into: 'hand' })),
    auto(fromSoul, { if: (c) => c.vgIs(DAIYUSHA_3) }, (c) =>
      c.give([...c.vanguards, c.self], { power: 5000 }, 'turn'),
    ),
  ],
  // Dimensional Robo, Kaisergrader
  'DZ-BT09/086': [
    auto(when.placed('VC'), (c) => c.search({ filter: BASE, into: 'hand' })),
    auto(fromSoul, { if: (c) => c.vgIs(DAIKAISER_3) }, (c) =>
      c.give([...c.vanguards, c.self], { power: 5000 }, 'turn'),
    ),
  ],
});
