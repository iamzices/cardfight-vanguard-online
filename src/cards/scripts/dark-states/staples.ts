import { type Ability, auto, defineCards, play, when } from '#engine/abilities.ts';
import { energyBlast, soulBlast } from '#engine/costs.ts';
import {
  alsoRegardedAs,
  anyOf,
  callOrTake,
  chooseAmong,
  helpAttacked,
  moveFrom,
  playedOrder,
  sendsOrderAhead,
} from '../phrases.ts';

/** "When your card is put into soul by [Soul-Charge], …, this unit gets [Power] +5000", for each of the cards. */
const swirling = (): Ability[] => [
  auto(when.placed('RC'), (c) => void c.soulCharge(1)),
  auto(
    when.event('soulCharged', 'RC', (e, c) => e.side === c.me),
    { if: (c) => c.vgGrade >= 3 },
    (c) => c.give(c.self, { power: 5000 * c.on('soulCharged').cards.length }, 'turn'),
  ),
];

/** Cards of the Dark States that fit into many decks. */
export default defineCards({
  // Brainwash Swirler
  'D-BT04/006': swirling(),
  // "100% Pascal-sensei" Pascal-sensei
  'DZ-SS05/CR04': [...alsoRegardedAs('Brainwash Swirler'), ...swirling()],
  // Famed Blazing Demonic Lady, Oriens
  'D-BT11/FFR06': [
    auto(
      when.placed('RC', (e, c) => e.by === null || c.def(e.by.uid).kind !== 'unit'),
      { if: (c) => playedOrder(c, (card) => card.order === 'normal'), cost: [soulBlast(1)] },
      function* (c) {
        const maxGrade = c.vgGrade;
        const fits = anyOf(c, { unit: true, maxGrade }, { order: 'normal', maxGrade });
        const [card] = yield* chooseAmong(c, c.top(5), fits, {
          verb: 'Choose',
          prompt: 'Choose a unit to call or a normal order for your hand',
        });
        if (card !== undefined) yield* callOrTake(c, card, { unit: true });
        c.shuffle();
      },
    ),
    auto(when.attacksGrade('RC', 3), { cost: [soulBlast(3)] }, (c) => {
      c.draw();
      c.give(c.self, { power: 5000 }, 'turn');
    }),
  ],
  // Future Discontinuing Evil Thoughts
  'DZ-BT05/085': [
    play(
      {
        cost: [
          energyBlast(2),
          moveFrom(
            'Put a card from soul into drop',
            (c) => c.soul({ where: (uid) => c.def(uid).nation === 'dark-states' }),
            'drop',
          ),
        ],
      },
      function* (c) {
        const grade = Math.max(0, ...c.paid.other.map((uid) => c.valuesPaid(uid).grade));
        yield* helpAttacked(c, (c.oppGzone({ up: true }).length ? 10_000 : 5000) * grade);
      },
    ),
  ],
  // Avarice Wrester
  'DZ-BT02/025': [sendsOrderAhead()],
});
