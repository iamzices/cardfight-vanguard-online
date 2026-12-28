import { act, additionalEffect, auto, cont, defineCards, later, note, when } from '#engine/abilities.ts';
import { counterBlast, soulBlast } from '#engine/costs.ts';
import { isNewName, isOldSchool, perform, sendsOrderAhead, vanguardPlaced } from '../phrases.ts';
import { arrest, enteredThisTurn, held } from './common.ts';

/** Cards of Brandt Gate that fit into many decks. */
export default defineCards({
  // Star Dragon Deity of Infinitude, Eldobreath
  'D-BT01/019': [
    additionalEffect((c) => {
      for (const u of c.allUnits({ row: 'front' }))
        c.give(u, { power: c.power(u), critical: c.critical(u) }, 'turn');
    }),
  ],
  // Aurora Battle Princess, Lifle Royar
  'D-BT12/026': [
    cont('RC', (c) => {
      if (c.myTurn && held(c) >= 2) c.give(c.self, { power: 5000 });
    }),
    act(
      'RC',
      {
        if: (c) => enteredThisTurn(c, (e) => c.card(e.uid).owner === c.opp),
        cost: [counterBlast(1)],
        limit: 'turn',
      },
      function* (c) {
        yield* arrest(c);
        yield* c.dig({
          look: 5,
          filter: { unit: true, maxGrade: c.vgGrade },
          into: 'call',
          others: 'shuffle',
        });
      },
    ),
  ],
  // Blitz Staff, Muna
  'DZ-SS01/FFR06': [
    cont('RC', (c) => {
      if (c.orderZone().length < 3) return;
      c.flag(c.self, 'resist');
      c.give(c.self, { power: 5000 });
    }),
    auto(
      when.event(
        'placed',
        'RC',
        // Units leave your order zone by the abilities of cards on your side, even when prisoners pay their way out.
        (e, c) =>
          e.from === 'order' &&
          e.circle !== 'V' &&
          e.by !== null &&
          c.card(e.by.uid).side === c.me &&
          c.phase === 'main',
      ),
      { cost: [soulBlast(1)], limit: 'turn' },
      (c) => void c.draw(),
    ),
  ],
  // Glory Maker
  'DZ-BT06/011': {
    abilities: [
      note(),
      auto(
        vanguardPlaced('drop', { minGrade: 3 }),
        { text: 2, may: true, if: (c) => isOldSchool(c) && isNewName(c) },
        function* (c) {
          yield* c.call(c.self, { to: 'back' });
        },
      ),
      auto(when.boosts(), { text: 3, if: (c) => isOldSchool(c) && c.vgGrade >= 3 }, function* (c) {
        if (!(yield* c.confirm('Restrict how your opponent guards, and retire this unit after the battle?')))
          return;
        yield* perform(c, {
          'No blitz orders': () => c.rule('opp', { noBlitz: true }, 'battle'),
          'Two or more cards at a time from hand': () => c.rule('opp', { guardAtLeast: 2 }, 'battle'),
        });
        c.later('battleEnd', 'leaves', c.self);
      }),
    ],
    grants: { leaves: later((c) => void c.retire(c.targets)) },
  },
  // Pantera the Slasher
  'DZ-BT02/030': [sendsOrderAhead()],
});
