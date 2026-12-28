import { auto, cont, defineCards, later, when } from '#engine/abilities.ts';
import { discard, energyBlast } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';

const PRISONER: Filter = { tag: 'prisoner' };

/** The prisoners of Gehenasia. */
export default defineCards({
  // Torrent of Great Sin, Seza
  'DZ-BT17/004': {
    partly: true,
    abilities: [cont('VC', (c) => c.rule('me', { chargedAsWell: PRISONER }), { text: 1 })],
  },
  // Secret Great Sin Heroine, Myun
  'DZ-BT17/019': {
    partly: true,
    abilities: [
      auto(when.attacks('VC'), { text: 3, limit: 'turn', cost: [discard(1)] }, function* (c) {
        const unit = yield* c.choose(c.rears({ normal: true }), { intent: 'help', verb: 'Stand' });
        c.stand(unit);
        c.grant(unit, 'lastDance', 'turn');
      }),
    ],
    grants: {
      lastDance: auto(when.attacks('RC'), (c) => {
        c.give(c.self, { power: 10_000 }, 'battle');
        c.later('turnEnd', 'leaves', c.self);
      }),
      sinastery: later(function* (c) {
        if (!(yield* c.mayPay([energyBlast(3)]))) return;
        const [unit] = yield* c.choose(c.oppRears(), {
          intent: 'harm',
          prompt: 'Which unit turns on its vanguard?',
        });
        if (unit === undefined) return;
        c.flag(unit, ['noAct', 'noAuto', 'noCont'], 'turn');
        c.give(unit, { power: 5000 * c.oppVgGrade }, 'turn');
        c.dominate(unit, 'vanguard');
        c.later('battleEnd', 'leaves', unit);
      }),
      leaves: later((c) => c.toBottom(c.targets)),
    },
  },
});
