import { act, auto, cont, defineCards, when } from '#engine/abilities.ts';
import { counterBlast, custom, energyBlast, moveSelf, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import {
  attackedGrade3,
  boosting,
  boostsVanguard,
  byVanguard,
  duringMyTurn,
  type Effects,
  otherName,
  perform,
  playedOrder,
  rearStood,
  standRears,
} from '../phrases.ts';
import { inMyColumn, mayGoHome, otherReturned, takeBack } from './common.ts';

const KRYSRAIN: Filter = { has: 'Krysrain' };
const KRYSRAIN_3: Filter = { has: 'Krysrain', minGrade: 3 };

/** How many units with different card names you have. */
const names = (c: Query): number => c.distinct(c.units(), 'name');
/** Grade 1 units without Sentinel in the drop zone whose names are not among your rear-guards yet. */
const newcomers = (c: Query): number[] =>
  c.drop({ unit: true, grade: 1, sentinel: false, where: otherName(c, c.rears()) });

/** Whether this very unit was chosen on the field by your vanguard's ability this turn. */
const wasChosen = (c: Query, uid: number, by: Filter = {}): boolean =>
  c.past('chosen', (e, at) => e.uid === uid && at.life === c.card(uid).life && byVanguard(e, c, by)).length >
  0;

// ── Krysrain herself ─────────────────────────────────────────────────────────────────────────────

/** What both of them can perform. */
const song = (c: Ctx): Effects => ({
  'Draw a card and Energy-Charge 3': () => {
    c.draw();
    c.energyCharge(3);
  },
  'One of your units gets +15000 power': function* () {
    c.give(yield* c.choose(c.units(), { intent: 'help' }), { power: 15_000 }, 'turn');
  },
  'This unit gets +1 critical': () => c.give(c.self, { critical: 1 }, 'turn'),
});

/** The end of both Divine Skills: another unit takes the stage with this unit's [Power] and [Critical]. */
function* encore(c: Ctx): Flow {
  c.count('own encoreBattle', c.battleNumber);
  c.count('own encore', 1, 'fight');
  const [unit] = yield* c.callFrom(c.hand(), { upTo: true });
  if (unit === undefined) return;
  c.setPower(unit, c.power(c.self), 'turn');
  c.give(unit, { critical: c.critical(c.self) - c.critical(unit) }, 'turn');
}
/** "If you used a [Divine Skill] this battle". */
const divineThisBattle = (c: Query): boolean =>
  c.battleNumber > 0 && c.turn('own encoreBattle') === c.battleNumber;

/** Krysrain: a stage of units with different names unlocks more of her song, and once per fight an encore. */
export default defineCards({
  // Fated One of Ever-changing, Krysrain
  'DZ-BT01/016': [
    act('VC', { cost: [counterBlast(1)], limit: 'turn' }, (c) =>
      perform(c, song(c), names(c) >= 5 ? 3 : names(c) === 4 ? 2 : 1),
    ),
    auto(
      attackedGrade3,
      {
        cost: [
          // "All" can be paid with none.
          custom(
            'Return all your rear-guards to hand',
            () => true,
            (c) => c.toHand(c.rears()),
          ),
        ],
        limit: 'divine',
      },
      encore,
    ),
  ],
  // Innocent Orange, Annes
  'DZ-BT01/017': [
    auto(when.placed('RC'), { if: (c) => c.vgIs(KRYSRAIN_3), cost: [counterBlast(1), energyBlast(3)] }, (c) =>
      c.dig({
        look: 5,
        filter: { unit: true, where: otherName(c, c.units()) },
        into: 'call',
        others: 'shuffle',
      }),
    ),
    auto(when.attacksGrade('RC', 3), { if: (c) => names(c) >= 4 }, (c) =>
      c.give(c.self, { power: 10_000 }, 'battle'),
    ),
  ],
  // Cynical Composer, Raum
  'DZ-BT01/050': [
    cont('RC', (c) => {
      if (boosting(c) && c.vgIs(KRYSRAIN_3)) c.give(c.self, { power: 5000 });
    }),
    auto(boostsVanguard(KRYSRAIN_3), { if: (c) => names(c) >= 4, cost: [energyBlast(3)] }, (c) =>
      c.rule('opp', { guardGrades: 3 }, 'battle'),
    ),
  ],
  // Vivid Flash, Weasmay
  'DZ-BT01/071': [
    auto(when.attacksGrade('RC', 3), { if: (c) => c.vgIs(KRYSRAIN_3), cost: [counterBlast(1)] }, (c) =>
      c.give(c.self, { power: 15_000 }, 'battle'),
    ),
  ],
  // Moderate Mint, Rochelle
  'DZ-BT04/018': [
    auto(
      when.vanguardAttacks('RC', (_, c) => c.vgIs(KRYSRAIN_3)),
      { cost: [energyBlast(3), moveSelf('soul')] },
      function* (c) {
        c.draw();
        if (!rearStood(c)) yield* standRears(c, c.rears({ where: (u) => wasChosen(c, u, KRYSRAIN_3) }));
      },
    ),
  ],
  // Ringing Song, Fiora. Choosing four units with different names is possible exactly when you have them.
  'DZ-BT04/064': [
    auto(when.attacks('RC'), { if: (c) => c.vgIs(KRYSRAIN_3) && names(c) >= 4 }, (c) =>
      c.give(c.self, { power: 10_000 }, 'turn'),
    ),
  ],
  // Morning Practice in the Calm Sea, Tolmana
  'DZ-BT05/041': [
    auto(
      when.placed('RC'),
      { if: (c) => c.vgIs(KRYSRAIN_3), cost: [soulBlast(2, undefined, { distinct: 'name' })] },
      (c) =>
        c.search({
          filter: { unit: true, grade: 1, sentinel: false, where: otherName(c, c.rears()) },
          into: 'call',
          give: { power: 5000 },
        }),
    ),
    auto(when.attacks('RC'), { if: (c) => c.vgIs(KRYSRAIN_3) && c.oppVgGrade >= 3 }, (c) =>
      c.give(c.self, { power: 5000 }, 'battle'),
    ),
  ],
  // Presence Posing, Aveladenna
  'DZ-BT05/120': [
    auto(when.boosts(), { if: (c) => c.fight('own encore') > 0 }, (c) =>
      c.give(c.self, { power: 10_000 }, 'battle'),
    ),
  ],
  // Fated One of Ever-changing, Krysrain Cadenza
  'DZ-BT11/016': {
    abilities: [
      act('VC', { cost: [counterBlast(1)], limit: 'turn' }, function* (c) {
        const chosen = yield* c.choose(c.units(), {
          any: true,
          intent: 'help',
          prompt:
            'Choose any number of units. Four with different names perform two effects, five or more perform all',
        });
        const allDifferent = c.distinct(chosen, 'name') === chosen.length;
        const n = allDifferent && chosen.length >= 5 ? 4 : allDifferent && chosen.length === 4 ? 2 : 1;
        const effects: Effects = {
          ...song(c),
          'One of your rear-guards may return to your hand at the end of the turn':
            c.rears().length > 0 &&
            function* () {
              c.grant(yield* c.choose(c.rears(), { intent: 'help' }), 'leave', 'turn');
            },
        };
        yield* perform(c, effects, n);
      }),
      auto(attackedGrade3, { cost: [soulBlast(1)], limit: 'divine' }, function* (c) {
        yield* takeBack(c, c.rears(), c.rears().length);
        yield* encore(c);
      }),
    ],
    grants: { leave: mayGoHome() },
  },
  // Emphatic Rhyme, Armelle
  'DZ-BT11/017': {
    partly: true,
    abilities: [
      act(
        'RC',
        {
          text: 2,
          if: (c) => c.vgIs(KRYSRAIN_3) && playedOrder(c),
          idle: (c) => !newcomers(c).length,
          cost: [energyBlast(3)],
          limit: 'turn',
        },
        (c) => c.callFrom(newcomers(c)),
      ),
    ],
  },
  // Considerate Helper, Rinlijk
  'DZ-BT11/066': [
    auto(
      otherReturned((e, c) => inMyColumn(c, e.circle)),
      { if: (c) => c.vgIs(KRYSRAIN_3) && c.unmoved, cost: [soulBlast(1)] },
      (c) => c.toHand(c.self),
    ),
  ],
  // Mythisch of Ever-changing, Urtineas
  'DZ-BT13/018': [
    auto(when.discarded(duringMyTurn), (c) =>
      c.dig({ look: 5, filter: KRYSRAIN, into: 'hand', others: 'shuffle' }),
    ),
    auto(
      when.vanguardAttackEnds('drop', (_, c) => c.vgIs(KRYSRAIN_3)),
      { if: (c) => c.unmoved && divineThisBattle(c), cost: [counterBlast(1)] },
      (c) => c.call(c.self),
    ),
    auto(
      when.attacks('RC'),
      { if: (c) => wasChosen(c, c.self) || c.arrival(c.self)?.by?.def === c.card(c.self).def },
      (c) => {
        const power = c.oppVgGrade < 3 ? 5000 : c.turn('divine') ? 15_000 : 10_000;
        c.give(c.self, { power }, 'battle');
      },
    ),
  ],
});
