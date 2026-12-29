import { act, auto, defineCards, when } from '#engine/abilities.ts';
import { counterBlast, move, soulBlast } from '#engine/costs.ts';
import type { Query } from '#engine/query.ts';
import { byVanguard } from '../phrases.ts';

const RUBY = 'Truehearted Ruby';
const SAPPHIRE = 'Everlasting Sapphire';

/** "… according to the cards you [Soul-Blast] for your vanguard's ability or played this turn." */
const used = (c: Query, name: string): boolean =>
  c.past('orderPlayed', (e, then) => e.side === c.me && then.is({ name })).length > 0 ||
  c.past('paid', (e) => e.what === 'soul' && byVanguard(e, c) && e.cards.some((uid) => c.is(uid, { name })))
    .length > 0;

/** Wilista, who sings with her two gems. */
export default defineCards({
  // Scintillate Rays, Ophelia
  'D-LBT02/003': {
    partly: true,
    abilities: [
      auto(
        when.vanguardAttackEnds('RC', (_, c) => c.vgIs({ name: 'Prismagica, Wilista' })),
        { text: 1 },
        function* (c) {
          if (used(c, RUBY)) c.give(c.self, { power: 15_000 }, 'turn');
          if (!used(c, SAPPHIRE)) return;
          if (!(yield* c.mayPay([counterBlast(1), move(1, 'rears', 'bottom', { at: 'BC' })]))) return;
          c.stand(c.self);
          c.shuffle();
        },
      ),
    ],
  },
  // Festimagica, Wilista
  'D-SS05/013': {
    partly: true,
    abilities: [
      act('VC', { text: 2, limit: 'turn', cost: [soulBlast(1, { tag: 'gem' })] }, function* (c) {
        const paid = (name: string): boolean => c.paid.soul.some((uid) => c.is(uid, { name }));
        const sapphire = paid(SAPPHIRE);
        if (paid(RUBY)) c.give(c.self, { power: 15_000 }, 'turn');
        if (sapphire)
          yield* c.dig({ look: 5, filter: { unit: true }, n: 2, into: 'call', others: 'shuffle' });
      }),
    ],
  },
});
