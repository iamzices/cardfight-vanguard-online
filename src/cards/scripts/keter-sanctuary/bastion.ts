import { act, auto, cont, defineCards, later, when } from '#engine/abilities.ts';
import { counterBlast, discard, energyBlast, retireSelf } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import { hasGrade3, mayRevealGrade3, standRears } from '../phrases.ts';

const BASTION: Filter = { has: 'Bastion' };
const BASTION_3: Filter = { has: 'Bastion', minGrade: 3 };
const BASTION_OR_ALDEN: Filter = { has: ['Bastion', 'Alden'] };
const BASTION_OR_ALDEN_3: Filter = { has: ['Bastion', 'Alden'], minGrade: 3 };

/** Whether a drive check of the current battle revealed a card of this grade. */
const revealedGrade = (c: Query, fits: (grade: number) => boolean): boolean =>
  c.battle?.revealed.some((r) => fits(r.grade)) ?? false;

/** Bastion: a deck full of grade 3 units that stand up again. */
export default defineCards({
  // Knight of Heavenly Echoes, Sonithea
  'D-BT07/082': [
    auto(
      when.boostEnds((e, c) => e.uid === c.vg && c.vgIs(BASTION)),
      { if: (c) => !revealedGrade(c, (g) => g === 3), cost: [counterBlast(1), retireSelf()] },
      standRears,
    ),
  ],
  // Decisive Heavenly Axe, Delibere
  'D-BT09/029': [
    auto(
      when.event('hit', 'RC', (e, c) => e.vanguard && (e.uid === c.self || e.boosters.includes(c.self))),
      function* (c) {
        const found = yield* c.dig({ look: 7, filter: BASTION, into: 'hand', others: 'shuffle' });
        if (found.length && c.is(c.self, { row: 'back' })) c.retire(c.self);
      },
    ),
  ],
  // Knight of Heavenly Signs, Wefliese
  'D-BT09/087': [
    auto(when.guards(), { if: (c) => c.vgIs(BASTION) }, function* (c) {
      const units = yield* c.choose(c.rears({ minGrade: 3 }), {
        any: true,
        intent: 'lose',
        verb: 'Guard',
        prompt: 'Choose any number of rear-guards to guard with',
      });
      yield* c.toGuard(units);
      c.give(units, { shield: 5000 }, 'battle');
    }),
  ],
  // Apex Ruler, Bastion
  'D-SD03/001': [
    cont('VC', (c) => {
      if (c.myTurn) c.give(c.allUnits({ grade: 3 }), { power: 2000 });
    }),
    auto(
      when.event('battleEnded', 'VC', (e, c) => e.side === c.me && revealedGrade(c, (g) => g === 3)),
      { cost: [discard(1)], limit: 'turn' },
      function* (c) {
        c.give(yield* standRears(c), { power: 10_000 }, 'turn');
      },
    ),
  ],
  // Solitary Path Knight, Armingal
  'DZ-BT10/055': {
    abilities: [
      act('RC', { if: (c) => c.vgIs(BASTION_3), cost: [energyBlast(3)], limit: 'turn' }, (c) => {
        c.flag(c.self, 'attacksColumn', 'turn');
        c.later('turnEnd', 'retire', c.self);
      }),
    ],
    grants: { retire: later((c) => void c.retire(c.targets)) },
  },
  // Knight of True Shot, Illtyyd
  'DZ-SS15/Re24': {
    abilities: [
      cont('RC', (c) => {
        if (c.vgIs(BASTION_OR_ALDEN_3)) c.flag(c.self, 'boost');
      }),
      auto(
        {
          on: ['placed', 'stood'],
          self: false,
          where: 'RC',
          test: (e, c) => {
            if (!c.myTurn || c.phase !== 'battle' || !c.is(c.self, { row: 'back' })) return false;
            if (e.type === 'placed') return e.side === c.me && e.circle !== 'V' && e.uid !== c.self;
            return e.type === 'stood' && c.sameColumn(c.self).includes(e.uid);
          },
        },
        {
          if: (c) => c.vgIs(BASTION_OR_ALDEN_3) && c.is(c.self, { stand: false }),
          may: true,
          limit: 'turn',
        },
        (c) => {
          if (c.stand(c.self).length) c.later('turnEnd', 'toSoul', c.self);
        },
      ),
      auto(when.guards(), { if: hasGrade3(BASTION_OR_ALDEN) }, function* (c) {
        if (yield* mayRevealGrade3(c, BASTION_OR_ALDEN)) c.give(c.self, { shield: 5000 }, 'battle');
      }),
    ],
    grants: { toSoul: later((c) => c.toSoul(c.targets)) },
  },
});
