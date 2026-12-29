import { act, auto, cont, defineCards, play, when } from '#engine/abilities.ts';
import { counterBlast, custom, soulBlast } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import { callTokensUpTo, chooseAmong, perform } from '../phrases.ts';
import { PLANT_GAUGE, PLANT_TOKEN } from './common.ts';

const ESTACION = { has: 'Estacion' } satisfies Filter;
const CELESTIAL_FURY = 'DZ-SS10/001';
const BLAST: Filter = { race: 'Blast' };

const blastToken = (c: Query): number | undefined => c.units({ name: 'Blast' })[0];
const FRONT: Filter = { row: 'front' };

/** Estacion: a Blast token grows with every plant gauge, and her units come at the price of them. */
export default defineCards({
  // Legend of the Celestial Fury, Estacion
  [CELESTIAL_FURY]: {
    partly: true,
    abilities: [
      act('VC', { cost: [counterBlast(1)], limit: 'turn' }, function* (c) {
        const token = blastToken(c);
        if (token === undefined) {
          if (yield* c.confirm('Call a Plant token?')) yield* c.callTokens(PLANT_TOKEN, 1);
        } else if (yield* c.confirm('Add a Plant token to the plant gauge?'))
          c.createGauges(PLANT_TOKEN, 1, PLANT_GAUGE, token);
        const look = c.gauges(PLANT_GAUGE).length >= 6 ? 5 : 3;
        c.toHand(yield* chooseAmong(c, c.top(look), {}, { upTo: false }));
        c.shuffle();
      }),
    ],
  },
  // Legend of the Highest Peak, Estacion "Galloping Pergola"
  'DZ-BT16/014': {
    abilities: [
      auto(
        when.placedBy(['ride', 'superiorRide'], 'VC', (e, c) => {
          return e.previous !== undefined && c.is(e.previous, { ...ESTACION, grade: 3 });
        }),
        function* (c) {
          const fury: Filter = { name: 'Legend of the Celestial Fury, Estacion' };
          const card = yield* c.chooseOne([...c.soul(fury), ...c.drop(fury)], { intent: 'arrange' });
          if (card !== null)
            for (const { key } of c.g.db.script(CELESTIAL_FURY).abilities)
              c.grant(c.self, { def: CELESTIAL_FURY, key }, 'fight');
          if (!c.personaRode) c.personaRide();
        },
      ),
      act('VC', { cost: [soulBlast(1, { ...ESTACION, minGrade: 3 })], limit: 'turn' }, function* (c) {
        const isOrder = (uid: number): boolean => c.is(uid, { order: 'normal', has: 'Blast' });
        const card = yield* c.chooseOne(c.drop({ where: (uid) => c.is(uid, BLAST) || isOrder(uid) }), {
          intent: 'gain',
        });
        if (card === null) return;
        if (isOrder(card)) yield* c.playFree(card);
        else yield* c.call(card);
      }),
      auto(when.phaseStarts('battle', 'VC'), function* (c) {
        yield* perform(c, {
          'Offense: your front row gets +5000 power during your turns': () =>
            c.gain('offense', 'opponentTurn'),
          "Defense: your front row gets +5000 power during your opponent's turns": () =>
            c.gain('defense', 'opponentTurn'),
        });
      }),
    ],
    grants: {
      offense: cont('VC/RC', (c) => {
        if (c.myTurn) c.give(c.allUnits(FRONT), { power: 5000 });
      }),
      defense: cont('VC/RC', (c) => {
        if (!c.myTurn) c.give(c.allUnits(FRONT), { power: 5000 });
      }),
    },
  },
  // Great Blaze Omega Blast
  'DZ-BT16/041': [
    play({ if: (c) => c.vgIs(ESTACION) }, function* (c) {
      const token = blastToken(c);
      yield* perform(c, {
        'Put this card into your soul': () => c.toSoul(c.self),
        'Add this card to the plant gauge':
          token !== undefined && (() => c.toGauge(c.self, PLANT_GAUGE, { of: token })),
      });
      yield* perform(c, {
        'Call up to two Plant tokens': function* () {
          yield* callTokensUpTo(c, PLANT_TOKEN, 2);
        },
        'Call a grade 2 or less Blast from your drop':
          c.vgGrade >= 2 &&
          function* () {
            yield* c.callFrom(c.drop({ ...BLAST, maxGrade: 2 }), { upTo: true });
          },
      });
    }),
  ],
  // The Blast token
  'DZ-SS10/T01': [
    cont('RC', (c) => c.flag(c.self, 'cannotMove', 'cannotMoveToGuard')),
    cont('RC', (c) => {
      if (c.vgIs(ESTACION)) c.flag(c.self, 'immune');
    }),
    act(
      'RC',
      {
        if: (c) => c.vgIs(ESTACION),
        limit: 'turn',
        cost: [
          custom(
            'Put 2 or 3 rear-guards into the plant gauge',
            (c) => c.rears({ other: true }).length >= 2,
            function* (c) {
              const units = yield* c.choose(c.rears({ other: true }), { n: 3, min: 2, intent: 'lose' });
              c.toGauge(units, PLANT_GAUGE, { of: c.self });
            },
          ),
        ],
      },
      (c) => void c.draw(),
    ),
    cont('RC', (c) => {
      const times = Math.floor(c.gaugesOf(c.self).length / 3);
      if (c.vgIs(ESTACION) && c.myTurn && c.vgGrade >= 3) c.give(c.allUnits(FRONT), { power: 5000 * times });
    }),
  ],
});
