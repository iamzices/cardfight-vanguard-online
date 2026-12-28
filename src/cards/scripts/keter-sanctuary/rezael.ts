import { act, auto, cont, defineCards, note, when } from '#engine/abilities.ts';
import {
  counterBlast,
  custom,
  discard,
  either,
  energyBlast,
  move,
  restSelf,
  soulBlast,
} from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { EventOf } from '#engine/state.ts';
import {
  byVanguard,
  callByDamage,
  hasGrade3,
  mayRevealGrade3,
  onlyRiddenFrom,
  rodeUponBy,
  spendSoul,
  standsGuard,
  succeeds,
} from '../phrases.ts';
import { calledByVanguard } from './common.ts';

const REZAEL = { has: 'Rezael' } satisfies Filter;
const REZAEL_3: Filter = { has: 'Rezael', minGrade: 3 };
const FATED_ONE = { name: 'Fated One of Miracles, Rezael' } satisfies Filter;
const VERITAS = { name: 'Miracles of the Moon, Rezael Veritas' } satisfies Filter;
const MYTHISCH = { has: 'Mythisch' } satisfies Filter;
const SLEDDA: Filter = { name: 'Knight of Premise, Sledda' };

/** An order and a token share this name. */
const hasMoonGate = (c: Query): boolean => c.orderZone({ name: 'Moon Gate' }).length > 0;

/** "… placed on (RC) by the ability of your grade 3 or greater vanguard with "Rezael" in its card name". */
const byRezael = (e: EventOf<'placed'>, c: Query): boolean => byVanguard(e, c, REZAEL_3);

/** The [Divine Skill] of Fated One of Miracles, Rezael, which the later Rezaels take over from it. */
const DIVINE_SKILL = { def: 'DZ-BT01/010', key: '2' };

/** "[Soul-Blast N]" for the Moon Gate token, where Knight of Premise, Sledda may count as two cards. */
const soulBlastWithSledda = (n: number) => {
  const prompt = `Soul-Blast ${n}`;
  return custom(
    prompt,
    (c) => c.soul().length + c.soul(SLEDDA).length >= n,
    function* (c) {
      const worth = { of: (uid: number) => (c.is(uid, SLEDDA) ? 2 : 1), need: n };
      const cards = yield* c.choose(c.soul(), { n, intent: 'lose', verb: 'Soul-Blast', prompt, worth });
      spendSoul(c, cards, n);
    },
    () => ({ fromSoul: n }),
  );
};

