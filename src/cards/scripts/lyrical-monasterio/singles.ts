import { act, auto, cont, defineCards, later, note, play, when } from '#engine/abilities.ts';
import {
  counterBlast,
  custom,
  discard,
  either,
  energyBlast,
  moveSelf,
  onlyIf,
  soulBlast,
} from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import { bindMoons, byVanguard, playedOrder, sameName, timesPlayed } from '../phrases.ts';

const LOVERS: Filter = { has: 'LèVre♡SœurS' };
const DRAGOROID: Filter = { race: 'Dragoroid' };
const PACIFICA_3: Filter = { has: 'Pacifica', minGrade: 3 };
const PETRALKA = 'Relation Weaver, Petralka';

/** "The number of Cursed Play cards in your soul". */
const curses = (c: Query): number => c.soul({ tag: 'cursed play' }).length;

/** Cards in hand with the same name as this unit. */
const twins = (c: Query): number[] => c.hand({ where: (uid) => sameName(c, uid, c.self) });

/** The songs that were sung this turn. */
const sung = (c: Query): number[] =>
  c.past('custom', (e) => e.name === 'sung' && e.side === c.me).map(({ uid }) => uid);

/** "If all of the revealed cards not named "Relation Weaver, Petralka" have different card names". */
const related = (c: Query, cards: number[]): boolean => {
  const others = cards.filter((uid) => !c.is(uid, { name: PETRALKA }));
  return c.distinct(others, 'name') === others.length;
};

/**
 * "When this unit attacks while not boosted, choose three …, and increase or decrease their [Power] to match this
 * unit's. If this unit's [Power] is 33000 or greater, …"
 */
const allAlike = (more?: (c: Ctx, unit: number) => Flow) =>
  auto(
    when.attacks('VC', (e) => !e.boosters.length),
    { text: 2 },
    function* (c) {
      const units = yield* c.choose(c.rears({ ...LOVERS, maxGrade: 2 }), {
        n: 3,
        distinct: 'name',
        intent: 'help',
      });
      c.setPower(units, c.power(c.self), 'turn');
      if (c.power(c.self) < 33_000 || c.oppVgGrade < 3) return;
      const back = units.find((uid) => c.is(uid, { at: 'BC' }));
      if (back === undefined || !(yield* c.mayPay([soulBlast(2)]))) return;
      c.flag(back, ['attacksFromBack', 'drives'], 'turn');
      if (more) yield* more(c, back);
    },
  );

const SWEETS: Filter = { has: 'SweetLinker' };
const sixSweets = custom(
  'Return 6 cards from soul to the deck',
  (c) => c.distinct(c.soul(SWEETS), 'name') >= 6,
  function* (c) {
    c.toBottom(
      yield* c.choose(c.soul(SWEETS), { n: 6, distinct: 'name', intent: 'arrange', verb: 'Return' }),
    );
  },
);

/** "Turn any number of critical triggers from the order zone face down". */
const dimStars = custom(
  'Turn critical triggers face down',
  (c) => c.orderZone({ trigger: 'critical', up: true }).length > 0,
  function* (c) {
    const stars = c.orderZone({ trigger: 'critical', up: true });
    const dimmed = yield* c.choose(stars, { any: true, min: 1, intent: 'lose', verb: 'Choose', each: true });
    c.paid.other.push(...dimmed);
    c.g.turnFace(dimmed, false);
  },
);

/** "If your vanguard's grade is less than or equal to your opponent's vanguard's, this cost can be paid with …" */
const cheaper = either([counterBlast(1)], [onlyIf((c) => c.vgGrade <= c.oppVgGrade, energyBlast(3))]);

