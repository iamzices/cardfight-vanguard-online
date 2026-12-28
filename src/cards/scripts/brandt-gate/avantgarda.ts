import { act, auto, cont, defineCards, later, type Run, when } from '#engine/abilities.ts';
import { counterBlast, custom, discard, energyBlast, move, soulBlast } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { CardDef } from '#engine/types.ts';
import {
  boosting,
  byVanguard,
  duringMyTurn,
  gladlyGiven,
  onlyRiddenFrom,
  otherName,
  removeKin,
  searchDeckOr,
  takeFromDrop,
} from '../phrases.ts';

const DEATHSTER: Filter = { has: 'Blue Deathster' };
const AVANTGARDA: Filter = { has: 'Avantgarda' };
const AVANTGARDA_3: Filter = { has: 'Avantgarda', minGrade: 3 };
const STRATEGY: Filter = { tag: 'strategy' };
const isStrategy = (card: CardDef | null): boolean => !!card?.tags?.includes('strategy');
const SKYRENDER: Filter = { name: 'Blue Deathster, "Skyrender" Avantgarda' };

const hasSoraPeriod = (c: Query): boolean => c.soul({ name: 'Blue Deathster, Sora Period' }).length > 0;

/** "Put a Strategy from order zone into soul". */
const strategyIntoSoul = move(1, 'order', 'soul', STRATEGY);
/** Your Strategies that were put from the order zone into soul this turn. */
const carriedOut = (c: Query): number[] =>
  c
    .past(
      'moved',
      (e, { card }) => e.from === 'order' && e.to === 'soul' && e.side === c.me && isStrategy(card),
    )
    .map((e) => e.uid);
/** A Strategy with a different card name from those. */
const another = (c: Query): Filter => ({ ...STRATEGY, where: otherName(c, carriedOut(c)) });
/** "When this card is put into soul from the order zone". */
const strikes = when.movedTo('soul', (e) => e.from === 'order');

/** "[Stand] this unit, and it gets drive -1 until end of turn". */
const standAgain: Run = (c) => {
  c.stand(c.self);
  c.give(c.self, { drive: -1 }, 'turn');
};

/**
 * Whether paying with some of these cards is worth it: a Strategy in drop can be recovered, by this card or another.
 */
const worthPaying = (c: Query, cards: number[]): boolean =>
  cards.some((u) => c.is(u, STRATEGY) || c.is(u, gladlyGiven(c)));

