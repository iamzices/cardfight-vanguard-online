import { act, auto, cont, defineCards, later, when } from '#engine/abilities.ts';
import { counterBlast, discard, energyBlast, move, moveSelf, retire, soulBlast } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import {
  anyOf,
  chooseColumn,
  hasDivineSkill,
  isNewName,
  markedRears,
  notRegalis,
  oneOfEach,
  onlyRiddenFrom,
  removeKin,
  rodeUponBy,
  takeFromDrop,
} from '../phrases.ts';

const ZORGA: Filter = { has: 'Zorga' };
const MASQUES: Filter = { name: 'Teasing Spiritualist, Zorga Masques' };
/** "With "Zorga" in its card name and [Divine Skill]". */
const divine = (c: Query): Filter => ({ ...ZORGA, where: hasDivineSkill(c) });

const NORMAL_ORDER: Filter = { order: 'normal' };
/** "Normal orders with different card names in your bind zone". */
const ordersBound = (c: Query): number => c.distinct(c.bind(NORMAL_ORDER), 'name');
/** "If you did Alchemagic this turn". */
const fused = (c: Query): boolean =>
  c.past('custom', (e) => e.name === 'alchemagic' && e.side === c.me).length > 0;

/** Zorga: fuses two orders into one (Alchemagic) and calls units back from the drop zone. */
export default defineCards({
  // Mysterious Rain Spiritualist, Zorga
  'D-BT01/009': [
    cont('VC', (c) => c.rule('me', { alchemagic: ['dropDifferentName'] })),
    act('VC', { cost: [counterBlast(1)], limit: 'turn' }, (c) => c.callFrom(c.drop())),
  ],
  // Teasing Spiritualist, Zorga Masques
  'D-BT10/013': [
    onlyRiddenFrom({ ...ZORGA, grade: 3 }),
    cont('VC', (c) => c.rule('me', { alchemagic: ['drop'] })),
    cont('VC', (c) => {
      if (fused(c)) c.give(c.allUnits({ row: 'front' }), { power: 10_000 });
    }),
    act('VC', { cost: [removeKin('Zorga')], limit: 'turn' }, function* (c) {
      const fits = c.drop(anyOf(c, { unit: true }, NORMAL_ORDER));
      const prompt = 'Choose a unit to call, or a normal order to put into your hand';
      const card = yield* c.chooseOne(fits, { intent: 'gain', verb: 'Choose', prompt });
      if (card === null) return;
      if (c.is(card, { unit: true })) yield* c.call(card);
      else c.toHand(card);
    }),
  ],
  // Keel Severing
  'D-BT10/033': [
    auto(
      when.vanguardAttacks('drop', (e, c) => c.is(e.uid, MASQUES)),
      {
        if: (c) => c.unmoved && isNewName(c),
        idle: (c) => !markedRears(c, 'Dragontree').length,
        cost: [counterBlast(1), retire(1)],
      },
      (c) => c.call(c.self, { to: markedRears(c, 'Dragontree') }),
    ),
  ],
  // Dead Sea Spiritualist, Grave=Zorga
  'D-SS02/SSR03': [
    cont('VC', (c) => {
      if (fused(c)) c.give(c.allUnits({ row: 'front' }), { power: 5000 });
    }),
    act('VC', { cost: [soulBlast(1), discard(1)], limit: 'turn' }, function* (c) {
      yield* takeFromDrop(c, NORMAL_ORDER);
      c.rule('me', { alchemagic: ['dropDifferentName'] }, 'turn');
    }),
  ],
  // Fated One of Taboo, Zorga Nadir
  'DZ-BT02/013': {
    abilities: [
      cont('VC', (c) => c.rule('me', { alchemagic: ['bindDifferentName'] })),
      act(
        'VC',
        { cost: [energyBlast(2), move(1, 'drop', 'bind', NORMAL_ORDER)], limit: 'turn' },
        function* (c) {
          const called = yield* c.callFrom(c.drop(), { n: 2, upTo: true });
          c.give(called, { power: 5000 * ordersBound(c) }, 'turn');
          c.later('turnEnd', 'retire', called);
        },
      ),
      auto(when.attacksGrade('VC', 3), { cost: [soulBlast(1)], limit: 'divine' }, function* (c) {
        const units = yield* chooseColumn(c, c.rears());
        c.stand(units);
        c.later('turnEnd', 'retire', units);
      }),
    ],
    grants: { retire: later((c) => void c.retire(c.targets)) },
  },
  // Abyss Fishing
  'DZ-BT02/110': [
    auto(rodeUponBy({ name: 'Split the Preordained' }), { cost: [soulBlast(1)] }, function* (c) {
      const prompt = 'Choose up to one unit to discard and up to one normal order to take';
      const chosen = yield* oneOfEach(c, c.top(7), [{ unit: true }, NORMAL_ORDER], {
        verb: 'Choose',
        prompt,
      });
      c.toHand(chosen.filter((uid) => c.is(uid, NORMAL_ORDER)));
      c.toDrop(chosen.filter((uid) => c.is(uid, { unit: true })));
      c.shuffle();
    }),
  ],
  // Carrion Crush
  'DZ-BT11/015': [
    auto(
      when.vanguardAttacks('hand/drop', (e, c) => c.is(e.uid, divine(c))),
      { if: (c) => c.unmoved && isNewName(c), cost: [counterBlast(1), retire(1)] },
      function* (c) {
        yield* c.call(c.self);
        c.give(c.self, { power: 5000 * ordersBound(c) }, 'turn');
      },
    ),
    auto(
      when.attackEnds('RC', (e, c) => e.targets.includes(c.oppVg)),
      { cost: [counterBlast(1), moveSelf('bind')] },
      function* (c) {
        c.toHand(yield* c.choose(c.bind({ ...NORMAL_ORDER, where: notRegalis(c) }), { intent: 'gain' }));
      },
    ),
  ],
});