/** Single cards of Lyrical Monasterio: too few of a line for a file of their own, or of no line at all. */
export default defineCards({
  // Absolute Zero, Sagitta
  'DZ-LBT01/001': {
    partly: true,
    abilities: [
      cont(
        'VC',
        (c) => {
          // Twirling Heart in Light Judge Maiden, Luceil nullifies this for the fourth battle.
          if (c.battleNumber < 3 || (c.battleNumber === 3 && c.turn('own thaw'))) return;
          c.flag([...c.units(), ...c.oppUnits()], 'attacksForDiscard');
        },
        { text: 1 },
      ),
    ],
  },
  // PhosphorescenceStream, Haseritt
  'DZ-LBT01/005': {
    partly: true,
    abilities: [
      auto(when.phaseStarts('battle', 'VC'), { text: 2, cost: [soulBlast(1)] }, (c) => {
        const most: Record<number, number> = { 1: 7000, 2: 9000, 3: 12_000 };
        const units = c.units({
          where: (uid) =>
            c.is(uid, { has: 'Haseritt' }) || (c.def(uid).power ?? 0) <= (most[c.grade(uid)] ?? -1),
        });
        c.flag(units, 'attacksFromCenterBack', 'turn');
        c.give(units, { power: 5000 }, 'turn');
      }),
    ],
  },
  // PRISM-Image, Vert
  'DZ-LBT01/008': {
    partly: true,
    abilities: [
      act(
        'VC',
        {
          text: 1,
          limit: 'turn',
          if: (c) =>
            !c.past('placed', (e) => e.side === c.me && e.circle === 'V' && e.how === 'superiorRide').length,
          idle: (c) => !twins(c).length,
          cost: [soulBlast(1)],
        },
        function* (c) {
          const [twin] = yield* c.choose(twins(c), { upTo: true, intent: 'gain', verb: 'Ride' });
          if (twin === undefined) return;
          c.ride(twin);
          c.draw();
          if (c.oppVgGrade >= 3) c.grant(c.vg, 'prism', 'turn');
          else c.give(c.vg, { power: 10_000 }, 'turn');
        },
      ),
    ],
    grants: { prism: cont('VC', (c) => c.give(c.allUnits({ row: 'front' }), { power: 10_000 })) },
  },
  // Rive Etoile, Luticia
  'DZ-LBT01/010': {
    partly: true,
    abilities: [
      act('VC', { text: 3, cost: [counterBlast(1)], limit: 'turn', idle: (c) => curses(c) < 2 }, (c) => {
        if (curses(c) >= 2) c.grant(c.self, 'front', 'turn');
        if (curses(c) >= 4) c.grant(c.self, 'again', 'turn');
        if (curses(c) >= 6) c.flag(c.self, 'driveCannotDrop', 'turn');
      }),
      note({ text: 4 }),
      note({ text: 5 }),
      note({ text: 6 }),
    ],
    grants: {
      front: cont('VC', (c) => c.give(c.allUnits({ row: 'front' }), { power: 10_000 })),
      again: auto(when.attackEnds('VC'), { limit: 'turn', cost: [discard(1)] }, (c) => {
        c.stand(c.self);
        c.give(c.self, { drive: -1 }, 'turn');
      }),
    },
  },
  // Cadeau ♡e Amour, Charmout
  'DZ-LBT02/001': {
    partly: true,
    abilities: [
      act('VC', { text: 1, cost: [counterBlast(1)], limit: 'turn' }, function* (c) {
        const from = [...c.soul({ ...LOVERS, maxGrade: 2 }), ...c.drop({ ...LOVERS, maxGrade: 2 })];
        yield* c.callFrom(from, { n: c.oppVgGrade, upTo: true });
        c.give(c.self, { power: 5000 }, 'turn');
      }),
      allAlike(function* (c, unit) {
        if (c.personaRode && (yield* c.mayPay([discard(1)]))) c.give(unit, { drive: 1 }, 'turn');
      }),
    ],
  },
  // LèVre♡SœurS, Charmout
  'D-LBT04/009': { partly: true, abilities: [allAlike()] },
  // SweetLinker, Vraty
  'DZ-LBT02/004': {
    partly: true,
    abilities: [
      auto(when.phaseStarts('battle', 'VC'), { text: 2 }, (c) => {
        const [card] = c.soulCharge(1);
        if (card !== undefined && c.is(card, { trigger: true })) {
          c.give(c.self, { critical: 1 }, 'turn');
          c.give(c.allUnits({ row: 'front' }), { power: 5000 }, 'turn');
        } else if (card !== undefined) {
          c.flag(c.self, 'tripleDrive', 'turn');
          c.give(c.self, { power: 10_000 }, 'turn');
        }
        if (c.inState('SweetLink', c.self)) c.give(c.rears(), { power: 5000 }, 'turn');
      }),
      auto(when.turnEnds('VC'), { text: 3, cost: [counterBlast(1), sixSweets] }, function* (c) {
        yield* c.heal();
        c.shuffle();
      }),
    ],
  },
  // RaiZ:BlaZ, Folia
  'DZ-LBT02/006': [
    cont('VC', (c) => {
      c.give(c.guardians({ ...DRAGOROID, trigger: true }), { shield: 5000 });
      if (c.myTurn) c.rule('me', { triggerBonusOf: [{ cards: DRAGOROID, by: 5000 }] });
    }),
    act('VC', { cost: [energyBlast(3)], limit: 'turn' }, function* (c) {
      const seen = c.look(7);
      const fits = seen.filter(
        (uid) => c.is(uid, { ...DRAGOROID, sentinel: false }) || c.is(uid, { order: 'normal' }),
      );
      const [card] = yield* c.choose(fits, { upTo: true, intent: 'gain', among: seen });
      if (card !== undefined) {
        const grade = c.grade(card);
        c.reveal(card);
        c.toHand(card);
        c.retire(yield* c.choose(c.oppRears({ grade }), { intent: 'harm', verb: 'Retire' }));
      }
      c.shuffle();
    }),
    auto(when.attacks('VC'), { cost: [counterBlast(1)] }, (c) => {
      c.stand(c.rears(c.oppVgGrade >= 3 ? DRAGOROID : { ...DRAGOROID, row: 'front' }));
    }),
  ],
  // Frigid Night Gospel, Heidemarie
  'DZ-LBT02/024': {
    partly: true,
    abilities: [
      cont(
        'drop',
        (c) => {
          const [first] = c.drop({ where: (uid) => sameName(c, uid, c.self) });
          if (first !== c.self || !c.vgIs({ has: 'Feltyrosa', minGrade: 3 })) return;
          c.rule('me', { triggersAlso: [{ def: c.def(c.self).id, key: 'joins', uid: c.self }] });
        },
        { text: 3 },
      ),
    ],
    grants: {
      joins: later(function* (c) {
        if (c.rears({ where: (uid) => sameName(c, uid, c.self) }).length) return;
        if (yield* c.confirm(`Call ${c.name(c.self)}?`)) yield* c.call(c.self, { open: true });
      }),
    },
  },
  // Twirling Heart in Light Judge Maiden, Luceil
  'DZ-LBT02/062': [
    act(
      'drop',
      { if: (c) => c.vgIs({ has: 'Absolute Zero', minGrade: 3 }), cost: [moveSelf('bind')] },
      function* (c) {
        const units = c.units({ has: ['Absolute Zero', 'Judge Maiden'] });
        const [pick] = yield* c.option(null, [
          'Nullify the [CONT] abilities of your vanguard in the fourth battle of this turn',
          'One of your units discards one card less for its next cost',
        ]);
        if (pick === 0) c.count('own thaw');
        else c.discount(yield* c.choose(units, { intent: 'help' }), { discard: 1, once: true }, 'turn');
      },
    ),
  ],
  // Flush Blush, Froselia
  'DZ-SS08/Re33': {
    partly: true,
    abilities: [
      cont(
        'VC',
        (c) => {
          const wordy: Filter = {
            unit: true,
            where: (uid) => c.def(uid).text.some((entry) => /\[(CONT|ACT|AUTO)\]/.test(entry)),
          };
          c.flag(
            [...c.hand(wordy), ...c.drop(wordy), ...c.soul(wordy), ...c.deck(wordy), ...c.bind(wordy)],
            'cannotBeCalled',
          );
        },
        { text: 1 },
      ),
      cont(
        'VC',
        (c) => {
          c.give(c.guardians(), { shield: 5000 });
          if (playedOrder(c)) c.give(c.allUnits({ row: 'front' }), { power: 5000 });
        },
        { text: 2 },
      ),
      auto(when.attacks('VC'), { text: 4, cost: [counterBlast(1)] }, function* (c) {
        const n = c.distinct(c.drop({ order: true }), 'name') >= 5 ? 2 : 1;
        c.stand(yield* c.choose(c.rears(), { n, upTo: n > 1, intent: 'help', verb: 'Stand' }));
      }),
    ],
  },
  // Symphonic Sky, Lyudmila
  'D-LBT02/010': [
    auto(when.boostEnds(), { idle: (c) => !sung(c).length, cost: [soulBlast(1)] }, function* (c) {
      const was = (name: string): boolean => sung(c).some((uid) => c.def(uid).name === name);
      if (was('Romantic Happiness'))
        c.give(yield* c.choose(c.units(), { intent: 'help' }), { power: 5000 }, 'turn');
      if (was('Twilight Sound of Waves')) yield* c.show(c.look(1), 'The top card of your deck');
      if (was('Madder Red Runway') && (yield* c.confirm('Return this unit to your hand?'))) c.toHand(c.self);
      if (was('Six-Flower Fractale') && (yield* c.mayPay([discard(1)]))) c.draw();
    }),
  ],
  // Trick & Treat!
  'D-LBT04/091': [
    note(),
    play({ if: (c) => c.vgIs({ has: 'Fenelle' }) }, function* (c) {
      const times = timesPlayed(c);
      if (times === 1) {
        const given = yield* c.choose(c.oppRears(), {
          by: 'opp',
          upTo: true,
          intent: 'lose',
          verb: 'To the bottom',
          prompt: 'Put a rear-guard on the bottom of your deck, or your opponent draws a card',
        });
        c.asOpponent().toBottom(given);
        if (!given.length) c.draw();
      }
      if (times === 2) {
        c.draw();
        c.counterCharge(1);
      }
      if (times === 3) yield* c.callFrom(c.drop({ maxGrade: 3 }), { upTo: true });
    }),
  ],
  // Lyrical ShootingStarS ☆ Special Issue
  'DZ-SS08/FFR18': [
    play({ if: (c) => c.vgIs({ has: 'Kyouka' }), cost: [counterBlast(1)] }, function* (c) {
      const units = c.drop({ normal: true, maxGrade: c.vgGrade });
      yield* c.callFrom(units, { n: 2, upTo: true, distinct: 'grade' });
      if ([1, 2, 3].every((grade) => c.units({ grade }).length))
        c.rule('me', { ordersPerTurn: 2, ordersOnly: { name: 'Lyrical ShootingStarS' } }, 'turn');
    }),
  ],
  // Diva of Water Light, Oulcetta
  'D-PR/1135': {
    partly: true,
    abilities: [
      auto(when.boostEnds(), { text: 2, cost: [moveSelf('soul')] }, function* (c) {
        const divas = c.units({
          ...PACIFICA_3,
          where: (uid) => byVanguard(c.arrival(uid) ?? { by: null }, c, PACIFICA_3),
        });
        const unit = yield* c.choose(divas, { intent: 'help' });
        c.set(unit, { drive: 1 }, 'turn');
        c.flag(unit, 'drives', 'turn');
      }),
      act(
        'drop',
        {
          text: 3,
          if: (c) => c.oppVgGrade >= 3,
          idle: (c) => !c.vgIs(PACIFICA_3),
          cost: [moveSelf('bind')],
        },
        (c) => {
          if (c.vgIs(PACIFICA_3)) c.grant(c.vg, 'waterLight', 'turn');
        },
      ),
    ],
    grants: {
      waterLight: cont('VC', (c) => {
        const center = c.units({
          has: 'Pacifica',
          where: (uid) => ['V', 'BC'].includes(c.card(uid).circle ?? ''),
        });
        c.original(center, { power: 18_000 });
      }),
    },
  },
  // Relation Weaver, Petralka
  'D-SS05/Re46': [
    auto(
      when.attackEnds('VC', (e, c) => e.targets.includes(c.oppVg)),
      { cost: [counterBlast(1)] },
      function* (c) {
        const seen = c.reveal(c.top(7));
        if (related(c, seen)) {
          const [card] = yield* c.choose(seen, { upTo: true, intent: 'gain', among: seen });
          if (card !== undefined && c.is(card, { name: PETRALKA })) {
            c.ride(card);
            c.give(card, { power: 10_000, drive: -1 }, 'turn');
          } else if (card !== undefined) c.give(yield* c.call(card), { power: 10_000 }, 'turn');
        }
        c.shuffle();
      },
    ),
  ],
  // A New Challenge! Delisafio
  'DZ-BT04/039': {
    partly: true,
    abilities: [
      auto(
        when.placed('RC'),
        { text: 1, if: (c) => c.vgIs({ has: 'Petralka', minGrade: 3 }), cost: [energyBlast(3)] },
        function* (c) {
          const seen = c.reveal(c.top(7));
          if (related(c, seen)) {
            const pick = (filter: Filter) => seen.filter((uid) => c.is(uid, filter));
            yield* c.callFrom(pick({ unit: true, maxGrade: 3 }), { upTo: true, among: seen });
            c.toHand(yield* c.choose(pick({ order: true }), { upTo: true, intent: 'gain', among: seen }));
          }
          c.shuffle();
        },
      ),
    ],
  },
  // FL∀MMe-Glam, Rougia
  'DZ-BT02/016': {
    partly: true,
    abilities: [
      auto(
        when.attackEnds('VC'),
        {
          text: 2,
          if: (c) => c.distinct(c.units({ has: 'FL∀MMe-Glam' }), 'name') >= 3,
          cost: [counterBlast(1)],
        },
        function* (c) {
          const [twin] = yield* c.choose(c.soul({ name: 'FL∀MMe-Glam, Bleucrea' }), {
            intent: 'gain',
            verb: 'Ride',
          });
          if (twin !== undefined) {
            c.ride(twin);
            c.flag(twin, 'noAuto', 'turn');
            c.give(twin, { power: 2000 * (c.damageCount + c.oppDamageCount) }, 'turn');
          }
          c.later('turnEnd', 'back');
        },
      ),
    ],
    grants: {
      back: later(function* (c) {
        const own: Filter = { name: 'FL∀MMe-Glam, Rougia' };
        const [old] = yield* c.choose([...c.soul(own), ...c.drop(own)], { intent: 'gain', verb: 'Ride' });
        if (old !== undefined) c.ride(old, { rest: true });
      }),
    },
  },
  // Juicy-Fruity, Tuarina
  'DZ-BT10/016': {
    partly: true,
    abilities: [
      cont(
        'VC',
        (c) => {
          const twins = c.soul({ where: (uid) => sameName(c, uid, c.self) }).length;
          c.give(c.rears({ name: 'Plant', token: true }), { power: 5000 * (1 + twins) });
        },
        { text: 1 },
      ),
    ],
  },
  // MateS With U!!
  'DZ-BT13/103': [
    play({ if: (c) => c.vgIs({ has: 'LettiaMateS' }), cost: [soulBlast(1)] }, function* (c) {
      c.toBind(c.self);
      c.rule('me', { moreOrders: 1, ordersOnly: { tag: 'crimson moon' } }, 'turn');
      const seen = c.look(3);
      c.toDrop(yield* c.choose(seen, { any: true, intent: 'gain', verb: 'Discard' }));
      c.shuffle();
      const mate = (uid: number): boolean =>
        c.is(uid, { has: 'LettiaMateS', unit: true, maxGrade: c.vgGrade });
      const fits = c.drop({ where: (uid) => mate(uid) || c.is(uid, { order: 'normal' }) });
      const [card] = yield* c.choose(fits, { upTo: true, intent: 'gain' });
      if (card !== undefined && mate(card)) yield* c.call(card);
      else if (card !== undefined) c.toHand(card);
      if (!c.vgIs({ has: 'Magnolia', minGrade: 3 })) return;
      const n = c.personaRode ? 4 : 2;
      c.give(yield* c.choose(c.rears(), { n, intent: 'help' }), { power: 5000 }, 'turn');
    }),
    cont(
      'drop',
      (c) => void (c.vgIs({ has: 'Magnolia', minGrade: 3 }) && c.flag(c.self, 'playableFromPile')),
      {
        text: 0,
      },
    ),
  ],
  // Saint Almajestar, Astroea=Unica "Fantôme"
  'DZ-BT16/018': {
    abilities: [
      act('VC', { cost: [dimStars], limit: 'turn' }, (c) => {
        const n = c.paid.other.length;
        c.count('own dimmed', n);
        if (n >= 1) c.give(c.self, { power: 5000, critical: 1 }, 'turn');
        if (n >= 3)
          c.give(c.allUnits({ row: 'front' }), { power: c.oppVgGrade >= 3 ? 10_000 : 5000 }, 'turn');
        if (n >= 5) {
          c.counterCharge(1);
          c.grant(c.self, 'eclipse', 'turn');
        }
      }),
      act('VC', { cost: [bindMoons()], limit: 'turn' }, function* (c) {
        const dark = c.orderZone({ up: false });
        const lit = yield* c.choose(dark, { n: 3, upTo: true, intent: 'gain', verb: 'Choose' });
        c.turnUp(lit);
        if (lit.length < 3) return;
        const back = yield* c.choose(c.orderZone({ up: false }), {
          upTo: true,
          intent: 'arrange',
          verb: 'Return',
        });
        if (!back.length) return;
        c.toBottom(back);
        c.shuffle();
      }),
    ],
    grants: {
      eclipse: cont('VC', (c) => c.give(c.oppGuardians({ trigger: 'critical' }), { shield: -5000 })),
    },
  },
  // Until That Light, Sheine
  'DZ-BT17/117': [
    auto(when.attacks('RC'), { if: (c) => c.turn('own dimmed') >= 5 }, (c) =>
      c.rule('opp', { guardAtLeast: 2 }, 'battle'),
    ),
  ],
  // Diva of Blue Indigo, Ceratouchia
  'DZ-BT17/020': {
    partly: true,
    abilities: [
      auto(
        when.placedFrom('hand', 'RC', (_, c) => c.phase !== 'battle'),
        { text: 1, cost: [cheaper] },
        function* (c) {
          c.draw();
          const [card] = yield* c.choose(c.hand(), { intent: 'gain', verb: 'Reveal' });
          if (card !== undefined) {
            c.reveal(card);
            if (c.grade(card) <= c.vgGrade) yield* c.call(card);
            else c.toDrop(card);
          }
          if (c.vgGrade <= c.oppVgGrade) c.give(c.self, { shield: 5000 }, 'opponentTurn');
        },
      ),
    ],
  },
});
