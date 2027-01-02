import { act, auto, cont, defineCards, later, note, play, when } from '#engine/abilities.ts';
import { counterBlast, energyBlast, move, soulBlast } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { Stats } from '#engine/state.ts';
import {
  bindMoons,
  byVanguard,
  fromRear,
  isFused,
  moveFrom,
  rearStood,
  retireOne,
  sameName,
  standRears,
} from '../phrases.ts';

const KHEIOS: Filter = { has: 'Kheios' };
const ASTROEA: Filter = { has: 'Astroea' };
const AMON_3: Filter = { has: 'Amon', minGrade: 3 };

/** "Critical trigger units or cards with "Astroea" in their card names". */
const isStar = (c: Query, uid: number): boolean => c.is(uid, { trigger: 'critical' }) || c.is(uid, ASTROEA);

/** "The total number of different normal orders in your soul and bind zone". */
const knowledge = (c: Query): number =>
  c.distinct([...c.soul({ order: 'normal' }), ...c.bind({ order: 'normal' })], 'name');

/** "Choose up to a total of three of your or your opponent's rear-guards, and …put them into your own souls." */
const sweep = (text: number) =>
  act('RC', { text, limit: 'turn', if: (c) => c.personaRode, cost: [counterBlast(1)] }, function* (c) {
    const units = yield* c.choose([...c.oppRears(), ...c.rears()], {
      n: 3,
      upTo: true,
      intent: 'harm',
      verb: 'To soul',
    });
    c.toSoul(units);
    c.give(c.self, { power: 5000 * units.length }, 'turn');
  });

const echo = (stats: Stats) =>
  cont('VC', (c) => c.vgIs({ has: 'Gabwelius', minGrade: 3 }) && c.give(c.vg, stats));

/** The grade that the opponent's vanguard had at the beginning of this turn. */
function gradeAtDawn(c: Query): number {
  const [change] = c.past('placed', (e) => e.side === c.opp && e.circle === 'V');
  return c.grade(change?.previous ?? c.oppVg);
}

