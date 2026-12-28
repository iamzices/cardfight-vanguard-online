import { act, auto, cont, defineCards, play, when } from '#engine/abilities.ts';
import { counterBlast, discard, energyBlast, moveSelf, soulBlast } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import {
  callIfPossible,
  otherName,
  paidToVanguard,
  perform,
  retireOne,
  rodeUponBy,
  unmoved,
} from '../phrases.ts';

const OVERLORD: Filter = { has: 'Overlord' };

/** "Your card with the same card name as this card was not bound this turn." */
const noneBound = (c: Query): boolean =>
  !c.past('moved', (e, { card }) => e.side === c.me && e.to === 'bind' && card?.name === c.name(c.self))
    .length;

/** Dragonic Overlord: attack, stand up, attack again. */
export default defineCards({
  // Dragon Knight, Nehalem
  'D-BT02/027': [
    auto(rodeUponBy(OVERLORD), { if: unmoved }, (c) => c.call(c.self)),
    act('RC', { if: (c) => c.vgIs(OVERLORD), cost: [soulBlast(1)], limit: 'turn' }, (c) =>
      c.give([c.self, ...c.vanguards], { power: 5000 }, 'turn'),
    ),
  ],
  // Wind of the Apocalypse
  'D-BT04/072': [
    // The condition belongs to the effect, but without it the order does nothing, so it is not offered.
    play({ if: (c) => c.vgIs({ name: 'Dragonic Overlord' }) }, function* (c) {
      c.give(yield* c.choose(c.units(), { intent: 'help' }), { power: 20_000 }, 'battle');
    }),
  ],
  // Dragonic Overlord the End
  'D-BT05/001': [
    cont('VC', (c) => {
      if (!c.myTurn || !c.soul({ name: 'Dragonic Overlord' }).length) return;
      c.flag(c.self, 'driveCannotDrop');
      c.give(c.self, { power: 5000 });
    }),
    auto(when.attackEnds('VC'), { cost: [counterBlast(1), discard(2)], limit: 'turn' }, (c) => {
      c.stand(c.self);
      c.give(c.self, { drive: -1 }, 'turn');
    }),
  ],
  // Burning Horn Dragon
  'D-BT05/002': [
    auto(when.placed('RC'), { cost: [counterBlast(1)] }, function* (c) {
      const taken = yield* c.dig({ look: 7, filter: OVERLORD, into: 'hand', others: 'shuffle' });
      if (!taken.length) c.counterCharge(1);
    }),
    auto(
      when.vanguardAttacks('RC', (e, c) => c.is(e.uid, OVERLORD)),
      { ahead: true },
      (c) => c.give(c.self, { power: 5000 }, 'turn'),
    ),
  ],
  // Scarlet Flamme
  'D-PR/904': [
    play(function* (c) {
      c.draw();
      const called = yield* callIfPossible(c);
      const retired = yield* retireOne(c, { row: 'front' });
      if (!retired.length) c.give(called, { power: 5000 }, 'turn');
    }),
    act(
      'drop',
      {
        if: (c) => c.vgIs(OVERLORD) && noneBound(c),
        cost: [energyBlast(3), moveSelf('bind')],
      },
      function* (c) {
        const fromGrade2 = c.past('rodeUpon', (e, { card }) => e.side === c.me && card?.grade === 2).length;
        const canPersona = c.vgIs({ persona: true }) && !fromGrade2 && c.handSize > 0;
        yield* perform(c, {
          'Ride another Overlord from your deck': () =>
            c.search({ filter: { ...OVERLORD, unit: true, where: otherName(c, c.vg) }, into: 'ride' }),
          'Discard a card to activate persona ride':
            canPersona &&
            function* () {
              if (yield* c.mayPay([discard(1)])) c.personaRide();
            },
        });
      },
    ),
  ],
  // Dragritter, Halbe
  'D-SS05/Re40': [
    cont('hand', (c) => {
      if (c.vgIs(OVERLORD)) c.flag(c.self, 'doubleDiscard');
    }),
    auto(
      when.discarded((e, c) => paidToVanguard(e, c, OVERLORD)),
      { if: unmoved, may: true },
      (c) => c.call(c.self, { to: 'back', give: { power: 5000 } }),
    ),
  ],
});
