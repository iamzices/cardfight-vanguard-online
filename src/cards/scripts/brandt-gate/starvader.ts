import { auto, cont, defineCards, later, when } from '#engine/abilities.ts';
import { energyBlast, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Query } from '#engine/query.ts';
import { wasByNamesake } from '../phrases.ts';

/** "If you have a vanguard with "Star-vader" in its card name, this card gets …". */
const led = (c: Query): boolean => c.vgIs({ has: 'Star-vader' });
/** "If your rear-guard did not [Stand] by the ability of your card with the same card name as this unit this turn". */
const isFirst = (c: Ctx): boolean =>
  !c.past('stood', (e, then) => e.side === c.me && e.by?.side === c.me && wasByNamesake(c, then)).length;

/** Star-vaders: locked rear-guards, and what follows from them. */
export default defineCards({
  // Star-vader, Infinite Zero Dragon
  'DZ-BT15/009': {
    abilities: [
      cont('VC/RC/GC', (c) => {
        if (!led(c)) return;
        c.flag(c.self, 'intercept');
        c.give(c.self, { shield: 10_000 });
      }),
      auto(when.placed('RC'), { text: 2, if: led }, function* (c) {
        const amount = c.damageCount >= 4 || c.personaRode ? 2 : 1;
        if (amount === 2 && c.soul().length >= 2 && (yield* c.mayPay([soulBlast(2)])))
          return yield* seal(c, 2);
        if (yield* c.mayPay([soulBlast(1)])) yield* seal(c, 1);
      }),
      auto(when.attacks('RC'), { text: 3, if: led }, (c) => {
        const { length } = c.oppLocked;
        if (length) c.give(c.self, { power: length >= 2 ? 10_000 : 5000 }, 'battle');
      }),
      auto(
        when.vanguardAttacks('RC', (_, c) => c.vgGrade >= 3 && led(c)),
        { text: 4, limit: 'turn', if: isFirst, cost: [energyBlast(3)] },
        (c) => void c.stand(c.self),
      ),
    ],
    grants: { unlocks: later((c) => void c.unlock(c.targets)) },
  },
  // Star-vader, Chaos Breaker Dragon
  'DZ-BT15/010': {
    partly: true,
    abilities: [
      auto(
        when.event('unlocked', 'VC', (e, c) => e.side === c.opp && c.phase === 'end'),
        { text: 3, limit: 'turn', cost: [soulBlast(1, { has: 'Star-vader' })] },
        (c) => {
          c.draw();
          const freed = c.past('unlocked', (e, { life }) => c.card(e.uid).life === life);
          c.retire(freed.map((e) => e.uid).filter((uid) => c.card(uid).side === c.opp && c.onField(uid)));
        },
      ),
    ],
  },
});

/**
 * "Choose one of your opponent's rear-guards", or up to two, "and lock it. At the end of that turn, unlock that card."
 */
function* seal(c: Ctx, n: 1 | 2) {
  const locked = c.lock(yield* c.choose(c.oppRears(), { n, upTo: n === 2, intent: 'harm', verb: 'Lock' }));
  if (locked.length) c.later('turnEnd', 'unlocks', locked);
}
