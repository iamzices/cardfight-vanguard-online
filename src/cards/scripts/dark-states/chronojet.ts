import { act, auto, cont, defineCards, later, play, when } from '#engine/abilities.ts';
import { counterBlast, custom, discard, move, turnUp } from '#engine/costs.ts';
import type { CallOptions, Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import { backToRideDeck, moveFrom, sameName } from '../phrases.ts';

const CHRONO = { tag: 'chrono icon' } satisfies Filter;
const faceUp = (c: Query, filter: Filter = {}): number => c.gzone({ ...filter, up: true }).length;

/** "Search your deck for up to one unit card with grade +1 …, call it to (RC), and shuffle the deck." */
const callNext = (c: Ctx, grade: number, options: CallOptions = {}): Flow<number[]> =>
  c.search({ filter: { unit: true, grade: grade + 1 }, into: 'call', ...options });
/** "Choose one …, put it on the bottom of the deck, search your deck for …": the next one of that card's grade. */
function* leap(c: Ctx, from: number[], options?: CallOptions): Flow {
  const uid = yield* c.chooseOne(from, { intent: 'arrange', verb: 'To the bottom' });
  if (uid === null) return;
  const grade = c.grade(uid);
  c.toBottom(uid);
  yield* callNext(c, grade, options);
}

/** What a card may be discarded as for a G unit. */
const gradesForG =
  (c: Query) =>
  (uid: number): number[] =>
    c.g.has(uid, 'anyGradeForG') ? [0, 1, 2, 3] : c.grades(uid);
const fourGrades = custom(
  'Discard 4 cards of different grades',
  (c) => c.choosable(c.hand(), gradesForG(c)) >= 4,
  function* (c) {
    const cards = yield* c.choose(c.hand(), {
      n: 4,
      distinct: gradesForG(c),
      intent: 'lose',
      verb: 'Discard',
    });
    c.g.discard(cards, c.cause);
  },
  () => ({ fromHand: 4 }),
);

/** Chronojet and his G units: what goes to the bottom of the deck comes back a grade higher. */
export default defineCards({
  // Footprints Marking Passage of Time
  'D-PR/348': {
    partly: true,
    abilities: [
      play(
        {
          cost: [counterBlast(1)],
          if: (c) => c.g.s.players[c.me].crest.some((uid) => c.is(uid, { name: 'Chronojet Dragon' })),
        },
        (c) =>
          leap(c, [...c.rears({ token: false }), ...c.soul({ unit: true })], { flags: ['pastGenerations'] }),
      ),
    ],
  },
  // Interdimensional Dragon, Faterider Dragon
  'D-SS03/018': {
    partly: true,
    abilities: [
      auto(
        when.attacks('VC'),
        { text: 1, cost: [counterBlast(1), turnUp(1), move(1, 'rears', 'bottom')] },
        function* (c) {
          // Paid last, after the card in the G zone.
          yield* callNext(c, c.valuesPaid(c.paid.other.at(-1)!).grade);
          const [unit] = yield* c.choose(c.units(), { intent: 'help' });
          if (unit !== undefined) c.give(unit, { power: 5000 * faceUp(c) }, 'turn');
        },
      ),
    ],
  },
  // Interdimensional Dragon, Chronoscommand Dragon
  'DZ-BT06/005': {
    partly: true,
    abilities: [
      act(
        'VC',
        { text: 1, limit: 'turn', if: (c) => c.generationBreak(3), cost: [counterBlast(1)] },
        function* (c) {
          c.toBottom(c.oppRears());
          const [unit] = yield* c.choose(c.rears(), { intent: 'help' });
          if (unit !== undefined) c.grant(unit, 'leaps', 'turn');
        },
      ),
    ],
    grants: {
      leaps: auto(when.attackEnds('RC'), { text: 1, if: (c) => c.unmoved }, function* (c) {
        const grade = c.grade(c.self);
        c.toBottom(c.self);
        const name = 'Interdimensional Dragon, Chronoscommand Dragon';
        yield* callNext(c, grade, { give: { power: 5000 * faceUp(c, { name }) } });
      }),
    },
  },
  // Chronodragon Nextage
  'DZ-SS15/FFR07': {
    partly: true,
    abilities: [
      auto(
        when.attackEnds('VC', (e, c) => e.targets.includes(c.oppVg)),
        {
          text: 2,
          cost: [
            counterBlast(1),
            discard(1),
            turnUp(1, (c) => ({ ...CHRONO, where: (uid) => sameName(c, uid, c.self) })),
          ],
        },
        function* (c) {
          if (c.unmoved) c.g.move([c.self], 'gzone', { by: c.cause });
          const vanguard = c.vg;
          if (!c.is(vanguard, CHRONO)) return;
          c.stand(vanguard);
          c.give(vanguard, { drive: -2 }, 'turn');
          const jets = (x: Ctx): number[] => [
            ...x.hand({ has: 'Chronojet' }),
            ...x.drop({ has: 'Chronojet' }),
          ];
          if (yield* c.mayPay([moveFrom('Bind a "Chronojet"', jets, 'bind')]))
            c.give(vanguard, { drive: faceUp(c) >= 3 ? 2 : 1 }, 'turn');
        },
      ),
    ],
  },
  // Interdimensional Dragon, Mystery-flare Dragon
  'DZ-SS15/LG12': {
    partly: true,
    abilities: [
      act('VC', { text: 2, limit: 'turn', cost: [turnUp(1)] }, function* (c) {
        c.gain('front', 'opponentTurn');
        const [unit] = yield* c.choose(c.rears(), { intent: 'help' });
        if (unit !== undefined) c.grant(unit, 'stands', 'turn');
        if (faceUp(c) >= 5) c.grant(c.self, 'again', 'turn');
      }),
    ],
    grants: {
      front: cont('VC', (c) => c.give(c.allUnits({ row: 'front' }), { power: 5000 }), { text: 2 }),
      stands: auto(when.vanguardAttacks('RC'), { text: 2 }, (c) => void c.stand(c.self)),
      // Without a ride phase there is no stride step either.
      again: auto(when.attackEnds('VC'), { text: 2, cost: [fourGrades] }, (c) => c.extraTurn(['ride'])),
    },
  },
  // Steam Breath Dragon
  'DZ-SS15/LG16': {
    partly: true,
    abilities: [cont('hand', (c) => c.flag(c.self, 'anyGradeForG'), { text: 1 })],
  },
  // Upstream Dragon
  'DZ-SS15/FFR09': {
    partly: true,
    abilities: [
      auto(when.attacks('RC'), { text: 2, if: (c) => c.vgIs({ ...CHRONO, minGrade: 3 }) }, function* (c) {
        if (!(yield* c.confirm('Get [Power] +5000, and go to the bottom of the deck after this battle?')))
          return;
        c.give(c.self, { power: 5000 }, 'battle');
        c.later('battleEnd', 'flowsOn');
      }),
    ],
    grants: {
      flowsOn: later(function* (c) {
        c.toBottom(c.self);
        const anywhere = c.battleNumber === 1 && c.vgGrade === 3;
        const filter = { ...CHRONO, unit: true, grade: 1 };
        yield* c.search({ filter, into: 'call', ...(!anywhere && { to: 'back' as const }) });
      }),
    },
  },
  // Masergear Dragon
  'DZ-SS15/15thSP07': {
    partly: true,
    abilities: [
      act(
        'drop',
        { text: 2, if: (c) => c.is(c.vg, CHRONO) && c.oppVgGrade >= 3, cost: [backToRideDeck] },
        (c) => leap(c, c.rears(), { give: { power: 5000 } }),
      ),
    ],
  },
});
