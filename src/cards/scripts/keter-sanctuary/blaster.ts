import { act, auto, cont, defineCards, later, note, play, when } from '#engine/abilities.ts';
import { counterBlast, custom, energyBlast, move, moveSelf, restSelf, soulBlast } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import { isOldSchool, retireOne, standRears } from '../phrases.ts';
import { takeOrCall } from './common.ts';

const BLASTER: Filter = { has: 'Blaster' };
const BLADE = { name: 'Blaster Blade' } satisfies Filter;
const DARK = { name: 'Blaster Dark' } satisfies Filter;
const MAJESTY: Filter = { name: 'Majesty Lord Blaster' };
const ROYAL: Filter = { clan: 'Royal Paladin' };
const isRoyal = (c: Query): boolean => isOldSchool(c) && c.vgIs(ROYAL);
const SHADOW: Filter = { clan: 'Shadow Paladin' };

/** "When this unit is retired for the cost of your card's ability". */
const retiredForCost = when.retired((e, c) => e.by?.cost === true && e.by.side === c.me);

const soulHasBoth = (c: Query): boolean => c.soul(BLADE).length > 0 && c.soul(DARK).length > 0;

/** The Blasters: Blaster Blade and Majesty Lord Blaster on one side, Blaster Dark and his dragons on the other. */
export default defineCards({
  // Virulence Dragon
  'D-BT02/095': [
    auto(retiredForCost, { cost: [counterBlast(1), soulBlast(1)] }, (c) =>
      c.give(c.allUnits(BLASTER), { power: 5000 }, 'turn'),
    ),
  ],
  // Black Sage, Charon
  'D-BT02/105': {
    abilities: [
      auto(when.placed('RC'), { if: (c) => c.vgIs(BLASTER), cost: [restSelf()] }, function* (c) {
        const seen = c.top(1);
        const units = seen.filter((u) => c.is(u, { unit: true }));
        if (!units.length) yield* c.show(seen, 'This is not a unit card, so it stays on top.');
        c.later('turnEnd', 'retire', yield* c.callFrom(units, { upTo: true }));
      }),
    ],
    grants: { retire: later((c) => void c.retire(c.targets)) },
  },
  // Knight of Severe Punishment, Geid
  'D-BT03/044': [
    auto(retiredForCost, (c) => c.dig({ look: 3, filter: BLASTER, into: 'hand', others: 'bottom' })),
  ],
  // Blessing of the Hell Dragon
  'D-BT04/108': [
    play({ if: (c) => c.vgIs(BLASTER) && !!c.battle?.targets.includes(c.vg) }, function* (c) {
      c.give(c.vg, { power: 15_000 }, 'battle');
      const prompt = 'You may retire a rear-guard for another 15000 power';
      const retired = c.retire(
        yield* c.choose(c.rears(), { upTo: true, intent: 'lose', verb: 'Retire', prompt }),
      );
      if (retired.length) c.give(c.vg, { power: 15_000 }, 'battle');
    }),
  ],
  // Majesty Lord Blaster
  'D-BT05/004': [
    cont('VC', (c) => {
      if (soulHasBoth(c)) c.give(c.self, { power: 2000, critical: 1 });
    }),
    auto(
      when.attacksVanguard('VC'),
      { if: (c) => c.rears({ name: [BLADE.name, DARK.name] }).length > 0 },
      function* (c) {
        if (yield* c.mayPay([move(1, 'rears', 'soul', BLADE)])) yield* retireOne(c);
        if (yield* c.mayPay([move(1, 'rears', 'soul', DARK)])) c.give(c.self, { drive: 1 }, 'turn');
      },
    ),
  ],
  // Skull Witch, Nemain
  'D-BT05/006': [
    cont('RC', (c) => {
      if (c.myTurn && c.vgIs(BLASTER)) c.give(c.self, { power: 5000 });
    }),
    auto(
      when.placed('RC'),
      { if: (c) => c.vgIs(SHADOW), cost: [counterBlast(1), move(1, 'hand', 'soul')] },
      (c) => void c.draw(2),
    ),
  ],
  // Knight of Inheritance, Emmeline
  'D-SS05/Re44': [
    auto(when.placedFrom('hand'), { cost: [soulBlast(1)] }, function* (c) {
      const filter = { ...BLASTER, unit: true };
      const done = yield* takeOrCall(c, { look: 5, take: filter, call: filter, others: 'shuffle' });
      if (done === 'taken') yield* c.discard(1);
    }),
    auto(
      when.event('attacked', 'RC', (e, c) => e.side === c.me && c.is(e.uid, BLASTER)),
      (c) => c.give(c.self, { power: 5000 }, 'turn'),
    ),
  ],
  // Knight of Old Fate, Cordiela
  'D-SS12/110': [
    note(),
    auto(
      when.boostEnds((_, c) => c.is(c.self, { at: 'BC' }) && c.vgIs(MAJESTY)),
      { cost: [counterBlast(1)] },
      function* (c) {
        const prompt = 'Choose up to one card to call';
        const blade = yield* c.choose(c.soul(BLADE), { upTo: true, intent: 'call', prompt });
        const dark = yield* c.choose(c.soul(DARK), { upTo: true, intent: 'call', prompt });
        yield* c.call([...blade, ...dark], { sameColumn: true });
      },
    ),
    cont('RC', (c) => {
      if (c.is(c.self, { at: 'BC' }) && c.vgIs(MAJESTY) && c.oppVgGrade >= 3)
        c.flag(c.rears({ grade: 2 }), 'boost');
    }),
  ],
  // Solitary Knight, Gancelot
  'DZ-BT12/012': {
    abilities: [
      note(),
      auto(
        when.discarded((_, c) => c.myTurn && isRoyal(c)),
        { cost: [moveSelf('bottom')] },
        (c) => c.search({ filter: { has: BLADE.name }, into: 'hand' }),
      ),
      auto(
        when.attacks('RC'),
        {
          if: (c) =>
            isRoyal(c) &&
            c.soul(BLADE).length > 0 &&
            !c.rears({ name: c.name(c.self), row: 'front', other: true }).length,
        },
        function* (c) {
          c.give(c.self, { power: 5000 * c.oppVgGrade }, 'battle');
          if (!(yield* c.confirm('Get +1 critical and leave for the deck after this battle?'))) return;
          c.give(c.self, { critical: 1 }, 'battle');
          c.later('battleEnd', 'depart');
        },
      ),
    ],
    grants: {
      depart: later(function* (c) {
        c.toBottom(c.self);
        const cards = [...c.soul(BLADE), ...c.drop(BLADE)];
        c.toHand(yield* c.choose(cards, { upTo: true, intent: 'gain' }));
      }),
    },
  },
  // King of Knights, Alfred
  'DZ-SS08/012': [
    cont('VC', (c) => {
      if (!c.myTurn) return;
      // Only the unit behind the vanguard could boost it.
      c.flag(c.rears({ at: 'BC' }), 'cannotBoost');
      if (!c.soul(BLADE).length) return;
      const power = 2000 * c.rears().length;
      c.give(c.self, { power, critical: power >= 8000 && c.oppVgGrade >= 3 ? 1 : 0 });
    }),
    act('VC', { cost: [energyBlast(3)], limit: 'turn' }, function* (c) {
      const called = yield* c.search({ filter: { ...ROYAL, maxGrade: 3 }, into: 'call' });
      // No unit of this clan has two [AUTO] abilities with a Counter-Blast on (RC), so nothing is left to choose.
      c.discount(called, { counter: 1, kind: 'auto', once: true }, 'turn');
    }),
    auto(when.attacks('VC'), { cost: [counterBlast(1)], limit: 'turn' }, (c) =>
      standRears(c, c.rears(ROYAL), c.oppVgGrade >= 3 ? 2 : 1),
    ),
  ],
  // Blaster Blade, The Vanguard!!!
  'DZ-SS08/FFR12': {
    abilities: [
      cont('soul', (c) => {
        if (c.vgIs({ ...MAJESTY, grade: 3 })) c.original(c.vg, { power: 18_000 });
      }),
      auto(
        when.vanguardAttackEnds('hand', (_, c) => c.vgGrade === 3),
        {
          cost: [
            counterBlast(1),
            custom(
              'Bind your vanguard',
              (c) => c.vgIs({ ...BLASTER, ...ROYAL, grade: 3 }),
              // It is bound the moment this card takes its place, so that the circle is never empty.
              (c) => void c.paid.bind.push(c.vg),
            ),
          ],
        },
        (c) => {
          const [bound] = c.paid.bind;
          c.ride(c.self);
          c.toBind(bound!);
          c.give(c.self, { power: 5000 }, 'turn');
          c.grant(c.self, 'giveWay', 'turn', { bound: bound! });
        },
      ),
      auto(when.placed('VC'), { cost: [energyBlast(3)] }, retireOne),
    ],
    grants: {
      giveWay: auto(when.attackEnds('VC'), (c) => {
        const { bound } = c.data;
        if (bound && c.card(bound).zone === 'bind') c.ride(bound, { rest: true });
      }),
    },
  },
  // Ordeal Dragon
  'DZ-SS08/Re23': [
    cont('RC', (c) => {
      if (c.myTurn && soulHasBoth(c)) c.give(c.self, { power: 5000 });
    }),
    auto(when.battleEnds(), { cost: [moveSelf('soul')] }, (c) =>
      c.dig({ look: 7, filter: { ...BLASTER, unit: true }, into: 'hand', others: 'shuffle' }),
    ),
  ],
});
