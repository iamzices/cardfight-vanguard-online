import { act, auto, cont, defineCards, when } from '#engine/abilities.ts';
import { counterBlast, custom, energyBlast, moveSelf, send } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import { REAR_CIRCLES } from '#engine/types.ts';
import { markedRears, unmarkedRears } from '../phrases.ts';

const FANTOME_3: Filter = { grade: 3, has: 'Fantôme' };
const CRIMSON_MOON: Filter = { tag: 'crimson moon' };
const MOON = 'Crimson Moon';

/** "Your grade 3 rear-guards with "Fantôme" in their card names on (RC) with a Crimson Moon marker", as far as they rest. */
const tired = (c: Query): number[] => c.rears({ ...FANTOME_3, marked: MOON, stand: false });

/** Zerith: first her own image fights beside her, and at last every vanguard that ever became a Fantôme. */
export default defineCards({
  // Great Magick Caster of Transitory, Zerith "Fantôme"
  'DZ-BT14/016': {
    abilities: [
      act('VC', { cost: [counterBlast(1)], limit: 'turn' }, function* (c) {
        const image = yield* c.callTokens('TOKEN/zerith-fantome', 1, { to: ['BC'] });
        c.flag(image, ['attacksFromBack', 'drives'], 'turn');
        c.give(image, { drive: -1 }, 'turn');
      }),
      act(
        'VC',
        {
          if: (c) => c.oppVgGrade >= 3 && !c.fight('own transitory'),
          cost: [
            custom(
              'Bind all Crimson Moon cards',
              (c) => c.soul(CRIMSON_MOON).length + c.drop(CRIMSON_MOON).length > 0,
              (c) => {
                const cards = [...c.soul(CRIMSON_MOON), ...c.drop(CRIMSON_MOON)];
                send(c, cards, 'bind');
              },
            ),
          ],
        },
        function* (c) {
          const triggers = c.drop({ trigger: true, where: (uid) => c.def(uid).trigger !== 'over' });
          const cards = yield* c.choose(triggers, { n: c.paid.bind.length, upTo: true, intent: 'gain' });
          c.toBottom(cards);
          c.shuffle();
          c.count('own transitory', 1, 'fight');
        },
      ),
    ],
  },
  // Great Magick Caster of the Crimson Moon, Zerith "Mirazh"
  'DZ-BT17/015': {
    partly: true,
    abilities: [
      auto(when.attackEnds('VC'), { idle: (c) => !tired(c).length, cost: [counterBlast(1)] }, (c) => {
        c.stand(tired(c));
      }),
      act(
        'VC',
        {
          text: 2,
          limit: 'turn',
          cost: [
            energyBlast(3),
            custom(
              'Put a bound card on a circle as a marker',
              (c) =>
                unmarkedRears(c, MOON).length > 0 &&
                c.bind(CRIMSON_MOON).some((uid) => !c.g.has(uid, 'staysBound')),
              function* (c) {
                const cards = yield* c.choose(c.bind(CRIMSON_MOON), { intent: 'arrange' });
                const circle = yield* c.chooseCircle(
                  'me',
                  'Which circle gets the Crimson Moon marker?',
                  unmarkedRears(c, MOON),
                );
                if (!circle) return;
                c.remove(cards);
                c.addMarker('me', circle, MOON);
              },
            ),
          ],
        },
        (c) => c.give(c.self, { power: 5000, ...(c.oppVgGrade >= 3 && { drive: 1 }) }, 'turn'),
      ),
    ],
  },
  // Fairy of Recollection, Einneruk
  'DZ-BT17/016': {
    partly: true,
    abilities: [
      act(
        'RC/drop',
        { text: 2, idle: (c) => !c.marked(MOON).length, cost: [moveSelf('bind')] },
        function* (c) {
          const circle = yield* c.chooseCircle('me', 'Which Crimson Moon marker?', markedRears(c, MOON));
          if (circle) c.gain(circle, 'turn');
          c.rule('me', { noAct: [{ name: c.name(c.self) }] }, 'turn');
        },
      ),
    ],
    grants: Object.fromEntries(
      REAR_CIRCLES.map((circle) => [
        circle,
        cont('VC/RC', (c) =>
          c.give(c.allUnits({ grade: 3, race: 'Fantôme', at: circle }), {
            power: c.oppVgGrade >= 3 ? 10_000 : 5000,
          }),
        ),
      ]),
    ),
  },
});