/** Avantgarda: set up Strategies, send them into soul for their effect, and attack again and again. */
export default defineCards({
  // Blue Deathster, "Skyrender" Avantgarda
  'D-BT09/007': {
    abilities: [
      act('VC', { if: hasSoraPeriod, cost: [strategyIntoSoul], limit: 'turn' }, (c) => {
        c.draw();
        c.give(c.self, { power: 5000 }, 'turn');
        c.grant(c.self, 'again', 'turn');
      }),
    ],
    grants: {
      again: auto(
        when.attackEnds('VC'),
        {
          // Richter may already have handed back to a Skyrender, and cannot stand then.
          if: (c) => c.unmoved && (c.on('battleEnded').hits.includes(c.oppVg) || c.personaRode),
          cost: [counterBlast(1), discard(1)],
          limit: 'turn',
        },
        standAgain,
      ),
    },
  },
  // Blue Deathster, Sachsen Ausfuhl
  'D-BT09/074': [
    auto(
      when.placed('RC'),
      {
        idle: (c) => !c.drop({ ...STRATEGY, grade: 2 }).length && !worthPaying(c, c.soul()),
        cost: [soulBlast(2)],
      },
      (c) => takeFromDrop(c, { ...STRATEGY, grade: 2 }),
    ),
  ],
  // Blue Deathster, Ruri Turning
  'D-BT09/077': [
    act(
      'RC',
      {
        idle: (c) => !c.drop({ ...STRATEGY, grade: 1 }).length && !worthPaying(c, [...c.soul(), ...c.hand()]),
        cost: [soulBlast(1), discard(1)],
        limit: 'turn',
      },
      (c) => takeFromDrop(c, { ...STRATEGY, grade: 1 }),
    ),
  ],
  // Bomber Strategy: Dusting
  'D-BT09/080': [
    auto(strikes, function* (c) {
      c.give(yield* c.choose([c.vg], { intent: 'help' }), { power: 10_000 }, 'turn');
      c.rule('opp', { noIntercept: true, noBlitz: true }, 'turn');
    }),
  ],
  // Blue Deathster, Req Gewehnr
  'D-BT10/046': [
    cont('RC', (c) => {
      if (c.myTurn && c.vgIs(AVANTGARDA)) c.give(c.self, { power: carriedOut(c).length ? 10_000 : 5000 });
    }),
  ],
  // Blue Deathster, "Skyrendriver" Avantgarda Richter
  'D-BT13/008': [
    act(
      'hand',
      {
        if: (c) => c.oppVgGrade >= 3,
        cost: [
          custom(
            'Reveal this card and bind your vanguard',
            (c) => c.vgIs(SKYRENDER),
            (c) => void c.reveal(c.self),
          ),
        ],
      },
      (c) => {
        // There is always a vanguard here, so the old one is bound a moment after the ride instead of before it.
        const bound = c.vg;
        c.ride(c.self);
        if (c.vg !== c.self) return;
        c.toBind(bound);
        // "All of the original [ACT] abilities" of a Skyrender: it has exactly one, its first.
        c.grant(c.self, { def: c.card(bound).def, key: '1' }, 'turn');
      },
    ),
    auto(
      when.attackEnds('VC'),
      { if: hasSoraPeriod, idle: (c) => !c.bind(SKYRENDER).length, cost: [discard(2)] },
      function* (c) {
        const [next] = yield* c.choose(c.bind(SKYRENDER), { intent: 'gain' });
        if (next === undefined) return;
        c.ride(next);
        c.give(next, { power: 10_000, drive: -1 }, 'turn');
      },
    ),
  ],
  // Blue Deathster, Asagi Milestone
  'D-BT13/047': [
    auto(
      when.placed('RC'),
      { if: (c) => c.vgIs(DEATHSTER), idle: (c) => !c.drop(AVANTGARDA_3).length, cost: [counterBlast(1)] },
      (c) => takeFromDrop(c, AVANTGARDA_3),
    ),
    cont('RC', (c) => {
      if (carriedOut(c).length) c.give(c.self, { power: 5000 });
    }),
  ],
  // Ala Dargente
  'D-SS12/063': [
    auto(
      when.vanguardAttacks('RC', (_, c) => c.vgIs(AVANTGARDA)),
      (c) => c.give(c.self, { power: 5000 }, 'turn'),
    ),
    auto(when.placed('RC'), { if: (c) => carriedOut(c).length > 0, cost: [soulBlast(1)] }, (c) =>
      searchDeckOr(c, ['drop'], another(c), 'hand'),
    ),
  ],
  // Blue Deathster, Sabine Merkmal
  'DZ-BT04/030': [
    ...[when.placed('RC', duringMyTurn), when.discarded((e, c) => c.myTurn && byVanguard(e, c))].map(
      (timing) =>
        auto(
          timing,
          {
            if: (c) => c.vgIs(DEATHSTER),
            idle: (c) => !c.drop(STRATEGY).length,
            cost: [energyBlast(3)],
            text: 1,
          },
          (c) => takeFromDrop(c, STRATEGY),
        ),
    ),
    auto(
      when.vanguardAttacks('RC', (_, c) => c.vgIs(AVANTGARDA_3)),
      (c) => c.give(c.self, { power: 5000 }, 'turn'),
    ),
  ],
  // Blue Deathster, Stabil Helfen
  'DZ-BT04/091': {
    abilities: [
      auto(
        when.boosts((e, c) => c.is(e.attacker, DEATHSTER)),
        { may: true },
        (c) => {
          c.grant(c.self, 'pressure', 'battle');
          c.later('battleEnd', 'retire', c.self);
        },
      ),
    ],
    grants: {
      pressure: cont('RC', (c) => {
        if (boosting(c)) c.rule('opp', { guardAtLeast: 2 });
      }),
      retire: later((c) => void c.retire(c.targets)),
    },
  },
  // Blue Deathster, "Skyrenspecter" Avantgarda Masques
  'DZ-BT12/009': [
    onlyRiddenFrom({ ...AVANTGARDA, grade: 3 }),
    act('VC', { if: hasSoraPeriod, cost: [strategyIntoSoul], limit: 'turn' }, (c) => {
      c.draw();
      c.give(c.self, { power: 5000 }, 'turn');
    }),
    auto(
      when.phaseStarts('battle', 'VC'),
      { idle: (c) => !c.orderZone(another(c)).length, cost: [removeKin('Avantgarda')] },
      function* (c) {
        const strategy = yield* c.choose(c.orderZone(another(c)), {
          intent: 'help',
          verb: 'To soul',
          prompt: 'Choose a Strategy to put into soul',
        });
        c.toSoul(strategy);
      },
    ),
    auto(when.attackEnds('VC'), { cost: [counterBlast(1), discard(1)], limit: 'turn' }, standAgain),
  ],
});