/** Single cards of the Dark States: too few of a line for a file of their own, or of no line at all. */
export default defineCards({
  // Clean-sweep Dragon
  'D-BT09/022': { partly: true, abilities: [sweep(1)] },
  // Inferno♡Lover, Cuddlies
  'D-BT12/SECP02': { partly: true, abilities: [sweep(2)] },
  // Steam Maiden, Barni
  'D-BT05/024': {
    partly: true,
    abilities: [
      auto(
        when.placedFrom('hand'),
        { text: 1, if: (c) => c.distinct(c.soul(), 'name') >= 8, cost: [counterBlast(1)] },
        function* (c) {
          const maxGrade = c.distinct(c.soul(), 'name') >= 10 ? 4 : 1;
          yield* c.callFrom(c.soul({ maxGrade }));
        },
      ),
    ],
  },
  // Heat Haze Acrobat, Miroslava
  'D-BT07/004': {
    partly: true,
    abilities: [
      auto(
        when.placedFrom('hand', 'RC', (_, c) => c.phase === 'main'),
        { text: 1, cost: [counterBlast(1)] },
        function* (c) {
          const [card] = yield* c.choose(c.soul({ maxGrade: c.vgGrade }), { intent: 'gain', verb: 'Choose' });
          if (card === undefined) return;
          if (!sameName(c, card, c.vg)) yield* c.call(card);
          else {
            c.toHand(card);
            c.give(c.self, { power: 5000 }, 'turn');
          }
        },
      ),
    ],
  },
  // Alluring Beginnings
  'DZ-BT06/029': [
    play({ if: (c) => c.vgIs(KHEIOS) }, function* (c) {
      const attacked = c.battle?.targets.filter((uid) => c.card(uid).side === c.me) ?? [];
      c.give(yield* c.choose(attacked, { intent: 'help' }), { power: 15_000 }, 'battle');
    }),
    cont('deck', (c) => void (c.vgIs(KHEIOS) && c.flag(c.self, 'countsAsNormal'))),
    cont(
      'soul',
      (c) => {
        const came = c.pastOf(c.self, 'moved', (e) => e.from === 'deck' && byVanguard(e, c));
        if (came.length && c.vgIs(KHEIOS)) c.flag(c.self, 'countsAsNormal');
      },
      { text: 0 },
    ),
    cont(
      'soul',
      (c) =>
        void (c.vgIs(KHEIOS) && c.distinct(c.soul(), 'name') >= 13 && c.flag(c.self, 'playableFromPile')),
      { text: 0 },
    ),
  ],
  // Dualmajestar, Astroea=Bico Stella
  'DZ-BT07/004': {
    partly: true,
    abilities: [
      auto(
        when.attacksVanguard('VC'),
        {
          text: 2,
          idle: (c) => ![...c.bind(), ...c.soul()].some((uid) => isStar(c, uid)),
          cost: [counterBlast(1), soulBlast(3)],
        },
        function* (c) {
          c.toBind(c.paid.soul.filter((uid) => isStar(c, uid)));
          const stars = c.bind({ where: (uid) => isStar(c, uid) }).length;
          if (stars >= 1) {
            yield* retireOne(c);
            c.give(c.allUnits({ row: 'front' }), { power: 5000 }, 'turn');
          }
          if (stars >= 3) c.give(c.self, { critical: 1, drive: 1 }, 'battle');
          if (stars >= 5) yield* standRears(c);
        },
      ),
    ],
  },
  // Temporal Fist Dragon, Crowind Dragon
  'DZ-BT11/005': {
    partly: true,
    abilities: [
      auto(
        when.attacksVanguard('VC'),
        { text: 2, cost: [counterBlast(1), move(2, 'rears', 'bind')] },
        function* (c) {
          const total = c.paid.bind.reduce((sum, uid) => sum + c.valuesPaid(uid).grade, 0);
          const units = c.deck({ unit: true, maxGrade: total });
          /** Those that fill up what is left of the total. */
          const rest = (uid: number): number[] =>
            units.filter((other) => other !== uid && c.grade(uid) + c.grade(other) === total);
          const [first] = yield* c.choose(
            units.filter((uid) => c.grade(uid) === total || rest(uid).length > 0),
            {
              upTo: true,
              intent: 'call',
              among: c.deck(),
              prompt: `Choose units with grades of ${total} in all`,
            },
          );
          const second =
            first === undefined
              ? []
              : yield* c.choose(rest(first), {
                  upTo: c.grade(first) === total,
                  intent: 'call',
                  prompt: `Choose a grade ${total - c.grade(first)} unit`,
                });
          const found = first === undefined ? [] : [first, ...second];
          yield* c.call(found, { sameColumn: true });
          c.shuffle();
        },
      ),
    ],
  },
  // Eternal Idea Alcasal
  'DZ-BT12/005': {
    partly: true,
    abilities: [
      auto(when.attacks('VC'), { text: 2, cost: [counterBlast(1)], limit: 'turn' }, function* (c) {
        const n = c.oppVgGrade >= 3 ? 2 : 1;
        const cards = yield* c.choose(c.soul(), { n, upTo: n > 1, distinct: 'name', intent: 'call' });
        for (const card of cards) {
          const taken = cards.map((uid) => c.card(uid).circle);
          const free = c.g.callableTo(card).filter((circle) => !taken.includes(circle));
          const circle = yield* c.chooseCircle('me', `Call ${c.name(card)}`, free);
          if (!circle) continue;
          const there = c.g.unitAt(c.me, circle);
          if (there !== null && (yield* c.confirm(`Put ${c.name(there)} into soul instead of drop?`)))
            c.toSoul(there);
          yield* c.call(card, { to: [circle] });
        }
      }),
    ],
  },
  // Saccharine Bait
  'DZ-BT03/067': {
    abilities: [
      play({ cost: [counterBlast(1)], text: 1 }, function* (c) {
        if (c.vgIs({ name: 'One Who Governs Rituals, Sacrifice Glass' })) {
          c.gain('stupor', 'turn');
          const them = c.asOpponent();
          const units = yield* them.choose(them.drop({ unit: true }), { n: 3, intent: 'call' });
          yield* them.call(units, { open: true });
          c.draw(Math.floor((c.rears().length + c.oppRears().length) / 3));
        } else if (c.vgIs({ name: 'Manifestation of the Great Skyline, Grandogma' })) {
          const rode = c.past('placed', (e, { phase }) => e.uid === c.vg && phase === 'ride');
          if (rode.length) return;
          c.personaRide();
          const from = c.drop({ where: (uid) => !c.is(uid, { trigger: ['heal', 'over'] }) });
          c.toBottom(
            yield* c.choose(from, { any: true, distinct: 'grade', intent: 'arrange', verb: 'Return' }),
          );
          c.shuffle();
        }
      }),
    ],
    grants: {
      stupor: cont('VC', (c) => {
        const rears = c.oppRears();
        c.flag([...rears, ...c.oppDrop()], 'noCont', 'noAuto');
        c.flag(rears, 'cannotMoveToGuard');
      }),
    },
  },
  // Inquirer of Knowledge, Selseera
  'DZ-BT12/Re02': {
    partly: true,
    abilities: [
      act('VC', { text: 2, cost: [counterBlast(1)], limit: 'turn', idle: (c) => knowledge(c) < 3 }, (c) => {
        if (knowledge(c) >= 3) c.grant(c.self, 'again', 'turn');
        if (knowledge(c) >= 5) c.grant(c.self, 'all', 'turn');
      }),
      note({ text: 3 }),
      note({ text: 4 }),
    ],
    grants: {
      again: auto(when.attackEnds('VC'), { limit: 'turn' }, (c) => {
        c.stand(c.self);
        c.give(c.self, { drive: c.oppVgGrade >= 3 ? -1 : -2 }, 'turn');
      }),
      all: cont('VC', (c) => c.give(c.allUnits(), { power: 5000 })),
    },
  },
  // Demonic Lord Dragon, Gabwelius "Fantôme"
  'DZ-BT14/005': {
    partly: true,
    abilities: [
      act('VC', { text: 2, cost: [bindMoons()], limit: 'turn' }, (c) => {
        c.gain('moons', 'turn');
        c.rule('opp', { dullsCritical: true }, 'opponentTurn');
        c.gain('dawn', 'fight');
      }),
    ],
    grants: {
      moons: cont('VC', (c) => {
        const n = c.bind({ tag: 'crimson moon' }).length;
        if (n) c.give(c.allUnits({ row: 'front' }), { power: n >= 3 ? 10_000 : 5000 });
      }),
      dawn: auto(when.phaseStarts('stand', 'VC'), (c) => {
        c.lose();
        const [power, critical] = [c.fight('dulled power'), c.fight('dulled critical')];
        c.count('dulled power', -power, 'fight');
        c.count('dulled critical', -critical, 'fight');
        if (power) c.gain('echoOfPower', 'turn');
        if (critical) c.gain('echoOfCritical', 'turn');
      }),
      // "Your grade 3 or greater vanguard with "Gabwelius" … gets the trigger effect that you nullified."
      echoOfPower: echo({ power: 10_000 }),
      echoOfCritical: echo({ critical: 1 }),
    },
  },
  // Time Stamping Dragon
  'DZ-SS01/FFR03': [
    auto(when.attacksVanguard('VC'), { cost: [counterBlast(1)] }, function* (c) {
      const fresh = c.rears({ where: (uid) => !c.bind().some((other) => sameName(c, uid, other)) });
      const n = c.oppVgGrade >= 3 ? 2 : 1;
      c.toBind(yield* c.choose(fresh, { n, min: 1, distinct: 'name', intent: 'lose', verb: 'Bind' }));
    }),
    auto(
      when.event(
        'moved',
        'VC',
        (e, c) => e.side === c.me && e.to === 'bind' && fromRear(e) && e.by?.uid === c.self,
      ),
      function* (c) {
        const { grade } = c.def(c.event!.uid);
        if (grade >= 3) {
          c.flag(c.self, 'tripleDrive', 'turn');
          c.give(c.self, { power: 10_000 }, 'turn');
          return;
        }
        yield* c.search({
          filter: { grade: grade + 1 },
          into: 'call',
          give: { power: 10_000 },
          until: 'turn',
        });
      },
    ),
  ],
  // Fixed Time Dragon, Proieslogia
  'DZ-SS08/009': {
    partly: true,
    abilities: [
      auto(
        when.attacksVanguard('RC'),
        { text: 2, limit: 'turn', if: (c) => c.vgGrade >= 3, cost: [energyBlast(3)] },
        function* (c) {
          const [unit] = yield* c.choose([...c.oppRears(), ...c.rears()], {
            intent: 'harm',
            verb: 'To soul',
          });
          const grade = unit === undefined ? null : c.grade(unit);
          if (unit !== undefined) c.toSoul(unit);
          c.give(c.self, { power: 5000 }, 'battle');
          if (grade !== null && (c.damageCount >= 4 || c.personaRode)) c.gain('frozen', 'battle', { grade });
        },
      ),
    ],
    grants: {
      frozen: auto(
        when.event('guarded', 'RC', (e, c) => e.side === c.opp && c.grade(e.uid) === c.data.grade),
        (c) => c.give(c.event!.uid, { shield: -5000 }, 'battle'),
      ),
    },
  },
  // Cursed Souls Squirming in Agony
  'D-BT01/053': [
    play({ cost: [soulBlast(2)] }, function* (c) {
      const fused = isFused(c);
      const seen = c.look(4);
      const units = yield* c.choose(
        seen.filter((uid) => c.is(uid, { unit: true })),
        { n: fused ? 2 : 1, upTo: true, intent: 'call', among: seen },
      );
      yield* c.call(units, fused ? { give: { power: 5000 }, until: 'turn' } : {});
      c.toDrop(seen.filter((uid) => c.card(uid).zone === 'deck'));
    }),
  ],
  // Death-inviting Black-magic
  'D-BT03/055': [
    play({ cost: [counterBlast(4)], less: (c) => ({ counter: c.bind().length }) }, (c) => void c.draw(2)),
  ],
  // Penetration Gargoyle, Venesgalza
  'DZ-BT12/026': {
    partly: true,
    abilities: [
      auto(
        when.event(
          'placed',
          'RC',
          (e, c) =>
            e.side === c.me &&
            e.uid !== c.self &&
            c.is(e.uid, { has: 'Lielua' }) &&
            c.sameColumn(c.self).includes(e.uid),
        ),
        { text: 2, may: true, if: (c) => c.myTurn && c.phase === 'battle' && c.unmoved },
        (c) => {
          const unit = c.event!.uid;
          c.toGauge(c.self, 'Arma', { of: unit });
          c.flag(unit, 'resist', 'opponentTurn');
          c.give(unit, { power: c.soul().length * (c.oppVgGrade >= 3 ? 2000 : 1000) }, 'opponentTurn');
        },
      ),
      // It happens together with the ability above, which is the only one that puts it there.
      note({ text: 3 }),
    ],
  },
  // Imprisoned Fallen Angel, Saraqael
  'DZ-BT15/025': {
    partly: true,
    abilities: [
      cont('VC/RC', (c) => !c.card(c.self).marks.released && c.flag(c.self, 'cannotAttack'), { text: 2 }),
      act('RC', { text: 4, cost: [energyBlast(3)] }, (c) => {
        c.setMark(c.self, 'released');
        c.grant(c.self, 'release', 'fight');
      }),
    ],
    grants: {
      release: auto(
        when.vanguardAttacks('RC', (_, c) => c.vgIs(AMON_3)),
        {
          limit: 'turn',
          if: (c) => gradeAtDawn(c) >= 3 && !rearStood(c, 'battle'),
          cost: [counterBlast(1)],
        },
        (c) => void c.stand(c.self),
      ),
    },
  },
  // Stil Vampir
  'DZ-BT15/006': {
    partly: true,
    abilities: [
      act(
        'RC',
        {
          text: 2,
          if: (c) => c.vgIs(AMON_3) && c.oppVgGrade >= 3,
          cost: [
            moveFrom(
              'Bind a card from soul or drop',
              (c) => [...c.soul(), ...c.drop()].filter((uid) => sameName(c, uid, c.self)),
              'bind',
            ),
          ],
        },
        function* (c) {
          c.rule('me', { noAct: [{ name: c.name(c.self) }] }, 'turn');
          const [unit] = yield* c.choose(c.oppRears({ token: false }), {
            intent: 'harm',
            prompt: 'Which rear-guard becomes the vanguard?',
          });
          if (unit === undefined) return;
          c.asOpponent().ride(unit, { rest: true });
          if (c.oppVg === unit) c.later('turnEnd', 'returns');
        },
      ),
    ],
    grants: {
      returns: later(function* (c) {
        const them = c.asOpponent();
        const gone = c
          .past('moved', (e) => e.side === c.opp && e.circle === 'V' && e.to === 'soul')
          .map((e) => e.uid);
        const [old] = yield* them.choose(
          them.soul({ where: (uid) => gone.some((other) => sameName(c, uid, other)) }),
          { intent: 'gain', verb: 'Ride' },
        );
        if (old !== undefined) them.ride(old, { rest: true });
      }),
    },
  },
});
