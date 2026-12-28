import { act, cont, defineCards } from '#engine/abilities.ts';
import { soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import type { TriggerKind } from '#engine/types.ts';
import { removeKin } from '../phrases.ts';

const icons = (c: Query): TriggerKind[] => [
  ...new Set(c.bind({ up: true }).flatMap((uid) => c.def(uid).trigger ?? [])),
];
/** "Choose up to one trigger unit from your drop, bind it". */
function* omen(c: Ctx): Flow {
  c.toBind(yield* c.choose(c.drop({ trigger: true }), { upTo: true, intent: 'arrange', verb: 'Bind' }));
}
/** Triggers of the kinds that lie in the bind zone give no [Power]. */
const nothing = (c: Query) => ({ triggersGive: Object.fromEntries(icons(c).map((icon) => [icon, 0])) });

/** Ominagruzio: every trigger in the bind zone is one that no longer helps the opponent. */
export default defineCards({
  // Evil Eye Dragon, Ominagruzio
  'D-BT12/FFR04': {
    partly: true,
    abilities: [
      act('VC', { text: 2, cost: [soulBlast(1)], limit: 'turn' }, function* (c) {
        yield* omen(c);
        c.rule('opp', nothing(c), 'turn');
      }),
    ],
  },
  // Evil Eye Dragon Emperor, Ominagruzio Masques
  'D-BT12/FFR05': {
    partly: true,
    abilities: [
      act('VC', { text: 2, cost: [removeKin('Ominagruzio')], limit: 'turn' }, function* (c) {
        yield* omen(c);
        c.gain('curse', 'turn');
      }),
    ],
    grants: {
      curse: cont('VC', (c) => {
        const kinds = icons(c);
        if (!kinds.length) return;
        c.rule('opp', nothing(c));
        c.give(c.oppGuardians({ trigger: kinds }), { shield: -5000 });
      }),
    },
  },
});
