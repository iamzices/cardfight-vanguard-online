import { auto, cont, defineCards, when } from '#engine/abilities.ts';
import { counterBlast, moveSelf } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import { fromRear, sendsOrderAhead } from '../phrases.ts';

/** Whether two or more rear-guards left together; an originalDress that went along does not count. */
const movedTogether = (c: Ctx): boolean => {
  const { together } = c.on('moved');
  const rears = c.past('moved', (e) => e.to === 'soul' && fromRear(e) && together.includes(e.uid));
  return new Set(rears.map((e) => e.uid)).size >= 2;
};

/** Cards of the Dragon Empire that fit into many decks. */
export default defineCards({
  // Meteor Flare Dragon
  'D-BT07/002': [
    auto(when.placed('RC'), function* (c) {
      // [Boost] and [Intercept] are continuous abilities as well.
      c.flag(c.oppRears(), ['noCont', 'cannotBoost', 'cannotIntercept'], 'turn');
      const column = c.oppColumn(c.self, { without: 'resist' }).filter((u) => u !== c.oppVg);
      if (yield* c.mayPay([counterBlast(1)], !column.length))
        c.retire(yield* c.choose(column, { intent: 'harm' }));
    }),
    cont('RC', (c) => {
      if (c.myTurn && c.oppVgGrade >= 3 && !c.oppRears().length) c.give(c.self, { power: 10_000 });
    }),
  ],
  // Dragritter, Nirmihn
  'DZ-BT08/003': [
    auto(when.placed('RC'), { cost: [counterBlast(1)] }, function* (c) {
      const taken = yield* c.dig({ look: 7, filter: { minGrade: 3 }, into: 'hand', others: 'shuffle' });
      if (!taken.length) c.counterCharge(1);
    }),
    cont('RC', (c) => {
      const lost =
        c.retiredThisTurn(c.opp) > 0 ||
        c.past('moved', (e) => e.side === c.opp && fromRear(e) && e.to === 'bind').length > 0;
      if (lost) c.give(c.self, { power: 5000 });
    }),
  ],
  // Stealth Dragon, Tsukuyodachi
  'DZ-SS01/Re02': [
    auto(
      when.movedTo('soul', (e, c) => c.myTurn && (e.from === 'deck' || fromRear(e))),
      { cost: [moveSelf('bind')] },
      (c) => void c.soulCharge(1),
    ),
    auto(
      // Once for the whole group, however many units it has.
      when.event(
        'moved',
        'bind',
        (e, c) => c.myTurn && e.side === c.me && e.to === 'soul' && fromRear(e) && e.uid === e.together[0],
      ),
      { if: (c) => c.unmoved && movedTogether(c), cost: [counterBlast(1)] },
      (c) => c.call(c.self, { open: true }),
    ),
  ],
  // Dancing Princess of Elegant Flames, Justina
  'DZ-BT02/021': [sendsOrderAhead()],
});
