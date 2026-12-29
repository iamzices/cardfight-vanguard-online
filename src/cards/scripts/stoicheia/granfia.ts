import { act, auto, cont, defineCards, when } from '#engine/abilities.ts';
import { custom, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import { vanguardAttacked } from '../phrases.ts';
import { PLANT_GAUGE } from './common.ts';

const GRANFIA: Filter = { has: 'Granfia' };
const LAVIEN = 'Lavien Lord, Granfia';
const ROSE: Filter = { has: 'Noblesserose', token: true };
const roses = (c: Query): number[] => c.rears(ROSE);
/** Every plant gauge of your rear-guards. */
const plants = (c: Query): number[] => c.gauges(PLANT_GAUGE);

/**
 * "All Plant tokens on your (RC) become plant gauges, call a … token to your back row center (RC), and put all of your
 * plant gauges on that unit."
 */
function* bloom(c: Ctx, token: string, withRoses = false) {
  const seeds = c.rears({ name: 'Plant', token: true });
  const old = withRoses ? roses(c) : [];
  const before = [...plants(c), ...seeds, ...old];
  c.toGauge([...seeds, ...old], PLANT_GAUGE);
  const [rose] = yield* c.callTokens(token, 1, { to: ['BC'] });
  if (rose !== undefined) c.toGauge(before, PLANT_GAUGE, { of: rose });
}

/** Discards gauges and roses for a cost. The gauges go first, or they would leave together with their rose. */
function payWithPlants(c: Ctx, cards: number[]): void {
  const by = c.cause;
  c.paid.other.push(...cards);
  c.g.drop(
    cards.filter((uid) => !c.onField(uid)),
    by,
  );
  c.g.drop(
    cards.filter((uid) => c.onField(uid)),
    by,
  );
}

/** Every rose stays where it is, gathers the plant gauges and grows with them. */
const takesRoot = () =>
  cont('RC', (c) => {
    c.flag(c.self, 'cannotMove', 'cannotMoveToGuard');
    if (!c.vgIs(GRANFIA)) return;
    c.flag(c.self, 'gathersPlants');
    c.give(c.self, { power: 5000 * c.gaugesOf(c.self).length });
  });

/** Granfia: a rose that all plants take root in. */
export default defineCards({
  // Noblesserose
  'D-BT09/T01': [takesRoot()],
  // Noblesserose "Rosarossa"
  'DZ-BT10/T01': [
    takesRoot(),
    auto(
      vanguardAttacked('RC'),
      {
        limit: 'turn',
        cost: [
          custom(
            'Discard any number of plant gauges',
            (c) => c.gaugesOf(c.self).length > 0,
            function* (c) {
              const cards = yield* c.choose(c.gaugesOf(c.self), {
                any: true,
                min: 1,
                intent: 'lose',
                each: true,
              });
              payWithPlants(c, cards);
            },
          ),
        ],
      },
      (c) => c.give(c.vg, { power: 5000 * c.paid.other.length }, 'battle'),
    ),
  ],
  // Lavien Lord, Granfia
  'D-BT09/013': [
    act('VC', { cost: [soulBlast(1)], limit: 'turn' }, (c) => bloom(c, 'D-BT09/T01')),
    auto(
      when.attackEnds('VC'),
      {
        idle: (c) => !c.rears().length,
        cost: [
          custom(
            'Put up to 5 tokens or gauges into drop',
            (c) => plants(c).length + roses(c).length > 0,
            function* (c) {
              const cards = yield* c.choose([...plants(c), ...roses(c)], {
                n: 5,
                min: 1,
                intent: 'lose',
                each: true,
              });
              payWithPlants(c, cards);
            },
          ),
        ],
      },
      function* (c) {
        const n = c.paid.other.length;
        const unit = yield* c.choose(c.rears(), { intent: 'help' });
        c.give(unit, { power: 5000 * n }, 'turn');
        if (n >= 3) c.stand(unit);
      },
    ),
  ],
  // Radien Lord, Granfia Julament
  'DZ-BT10/035': [
    auto(
      when.placed('VC', (e, c) => e.previous !== undefined && c.is(e.previous, { name: LAVIEN })),
      function* (c) {
        c.personaRide();
        for (const key of ['1', '2']) c.grant(c.self, { def: 'D-BT09/013', key }, 'turn');
        yield* bloom(c, 'DZ-BT10/T01', true);
      },
    ),
    auto(when.turnEnds('VC'), { if: (c) => c.soul({ name: LAVIEN }).length > 0 }, function* (c) {
      const [lord] = yield* c.choose(c.soul({ name: LAVIEN }), { intent: 'gain', verb: 'Ride' });
      if (lord === undefined) return;
      c.ride(lord, { rest: true });
      const [rose] = yield* c.choose(roses(c), { intent: 'help' });
      if (rose !== undefined) c.toGauge(c.self, PLANT_GAUGE, { of: rose });
    }),
  ],
  // Shawa-Shawa Caboure
  'DZ-SS15/Re32': {
    abilities: [
      act('RC/drop', { if: (c) => roses(c).length > 0, cost: [soulBlast(1)] }, function* (c) {
        const [rose] = yield* c.choose(roses(c), { intent: 'help' });
        if (rose === undefined) return;
        const name = c.name(c.self);
        const used =
          c.past('moved', (e, { card }) => e.side === c.me && e.to === 'deck' && card?.name === name).length >
          0;
        const [pick] = yield* c.option(c.name(c.self), [
          'Put this card as its plant gauge',
          ...(used ? [] : ['Put the top three cards of the deck as its plant gauge']),
        ]);
        if (pick === 0) c.toGauge(c.self, PLANT_GAUGE, { of: rose });
        else {
          c.toGauge(c.top(3), PLANT_GAUGE, { of: rose });
          c.toBottom(c.self);
        }
      }),
      cont('gauge', (c) => {
        const { gauge } = c.card(c.self);
        if (gauge?.of !== undefined && c.is(gauge.of, ROSE)) c.flag(gauge.of, 'immune');
      }),
      auto(
        when.movedTo('drop', (e) => e.gauge === PLANT_GAUGE),
        (c) => c.toBind(c.self),
      ),
    ],
  },
  // Rosearea Inhabitant, Chipmars
  'D-BT12/096': [
    auto(
      when.event(
        'moved',
        'RC',
        (e, c) =>
          e.side === c.me &&
          e.gauge === PLANT_GAUGE &&
          e.to === 'drop' &&
          !!e.by?.cost &&
          e.by.side === c.me &&
          e.together[0] === e.uid &&
          e.together.length >= 3,
      ),
      { limit: 'turn' },
      (c) => c.give(c.self, { power: 10_000 }, 'turn'),
    ),
  ],
});
