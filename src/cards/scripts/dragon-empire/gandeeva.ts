import { type Ability, act, auto, cont, defineCards, note, when } from '#engine/abilities.ts';
import type { Cont } from '#engine/board.ts';
import { counterBlast, move, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Flow } from '#engine/questions.ts';
import { onlyRiddenFrom, removeKin, retireOne } from '../phrases.ts';

const GANDEEVA: Filter = { has: 'Gandeeva' };
const BRAVALDIN: Filter = { name: 'Scarlet Flame War General, Bravaldin' };

/** "Choose a card from your drop, and bind it face down", or "you may bind it". */
function* bindFromDrop(c: Ctx, upTo = false): Flow {
  const picked = yield* c.choose(c.drop(), {
    upTo,
    intent: 'arrange',
    verb: 'Bind',
    prompt: 'Bind a card from your drop face down',
  });
  c.toBind(picked, { faceDown: true });
}
/** "If you did not retire a card, draw a card, choose a card from your drop, and bind it face down." */
function* drawAndBind(c: Ctx): Flow {
  c.draw(1);
  yield* bindFromDrop(c);
}

/** Gandeeva's first two abilities, shared by both forms. */
const embers = (): Ability =>
  auto(
    when.event('retired', 'VC', (e, c) => c.myTurn && e.side === c.opp && e.circle !== null),
    (c) => bindFromDrop(c, true),
  );
const strengthenFront = (c: Cont): void => {
  if (c.myTurn) c.give(c.allUnits({ row: 'front' }), { power: 2000 * c.bind({ up: false }).length });
};

/** The [ACT] of Scarlet Flame Marshal Dragon, Gandeeva, which Masques can perform as well. */
function* arrowRain(c: Ctx): Flow {
  const chosen = yield* c.choose(c.oppRears(), { n: 5, distinct: 'grade', intent: 'harm' });
  const revealed = c.reveal(c.top(5));
  // While revealed by this ability, Bravaldin is regarded as grade 1 and 2 as well.
  const grades = new Set(revealed.flatMap((u) => [c.grade(u), ...(c.is(u, BRAVALDIN) ? [1, 2] : [])]));
  const retired = c.retire(chosen.filter((u) => grades.has(c.grade(u))));
  c.shuffle();
  if (retired.length <= 1) yield* drawAndBind(c);
}

/** Gandeeva: burn the opponent's rear-guards; every one of them makes your front row stronger. */
export default defineCards({
  // Scarlet Flame Marshal Dragon, Gandeeva
  'D-BT10/001': [
    embers(),
    cont('VC', (c) => {
      strengthenFront(c);
      if (c.bind({ up: false }).length >= 5) c.give(c.self, { critical: 1 });
    }),
    act('VC', { cost: [counterBlast(1)], limit: 'turn' }, arrowRain),
  ],
  // Scarlet Flame Bow General, Stirgna
  'D-BT10/059': [
    auto(
      when.placed('RC'),
      {
        if: (c) => c.vgIs(GANDEEVA),
        cost: [soulBlast(1), move(1, 'rears', 'bind', { other: true }, { faceDown: true })],
      },
      function* (c) {
        if (!(yield* retireOne(c)).length) yield* drawAndBind(c);
      },
    ),
  ],
  // Scarlet Flame War General, Bravaldin
  'D-BT12/FFR01': [
    // Its extra grades are part of `arrowRain`, the only ability they matter to.
    note(),
    auto(
      when.attacksVanguard('RC'),
      { if: (c) => c.vgIs(GANDEEVA), cost: [move(1, 'hand', 'bind', undefined, { faceDown: true })] },
      function* (c) {
        if ((yield* retireOne(c)).length) return;
        c.draw(1);
        c.give(c.self, { power: 5000 }, 'battle');
      },
    ),
  ],
  // Scarlet Flame Ash Dragon, Gandeeva Masques
  'DZ-BT06/002': [
    onlyRiddenFrom({ ...GANDEEVA, grade: 3 }),
    embers(),
    cont('VC', strengthenFront),
    act('VC', { cost: [removeKin('Gandeeva')], limit: 'turn' }, function* (c) {
      // The only other Gandeeva has a single [ACT].
      yield* arrowRain(c);
      c.give(c.self, { critical: 1 }, 'turn');
    }),
    act('VC', { cost: [soulBlast(1)], limit: 'turn' }, function* (c) {
      if (!(yield* retireOne(c)).length) c.draw(1);
    }),
  ],
});
