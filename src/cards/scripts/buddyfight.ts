import { auto, cont, defineCards, later, when } from '#engine/abilities.ts';
import { counterBlast, move } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import { BUDDY_GAUGE } from '#engine/state.ts';
import { attacking } from './phrases.ts';

const PILLARS: Filter = { race: '72 Pillars', sentinel: false };

export default defineCards({
  // Give the Whole World a Spark, Tetsuya Kurodake
  'DZ-TB01/009': {
    partly: true,
    abilities: [
      // The other price is this one and two cards from drop, so that is all there is left to ask for.
      auto(when.attacks('VC'), { text: 3, cost: [counterBlast(1)] }, function* (c) {
        const callable: Filter = { ...PILLARS, maxGrade: 1 };
        const paidMore = c.oppVgGrade >= 3 && (yield* c.mayPay([move(2, 'drop', 'bottom', PILLARS)]));
        yield* c.callFrom(c.drop(callable), paidMore ? { n: 2 } : { upTo: true });
      }),
    ],
  },
  // Secret Sword, Lethal Formation
  'DZ-TB01/069': {
    partly: true,
    abilities: [
      cont(
        'order',
        (c) => c.rule('me', { meetsTriggers: [{ def: c.def(c.self).id, key: 'parries', uid: c.self }] }),
        { text: 4 },
      ),
    ],
    grants: {
      parries: later(function* (c) {
        const [revealed] = c.targets;
        const { trigger } = c.def(revealed!);
        if (trigger === 'heal' || trigger === 'over') return;
        const like = c.buddySoul(c.self).find((uid) => !c.card(uid).up && c.def(uid).trigger === trigger);
        if (like === undefined || !(yield* c.confirm(`Turn ${c.name(like)} face up?`))) return;
        c.turnUp([like]);
        c.flag(revealed!, 'givesNoPower', 'battle');
        if (trigger === 'critical') c.give(c.oppVg, { critical: -1 }, 'battle');
        if (trigger === 'draw') yield* c.discard(1, { by: 'opp' });
        if (trigger === 'front') c.give(c.oppUnits({ row: 'front' }), { power: -10_000 }, 'turn');
      }),
    },
  },
  // Deathgaze Dragon "SD"
  'DZ-TB03/123': {
    partly: true,
    abilities: [
      auto(
        when.event(
          'retired',
          'RC',
          (e, c) => e.side === c.opp && e.by === null && attacking(c) && c.battle!.hits.includes(e.uid),
        ),
        { text: 3 },
        function* (c) {
          const { soul, gauge, crest } = c.g.s.players[c.opp];
          const hasZone = crest.some((uid) => c.is(uid, { name: 'Gauge Zone' }));
          const instead = hasZone ? gauge.filter((uid) => c.card(uid).gauge?.name === BUDDY_GAUGE) : [];
          // Somebody without soul may still give up a gauge, but does not have to.
          const min = Math.min(1, soul.length);
          const from = [...soul, ...instead];
          c.toDrop(yield* c.choose(from, { min, n: 1, by: 'opp', intent: 'lose', verb: 'To drop' }));
        },
      ),
    ],
  },
});
