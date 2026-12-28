import { act, auto, cont, defineCards, later, play, type When, type Where, when } from '#engine/abilities.ts';
import { counterBlast, discard, either, energyBlast, onlyIf, retireSelf, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import {
  alsoRegardedAs,
  attacking,
  otherName,
  perform,
  rodeOn,
  sameName,
  searchDeckOr,
  vanguardPlaced,
} from '../phrases.ts';

/** "When your vanguard's attack hits", which may have to be a particular one. */
const vanguardHits = (where: Where, vanguard: Filter = {}): When =>
  when.event('hit', where, (e, c) => e.uid === c.vg && c.vgIs(vanguard));

/** "When this unit attacks or boosts". */
const attacksOrBoosts: When = { on: ['attacked', 'boosted'], self: true, where: 'RC' };

const EARNEST: Filter = { has: 'Earnescorrect' };
const CLARISSA: Filter = { has: 'Clarissa' };
const CLARISSA_3: Filter = { has: 'Clarissa', minGrade: 3 };
const LEADER: Filter = { name: 'Earnescorrect Leader, Clarissa' };
const AIM: Filter = { name: 'Aim to be the Strongest Idol!' };

/** "If you have five or more units with "Earnescorrect" in their different card names". */
const fullStage = (c: Query): boolean => c.distinct(c.units(EARNEST), 'name') >= 5;

/** Cards in the drop zone with "Earnescorrect" in a card name different from this one's. */
const otherFollowers = (c: Query, filter: Filter): number[] =>
  c.drop({ ...EARNEST, ...filter, where: otherName(c) });

/** The smaller Clarissas look for a partner among seven cards. */
const scout = (c: Ctx, maxGrade: number): Flow<number[]> =>
  c.dig({ look: 7, filter: { ...EARNEST, maxGrade }, into: 'hand', others: 'bottomShuffled' });

/** Clarissa: fill the stage with different Earnescorrect members, then sing to three opponents at once. */
export default defineCards({
  // Earnescorrect Member, Evelyn
  'D-LBT01/010': [
    auto(when.placedFrom('hand'), { if: (c) => c.vgIs(LEADER), cost: [counterBlast(1)] }, (c) =>
      c.search({
        filter: { ...EARNEST, maxGrade: 2, where: otherName(c, c.rears()) },
        into: 'call',
        open: true,
      }),
    ),
  ],
  // Aim to be the Strongest Idol!
  'D-LBT01/021': {
    abilities: [
      play({ if: fullStage }, function* (c) {
        c.give(c.allUnits(EARNEST), { power: 5000 }, 'turn');
        if (c.oppVgGrade >= 3)
          c.grant(yield* c.choose(c.units(LEADER), { intent: 'help' }), 'threeAtOnce', 'turn');
      }),
    ],
    grants: { threeAtOnce: cont('VC', (c) => c.flag(c.self, 'attacksThree')) },
  },
  // Earnescorrect Member, Katalyn
  'D-LBT01/033': [
    auto(vanguardHits('RC', LEADER), { cost: [counterBlast(1), discard(1)] }, (c) => void c.stand(c.self)),
  ],
  // Accurate Interval, Clarissa
  'D-LBT01/036': [
    auto(rodeOn({ name: 'Serious Challenger, Clarissa' }), { cost: [soulBlast(1)] }, (c) => scout(c, 2)),
    cont('VC', (c) => {
      if (c.myTurn && !c.rears().length) c.give(c.self, { power: 5000 });
    }),
  ],
  // Serious Challenger, Clarissa
  'D-LBT01/090': [
    auto(rodeOn({ name: 'Dignified Will, Clarissa' }), (c) => scout(c, 1)),
    cont('VC', (c) => {
      if (c.myTurn && !c.rears().length) c.give(c.self, { power: 5000 });
    }),
  ],
  // Dreaming of an Encounter, Hester
  'D-LBT04/049': [
    act('RC', { cost: [counterBlast(1), retireSelf()] }, function* (c) {
      const seen = c.reveal(c.top(3));
      const taken = yield* c.choose(
        seen.filter((u) => c.is(u, EARNEST)),
        { n: 2, upTo: true, intent: 'gain', among: seen },
      );
      const twins = taken.length === 2 && sameName(c, taken[0]!, taken[1]!);
      c.toHand(taken);
      c.shuffle();
      if (twins) c.counterCharge(1);
    }),
  ],
  // Holy Egg Festival Praxis Committee Chief, Clarissa
  'D-SS05/010': [
    ...alsoRegardedAs('Earnescorrect Leader, Clarissa', 0),
    act(
      'VC',
      {
        cost: [either([discard(1, { ...CLARISSA, grade: 3 })], [onlyIf((c) => c.personaRode, soulBlast(1))])],
        limit: 'turn',
      },
      (c) => searchDeckOr(c, ['drop'], AIM, 'hand'),
    ),
    auto(when.hits('VC'), { limit: 'turn' }, (c) => {
      c.draw(2);
      c.give(c.rears(EARNEST), { power: 5000 }, 'turn');
    }),
  ],
  // Earnescorrect Follower, Piresso
  'DZ-LBT01/050': {
    abilities: [
      auto(
        when.orderPlayed('RC', (e, c) => c.is(e.uid, AIM)),
        { if: (c) => !c.oppRears().length },
        (c) => c.grant(c.vg, 'undefended', 'turn'),
      ),
    ],
    grants: {
      undefended: cont('VC', (c) => {
        if (attacking(c)) c.rule('opp', { noSentinels: true, noSentinelOrders: true });
      }),
    },
  },
  // Earnescorrect Follower, Tuadine
  'DZ-LBT02/033': {
    abilities: [
      auto(
        vanguardPlaced('drop', CLARISSA_3),
        { if: (c) => c.unmoved && otherName(c, c.units())(c.self), may: true },
        function* (c) {
          const called = yield* c.call(c.self);
          if (called.length && (yield* c.mayPay([soulBlast(1)])))
            c.discount({ has: 'Earnescorrect' }, { counter: 1, once: true }, 'turn');
        },
      ),
      auto(attacksOrBoosts, { may: true }, (c) => {
        c.give(c.self, { power: 2000 }, 'battle');
        c.later('battleEnd', 'retire', c.self);
      }),
    ],
    grants: { retire: later((c) => void c.retire(c.targets)) },
  },
  // Earnescorrect Follower, Ortiimo
  'DZ-SS15/Re34': [
    auto(
      when.placed('RC'),
      {
        if: (c) => c.vgIs(CLARISSA),
        idle: (c) => !otherFollowers(c, { maxGrade: 2 }).length && (c.vgGrade < 3 || !c.drop(AIM).length),
        cost: [energyBlast(3)],
      },
      (c) => {
        const followers = otherFollowers(c, { maxGrade: 2 });
        return perform(c, {
          'Call an Earnescorrect unit from your drop, at rest':
            followers.length > 0 && (() => c.callFrom(followers, { rest: true })),
          'Take a card from your drop':
            c.vgGrade >= 3 &&
            function* () {
              c.toHand(yield* c.choose([...c.drop(AIM), ...followers], { intent: 'gain' }));
            },
        });
      },
    ),
    auto(
      when.orderPlayed('RC', (e, c) => c.is(e.uid, AIM)),
      { limit: 'turn' },
      (c) => c.give([c.self, ...c.sameColumn(c.self)], { power: 5000 }, 'turn'),
    ),
  ],
});