/** Rezael: units keep coming back from the drop zone, and more of them the more damage you have taken. */
export default defineCards({
  // Fated One of Miracles, Rezael
  'DZ-BT01/010': {
    abilities: [
      auto(when.attacksVanguard('VC'), { cost: [counterBlast(1)] }, (c) => callByDamage(c)),
      act('VC', { cost: [soulBlast(1)], limit: 'divine' }, (c) => {
        c.toBottom(c.drop({ trigger: 'critical' }));
        c.shuffle();
        c.give(c.self, { drive: 1 }, 'turn');
        c.rule('me', { rideOnly: [{ has: 'Rezael' }] }, 'fight');
        c.gain('miracleHeal', 'fight');
      }),
    ],
    grants: {
      miracleHeal: auto(
        when.event(
          'damageChecked',
          'VC',
          (e, c) => e.side === c.me && e.trigger !== null && e.trigger !== 'heal' && c.damageCount >= 5,
        ),
        function* (c) {
          yield* c.heal();
          c.lose();
        },
      ),
    },
  },
  // Patrol of Gusts, Ventesta
  'DZ-BT01/116': [
    auto(rodeUponBy({ name: 'Knight of Great Advance, Ascensior' }), function* (c) {
      yield* c.call(c.self);
      c.soulCharge(1);
    }),
    cont('RC', (c) => {
      if (c.myTurn && c.vgIs(REZAEL_3)) c.give(c.self, { power: 2000 });
    }),
  ],
  // Fated King of Miracles, Rezael Vita
  'DZ-BT05/010': [
    succeeds(FATED_ONE.name, DIVINE_SKILL),
    auto(when.attacksVanguard('VC'), { cost: [counterBlast(1)] }, function* (c) {
      const called = yield* callByDamage(c);
      if (yield* c.mayPay([move(1, 'hand', 'soul', REZAEL_3)]))
        called.push(...(yield* c.callFrom(c.drop({ maxGrade: 3 }))));
      // A sentence of its own, so it holds whether or not the second cost was paid.
      if (c.oppVgGrade >= 3) c.give(called, { power: 5000 }, 'turn');
    }),
  ],
  // Mythisch of Miracles, Rifistor
  'DZ-BT08/012': [
    auto(when.placed('RC'), { cost: [counterBlast(1)] }, function* (c) {
      const found = yield* c.dig({ look: 7, filter: REZAEL_3, into: 'hand', others: 'shuffle' });
      if (!found.length) c.counterCharge(1);
    }),
    auto(when.attacks('RC'), { if: (c) => c.vgIs(REZAEL_3) }, (c) => {
      const arrival = c.arrival(c.self);
      const revived = arrival !== null && calledByVanguard(c, REZAEL_3).includes(arrival);
      const more = revived && c.damageCount >= 4;
      c.give(c.self, { power: more ? 10_000 : 5000 }, 'battle');
      if (more && c.battleNumber === 5) c.rule('opp', { noSentinels: true }, 'battle');
    }),
  ],
  // Impervious Dragon
  'DZ-BT10/031': [
    auto(when.placed('RC'), { text: 1, if: hasGrade3(REZAEL) }, function* (c) {
      if (!(yield* mayRevealGrade3(c, REZAEL))) return;
      c.give(c.self, { power: byRezael(c.on('placed'), c) ? 10_000 : 5000 }, 'turn');
    }),
    auto(when.guards(), { text: 1, if: hasGrade3(REZAEL) }, function* (c) {
      if (!(yield* mayRevealGrade3(c, REZAEL))) return;
      c.give(c.self, { shield: c.on('guarded').how === 'intercept' ? 10_000 : 5000 }, 'battle');
    }),
  ],
  // Miracles of the Moon, Rezael Veritas
  'DZ-BT17/010': [
    onlyRiddenFrom(REZAEL),
    cont('VC', (c) => {
      if (!c.myTurn) return;
      c.give(c.allUnits(), { power: 5000 });
      if (c.soul(FATED_ONE).length + c.drop(FATED_ONE).length) c.grant(c.self, DIVINE_SKILL);
    }),
    auto(when.attacks('VC'), { cost: [counterBlast(1)], limit: 'turn' }, function* (c) {
      const called = yield* c.callFrom(c.drop({ minGrade: 2 }), { n: 2, upTo: true, distinct: 'name' });
      if (!(yield* c.mayPay([discard(1, { has: [VERITAS.name, MYTHISCH.has] })]))) return;
      called.push(...(yield* c.callFrom(c.drop({ maxGrade: 3 }))));
      c.give(called, { power: 5000 }, 'turn');
    }),
  ],
  // Mythisch of Twin Skies, Hraesvelz
  'DZ-BT17/011': [
    cont('RC/GC', (c) => {
      c.give(c.self, { shield: 10_000 });
      if (hasMoonGate(c)) c.flag(c.self, 'intercept');
    }),
    note(),
    auto(when.attacks('RC'), { if: (c) => hasMoonGate(c) && c.oppVgGrade >= 3 }, (c) =>
      c.give(c.self, { power: 5000 }, 'battle'),
    ),
    auto(
      when.vanguardAttackEnds('RC', (_, c) => c.vgIs(VERITAS) && c.is(c.self, { row: 'front' })),
      {
        if: (c) =>
          hasMoonGate(c) &&
          c.arrival(c.self)?.byVanguard === true &&
          !c.past('stood', (e, at) => e.uid === c.vg && at.phase === 'battle').length,
        cost: [restSelf(), move(2, 'drop', 'bottom', MYTHISCH)],
        limit: 'turn',
      },
      (c) => {
        c.stand(c.vg);
        c.give(c.vg, { drive: -3, power: c.power(c.self) }, 'turn');
      },
    ),
  ],
  // Knight of Premise, Sledda. Its second ability is part of the Moon Gate token's cost, see above.
  'DZ-BT17/061': {
    abilities: [
      auto(when.guards(), { if: hasGrade3(REZAEL) }, function* (c) {
        if (!(yield* mayRevealGrade3(c, REZAEL))) return;
        c.give(c.self, { shield: 5000 }, 'battle');
        c.grant(c.self, 'intoSoul', 'battle');
      }),
      note(),
    ],
    grants: {
      intoSoul: cont('GC', (c) => c.reroute(c.self, (to) => (to === 'drop' ? { to: 'soul' } : null))),
    },
  },
  // Knight of True Bravery, Ascensior
  'DZ-BT17/102': [
    // "Original card name": a vanguard that is only regarded as the Fated One does not count.
    auto(
      when.rodeUpon((e, c) => c.grade(e.by) === 3 && c.name(e.by) === FATED_ONE.name),
      (c) => void c.create('TOKEN/moon-gate', 'order'),
    ),
  ],
  // Pristine Dragon
  'DZ-BT17/107': [
    standsGuard(REZAEL_3),
    cont('GC', (c) => {
      if (c.vgIs(REZAEL_3)) c.give(c.self, { shield: 5000 });
    }),
  ],
  // The Moon Gate token that Knight of True Bravery, Ascensior creates
  'TOKEN/moon-gate': [
    cont('order', (c) => c.rule('me', { rideOnly: [{ has: VERITAS.name }] })),
    act('order', { cost: [either([soulBlastWithSledda(2)], [energyBlast(3)])], limit: 'turn' }, (c) =>
      c.search({ filter: MYTHISCH, into: 'call' }),
    ),
    cont('order', (c) => {
      if (!c.myTurn) return;
      const called = c.rears({ ...MYTHISCH, where: (u) => c.arrival(u)?.by?.side === c.me });
      c.give(called, { power: 5000 });
    }),
  ],
});
