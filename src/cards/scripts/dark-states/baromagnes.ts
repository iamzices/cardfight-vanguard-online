import { auto, cont, defineCards, note, when } from '#engine/abilities.ts';
import { counterBlast, energyBlast, move, retireSelf } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';

const BAROMAGNES: Filter = { has: 'Baromagnes' };
const BAROMAGNES_3: Filter = { has: 'Baromagnes', minGrade: 3 };
const MASTER: Filter = { name: 'Master of Gravity, Baromagnes' };

const soulSize = (c: Query): number => c.soul().length;
const tenInSoul = (c: Query): boolean => soulSize(c) >= 10;

/**
 * Puts rear-guards of both players into their souls. While you have Fell Count, Ayperos on (RC), your
 * opponent's normal units go to the bottom of their deck instead.
 */
function pull(c: Ctx, units: number[]): void {
  const denied = c.rears({ name: 'Fell Count, Ayperos', without: 'noCont' }).length > 0;
  const sunk = units.filter((u) => denied && c.card(u).side === c.opp && c.is(u, { normal: true }));
  c.toSoul(units.filter((u) => !sunk.includes(u)));
  c.toBottom(sunk);
}

/** "Choose up to two cards from your soul, call them to (RC), and they get [Power] +10000". */
const release = (c: Ctx): Flow<number[]> =>
  c.callFrom(c.soul(), { n: 2, upTo: true, give: { power: 10_000 }, until: 'turn' });

/** "Choose any number of normal units from your soul, return them to your deck and shuffle it": how many. */
function* unload(c: Ctx): Flow<number> {
  const cards = yield* c.choose(c.soul({ normal: true }), {
    any: true,
    intent: 'lose',
    each: true,
    verb: 'Return',
    prompt: 'Return units from your soul to your deck for [Power] +5000 each',
  });
  c.toBottom(cards);
  c.shuffle();
  return cards.length;
}

/** Baromagnes: fill the soul, swallow both boards and call back the strongest. */
export default defineCards({
  // Master of Gravity, Baromagnes. The soul is counted once: what it swallows does not unlock further effects.
  'D-BT01/003': [
    auto(when.attacks('VC'), { idle: (c) => soulSize(c) < 5, cost: [counterBlast(1)] }, function* (c) {
      const size = soulSize(c);
      if (size >= 5) c.draw();
      if (size >= 10) c.give(c.self, { power: 10_000, critical: 1 }, 'battle');
      if (size < 15) return;
      pull(c, [...c.rears(), ...c.oppRears()]);
      yield* release(c);
    }),
  ],
  // Keenly Loodely
  'D-BT03/033': [
    auto(when.placed('RC'), { if: (c) => c.vgIs(MASTER), cost: [counterBlast(1)] }, function* (c) {
      c.give(c.self, { power: 5000 * (yield* unload(c)) }, 'turn');
    }),
  ],
  // Depletion Sabbia
  'D-BT07/065': [
    auto(
      when.vanguardAttackEnds('RC', (e, c) => c.is(e.uid, BAROMAGNES)),
      { cost: [counterBlast(2), retireSelf()] },
      function* (c) {
        const kept = yield* c.choose(c.soul(), {
          n: 10,
          intent: 'gain',
          verb: 'Keep',
          prompt: 'Choose ten cards to keep in your soul',
        });
        c.toBottom(c.soul({ not: kept }));
        c.shuffle();
      },
    ),
  ],
  // Azul Wild Flame, Frenadio
  'D-BT09/023': [
    auto(
      when.attacksVanguard('RC'),
      { if: (c) => c.vgIs(BAROMAGNES), cost: [move(1, 'rears', 'soul', { other: true })] },
      function* (c) {
        const target = yield* c.choose(c.oppRears(), { intent: 'harm' });
        if (target.length) c.toSoul(target);
        else c.give(c.self, { power: 10_000 }, 'battle');
      },
    ),
  ],
  // Fell Count, Ayperos. The first ability changes what Baromagnes does; see `pull`.
  'D-BT12/022': [
    note(),
    auto(when.attacks('RC'), (c) => c.give(c.self, { power: 5000 * Math.floor(soulSize(c) / 5) }, 'battle')),
  ],
  // Hardening Insight
  'DZ-BT02/024': [
    auto(when.placed('RC'), { if: (c) => c.vgIs(BAROMAGNES_3), cost: [energyBlast(2)] }, function* (c) {
      const cards = yield* c.choose(c.drop({ normal: true }), {
        n: 2,
        upTo: true,
        intent: 'gain',
        verb: 'To the bottom',
        prompt: 'Choose up to two normal units to put back on the bottom of your deck',
      });
      c.toBottom(cards);
      c.soulCharge(2);
    }),
    cont('RC', (c) => {
      if (c.myTurn && (soulSize(c) >= 15 || c.soulCharged >= 3)) c.give(c.self, { power: 15_000 });
    }),
  ],
  // Providence Disorder, Baromagnes. The soul is counted once here too.
  'DZ-BT04/004': [
    cont('VC', (c) => {
      if (c.myTurn) c.give(c.self, { power: 5000 * c.soul(BAROMAGNES).length });
    }),
    auto(when.attacksVanguard('VC'), { idle: (c) => !tenInSoul(c), cost: [counterBlast(1)] }, function* (c) {
      const size = soulSize(c);
      if (size < 10) return;
      c.draw();
      c.give(c.self, { critical: 1 }, 'battle');
      if (size >= 15) {
        const mine = yield* c.choose(c.rears(), {
          any: true,
          intent: 'lose',
          verb: 'To soul',
          prompt: 'Choose any of your rear-guards to put into your soul',
        });
        const theirs = yield* c.choose(c.oppRears(), {
          any: true,
          intent: 'harm',
          verb: 'To soul',
          prompt: "Choose any of your opponent's rear-guards to put into their soul",
        });
        pull(c, [...mine, ...theirs]);
        yield* release(c);
      }
      if (size >= 20) c.rule('opp', { guardAtLeast: 3 }, 'battle');
    }),
  ],
  // Chaotic Dance of Waking Illusions, Mafahl
  'DZ-BT04/080': [
    auto(when.boostEnds(), { if: tenInSoul, cost: [retireSelf()] }, (c) => {
      if (c.vgIs(BAROMAGNES_3)) c.discount(c.vg, { counter: 1, kind: 'auto' }, 'turn');
    }),
  ],
});
