import { act, auto, cont, defineCards, later, type Run, when } from '#engine/abilities.ts';
import {
  counterBlast,
  custom,
  discard,
  energyBlast,
  move,
  moveSelf,
  restSelf,
  retireSelf,
  reveal,
  soulBlast,
} from '#engine/costs.ts';
import type { ChooseOptions, Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import {
  chooseAmong,
  gladlyGiven,
  keep,
  oneOfEach,
  otherName,
  searchDeckOr,
  takeFromDrop,
  unmoved,
} from '../phrases.ts';
import { BASE, bases, enteredThisTurn } from './common.ts';

const HERO: Filter = { has: 'B-Hero' };
const RESTED_BASE: Filter = { ...BASE, stand: false };
/** "With "B-Hero" in its different card name from this card". */
const otherHero = (c: Query): Filter => ({ ...HERO, where: otherName(c) });

/** "If a Base was not put into your order zone this turn". */
const noNewBase = (c: Query): boolean => !enteredThisTurn(c, (_, { card }) => !!card?.tags?.includes('base'));

// ── Scouting ─────────────────────────────────────────────────────────────────────────────────────

const scout = (c: Ctx, uids: number[]): number[] => keep(c, uids, 'scouted');
/** "Your scouted cards", as far as they are units that can be called or ridden. */
const scouted = (c: Query, filter: Filter = {}): number[] =>
  c.orderZone({ unit: true, mark: 'scouted', ...filter });

/** "Choose one of your scouted cards with grade less than or equal to your vanguard, and call it to (RC)". */
const callScouted: Run = (c) => c.callFrom(scouted(c, { maxGrade: c.vgGrade }));
const canCallScouted = (c: Query): boolean => scouted(c, { maxGrade: c.vgGrade }).length > 0;

/** Scouting one from the drop zone. */
const RECRUIT: ChooseOptions = { intent: 'gain', verb: 'Scout', prompt: 'Choose a card to scout' };
const scoutFromHand = (c: Ctx) =>
  c.choose(c.hand(HERO), { intent: 'lose', verb: 'Scout', prompt: 'Scout a B-Hero from hand' });

/** Rear-guards that share a column with another of your rear-guards. */
const paired = (c: Query): number[] =>
  c.rears({ where: (u) => c.sameColumn(u).some((other) => other !== c.vg) });

/** B-Heroes in the drop zone with names that are not in the order zone yet, scouted cards included. */
const recruits = (c: Query): number[] => c.drop({ ...HERO, where: otherName(c, c.orderZone()) });

/** B-Hero: build Bases, scout heroes to them, and call the right one at the right moment. */
export default defineCards({
  // Galactic B-Hero, Direct Foriel
  'D-BT06/009': [
    auto(
      when.vanguardAttackEnds('RC', (_, c) => c.is(c.self, { at: 'BC' }) && c.vgIs({ ...HERO, grade: 3 })),
      { idle: (c) => !paired(c).length, cost: [soulBlast(1), restSelf()] },
      function* (c) {
        const [a, b] = yield* c.choose(paired(c), {
          n: 2,
          intent: 'arrange',
          verb: 'Swap',
          prompt: 'Choose two rear-guards in the same column to swap',
          together: (x, y) => c.sameColumn(x).includes(y),
        });
        if (a !== undefined && b !== undefined) c.swap(a, b);
      },
    ),
  ],
  // Galactic B-Hero, Bold Salos
  'D-BT09/027': [
    auto(
      when.discarded((e, c) => e.by?.cost === true && e.by.side === c.me && c.is(e.by.uid, BASE)),
      { if: unmoved, cost: [counterBlast(1)] },
      function* (c) {
        yield* c.call(c.self);
        scout(c, yield* c.choose(c.drop(HERO), RECRUIT));
      },
    ),
    cont('RC', (c) => {
      if (c.myTurn && bases(c) >= 2) c.give(c.self, { power: 10_000 });
    }),
  ],
  // Galactic B-Hero, Viary Capus
  'D-BT13/045': [
    auto(
      when.turnEnds('RC'),
      {
        cost: [
          custom(
            'Scout this unit and a B-Hero from hand',
            (c) => c.unmoved && bases(c) > 0 && c.hand(HERO).length > 0,
            function* (c) {
              const hero = yield* scoutFromHand(c);
              c.paid.other.push(...scout(c, [c.self, ...hero]));
            },
            () => ({ itself: 1, fromHand: 1 }),
          ),
        ],
      },
      function* (c) {
        c.draw();
        c.stand(
          yield* c.choose(c.orderZone(RESTED_BASE), {
            intent: 'help',
            verb: 'Stand',
            prompt: 'Choose a Base to stand',
          }),
        );
      },
    ),
  ],
  // Galactic B-Hero, Broad Felvis
  'D-PR/284': [
    auto(
      when.attackEnds('RC'),
      { if: (c) => c.vgIs(HERO), cost: [soulBlast(1), retireSelf()] },
      function* (c) {
        c.toHand(yield* c.choose(scouted(c), { intent: 'gain', prompt: 'Choose a scouted card to take' }));
        const base = yield* c.choose([...c.hand(BASE), ...c.drop(BASE)], {
          upTo: true,
          intent: 'gain',
          verb: 'To order zone',
          prompt: 'Put a Base into the order zone?',
        });
        c.toOrderZone(base);
        c.rest(base);
      },
    ),
  ],
  // Galactic Base "A.E.G.I.S."
  'D-SS12/068': [
    auto(when.movedTo('order'), function* (c) {
      // One for the hand and up to two to scout make up the three cards that may be chosen.
      const taken = yield* chooseAmong(c, c.top(7), HERO, { prompt: 'Choose up to one card for your hand' });
      const others = c.top(7).filter((u) => c.is(u, HERO) && !taken.includes(u));
      const heroes = yield* c.choose(others, {
        n: 2,
        upTo: true,
        intent: 'gain',
        verb: 'Scout',
        prompt: 'Choose up to 2 cards to scout',
      });
      c.reveal([...taken, ...heroes]);
      c.toHand(taken);
      scout(c, heroes);
      c.shuffle();
    }),
    act(
      'order',
      {
        idle: (c) => !canCallScouted(c) && !c.hand(gladlyGiven(c)).length,
        cost: [restSelf(), discard(1)],
      },
      callScouted,
    ),
    auto(
      when.event('attacked', 'order', (e, c) => e.side === c.opp),
      { idle: (c) => !scouted(c).length, cost: [soulBlast(1), restSelf()] },
      function* (c) {
        const hero = yield* c.choose(scouted(c), {
          intent: 'call',
          verb: 'Guard',
          prompt: 'Choose a scouted card to guard with',
        });
        yield* c.toGuard(hero);
      },
    ),
  ],
  // Galactic B-Hero, Able Matyz
  'DZ-BT02/051': [
    cont('RC', (c) => {
      if (bases(c) >= 2) c.give(c.self, { power: 5000 });
    }),
    auto(
      when.attacksVanguard('RC'),
      { idle: (c) => !c.orderZone(RESTED_BASE).length, cost: [energyBlast(3)] },
      function* (c) {
        const chosen = yield* c.choose(c.orderZone(RESTED_BASE), {
          any: true,
          intent: 'help',
          verb: 'Stand',
          prompt: 'Choose any number of Bases to stand',
        });
        c.soulCharge(c.stand(chosen).length);
      },
    ),
  ],
  // Galactic B-Hero, Stately Crozard
  'DZ-BT08/007': {
    abilities: [
      cont('VC', (c) => {
        if (c.myTurn && c.soul({ ...otherHero(c), grade: 3 }).length) c.give(c.self, { power: 5000 });
      }),
      auto(
        when.attackEnds('VC'),
        {
          idle: (c) => !scouted(c, { ...otherHero(c), grade: 3 }).length,
          cost: [counterBlast(1), move(2, 'rears', 'soul', HERO)],
        },
        function* (c) {
          const [next] = yield* c.choose(scouted(c, { ...otherHero(c), grade: 3 }), {
            intent: 'gain',
            verb: 'Ride',
            prompt: 'Choose a scouted card to ride',
          });
          if (next === undefined) return;
          c.ride(next);
          c.give(next, { drive: -1 }, 'turn');
          c.later('turnEnd', 'return', scout(c, [c.self]));
        },
      ),
    ],
    grants: {
      return: later((c) => {
        for (const uid of c.targets) c.ride(uid, { rest: true });
      }),
    },
  },
  // Galactic B-Hero, Levin Vrontia
  'DZ-BT08/027': [
    auto(
      when.placed('RC'),
      {
        if: (c) => c.vgIs(HERO) && noNewBase(c),
        cost: [
          custom(
            'Scout a B-Hero from hand',
            (c) => bases(c) > 0 && c.hand(HERO).length > 0,
            function* (c) {
              c.paid.other.push(...scout(c, yield* scoutFromHand(c)));
            },
            () => ({ fromHand: 1 }),
          ),
        ],
      },
      (c) => searchDeckOr(c, ['drop'], BASE, 'order'),
    ),
    auto(when.attacksGrade('RC', 3), (c) =>
      c.give(c.self, { power: 5000 * c.distinct(c.orderZone(BASE), 'name') }, 'turn'),
    ),
  ],
  // Galaxy B-Hero, Comet Elkys
  'DZ-BT11/053': [
    act(
      'VC',
      { cost: [discard(1), reveal(1, 'rideDeck', { ...HERO, grade: 3 })], limit: 'turn' },
      function* (c) {
        const prompt = 'Choose up to one Base to take and up to one B-Hero to scout';
        const found = yield* oneOfEach(c, c.deck(), [BASE, HERO], { verb: 'Scout', prompt });
        c.toHand(found.filter((u) => c.is(u, BASE)));
        scout(
          c,
          found.filter((u) => c.is(u, HERO)),
        );
        c.shuffle();
      },
    ),
  ],
  // Galactic Base "A.I.A.S."
  'DZ-SS15/Re22': [
    act('order', { idle: (c) => !recruits(c).length, cost: [restSelf()], limit: 'turn' }, function* (c) {
      scout(c, yield* c.choose(recruits(c), RECRUIT));
    }),
    act(
      'order',
      { if: (c) => bases(c) >= 4 && c.is(c.self, { stand: true }), cost: [moveSelf('soul')] },
      function* (c) {
        yield* takeFromDrop(c, { ...HERO, normal: true, maxGrade: 2 });
        const vanguard = yield* c.choose(c.units({ ...HERO, at: 'V' }), { intent: 'help' });
        c.discount(vanguard, { counter: 1, once: true }, 'turn');
      },
    ),
  ],
});
