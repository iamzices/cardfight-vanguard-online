import { auto, cont, defineCards, when } from '#engine/abilities.ts';
import { discard } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import { chooseAmong, notRegalis, onlyRiddenFrom, perform } from '../phrases.ts';

/** The two that Animus can become. */
const GRADE_3S: Filter = { grade: 3, has: ['Odium', 'Amorta'] };

/** Liael: what she binds comes back, what she keeps as regress gauges adds up to another turn. */
export default defineCards({
  // Destined One of Time, Liael=Odium
  'DZ-BT05/005': {
    partly: true,
    abilities: [
      auto(
        when.attackEnds('VC'),
        { text: 3, if: (c) => c.gauges('regress').length >= 5, cost: [discard(2)], limit: 'divine' },
        (c) => {
          c.extraTurn(['ride', 'main']);
          c.setMark(c.self, 'extraTurn', c.g.s.turn + 1);
        },
      ),
      cont(
        'VC',
        (c) => {
          if (c.card(c.self).marks.extraTurn === c.g.s.turn) c.give(c.self, { drive: -1 });
        },
        { text: 3 },
      ),
    ],
  },
  // One Who Bears Resolve and Sin, Liael=Animus
  'DZ-BT13/006': {
    partly: true,
    abilities: [
      onlyRiddenFrom(GRADE_3S),
      cont('VC', (c) => c.personaWith(c.self, GRADE_3S), { text: 1 }),
      auto(when.placed('VC'), { text: 2 }, function* (c) {
        const card = yield* c.chooseOne([...c.soul(GRADE_3S), ...c.drop(GRADE_3S)], { intent: 'arrange' });
        if (card !== null) {
          const def = c.def(card).id;
          for (const { key } of c.g.db.script(def).abilities) c.grant(c.self, { def, key }, 'fight');
          c.grant(c.self, c.is(card, { has: 'Odium' }) ? 'odium' : 'amorta', 'fight');
        }
        const [kept] = yield* chooseAmong(c, c.top(5), {});
        if (kept !== undefined)
          yield* perform(c, {
            'Bind it': function* () {
              c.toBind(kept);
              c.toDrop(yield* c.choose(c.bind(), { intent: 'arrange' }));
            },
            'Put it face up as a regress gauge': function* () {
              c.toGauge(kept, 'regress');
              c.toDrop(yield* c.choose(c.gauges('regress'), { intent: 'lose' }));
            },
          });
        c.shuffle();
      }),
    ],
    grants: {
      odium: cont('VC', (c) => c.alsoNamed(c.self, 'Destined One of Time, Liael=Odium')),
      amorta: cont('VC', (c) => c.alsoNamed(c.self, 'Fated One of Time, Liael=Amorta')),
    },
  },
  // Sky-engraving Decree, Urut&Luael
  'DZ-BT13/007': {
    partly: true,
    abilities: [
      auto(
        when.own(
          'moved',
          (e, c) =>
            (e.to === 'bind' || e.to === 'gauge') &&
            e.by?.side === c.me &&
            e.by.uid === c.vg &&
            c.vgIs({ has: 'Liael', minGrade: 3 }),
        ),
        { if: (c) => !c.turn('own luael') },
        function* (c) {
          c.count('own luael');
          yield* c.dig({
            look: 5,
            filter: { grade: 3, where: notRegalis(c) },
            into: 'hand',
            others: 'shuffle',
          });
        },
      ),
    ],
  },
});
