import { act, auto, cont, defineCards, later, play, when } from '#engine/abilities.ts';
import { counterBlast, discard, moveSelf, restUnits, soulBlast } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import { chooseColumn } from '../phrases.ts';

const EUGENE: Filter = { has: 'Eugene' };
const HEAVY_ARTILLERY: Filter = { name: 'Heavy Artillery of Dust Storm, Eugene' };

/** Eugene: clear the opponent's rear-guards, then flood the field from the deck. */
export default defineCards({
  // Ambush Killsmoke
  'D-BT03/068': {
    abilities: [
      // Not offered under another vanguard, where paying for it would do nothing.
      play({ if: (c) => c.vgIs(HEAVY_ARTILLERY), cost: [counterBlast(1)] }, (c) => {
        c.give(c.vg, { power: 10_000 }, 'battle');
        c.later('battleEnd', 'ambush', c.battle!.boosters);
      }),
    ],
    grants: {
      ambush: later(function* (c) {
        c.retire(yield* c.choose(c.targets, { intent: 'harm' }));
      }),
    },
  },
  // Assault Bullet of Dust Storm, Oswald
  'D-BT07/017': [
    auto(
      when.boostEnds((e, c) => e.uid === c.vg && c.vgIs(EUGENE)),
      { if: (c) => c.oppVgGrade >= 3 && !c.oppRears().length, cost: [counterBlast(1), discard(1)] },
      (c) => {
        c.stand(c.vg);
        c.give(c.vg, { critical: 1 - c.critical(c.vg), drive: 1 - c.drive(c.vg) }, 'turn');
      },
    ),
  ],
  // Beautiful Bullet of Dust Storm, Jodi
  'D-BT07/055': [
    act('RC', { if: (c) => c.vgIs(EUGENE), cost: [soulBlast(1)], limit: 'turn' }, function* (c) {
      const units = c.drop({ normal: true, maxGrade: 2, sentinel: false });
      const prompt = 'Choose a unit to return to your deck';
      const card = yield* c.chooseOne(units, { intent: 'gain', verb: 'Return', prompt });
      if (card === null) return;
      const [pick] = yield* c.option(c.name(card), [
        'Put it on top of the deck',
        'Put it on the bottom of the deck',
      ]);
      if (pick === 0) c.toTop(card);
      else c.toBottom(card);
    }),
  ],
  // Fierce Bullet of Dust Storm, Nawfal
  'D-PR/160': [
    act('RC', { if: (c) => c.vgIs(EUGENE), cost: [moveSelf('bind')] }, function* (c) {
      const units = c.drop({ normal: true, sentinel: false });
      const cards = yield* c.choose(units, { n: 2, upTo: true, intent: 'gain' });
      const choices = ['Put them into soul', 'Put them on top of the deck'];
      const onTop = cards.length && c.retiredThisTurn(c.opp) && (yield* c.option(null, choices))[0] === 1;
      if (onTop) c.toTop(yield* c.arrange('The first card ends up on top', cards));
      else c.toSoul(cards);
    }),
  ],
  // Inferno of Dust Storm, Eugene
  'DZ-BT05/020': [
    cont('VC', (c) => c.alsoNamed(c.self, 'Heavy Artillery of Dust Storm, Eugene')),
    act('VC', { idle: (c) => !c.oppRears().length, cost: [restUnits(2)], limit: 'turn' }, function* (c) {
      c.retire(yield* chooseColumn(c, c.oppRears()));
    }),
    auto(when.attacksVanguard('VC'), { cost: [counterBlast(1), soulBlast(1)], limit: 'turn' }, function* (c) {
      const called = yield* c.dig({
        look: 5,
        filter: { unit: true, maxGrade: 3 },
        n: 2,
        into: 'call',
        sameColumn: true,
        others: 'shuffle',
      });
      c.give(c.self, { power: 5000 }, 'turn');
      if (c.oppVgGrade >= 3 && c.oppOpen().length >= 3) c.give(called, { power: 5000 }, 'turn');
    }),
  ],
});
