import { act, auto, cont, defineCards, later, play, when } from '#engine/abilities.ts';
import { counterBlast, energyBlast, move, moveSelf, retire, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import {
  boosting,
  chooseColumn,
  duringMyTurn,
  moveFrom,
  ownColumn,
  retireOne,
  ridesGrade4FromDeck,
  tookPart,
  wasStood,
} from '../phrases.ts';
import { callOrSwallowTop } from './common.ts';

const BRUCE: Filter = { has: 'Bruce' };
const DIABOLOS: Filter = { has: 'Diabolos' };
const VIOLENCE: Filter = { name: 'Diabolos, "Violence" Bruce' };

// ── Final Rush and Final Burst ──────────────────────────────────────────────────────────────────────
//
// Both are states of the player with a duration, not abilities: they outlast the vanguard that started them and
// cannot be nullified.

const RUSH = 'Final Rush';
const BURST = 'Final Burst';
const inFinalBurst = (c: Query): boolean => c.inState(BURST);
/** "Final Burst" is also "Final Rush". */
const inFinalRush = (c: Query): boolean => c.inState(RUSH) || inFinalBurst(c);

/** "You "Final Rush"", which other cards may be waiting for. */
function begin(c: Ctx, state: string, until: 'turn' | 'opponentTurn'): void {
  c.enterState(state, until);
  c.raise(state);
}

/** "If you are in "Final Rush", this unit gets [Power] +5000". */
const rushing = () =>
  cont('RC', (c) => {
    if (inFinalRush(c)) c.give(c.self, { power: 5000 });
  });

/** "For every two cards in your damage zone". */
const damagePairs = (c: Query): number => Math.floor(c.damageCount / 2);

/** "[Put the rear-guard this unit boosted on the bottom of deck]". */
const boostedToBottom = moveFrom(
  'Put a rear-guard on the bottom of the deck',
  (c) => [c.on('hit').uid].filter((uid) => uid !== c.vg && tookPart(c, uid)),
  'bottom',
);

/** Bruce: enter the Final Rush, stand the front row again and again, and run the opponent over. */
export default defineCards({
  // Diabolos Boys, Eden
  'D-BT01/004': [
    cont('RC', (c) => {
      if (inFinalRush(c)) c.give(c.self, { power: 5000, critical: wasStood(c) ? 1 : 0 });
    }),
    auto(when.hits('RC'), { idle: (c) => !c.oppRears().length, cost: [counterBlast(1)] }, (c) =>
      retireOne(c),
    ),
  ],
  // Diabolos Jetbacker, Lenard
  'D-BT02/004': [
    cont('RC', (c) => {
      if (!inFinalRush(c)) return;
      c.give(c.self, { power: 5000 });
      c.flag(c.self, 'attacksColumn');
    }),
    auto(when.hits('RC'), function* (c) {
      c.soulCharge(1);
      if (c.vgIs(VIOLENCE) && c.open().length) yield* c.callFrom(c.soul(), { upTo: true, open: true });
    }),
  ],
  // Diabolos Boys, Chester
  'D-BT02/079': [
    cont('RC', (c) => {
      if (boosting(c) && c.battle?.attacker === c.vg) c.give(c.self, { power: 5000 });
    }),
  ],
  // Special "Violence" Yell
  'D-BT02/081': [
    play({ if: (c) => c.units(VIOLENCE).length > 0 }, function* (c) {
      c.give(yield* c.choose(c.units(VIOLENCE), { intent: 'help' }), { power: 20_000 }, 'battle');
    }),
  ],
  // Diabolos Returner, Deryck
  'D-BT03/004': [
    rushing(),
    act('RC', { cost: [counterBlast(1), move(1, 'rears', 'soul')], limit: 'turn' }, function* (c) {
      const victims = Math.floor(c.soul().length / 4);
      c.retire(yield* c.choose(c.oppRears(), { n: victims, intent: 'harm' }));
      const open = c.oppOpen().length;
      if (inFinalRush(c))
        yield* c.dig({ look: open, n: open, filter: { unit: true }, into: 'call', others: 'soul' });
    }),
  ],
  // Diabolos Striker, Bryan
  'D-BT03/032': [
    act('RC', { cost: [soulBlast(2)], limit: 'turn' }, (c) => {
      c.give(c.allUnits({ row: 'front' }), { power: 5000 }, 'turn');
      if (inFinalRush(c)) c.give(c.vg, { critical: 1 }, 'turn');
    }),
  ],
  // Diabolos Madonna, Meryl
  'D-BT03/071': [
    auto(when.attacksVanguard('RC'), function* (c) {
      c.give(c.self, { power: 2000 }, 'turn');
      if (inFinalRush(c) && (yield* c.mayPay([soulBlast(1)]))) c.give(c.vg, { power: 10_000 }, 'turn');
    }),
  ],
  // Diabolos, "Unrivaled" Bruce
  'D-BT04/004': [
    auto(when.phaseStarts('ride', 'VC'), { ahead: true }, (c) => begin(c, RUSH, 'turn')),
    auto(
      when.attackEnds('VC'),
      { if: inFinalRush, cost: [counterBlast(1), soulBlast(5)], limit: 'turn' },
      (c) => {
        c.stand(c.units({ row: 'front' }));
        c.give(c.self, { drive: -2 }, 'turn');
      },
    ),
  ],
  // Diabolos Diver, Julian
  'D-BT06/004': [
    auto(when.attacksVanguard('RC'), { cost: [counterBlast(1)], limit: 'turn' }, function* (c) {
      c.give(c.self, { power: 2000 * c.damageCount }, 'turn');
      if (!c.vgIs(BRUCE)) return;
      const n = Math.min(c.soulCharge(damagePairs(c)).length, c.open().length);
      if (n) yield* c.callFrom(c.soul(), { n, upTo: true, open: true });
    }),
  ],
  // Diabolos Girls, Ivanka
  'D-BT06/025': [
    auto(
      when.boostedHits((e) => e.vanguard),
      { if: inFinalRush, cost: [counterBlast(1), boostedToBottom] },
      function* (c) {
        c.draw();
        c.give(yield* c.choose(c.units({ other: true }), { intent: 'help' }), { power: 5000 }, 'turn');
      },
    ),
  ],
  // Diabolos Madonna, Shena
  'D-BT06/041': [
    auto(when.placedFrom('hand'), { cost: [move(1, 'rears', 'soul', { other: true })] }, callOrSwallowTop),
  ],
  // Diabolos, "Viamance" Bruce
  'D-BT09/005': [
    auto(
      when.phaseStarts('battle', 'VC'),
      { if: (c) => c.units().every((uid) => c.is(uid, DIABOLOS)) },
      (c) => {
        begin(c, RUSH, 'opponentTurn');
        if (c.oppVgGrade >= 3) begin(c, BURST, 'opponentTurn');
      },
    ),
    auto(
      when.attacks('VC'),
      { if: inFinalBurst, idle: (c) => !c.rears(DIABOLOS).length, cost: [counterBlast(1)] },
      function* (c) {
        const units = yield* chooseColumn(c, c.rears(DIABOLOS));
        c.stand(units);
        c.give(units, { power: 5000 }, 'turn');
      },
    ),
  ],
  // Diabolos Striker, Greg
  'D-BT09/065': [
    auto(
      when.custom(BURST, 'RC', (e, c) => e.side === c.me && c.is(c.self, { row: 'front' })),
      { cost: [soulBlast(2)] },
      (c) => {
        c.counterCharge(1);
        c.give(c.self, { power: 5000 }, 'turn');
      },
    ),
  ],
  // Diabolos Heavy Launcher, Patrick
  'D-BT10/020': [
    cont('RC', (c) => {
      if (inFinalBurst(c)) c.give(c.self, { power: 10_000 });
    }),
    auto(
      when.attacksVanguard('RC'),
      { if: inFinalRush, idle: (c) => !c.oppRears().length, cost: [soulBlast(1)] },
      function* (c) {
        const moved = yield* c.choose(c.oppRears(), {
          n: inFinalBurst(c) ? 2 : 1,
          intent: 'harm',
          verb: 'Move',
          prompt: 'Choose opposing rear-guards to move to the guardian circle',
        });
        yield* c.toGuard(moved);
      },
    ),
  ],
  // Diabolos Rapid-carrier, Geno
  'D-BT12/020': [
    auto(
      when.vanguardAttacks('RC', (_, c) => c.is(c.self, { row: 'front' })),
      { if: inFinalBurst, cost: [soulBlast(2)] },
      function* (c) {
        const chosen = yield* c.choose(c.rears({ at: ownColumn(c) }), {
          n: damagePairs(c),
          intent: 'help',
          verb: 'Stand',
          prompt: 'Choose rear-guards in this column to [Stand]',
        });
        const stood = c.stand(chosen);
        if (stood.length === 2) c.give(stood, { power: 5000 }, 'turn');
      },
    ),
    auto(
      when.turnEnds('RC', (_, c) => c.is(c.self, { row: 'front' })),
      { if: inFinalRush, cost: [moveSelf('soul')] },
      function* (c) {
        c.toHand(yield* c.choose(c.soul({ normal: true }), { upTo: true, intent: 'gain' }));
      },
    ),
  ],
  // Diabolos Tailbacker, Derek
  'D-BT12/042': {
    abilities: [
      auto(
        when.custom(RUSH, 'RC', (e, c) => e.side === c.me),
        (c) => {
          c.grant(c.self, 'pressure', 'turn');
          c.give(c.self, { power: 5000 }, 'turn');
          c.later('turnEnd', 'retire', c.self);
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
  // Diabolos, "Violence" Bruce
  'D-SD02/001': [
    auto(when.phaseStarts('ride', 'VC'), { ahead: true }, (c) => begin(c, RUSH, 'turn')),
    auto(
      when.attacks('VC'),
      { if: inFinalRush, cost: [soulBlast(5)] },
      (c) => void c.stand(c.rears({ row: 'front' })),
    ),
  ],
  // Diabolos Boys, Nile
  'D-SS02/017': [
    cont('GC', (c) => {
      const hit = c.past('hit', (e) => e.side === c.opp && e.vanguard).length > 0;
      if (hit && c.vgIs(BRUCE)) c.give(c.self, { shield: 15_000 });
    }),
  ],
  // Impediment Slicer
  'DZ-SS01/Re10': [
    ridesGrade4FromDeck(BRUCE),
    cont('GC', (c) => {
      if (c.vgIs({ ...BRUCE, grade: 4 })) c.give(c.self, { shield: 10_000 });
    }),
  ],
  // Diabolos Striker, Orlindo
  'DZ-SS08/Re09': [
    ...[when.discarded(duringMyTurn), when.movedTo('soul', (e, c) => e.from === 'deck' && c.myTurn)].map(
      (timing) =>
        auto(timing, { if: (c) => c.vgIs(DIABOLOS) && c.unmoved, cost: [energyBlast(3)], text: 1 }, (c) =>
          c.call(c.self, { to: 'back', open: true }),
        ),
    ),
    auto(
      when.event(
        'battleEnded',
        'RC',
        (e, c) => e.side === c.me && e.uid !== c.vg && c.is(c.self, { at: 'BC' }),
      ),
      { if: inFinalRush, cost: [retire(2, { ...DIABOLOS, row: 'front' })], limit: 'turn' },
      function* (c) {
        c.draw();
        const [unit] = yield* c.choose(c.rears({ row: 'back' }), {
          intent: 'help',
          verb: 'Move',
          prompt: 'Choose a back row rear-guard to move',
        });
        if (unit === undefined || !c.open().length) return;
        const circle = yield* c.chooseCircle('me', `Move ${c.name(unit)} to an open circle`, c.open());
        if (circle) c.shift(unit, circle);
      },
    ),
  ],
});
