import { act, auto, cont, defineCards, later, play, when } from '#engine/abilities.ts';
import {
  counterBlast,
  custom,
  discard,
  energyBlast,
  moveSelf,
  retire,
  soulBlast,
  soulBlastSome,
  unless,
} from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { GameEvent } from '#engine/state.ts';
import { hasAbility } from '#engine/text.ts';
import { eyesBeside } from '../infinityEyes.ts';
import {
  byVanguard,
  counterCharged,
  duringMy,
  isFused,
  mayRevealGrade3,
  milling,
  moveFrom,
  otherName,
  perform,
  sameName,
  thisBattle,
  timesPlayed,
  vanguardPlaced,
} from '../phrases.ts';

const DEEPLANDS = 'Deeplands, Reguregnus';
const otherReguregnus = (c: Query): Filter => ({ has: 'Reguregnus', grade: 3, where: otherName(c) });
/** "For the battle that this unit attacked, your opponent cannot call cards with that grade from hand to (GC)." */
const silences = (grade: number) =>
  cont('RC', (c) => {
    if (c.battle?.attacker === c.self) c.rule('opp', { noGuard: [{ grade }] });
  });

/** Single cards of Stoicheia: too few of a line for a file of their own, or of no line at all. */
export default defineCards({
  // Regurgitation from the Underworld
  'D-BT02/024': [
    play({ cost: [counterBlast(1), soulBlast(1)] }, function* (c) {
      const [unit] = yield* c.choose([...c.oppRears(), ...c.rears()], { intent: 'harm', verb: 'Retire' });
      if (unit === undefined) return;
      const grade = c.grade(unit);
      c.retire(unit);
      yield* c.callFrom(c.drop({ grade }), { n: isFused(c) ? 2 : 1, upTo: true });
    }),
  ],
  // Iron Anchor Resentment Dragon
  'D-BT02/109': {
    partly: true,
    abilities: [cont('VC', (c) => c.rule('me', { alchemagic: ['dropSameName'] }), { text: 1 })],
  },
  // Harvesting Season
  'D-BT02/119': {
    abilities: [
      play((c) => {
        c.give(c.rears({ row: 'back' }), { power: 5000 }, 'turn');
        c.gain('rooted', 'turn');
      }),
    ],
    grants: { rooted: cont('VC', (c) => c.flag(c.rears(), 'cannotMove', 'cannotBoost')) },
  },
  // Sylvan Horned Beast, Gabregg
  'D-BT03/024': {
    partly: true,
    abilities: [
      auto(
        when.event('attacked', 'RC', (e, c) => e.side === c.me && c.sameColumn(c.self).includes(e.uid)),
        { text: 1, cost: [soulBlast(1)] },
        (c) => {
          c.give(c.self, { power: 10_000 }, 'turn');
          for (const grade of new Set(c.oppRears({ without: 'resist' }).map((uid) => c.grade(uid))))
            c.grant(c.self, `no${grade}`, 'turn');
        },
      ),
    ],
    grants: Object.fromEntries([0, 1, 2, 3, 4].map((grade) => [`no${grade}`, silences(grade)])),
  },
  // Atrocious? Moth Girl, Maple
  'D-BT05/018': {
    partly: true,
    abilities: [
      auto(
        when.attackEnds('RC'),
        {
          text: 2,
          if: (c) => c.vgIs({ tag: 'glitter', has: 'Thegrea' }),
          cost: [soulBlastSome(1)],
        },
        function* (c) {
          const sum = c.paid.soul.reduce((n, uid) => n + c.grade(uid), 0);
          c.toHand(yield* c.choose(c.soul({ grade: sum }), { intent: 'gain' }));
          c.toSoul(c.self);
        },
      ),
    ],
  },
  // Congratulatory Performance, Sucuse
  'D-BT06/015': [
    auto(
      when.boosts((e, c) => e.attacker === c.vg),
      { cost: [soulBlast(1)] },
      function* (c) {
        const idle = c.oppRears({ maxGrade: 2, where: (uid) => !c.battle?.targets.includes(uid) });
        const [unit] = yield* c.choose(idle, { intent: 'harm', verb: 'Move' });
        if (unit !== undefined && !c.g.has(unit, 'cannotMove')) yield* c.asOpponent().toGuard(unit);
        if (unit === undefined || c.card(unit).zone !== 'gc') c.give(c.self, { power: 5000 }, 'turn');
      },
    ),
  ],
  // Hallucinatory Morpho
  'D-BT11/FFR15': {
    partly: true,
    abilities: [
      auto(
        when.attackEnds('RC', (e, c) => e.targets.includes(c.oppVg)),
        { text: 2, cost: [counterBlast(1), moveSelf('bind')] },
        function* (c) {
          const kinds = c.drop({ order: 'blitz' }).length ? ['blitz', 'normal'] : ['blitz'];
          const fits: Filter = {
            order: true,
            minGrade: 2,
            where: (uid) => kinds.includes(c.def(uid).order ?? '') && !c.is(uid, { tag: 'regalis piece' }),
          };
          yield* c.search({ filter: fits, into: 'hand' });
        },
      ),
    ],
  },
  // Yearnful Flower Maiden, Florence
  'D-SS05/009': {
    partly: true,
    abilities: [
      auto(when.attacks('RC'), { text: 2, limit: 'turn', cost: [milling(2)] }, function* (c) {
        const odd = c.paid.discard.length > 0 && c.paid.discard.every((uid) => !c.is(uid, { normal: true }));
        c.soulCharge(1);
        c.give(c.self, { power: odd ? 15_000 : 5000 }, 'turn');
        const over = moveFrom(
          'Remove an over trigger from drop',
          (x) => x.drop({ trigger: 'over' }),
          'removed',
        );
        if (yield* c.mayPay([over])) c.toHand(yield* c.choose(c.drop({ unit: true }), { intent: 'gain' }));
      }),
    ],
  },
  // Sword Princess of Dream Blade, Lascaria Veleno
  'DZ-BT01/013': {
    partly: true,
    abilities: [
      auto(
        when.event(
          'battleEnded',
          'VC',
          (e, c) =>
            e.side === c.opp && e.targets.some((uid) => c.card(uid).side === c.me && !e.hits.includes(uid)),
        ),
        { text: 2 },
        (c) => {
          const isBlitz = (e: GameEvent): boolean =>
            e.type === 'orderPlayed' && e.side === c.me && c.def(e.uid).order === 'blitz';
          if (!thisBattle(c).some(isBlitz)) return;
          c.draw();
          if (!counterCharged(c)) c.counterCharge(1);
        },
      ),
    ],
  },
  // Beginning of a Journey
  'DZ-BT03/083': [
    play(function* (c) {
      const attacking = c.oppUnits({ where: (uid) => uid === c.battle?.attacker });
      const twins = c.drop({ where: (uid) => sameName(c, uid, c.self) }).length;
      const until = twins >= 3 ? 'turn' : 'battle';
      c.give(yield* c.choose(attacking, { intent: 'harm' }), { power: -10_000 }, until);
    }),
  ],
  // The Principles of Unsatisfactoriness
  'DZ-BT03/127': {
    abilities: [
      play(
        {
          if: (c) => c.vgIs({ has: 'Stoeirhaja', minGrade: 3 }) && timesPlayed(c) === 0,
        },
        function* (c) {
          c.gain('weary', 'opponentTurn');
          const other = c.past(
            'orderPlayed',
            (e, then) => e.side === c.me && e.uid !== c.self && then.is({ tag: 'codex' }),
          );
          if (!other.length || !(yield* c.mayPay([soulBlast(2)]))) return;
          c.draw();
          c.gain('idle', 'opponentTurn');
        },
      ),
    ],
    grants: {
      weary: cont('VC', (c) => c.give(c.oppVanguards, { power: -3000 })),
      idle: cont('VC', (c) => c.give(c.oppVanguards, { drive: -1 })),
    },
  },
  // Crossing Interdimensional Thoughts, Rorowa
  'DZ-BT06/017': {
    partly: true,
    abilities: [
      act(
        'VC',
        {
          text: 3,
          limit: 'turn',
          cost: [
            moveFrom(
              'Put a Glitter on the bottom of the deck',
              (c) => [...c.soul({ tag: 'glitter' }), ...c.rears({ tag: 'glitter' })],
              'bottom',
            ),
          ],
        },
        function* (c) {
          const [card] = c.paid.other;
          if (card === undefined) return;
          if (c.is(card, { has: 'Rorowa' }))
            c.toBottom(yield* c.choose(c.oppRears(), { intent: 'harm', verb: 'To the bottom' }));
          else if (c.is(card, { has: 'Radylina' })) {
            const kind: Filter = { unit: true, grade: c.grade(card) - 1 };
            yield* c.callFrom([...c.deck(kind), ...c.drop(kind)], { upTo: true });
            c.shuffle();
          }
        },
      ),
    ],
  },
  // Follower Rabbits
  'DZ-BT09/040': {
    partly: true,
    abilities: [
      auto(when.placed('RC'), { text: 2 }, function* (c) {
        if (yield* c.confirm('Discard the top card of your deck?')) c.mill(1);
        if (!(yield* mayRevealGrade3(c, { has: 'Skyruler' }))) return;
        const three = yield* c.mayPay([counterBlast(1), discard(1)]);
        if (!three && !(yield* c.mayPay([discard(1)]))) return;
        const rabbits: Filter = { name: 'Follower Rabbits' };
        yield* c.callFrom([...c.deck(rabbits), ...c.drop(rabbits)], { n: three ? 3 : 1, upTo: true });
        c.shuffle();
      }),
    ],
  },
  // Fruit of Golden Sunshine
  'DZ-BT09/065': {
    abilities: [
      play(function* (c) {
        c.grant(yield* c.choose(c.rears(), { intent: 'help' }), 'shelter', 'opponentTurn');
      }),
    ],
    grants: { shelter: cont('RC', (c) => c.flag(c.self, 'resist', 'immovable')) },
  },
  // Argo Siren, Kuresh
  'DZ-BT10/038': {
    partly: true,
    abilities: [
      auto(
        when.discarded((e, c) => c.myTurn && e.by?.side === c.me),
        {
          text: 1,
          if: (c) => c.vgIs({ has: 'Argo Siren' }),
          cost: [
            moveFrom(
              'Put a card on the bottom of the deck',
              (c) => c.drop({ normal: true, sentinel: false, where: (uid) => !sameName(c, uid, c.self) }),
              'bottom',
            ),
          ],
        },
        function* (c) {
          c.toSoul(c.self);
          const [pick] = yield* c.option('Your vanguard pays less for its [AUTO] abilities', [
            'Counter-Blast 1',
            'Energy-Blast 3',
          ]);
          c.discount(c.vg, { kind: 'auto', ...(pick === 0 ? { counter: 1 } : { energy: 3 }) }, 'turn');
        },
      ),
      cont(
        'RC',
        (c) => {
          if (!c.myTurn || !c.is(c.self, { row: 'back' }) || !c.vgIs({ has: 'Argo Siren', minGrade: 3 }))
            return;
          const crew = c.sameColumn(c.self).filter((uid) => c.is(uid, { race: ['Mermaid', 'Tear Dragon'] }));
          c.give(crew, { power: 5000 });
        },
        { text: 2 },
      ),
    ],
  },
  // One Who Arrived at Paradise, Bellnoir
  'DZ-BT11/035': {
    partly: true,
    abilities: [
      auto(when.attacks('RC'), { text: 2 }, function* (c) {
        const stood = c.past(
          'stood',
          (e) => e.uid === c.self && byVanguard(e, c, { has: 'Nannaclir', minGrade: 3 }),
        );
        if (stood.length && c.criticalWithoutTriggers(c.self) <= (c.def(c.self).critical ?? 1)) {
          c.give(c.self, { critical: 1 }, 'battle');
          c.later('battleEnd', 'rests', c.self);
        }
        const twin = soulBlast(1, { where: (uid) => sameName(c, uid, c.vg) });
        if (c.g.rules(c.me).world === 'Stray Garden' && (yield* c.mayPay([twin])))
          c.give(c.self, { power: 10_000 }, 'battle');
      }),
    ],
    grants: { rests: later((c) => c.toSoul(c.targets)) },
  },
  // One Who Arrived at Paradise, Florus
  'DZ-BT11/038': {
    partly: true,
    abilities: [
      auto(
        vanguardPlaced('drop', { has: 'Nannaclir', minGrade: 3 }, duringMy('ride')),
        {
          text: 1,
          cost: [unless((c) => !c.rears({ where: (uid) => sameName(c, uid, c.self) }).length, soulBlast(1))],
        },
        (c) => c.call(c.self),
      ),
      auto(when.boosts(), { text: 2, if: (c) => c.g.rules(c.me).world === 'Stray Garden' }, function* (c) {
        const unit = yield* c.choose(c.units(), { upTo: true, intent: 'help' });
        if (!unit.length) return;
        c.give(unit, { power: 5000 }, 'turn');
        c.later('turnEnd', 'withers', c.self);
      }),
    ],
    grants: { withers: later((c) => void c.retire(c.targets)) },
  },
  // Deeplands, Reguregnus
  'DZ-BT12/014': {
    partly: true,
    abilities: [
      auto(
        when.attackEnds('VC'),
        {
          text: 2,
          // Those who are retired for it can be ridden as well.
          idle: (c) => ![...c.drop(), ...c.rears()].some((uid) => c.is(uid, otherReguregnus(c))),
          cost: [counterBlast(1), retire(2)],
        },
        function* (c) {
          const others = c.drop(otherReguregnus(c));
          const [next] = yield* c.choose(others, { upTo: true, intent: 'gain', verb: 'Ride' });
          if (next === undefined) return;
          c.ride(next, { keepsTriggers: true });
          c.give(next, { drive: -2 }, 'turn');
        },
      ),
    ],
  },
  // Deeplands, Reguregnus Athanasios
  'DZ-BT12/015': {
    partly: true,
    abilities: [
      auto(
        when.placed('VC', (e, c) => e.by?.side === c.me && c.is(e.by.uid, { name: DEEPLANDS })),
        { text: 1, cost: [soulBlast(1)] },
        function* (c) {
          const units = yield* c.callFrom(c.drop({ name: DEEPLANDS }));
          c.later('turnEnd', 'returns', units);
        },
      ),
    ],
    grants: { returns: later((c) => c.ride(c.targets[0]!, { rest: true })) },
  },
  // Call of Deep Lands
  'DZ-BT12/064': [
    play(
      { text: 1, if: (c) => c.vgIs({ has: 'Reguregnus' }), cost: [soulBlast(1), retire(1)] },
      function* (c) {
        yield* c.callFrom(c.drop({ unit: true, maxGrade: c.vgGrade }), { n: 2, upTo: true });
        c.give(c.vg, { power: 5000 }, 'turn');
        const [there] = c.orderZone({ where: (uid) => sameName(c, uid, c.self) });
        if (there === undefined) c.toOrderZone(c.self);
        else {
          c.toBind(c.self);
          c.setMark(there, `deeper ${c.g.s.turn}`, (c.card(there).marks[`deeper ${c.g.s.turn}`] ?? 0) + 1);
        }
      },
    ),
    cont('order', (c) => {
      if (c.oppVgGrade < 3) return;
      const byCall = (uid: number): boolean => {
        const placed = c.arrival(uid);
        const by = placed?.by;
        return (
          placed?.from === 'drop' &&
          by?.side === c.me &&
          (sameName(c, by.uid, c.self) || c.is(by.uid, { has: 'Reguregnus' }))
        );
      };
      const more = c.card(c.self).marks[`deeper ${c.g.s.turn}`] ?? 0;
      c.give(c.allUnits({ has: 'Deeplands', where: byCall }), { power: 5000 * (1 + more) });
    }),
    cont('drop', (c) => void (c.vgIs({ has: 'Reguregnus' }) && c.flag(c.self, 'playableFromPile')), {
      text: 0,
    }),
  ],
  // Concert of Many Emotions, Parsea
  'DZ-SS06/011': {
    partly: true,
    abilities: [
      auto(when.placedOutsideBattle(), { text: 1 }, function* (c) {
        const dresses = c.hand({ where: (uid) => hasAbility(c.def(uid), 'UnisonDress') });
        const [shown] = yield* c.choose(dresses, { upTo: true, intent: 'gain', verb: 'Reveal' });
        if (shown !== undefined) c.reveal(shown);
        if (shown === undefined && !c.inState('UnisonDress', c.vg)) return;
        if (!(yield* c.mayPay([soulBlast(1)]))) return;
        yield* c.callFrom(
          c.drop({ unit: true, maxGrade: c.vgGrade, where: (uid) => !sameName(c, uid, c.self) }),
        );
      }),
    ],
  },
  // Happiness Noble, Fairoid
  'DZ-SS08/Re31': {
    partly: true,
    abilities: [
      auto(
        when.boostEnds((e, c) => c.is(e.uid, { has: 'Severin', grade: 3 })),
        { text: 2 },
        function* (c) {
          const from = c.drop({ where: (uid) => !c.is(uid, { trigger: ['heal', 'over'] }) });
          const cards = yield* c.choose(from, {
            any: true,
            distinct: 'grade',
            intent: 'arrange',
            verb: 'Return',
          });
          if (cards.length < 3) return;
          c.toBottom(cards);
          c.shuffle();
          c.later('turnEnd', 'rests', c.self);
        },
      ),
    ],
    grants: { rests: later((c) => c.toSoul(c.targets)) },
  },
  // Megacolony Battler+ "Type.N"
  'DZ-SS15/Re33': {
    partly: true,
    abilities: [
      auto(when.phaseStarts('battle', 'RC'), { text: 2 }, function* (c) {
        const kin: Filter = { has: 'Megacolony Battler+' };
        const n = Math.floor((c.rears(kin).length + c.drop(kin).length) / 4);
        if (n) c.flag(yield* c.choose(c.rears(), { n, intent: 'help' }), 'boost', 'turn');
      }),
    ],
  },
  // Pincers Caucasus
  'DZ-BT17/108': [
    auto(
      when.attacks('RC', (_, c) => c.battleNumber === 3),
      {
        cost: [
          energyBlast(3),
          custom(
            'Retire all other rear-guards',
            (c) => c.rears({ other: true }).length >= 2,
            (c) => void c.paid.retire.push(...c.retire(c.rears({ other: true }))),
          ),
        ],
      },
      (c) => c.give(c.self, { power: 5000 * Math.floor(c.drop().length / 5) }, 'battle'),
    ),
  ],
  // Wind Streaks Huntsman, Gartise
  'DZ-BT13/015': {
    partly: true,
    abilities: [
      auto(
        when.placed('RC'),
        { text: 1, if: (c) => eyesBeside(c, c.self).length > 0, cost: [counterBlast(1)] },
        function* (c) {
          yield* perform(c, {
            'Draw a card': () => void c.draw(),
            'Call a grade 3 or less card from drop': () =>
              c.callFrom(c.drop({ maxGrade: 3 }), { upTo: true }),
          });
          c.give(c.self, { power: 5000 }, 'turn');
        },
      ),
    ],
  },
});
