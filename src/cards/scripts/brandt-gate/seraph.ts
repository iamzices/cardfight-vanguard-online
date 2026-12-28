import {
  type Ability,
  act,
  auto,
  cont,
  defineCards,
  later,
  play,
  type Run,
  when,
} from '#engine/abilities.ts';
import { counterBlast, energyBlast, retireSelf, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Flow } from '#engine/questions.ts';
import { paidToVanguard, restFrom, searchDeckOr } from '../phrases.ts';
import { arrest, held } from './common.ts';

/** "Your opponent chooses a card from …, and imprisons it in your Prison". The same goes here. */
function* surrender(c: Ctx, from: number[]): Flow<number[]> {
  if (!c.hasPrison) return [];
  const chosen = yield* c.choose(from, {
    by: 'opp',
    intent: 'lose',
    verb: 'Imprison',
    prompt: 'Choose a card to be imprisoned',
  });
  return c.imprison(chosen);
}

const SERAPH: Filter = { has: 'Seraph' };
const SERAPH_3: Filter = { has: 'Seraph', minGrade: 3 };

// These abilities of a Prison belong to its owner's opponent: here `c.me` is the player whose cards are held.
const captives = (c: Ctx): number[] =>
  c.g.rules(c.me).noRelease ? [] : c.asOpponent().prisoners({ unit: true });
const release = (n: number): Run =>
  function* (c) {
    const from = captives(c);
    yield* c.callFrom(from, { n, quiet: from.some((u) => !c.is(u, { without: 'noAuto' })) });
  };
/** "When your opponent can normal call a rear-guard, they can perform the following." */
const releases = (text: number): Ability[] => [
  act('order', { foreign: true, text, if: (c) => captives(c).length > 0, cost: [soulBlast(1)] }, release(1)),
  act(
    'order',
    { foreign: true, text, if: (c) => captives(c).length > 0, cost: [counterBlast(1)] },
    release(2),
  ),
];

/** Seraph Snow: lock your opponent's units away and grow stronger with every prisoner. */
export default defineCards({
  // Aurora Fierce Princess, Seraph Purelight
  'D-BT04/007': [
    auto(
      when.placed('VC'),
      { idle: (c) => !c.hasPrison, cost: [counterBlast(1), soulBlast(1, SERAPH)] },
      function* (c) {
        if (!c.hasPrison) return;
        const chosen: number[] = [];
        for (const from of [c.asOpponent().hand(), c.oppRears(), c.oppSoul()])
          chosen.push(
            ...(yield* c.choose(from, {
              n: 2,
              by: 'opp',
              intent: 'lose',
              verb: 'Imprison',
              prompt: 'Choose 2 cards to be imprisoned',
            })),
          );
        c.imprison(chosen);
      },
    ),
    cont('VC', (c) => {
      if (!c.myTurn) return;
      const front = c.allUnits({ row: 'front' });
      c.give(front, { power: 5000 * Math.floor(held(c) / 2) });
      if (held(c) >= 10) c.give(front, { critical: 1 });
    }),
  ],
  // Aurora Battle Princess, Crumple Orchid
  'D-BT06/028': [
    auto(
      when.vanguardAttackEnds('RC', (_, c) => c.vgIs(SERAPH)),
      { idle: (c) => c.is(c.self, { stand: true }), cost: [counterBlast(2)] },
      function* (c) {
        c.stand(c.self);
        const freed = yield* c.choose(c.prisoners({ minGrade: 1 }), {
          by: 'opp',
          intent: 'gain',
          prompt: 'Choose one of your imprisoned cards to put into your hand',
        });
        c.toHand(freed);
      },
    ),
  ],
  // Aurora Battle Princess, Seraph Snow
  'D-SD05/001': [
    cont('VC', (c) => {
      if (!c.myTurn) return;
      if (held(c) >= 1) c.give(c.self, { power: 10_000 });
      if (held(c) >= 3) c.give(c.self, { drive: 1 });
    }),
    act(
      'VC/RC',
      { idle: (c) => !c.hasPrison || !c.oppRears().length, cost: [counterBlast(1)], limit: 'turn' },
      (c) => arrest(c, 2),
    ),
  ],
  // Galaxy Central Prison, Galactolus
  'D-SD05/015': [
    play({ cost: [restFrom('Rest a unit', (c) => c.units({ stand: true }))] }, () => {}),
    auto(when.movedTo('order'), (c) => void c.soulCharge(3)),
    ...releases(2),
  ],
  // Aurora Battle Princess, Corner Citrus
  'DZ-BT02/008': [
    auto(when.placed('RC'), function* (c) {
      const taken = yield* surrender(c, c.oppDrop());
      if (taken.length && (yield* c.mayPay([energyBlast(3)]))) c.draw();
    }),
    auto(
      when.vanguardAttacks('RC', (_, c) => c.vgIs(SERAPH_3)),
      function* (c) {
        if (held(c) >= 3) c.give(c.self, { power: 10_000 }, 'turn');
        if (held(c) >= 5 && (yield* c.mayPay([counterBlast(1)], c.is(c.self, { stand: true }))))
          c.stand(c.self);
      },
    ),
  ],
  // Aurora Battle Princess, Seraph Clearlight
  'DZ-BT11/007': {
    abilities: [
      act('VC/RC', { idle: (c) => !c.hasPrison, cost: [soulBlast(1)], limit: 'turn' }, function* (c) {
        const taken = yield* arrest(c);
        if (!taken.length) yield* surrender(c, c.oppDrop());
      }),
      auto(when.attacks('VC/RC'), { if: (c) => held(c) >= 3 }, (c) => {
        c.give(c.self, { power: 10_000, drive: 1 }, 'battle');
        c.later('battleEnd', 'retreat', c.self);
      }),
      auto(
        when.movedTo('drop', (e, c) => e.from === 'soul' && paidToVanguard(e, c)),
        (c) => c.gain('silence', 'opponentTurn'),
      ),
    ],
    grants: {
      retreat: later((c) => {
        if (c.self === c.vg) return;
        c.toSoul(c.self);
        c.draw();
      }),
      // Marks your prisoners, which `release` then calls without their [AUTO] abilities.
      silence: cont('order', (c) => c.flag(c.prisoners(), 'noAuto')),
    },
  },
  // Galaxy Eternal Prison, Galactolus
  'DZ-BT11/093': [
    ...releases(1),
    auto(
      // Placed from the order zone by an ability of a card on your side: one of your Prisons let it go.
      when.event(
        'placed',
        'order',
        (e, c) => e.side === c.opp && e.from === 'order' && e.by !== null && c.card(e.by.uid).side === c.me,
      ),
      { if: (c) => !c.soulCharged, may: true },
      (c) => void c.soulCharge(1),
    ),
  ],
  // Security Upgrader
  'DZ-SS01/Re15': [
    act('RC', { if: (c) => c.vgIs(SERAPH_3) && !c.rodeThisTurn, cost: [retireSelf()] }, function* (c) {
      const from = yield* searchDeckOr(c, ['hand', 'drop'], { ...SERAPH, unit: true, grade: 4 }, 'ride');
      if (from === null) return;
      yield* surrender(c, c.oppDrop());
      c.discount(c.vg, { counter: 1, kind: 'auto' }, 'turn');
    }),
  ],
});
