import { auto, defineCards, when } from '#engine/abilities.ts';
import { energyBlast, move } from '#engine/costs.ts';

const COREKAISER = { name: 'Dimensional Robo, Corekaiser' };

/** Daikaiser: he breaks through whatever is put in his way. */
export default defineCards({
  // Super Dimensional Robo, Daikaiser
  'DZ-BT09/008': {
    partly: true,
    abilities: [
      auto(
        when.attacks('VC', (e) => !e.boosters.length),
        { text: 2, cost: [energyBlast(3)], limit: 'turn' },
        function* (c) {
          c.grant(c.self, 'break', 'battle');
          if (!c.bind(COREKAISER).length && (yield* c.mayPay([move(1, 'soul', 'bind', COREKAISER)])))
            c.grant(c.self, 'core', 'battle');
        },
      ),
    ],
    grants: {
      break: auto(when.own('driveStep'), function* (c) {
        const guards = c.oppGuardians({ where: (uid) => c.def(uid).trigger !== 'over' });
        c.retire(yield* c.choose(guards, { intent: 'harm', verb: 'Retire' }));
      }),
      // "All of that unit's effects with "cannot be hit" are nullified."
      core: auto(
        when.event('retired', 'VC', (e, c) => e.side === c.opp && e.circle === null && e.by?.uid === c.self),
        (c) => c.g.expire((m) => m.source === c.event!.uid && !!m.flags?.includes('cannotBeHit')),
      ),
    },
  },
});
