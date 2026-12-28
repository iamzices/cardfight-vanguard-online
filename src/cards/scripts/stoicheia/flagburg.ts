import { act, auto, cont, defineCards, play, type Run, when } from '#engine/abilities.ts';
import { counterBlast, either, energyBlast, moveSelf, reveal, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { EventOf } from '#engine/state.ts';
import { unmoved } from '../phrases.ts';
import { strikeFromBack } from './common.ts';

const FLAGBURG: Filter = { name: 'Flagship Dragon, Flagburg Dragon' };
const FLAG: Filter = { has: 'Flagburg' };
const FLAG_3: Filter = { has: 'Flagburg', minGrade: 3 };
const MOVABLE: Filter = { without: 'cannotMove' };

/** Paying to stand a unit that stands already would be a waste, so it is not offered. */
const rested = (c: Query): boolean => c.is(c.self, { stand: false });

/** "This unit attacked a vanguard". */
const atVanguard = (e: EventOf<'attacked'> | EventOf<'battleEnded'>, c: Ctx): boolean =>
  e.targets.includes(c.oppVg);
const inCentre = (c: Query): boolean => c.is(c.self, { at: 'BC' });

/** "[Stand] this unit". */
const standUp: Run = (c) => void c.stand(c.self);

/** Flagburg: the more attacks you make, the harder the vanguard hits. */
export default defineCards({
  // Flagship Dragon, Flagburg Dragon
  'D-BT03/009': [
    auto(
      when.attacksVanguard('VC'),
      { idle: (c) => c.battleNumber < 3, cost: [counterBlast(1)] },
      function* (c) {
        const attacks = c.battleNumber;
        if (attacks >= 3) c.draw();
        if (attacks >= 4) c.retire(yield* c.choose(c.oppRears(), { n: 2, by: 'opp', intent: 'lose' }));
        if (attacks >= 5) {
          c.give(c.self, { power: 10_000 }, 'battle');
          c.rule('opp', { guardAtLeast: 3 }, 'battle');
        }
      },
    ),
  ],
  // Ascendance Assault
  'D-BT03/050': [
    auto(
      when.rodeUpon(),
      {
        if: unmoved,
        cost: [
          either(
            [soulBlast(1, { other: true })],
            [reveal(1, 'hand', { name: ['Flagship Dragon, Flagburg Dragon', 'Inroad Shooter'] })],
          ),
        ],
      },
      (c) => c.call(c.self),
    ),
    auto(
      when.event(
        'attacked',
        'RC',
        (e, c) => e.side === c.me && e.uid !== c.self && e.circle !== 'V' && atVanguard(e, c),
      ),
      { if: (c) => c.vgIs(FLAGBURG), idle: (c) => !rested(c), cost: [counterBlast(1)], limit: 'turn' },
      standUp,
    ),
  ],
  // High Rate Burst Dragon
  'D-BT03/052': {
    abilities: [
      auto(when.placed('RC'), { if: (c) => c.vgIs(FLAGBURG) }, function* (c) {
        c.grant(yield* c.choose(c.rears({ other: true }), { intent: 'help' }), 'burst', 'turn');
      }),
    ],
    grants: {
      burst: auto(
        when.attacks('RC'),
        { if: (c) => c.battleNumber === 1, cost: [counterBlast(1), soulBlast(1)] },
        standUp,
      ),
    },
  },
  // Blue Artillery Dragon, Inlet Pulse Dragon
  'D-BT04/014': [
    auto(
      when.attackEnds('RC', atVanguard),
      {
        if: (c) => c.oppVgGrade >= 3 && c.battleNumber === 1 && c.vgIs(FLAGBURG),
        cost: [soulBlast(1)],
      },
      standUp,
    ),
    auto(
      when.turnEnds('RC'),
      { if: (c) => c.battleNumber >= 4, cost: [moveSelf('soul')] },
      (c) => void c.draw(),
    ),
  ],
  // Advance of Great Cause
  'D-BT04/120': [
    play(function* (c) {
      c.give(yield* c.choose(c.units(FLAGBURG), { intent: 'help' }), { power: 20_000 }, 'battle');
    }),
  ],
  // Rousing Breath Dragon
  'D-BT07/049': [
    cont('RC', (c) => {
      if (inCentre(c) && c.battle && c.battleNumber >= 5 && c.vgIs(FLAG))
        c.discount(c.vg, { counter: 1, kind: 'auto' });
    }),
  ],
  // Ballistic Dragon
  'D-BT12/093': [
    cont('GC', (c) => {
      if (c.battle && c.battleNumber >= 4 && c.vgIs(FLAG)) c.give(c.self, { shield: 10_000 });
    }),
  ],
  // Empyrean Blue Dragon, Shelling Cannon Dragon
  'D-SS05/Re45': {
    abilities: [
      auto(
        when.phaseStarts('battle', 'RC', (_, c) => inCentre(c)),
        { if: (c) => c.vgIs(FLAGBURG) && c.oppVgGrade >= 3, cost: [counterBlast(1)] },
        (c) => strikeFromBack(c, [c.self], 10_000),
      ),
      cont('RC', (c) => {
        if (inCentre(c)) c.grant(c.self, 'sidestep');
      }),
    ],
    grants: {
      // Moving is something a player does in the main phase, so it is offered like an ability.
      sidestep: act('RC', { text: 2, if: (c) => c.is(c.self, MOVABLE) }, function* (c) {
        const free = (['BL', 'BR'] as const).filter((at) => c.rears({ at }).every((u) => c.is(u, MOVABLE)));
        const circle = yield* c.chooseCircle('me', 'Move this unit where?', free);
        if (circle) c.shift(c.self, circle);
      }),
    },
  },
  // Giant Sea Dragon, Boatpelagic Dragon
  'DZ-BT05/036': [
    auto(when.placedFrom('hand'), { may: true }, (c) => void c.soulCharge(1)),
    auto(
      when.attackEnds('RC', atVanguard),
      {
        if: (c) => c.battleNumber <= 2 && c.vgIs({ ...FLAG_3, stand: true }),
        cost: [either([counterBlast(1)], [energyBlast(3)])],
        limit: 'turn',
      },
      (c) => {
        c.stand(c.self);
        c.give(c.self, { power: 10_000 }, 'turn');
      },
    ),
  ],
});
