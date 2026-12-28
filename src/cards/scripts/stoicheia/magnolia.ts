import { act, auto, cont, defineCards, later, note, play, when } from '#engine/abilities.ts';
import { counterBlast, moveSelf, retireSelf, soulBlast } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import { type Circle, isFront } from '#engine/types.ts';
import {
  anyOf,
  attacking,
  byVanguard,
  chargeOnce,
  duringMy,
  onlyRiddenFrom,
  removeKin,
  retireOne,
  rodeUponBy,
  takeFromDrop,
  vanguardPlaced,
} from '../phrases.ts';
import { strikeFromBack } from './common.ts';

const MAGNOLIA: Filter = { has: 'Magnolia' };
const MAGNOLIA_3: Filter = { has: 'Magnolia', minGrade: 3 };
const KING: Filter = { name: 'Sylvan Horned Beast King, Magnolia' };
const MASQUES: Filter = { name: 'Sylvan Horned Beast King of Calamity, Magnolia Masques' };

/** "[AUTO]Back Row (RC):When this unit attacks". */
const fromBackRow = (e: { circle: Circle }): boolean => !isFront(e.circle);
const inBackRow = (c: Query): boolean => c.is(c.self, { row: 'back' });

/** Sylvan Horned Beast King, Magnolia: rear-guards that attack from the back row. */
export default defineCards({
  // Sylvan Horned Beast, Damainaru
  'D-BT02/009': [
    auto(when.placed('RC'), { if: (c) => c.vgIs(KING), cost: [soulBlast(1)] }, function* (c) {
      strikeFromBack(c, yield* c.choose(c.rears(), { intent: 'help' }), 5000);
    }),
    auto(when.chosen('RC', byVanguard), { limit: 'turn' }, (c) => c.give(c.self, { power: 5000 }, 'turn')),
  ],
  // Wild Intelligence
  'D-BT02/025': [
    play({ cost: [counterBlast(1)] }, function* (c) {
      c.mill(3);
      yield* c.callFrom(c.drop({ maxGrade: c.vgGrade }), { n: c.vgIs(KING) ? 2 : 1, upTo: true });
    }),
  ],
  // Sylvan Horned Beast Emperor, Magnolia Elder
  'D-BT04/013': [
    auto(when.placed('VC'), (c) => c.callFrom(c.soul(), { upTo: true })),
    cont('VC', (c) => {
      if (!c.soul(MAGNOLIA).length && !c.rears(MAGNOLIA).length) return;
      c.flag(c.rears(), 'attacksFromBack', 'interceptsFromBack');
      c.give(c.rears(), { power: 5000 });
    }),
  ],
  // Sylvan Horned Beast, Alpin
  'D-BT07/015': {
    abilities: [
      auto(when.attacksVanguard('RC'), { if: (c) => c.vgIs(MAGNOLIA) }, (c) => {
        const power = 5000 * Math.floor(c.units({ minGrade: 2 }).length / 2);
        c.give(c.self, { power }, 'battle');
        if (power >= 10_000) c.later('battleEnd', 'recharge', c.self);
      }),
    ],
    grants: {
      recharge: later(function* (c) {
        if (!(yield* c.mayPay([moveSelf('bind')]))) return;
        c.counterCharge(1);
        c.soulCharge(1);
      }),
    },
  },
  // Sylvan Horned Beast, Goildoat
  'D-BT09/014': {
    abilities: [
      auto(
        vanguardPlaced('drop', MAGNOLIA, duringMy('ride')),
        { if: (c) => !c.soul({ name: c.name(c.self) }).length, cost: [moveSelf('soul')] },
        (c) => c.give(c.vg, { power: 5000 }, 'turn'),
      ),
      auto(when.attacks('RC', fromBackRow), (c) => {
        c.give(c.self, { power: 10_000 }, 'battle');
        c.later('battleEnd', 'depart', c.self);
      }),
    ],
    grants: {
      depart: later(function* (c) {
        if (c.is(c.self, { at: 'BC' }) && (yield* c.mayPay([retireSelf()]))) c.draw();
      }),
    },
  },
  // Sylvan Horned Beast King of Calamity, Magnolia Masques
  'D-BT12/013': {
    abilities: [
      onlyRiddenFrom({ ...MAGNOLIA, grade: 3 }),
      cont('VC', (c) => {
        if (!c.myTurn) return;
        const marked = c.rears({ marked: 'Dragontree' });
        c.flag(marked, 'attacksFromBack');
        c.give(marked, { power: 10_000 });
      }),
      act('VC', { cost: [removeKin('Magnolia')], limit: 'turn' }, (c) => c.grant(c.self, 'ambush', 'turn')),
    ],
    grants: {
      ambush: auto(
        when.event(
          'attacked',
          'VC',
          (e, c) => e.side === c.me && fromBackRow(e) && e.targets.includes(c.oppVg),
        ),
        (c) => retireOne(c),
      ),
    },
  },
  // Forced Grow Dragon
  'D-BT12/032': [
    auto(when.placedOutsideBattle(), { if: (c) => c.vgIs(MASQUES), cost: [counterBlast(1)] }, (c) =>
      c.callFrom(c.drop({ maxGrade: 3 }), { n: c.marked('Dragontree').length, upTo: true }),
    ),
    auto(when.attacks('RC'), (c) => {
      if (c.vgIs(MAGNOLIA)) c.give(c.vg, { power: 5000 }, 'turn');
    }),
  ],
  // Sylvan Horned Beast King, Magnolia
  'D-SD04/001': [
    auto(when.attackEnds('VC'), { cost: [counterBlast(1)] }, function* (c) {
      const units = yield* c.choose(c.rears(), { n: c.personaRode ? 3 : 1, intent: 'help' });
      strikeFromBack(c, units, 5000);
    }),
  ],
  // Sylvan Horned Beast, Charis
  'D-SD04/003': [
    auto(rodeUponBy({ name: 'Sylvan Horned Beast, Lattice' }), { may: true }, function* (c) {
      const [card] = c.reveal(c.top(1));
      if (card === undefined) return;
      if (c.is(card, { unit: true, maxGrade: 2 })) yield* c.call(card);
      else c.toSoul(card);
    }),
    cont('RC', (c) => {
      if (inBackRow(c) && attacking(c)) c.give(c.self, { power: 5000 });
    }),
  ],
  // Mercy Sylvan Horned Beast, Lattice
  'DZ-BT01/121': [
    auto(rodeUponBy({ ...MAGNOLIA, grade: 3 }), { cost: [soulBlast(1)] }, (c) =>
      takeFromDrop(c, anyOf(c, { minGrade: 3 }, { order: 'normal' })),
    ),
    cont('RC', (c) => {
      if (c.myTurn && c.vgIs(MAGNOLIA_3)) c.give(c.self, { power: 5000 });
    }),
  ],
  // Sylvan Horned Beast, Voldyaar
  'DZ-BT08/037': [
    auto(when.attacks('RC'), { if: (c) => c.vgIs(MAGNOLIA_3) }, (c) => {
      c.give(c.self, { power: 5000 }, 'battle');
      c.rule('opp', { noIntercept: true }, 'battle');
    }),
    auto(
      when.turnEnds('RC'),
      {
        if: (c) =>
          c.vgIs(MAGNOLIA_3) && c.past('attacked', (e) => e.side === c.me && fromBackRow(e)).length > 0,
        cost: [moveSelf('soul')],
      },
      (c) => void c.draw(),
    ),
  ],
  // Sylvan Horned Beast, Maleeva
  'DZ-SS08/Re27': [
    note(),
    auto(when.placed('RC'), { if: (c) => c.vgIs(MASQUES), cost: [soulBlast(1)] }, (c) => {
      c.give(c.self, { power: 5000 }, 'turn');
      chargeOnce(c);
    }),
    cont('RC/GC', (c) => {
      if (!c.vgIs(MASQUES)) return;
      c.flag(c.self, 'interceptsFromBack');
      c.give(c.self, { shield: 5000 * c.marked('Dragontree').length });
    }),
  ],
});
