import { act, auto, cont, defineCards, later, when } from '#engine/abilities.ts';
import { custom, discard, energyBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import { bindMoons, otherName, perform, rodeUponBy, unmarkedRears } from '../phrases.ts';

const DANCER: Filter = { has: 'X-CeeDaNCe' };
const NET = 'X-ceed NET';
const CRIMSON_MOON: Filter = { tag: 'crimson moon' };

/** "Choose one of your (RC) without any X-ceed NET markers, and put an X-ceed NET marker." */
function* spreadNet(c: Ctx) {
  const free = unmarkedRears(c, NET);
  const circle = yield* c.chooseCircle('me', 'Which circle gets the X-ceed NET marker?', free);
  if (circle) c.addMarker('me', circle, NET);
}

/** Impauldio as X-CeeDaNCe: markers on circles that grow with the AutoMOD gauges. */
export default defineCards({
  // X-CeeDaNCe, Impauldio "Fantôme"
  'DZ-BT14/019': {
    partly: true,
    abilities: [
      act(
        'VC',
        {
          text: 2,
          limit: 'turn',
          cost: [bindMoons(1, 99)],
        },
        (c) =>
          perform(
            c,
            {
              'This unit gets drive +1': () => c.give(c.self, { drive: 1 }, 'turn'),
              'This unit gets critical +1': () => c.give(c.self, { critical: 1 }, 'turn'),
              'The rear-guard behind it can attack and intercept from there': () =>
                c.gain('fromBehind', 'opponentTurn'),
            },
            Math.min(3, c.bind(CRIMSON_MOON).length),
          ),
      ),
    ],
    grants: {
      fromBehind: cont('VC/RC', (c) =>
        c.flag(c.units({ at: 'BC', marked: NET }), 'attacksFromBack', 'interceptsFromBack'),
      ),
    },
  },
  // X-CeeDaNCe, Precee Forwatt
  'DZ-BT14/021': {
    partly: true,
    abilities: [
      act(
        'RC',
        {
          if: (c) => c.gauges('AutoMOD', { ...DANCER, where: otherName(c) }).length > 0,
          cost: [
            custom(
              'Put this unit face up as an AutoMOD gauge',
              () => true,
              (c) => c.toGauge(c.self, 'AutoMOD'),
            ),
          ],
        },
        function* (c) {
          const left = c.g.lastCircle(c.self);
          const card = yield* c.chooseOne(c.gauges('AutoMOD', { ...DANCER, where: otherName(c) }), {
            intent: 'gain',
          });
          if (card !== null && left && left !== 'V') yield* c.call(card, { to: [left] });
        },
      ),
    ],
  },
  // X-CeeDaNCe, Dras Evolia
  'DZ-BT14/119': [
    auto(rodeUponBy({ has: 'Impauldio', grade: 3 }), function* (c) {
      yield* spreadNet(c);
      const seen = c.top(7);
      const [gauge] = yield* c.choose(seen, {
        upTo: true,
        intent: 'arrange',
        prompt: 'Which card becomes an AutoMOD gauge?',
      });
      if (gauge !== undefined) c.toGauge(gauge, 'AutoMOD');
      c.toDrop(
        yield* c.choose(
          seen.filter((uid) => uid !== gauge && c.is(uid, CRIMSON_MOON)),
          { upTo: true, intent: 'arrange', verb: 'Discard', among: seen.filter((uid) => uid !== gauge) },
        ),
      );
      c.shuffle();
      c.toHand(yield* c.choose(c.gauges('AutoMOD'), { upTo: true, intent: 'gain' }));
    }),
  ],
  // X-CeeDaNCe, Vindschtar
  'DZ-BT16/017': {
    partly: true,
    abilities: [
      auto(
        when.attacks('RC'),
        {
          text: 2,
          if: (c) => c.is(c.self, { at: 'BC' }) && c.vgIs({ has: 'Impauldio', minGrade: 3 }),
          cost: [discard(1)],
        },
        (c) => {
          const moons = c.bind(CRIMSON_MOON).length;
          const boost = (moons >= 1 ? 5000 : 0) + (moons >= 3 ? 5000 : 0);
          if (boost) c.give(c.vg, { power: boost }, 'turn');
          if (moons >= 2) {
            c.flag(c.self, 'drives', 'battle');
            c.give(c.self, { drive: -1 }, 'battle');
          }
          if (moons >= 4) c.set(c.self, { drive: 2 }, 'battle');
          c.later('battleEnd', 'bind');
        },
      ),
    ],
    grants: { bind: later((c) => c.toBind(c.self)) },
  },
  // The marker of X-ceed NET
  'MARKER/x-ceed-net': {
    abilities: [],
    grants: {
      home: auto(when.turnEnds('RC'), { if: (c) => c.is(c.self, DANCER), cost: [energyBlast(2)] }, (c) =>
        c.toHand(c.self),
      ),
    },
  },
});
