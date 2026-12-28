import { act, auto, cont, defineCards, when } from '#engine/abilities.ts';
import { counterBlast, custom, moveSelf, soulBlast } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import { byVanguard, duringMy, hasGrade3, mayCallThis, revealGrade3, standRears } from '../phrases.ts';
import { calledByVanguard } from './common.ts';

const ALDEN: Filter = { has: 'Alden' };
const ALDEN_3: Filter = { has: 'Alden', minGrade: 3 };

/**
 * "When this unit is rode upon, [COST][reveal three cards with different grades from hand], look at the top
 * five cards of your deck, choose up to one grade N or less unit card from among them, call it to (RC), and
 * shuffle the deck. If you did not call a card, you may call this card to (RC)."
 */
const threeGrades = (maxGrade: number) =>
  auto(
    when.rodeUpon(),
    {
      cost: [
        custom(
          'Reveal 3 cards of different grades',
          (c) => c.choosable(c.hand(), 'grade') >= 3,
          function* (c) {
            const prompt = 'Reveal 3 cards of different grades';
            const cards = yield* c.choose(c.hand(), {
              n: 3,
              distinct: 'grade',
              intent: 'arrange',
              verb: 'Reveal',
              prompt,
            });
            c.paid.reveal.push(...c.reveal(cards));
          },
        ),
      ],
    },
    function* (c) {
      const filter = { unit: true, maxGrade };
      const called = yield* c.dig({ look: 5, filter, into: 'call', others: 'shuffle' });
      if (!called.length) yield* mayCallThis(c);
    },
  );

/** Alden: call units over your own, return them to hand and call them again. */
export default defineCards({
  // Sword That Connects Heaven and Earth, Alden
  'D-BT13/011': [
    act('VC', { cost: [counterBlast(1), soulBlast(1)], limit: 'turn' }, function* (c) {
      const called = yield* c.callFrom(c.hand({ maxGrade: 3 }), { upTo: true });
      if (called.length) c.draw(2);
    }),
    auto(
      when.attacks('VC'),
      { if: (c) => c.distinct(c.rears(), 'grade') >= 3, cost: [soulBlast(1)] },
      function* (c) {
        const prompt = 'Choose a rear-guard to return to your hand';
        const back = yield* c.chooseOne(c.rears(), { intent: 'lose', verb: 'Return', prompt });
        if (back === null) return;
        const limit = c.def(back).grade;
        c.toHand(back);
        yield* c.callFrom(c.hand({ maxGrade: limit }), {
          n: 2,
          upTo: true,
          together: (a, b) => c.grade(a) + c.grade(b) <= limit,
          sameColumn: true,
        });
      },
    ),
  ],
  // Clearsky Knight, Soudios
  'D-BT13/083': [threeGrades(2)],
  // Knight of Heavenly Lasting, Tranquilia
  'D-BT13/087': [threeGrades(1)],
  // Knight of Heavenly Pitch, Percel
  'DZ-BT01/041': [
    auto(
      when.boostEnds((_, c) => c.is(c.self, { at: 'BC' })),
      { if: (c) => c.oppVgGrade >= 3, cost: [counterBlast(1), moveSelf('soul')] },
      function* (c) {
        const placed = calledByVanguard(c, ALDEN, 'battle').length;
        const stood = yield* standRears(c, c.rears({ stand: false }), placed);
        if (stood.length === 2 && (yield* c.confirm('Draw a card?'))) c.draw();
      },
    ),
  ],
  // Destined One of Protection, Alden
  'DZ-BT04/010': [
    cont('VC', (c) =>
      c.reroute(c.rears(), (_to, _by, successor) =>
        successor?.by?.uid === c.self && successor.by.side === c.me ? { to: 'hand' } : null,
      ),
    ),
    auto(when.attacks('VC'), { cost: [counterBlast(1)] }, function* (c) {
      c.draw();
      const called = yield* c.callFrom(c.hand(), { upTo: true });
      c.flag(called, 'cannotBeRetired', 'opponentTurn');
      c.give(called, { power: 10_000 }, 'opponentTurn');
    }),
    act('VC', { cost: [soulBlast(1)], limit: 'divine' }, function* (c) {
      const called = yield* c.dig({ look: 7, n: 2, into: 'call', others: 'shuffle' });
      c.flag(called, 'cannotBeRetired', 'opponentTurn');
    }),
  ],
  // Knight of Heavenly Impetus, Deilpracie
  'DZ-BT05/034': [
    auto(
      when.placed('RC', (e, c) => byVanguard(e, c, ALDEN)),
      function* (c) {
        const onUnit = c.on('placed').previous !== undefined;
        const unit = yield* c.choose(c.units({ other: true }), { intent: 'help' });
        c.give(unit, { power: onUnit ? 10_000 : 5000 }, 'turn');
      },
    ),
    cont('GC', (c) => {
      if (c.vgIs(ALDEN_3)) c.give(c.self, { shield: 5000 });
    }),
  ],
  // Gigantech Venerator
  'DZ-BT13/044': [
    auto(
      when.discarded(duringMy('ride')),
      { if: (c) => c.vgGrade >= 2 && hasGrade3(ALDEN)(c), cost: [soulBlast(1)] },
      (c) => {
        revealGrade3(c, ALDEN);
        return c.call(c.self);
      },
    ),
    auto(when.placed('RC'), { text: 2, if: (c) => c.vgIs(ALDEN_3) }, (c) => {
      const power = byVanguard(c.on('placed'), c, ALDEN_3) ? 10_000 : 5000;
      c.give(c.self, { power, shield: 5000 }, 'turn');
    }),
    auto(when.guards(), { text: 2, if: (c) => c.vgIs(ALDEN_3) }, (c) =>
      c.give(c.self, { power: 5000, shield: 5000 }, 'turn'),
    ),
  ],
});
