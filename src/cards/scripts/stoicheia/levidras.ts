import { act, auto, cont, defineCards, play, type Run, type When, when } from '#engine/abilities.ts';
import { counterBlast, custom, either, energyBlast, move, retireSelf, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Flow } from '#engine/questions.ts';
import { REAR_CIRCLES, type RearCircle } from '#engine/types.ts';
import { type Eye, eyes, eyesBeside, markerName, onEye } from '../infinityEyes.ts';
import {
  boosting,
  boostsVanguard,
  hasGrade3,
  mayRevealGrade3,
  otherName,
  revealGrade3,
  succeeds,
  vanguardAttacked,
} from '../phrases.ts';
import { strikeFromBack } from './common.ts';

const LEVIDRAS: Filter = { has: 'Levidras' };
const LEVIDRAS_3: Filter = { has: 'Levidras', minGrade: 3 };
const DESTINED_ONE = 'Destined One of Infinity, Levidras';

// ── Infinity Eyes markers ────────────────────────────────────────────────────────────────────────

/** "Choose N of any player's (RC), and put an Infinity Eyes marker on each of them", so many on each side. */
function* putEyes(c: Ctx, counts: Record<Eye['whose'], number>): Flow {
  for (const whose of ['me', 'opp'] as const) {
    const circles = whose === 'me' ? 'your circles' : "your opponent's circles";
    const chosen: RearCircle[] = [];
    for (let i = 0; i < counts[whose]; i++) {
      const free = REAR_CIRCLES.filter((circle) => !chosen.includes(circle));
      const circle = yield* c.chooseCircle(whose, `Put an Infinity Eyes marker on one of ${circles}`, free);
      if (circle) chosen.push(circle);
    }
    for (const circle of chosen) c.addMarker(whose, circle, markerName(c));
  }
}

/** "Remove an Infinity Eyes marker", from either side. */
const removeEye = custom(
  'Remove an Infinity Eyes marker',
  (c) => eyes(c).length > 0,
  function* (c) {
    const mine = eyes(c);
    const sides = (['me', 'opp'] as const).filter((whose) => mine.some((eye) => eye.whose === whose));
    const [pick] =
      sides.length > 1
        ? yield* c.option('Remove a marker from whose circles?', ['Yours', "Your opponent's"])
        : [0];
    const whose = sides[pick!]!;
    const circles = [...new Set(mine.filter((eye) => eye.whose === whose).map((eye) => eye.circle))];
    const circle = yield* c.chooseCircle(whose, 'Remove the marker from which circle?', circles);
    if (circle) c.removeMarker(whose, circle, markerName(c));
  },
);

/** "When any player's unit on a (RC) with your Infinity Eyes marker attacks or boosts". */
const unitOnEyeActs: When = {
  on: ['attacked', 'boosted'],
  self: false,
  where: 'VC',
  test: (e, c) => c.card(e.uid).circle !== 'V' && onEye(c, e.uid),
};
/**
 * "You may have that unit get [Power] +10000 or -10000 until end of that battle. If your opponent's unit got
 * [Power] -10000, remove one of your Infinity Eyes markers from that (RC), and you draw a card."
 */
const watchOver: Run = function* (c) {
  const unit = c.event!.uid;
  const { circle, side } = c.card(unit);
  if (!circle || circle === 'V') return;
  const mine = side === c.me;
  const better = mine ? 10_000 : -10_000;
  const sign = (n: number): string => `[Power] ${n > 0 ? '+' : '-'}${Math.abs(n)}`;
  const doing = c.event!.type === 'boosted' ? 'boosts' : 'attacks';
  const [pick] = yield* c.option(`${c.name(unit)} ${doing} on an Infinity Eyes marker`, [
    sign(better),
    sign(-better),
    'Do nothing',
  ]);
  if (pick === 2) return;
  const power = pick === 0 ? better : -better;
  c.give(unit, { power }, 'battle');
  if (mine || power > 0) return;
  c.removeMarker('opp', circle, markerName(c));
  c.draw();
};

