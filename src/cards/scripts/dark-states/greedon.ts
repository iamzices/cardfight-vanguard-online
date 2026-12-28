import { act, auto, cont, defineCards, type When, when } from '#engine/abilities.ts';
import { counterBlast, energyBlast, move, moveSelf } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import {
  byVanguard,
  duringMy,
  fromRear,
  otherName,
  rodeUponBy,
  unmoved,
  vanguardPlaced,
} from '../phrases.ts';
import { callOrSwallowTop } from './common.ts';

const GREEDON = { name: 'Avaricious Demonic Dragon, Greedon' } satisfies Filter;
const ANY_GREEDON: Filter = { has: 'Greedon' };
const GREEDON_3: Filter = { has: 'Greedon', minGrade: 3 };
const DEVIL: Filter = { has: 'Desire Devil' };

const otherDevils = (c: Query): number[] => c.soul({ ...DEVIL, unit: true, where: otherName(c) });

/** "When your opponent would call cards from hand to (GC), they must call two or more at the same time". */
const twoGuards = { guardAtLeast: 2 };

/** "When this unit is put into soul from (RC) by the ability of your vanguard", which may have to be a certain one. */
const fed = (vanguard?: Filter): When =>
  when.movedTo('soul', (e, c) => fromRear(e) && byVanguard(e, c, vanguard));

/** Greedon: live on borrowed damage and feed the rear-guards to the vanguard so that it stands again. */
export default defineCards({
  // Desire Devil, Boshokku
  'D-BT03/034': [
    auto(rodeUponBy(GREEDON), { cost: [move(1, 'hand', 'soul')] }, (c) =>
      c.search({ filter: { name: c.name(c.self) }, into: 'hand' }),
    ),
    cont('soul', (c) => {
      if (c.myTurn && c.damageCount >= 4 && c.vgIs(GREEDON)) c.give(c.vg, { power: 5000 });
    }),
  ],
  // Desire Devil, Walzuure. While it is the vanguard that is rode upon, it comes too late to the soul.
  'D-BT04/038': [
    auto(
      vanguardPlaced('soul', GREEDON, (e, c) => e.previous !== c.self),
      { if: unmoved, cost: [counterBlast(1)] },
      (c) => c.call(c.self),
    ),
  ],
  // Desire Devil, Kodooku
  'D-BT06/073': [
    auto(
      when.attacks('RC', (e) => !e.boosters.length),
      { if: (c) => c.vgIs(GREEDON) },
      function* (c) {
        const cards = yield* c.choose(c.drop({ ...DEVIL, normal: true }), {
          n: 4,
          upTo: true,
          intent: 'gain',
          verb: 'Return',
          prompt: 'Return two or more Desire Devils to your deck; four give this unit [Power] +10000',
        });
        if (cards.length < 2) return;
        c.toBottom(cards);
        c.shuffle();
        if (cards.length === 4) c.give(c.self, { power: 10_000 }, 'battle');
      },
    ),
  ],
  // Desire Devil, Fuujo
  'D-BT10/021': [
    auto(fed(ANY_GREEDON), function* (c) {
      c.retire(yield* c.choose(c.oppRears(), { upTo: true, intent: 'harm' }));
    }),
    auto(
      when.vanguardAttacks('soul', (e, c) => c.is(e.uid, ANY_GREEDON)),
      // With several of them in the soul, a second one would leave it for nothing.
      { idle: (c) => c.g.rules(c.opp).guardAtLeast >= 2, cost: [moveSelf('bind')] },
      (c) => c.rule('opp', twoGuards, 'battle'),
    ),
  ],
  // Desire Devil, Saasyou
  'D-BT11/FR14': [
    cont('deck', (c) => {
      if (!c.vgIs(ANY_GREEDON)) return;
      for (const name of new Set(c.soul(DEVIL).map((uid) => c.name(uid)))) c.alsoNamed(c.self, name);
    }),
    cont('RC/GC', (c) => {
      if (c.soul(DEVIL).length >= 3) c.give(c.self, { power: 5000, shield: 5000 });
    }),
  ],
  // Desire Devil, Goutsuuk
  'D-BT13/072': [
    auto(when.movedTo('soul', fromRear), { cost: [move(2, 'hand', 'soul')] }, function* (c) {
      c.toHand(yield* c.choose(c.soul(ANY_GREEDON), { intent: 'gain' }));
    }),
  ],
  // Desire Devil, Heekou
  'D-PR/125': [
    auto(
      when.vanguardAttacks('soul', (_, c) => c.vgIs(GREEDON_3)),
      {
        if: unmoved,
        cost: [move(1, 'soul', 'bind', { name: 'Desire Devil, Heekou', other: true })],
      },
      (c) => c.call(c.self, { to: 'back' }),
    ),
  ],
  // Desire Devil, Araakre
  'DZ-BT01/006': [
    auto(
      when.placed('RC', duringMy('main')),
      { idle: (c) => !otherDevils(c).length, cost: [energyBlast(3)] },
      (c) => c.callFrom(otherDevils(c)),
    ),
    auto(
      when.vanguardAttacks('RC', (_, c) => c.vgIs(GREEDON_3) && c.is(c.self, { row: 'front' })),
      { limit: 'turn' },
      (c) => {
        c.give(c.vg, { power: 5000 }, 'turn');
        if (c.damageCount >= 4) c.give(c.self, { power: 5000 }, 'turn');
      },
    ),
  ],
  // Desire Devil, Zurakaari
  'DZ-BT10/049': [
    act(
      'soul',
      { if: (c) => c.vgIs(GREEDON_3), cost: [counterBlast(1), moveSelf('bind')] },
      callOrSwallowTop,
    ),
  ],
});