/** Levidras: markers on both sides of the field decide who is strong and who is weak. */
export default defineCards({
  // Leafy Wind Hunter, Marlam
  'D-PR/1088': [
    auto(when.placedOutsideBattle(), { if: hasGrade3(LEVIDRAS) }, function* (c) {
      if (!(yield* mayRevealGrade3(c, LEVIDRAS))) return;
      yield* c.dig({ look: 5, into: 'drop', others: 'shuffle' });
      const price = c.vgIs(LEVIDRAS_3)
        ? either([counterBlast(1)], [soulBlast(1, { name: DESTINED_ONE })])
        : counterBlast(1);
      if (yield* c.mayPay([price])) yield* c.callFrom(c.drop({ maxGrade: c.vgGrade, where: otherName(c) }));
    }),
    cont('RC', (c) => {
      c.flag(c.self, 'interceptsFromBack');
      if (eyesBeside(c, c.self).length) c.give(c.self, { power: 5000 });
    }),
  ],
  // Destined One of Infinity, Levidras
  'DZ-BT04/013': [
    act('VC', { cost: [counterBlast(1)], limit: 'turn' }, (c) => putEyes(c, { me: 1, opp: 1 })),
    auto(unitOnEyeActs, watchOver),
    act('VC', { if: (c) => c.oppVgGrade >= 3, cost: [soulBlast(1)], limit: 'divine' }, function* (c) {
      yield* putEyes(c, { me: 1, opp: 1 });
      c.give(c.self, { power: 10_000, critical: 1 }, 'turn');
    }),
  ],
  // Full Knowledge Foxil
  'DZ-BT04/038': [
    cont('RC', (c) => {
      if (boosting(c) && c.vgIs(LEVIDRAS_3)) c.give(c.self, { power: 5000 });
    }),
    auto(
      boostsVanguard(),
      { if: (c) => c.vgIs(LEVIDRAS_3) && eyes(c).some((eye) => eye.whose === 'opp') },
      function* (c) {
        c.give(c.self, { power: 2000 }, 'battle');
        if (yield* c.mayPay([counterBlast(1)]))
          strikeFromBack(c, yield* c.choose(c.rears({ row: 'back' }), { intent: 'help' }), 10_000);
      },
    ),
  ],
  // Searching for Infinity Knowledge
  'DZ-BT04/062': [
    play({ if: (c) => c.vgIs(LEVIDRAS), cost: [energyBlast(2)] }, function* (c) {
      for (const unit of yield* c.callFrom(c.drop({ maxGrade: c.vgGrade })))
        c.give(unit, { power: 5000 * eyesBeside(c, unit).length }, 'turn');
    }),
  ],
  // Destined King of Infinity, Levidras Empireo
  'DZ-BT05/014': [
    succeeds(DESTINED_ONE, { def: 'DZ-BT04/013', key: '3' }),
    act('VC', { cost: [either([counterBlast(1)], [move(1, 'hand', 'soul')])], limit: 'turn' }, function* (c) {
      const total = c.paid.toSoul.some((u) => c.is(u, LEVIDRAS_3)) ? 3 : 2;
      const splits = Array.from({ length: total + 1 }, (_, opp) => ({ me: total - opp, opp }));
      const [pick] = yield* c.option(
        `Where do the ${total} markers go?`,
        splits.map(({ me, opp }) => `${me} on your side, ${opp} on your opponent's side`),
      );
      yield* putEyes(c, splits[pick!]!);
    }),
    auto(unitOnEyeActs, watchOver),
  ],
  // Murky Barbellater
  'DZ-BT05/061': [
    auto(
      when.attackEnds('RC'),
      { if: (c) => c.vgIs(LEVIDRAS_3), cost: [either([counterBlast(1)], [removeEye])], limit: 'turn' },
      function* (c) {
        c.draw();
        c.give(yield* c.choose(c.rears(), { intent: 'help' }), { power: 5000 }, 'turn');
      },
    ),
  ],
  // Counsel Woltis
  'DZ-BT11/059': [
    auto(when.placed('RC'), { if: hasGrade3(LEVIDRAS), cost: [counterBlast(1)] }, (c) => {
      revealGrade3(c, LEVIDRAS);
      c.draw();
      c.mill(1);
    }),
    auto(
      when.attacksGrade('RC', 3, (_, c) => onEye(c, c.self)),
      function* (c) {
        c.give(c.self, { power: 5000 }, 'turn');
        if (!(yield* c.mayPay([soulBlast(2)]))) return;
        const chosen = yield* c.choose(c.oppRears(), { intent: 'harm' });
        c.flag(chosen, ['cannotIntercept', 'doesNotStand'], 'opponentTurn');
      },
    ),
  ],
  // Growing Dracokid
  'DZ-BT11/107': [
    auto(
      vanguardAttacked('RC'),
      { if: (c) => c.vgIs(LEVIDRAS_3) && eyesBeside(c, c.self).length > 0, cost: [retireSelf()] },
      (c) => c.give(c.vg, { power: 10_000 }, 'battle'),
    ),
  ],
});
