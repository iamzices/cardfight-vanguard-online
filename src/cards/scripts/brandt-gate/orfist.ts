import { act, auto, cont, defineCards, note, when } from '#engine/abilities.ts';
import { counterBlast, energyBlast, moveSelf, restSelf, soulBlast } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import { REAR_CIRCLES } from '#engine/types.ts';
import {
  attacking,
  boosting,
  callTokensUpTo,
  mayRevealGrade3,
  moveFrom,
  onlyRiddenFrom,
  removeKin,
} from '../phrases.ts';
import { enteredThisTurn } from './common.ts';

const ORFIST: Filter = { has: 'Orfist' };
const ORFIST_3: Filter = { has: 'Orfist', minGrade: 3 };
const WORLD: Filter = { tag: 'world' };
const SHADOW_ARMY = 'TOKEN/shadow-army';

// ── Your World ───────────────────────────────────────────────────────────────────────────────────

const DARK_NIGHT = 1;
const ABYSSAL_DARK_NIGHT = 2;
/** Every World card says the same about the World; this is that text, so on the cards it is only noted. */
const world = (c: Query): number => {
  const cards = c.orderZone();
  return cards.every((u) => c.is(u, WORLD)) ? Math.min(cards.length, ABYSSAL_DARK_NIGHT) : 0;
};

/** Twilight Boundary changes its own name for a turn. */
const nameInZone = (c: Query, uid: number): string =>
  c.turn(`own renamed.${uid}`) ? 'Casting a Shadow in the Dusky Night' : c.name(uid);
/** World cards in drop whose names are not in the order zone yet. */
const newWorlds = (c: Query, from: number[]): number[] => {
  const known = c.orderZone().map((u) => nameInZone(c, u));
  return from.filter((u) => c.is(u, WORLD) && !known.includes(c.name(u)));
};

/** "[Put one or more World cards from your order zone into drop]". */
const worldsIntoDrop = moveFrom(
  'Put any number of World cards into drop',
  (c) => c.orderZone(WORLD),
  'drop',
  { any: true, min: 1 },
);

/** Your units among those just retired, as long as they still are in the drop zone. */
const fallen = (c: Query, retired: number[]): number[] => retired.filter((u) => c.drop().includes(u));

/** Orfist: turn the World to darkness and flood the field with Shadow Army tokens. */
export default defineCards({
  // Cardinal Noid, Routis
  'D-BT01/084': [
    auto(when.placed('VC'), (c) => c.search({ filter: WORLD, into: 'hand' })),
    cont('RC', (c) => {
      const fighting = attacking(c) || boosting(c);
      if (fighting && world(c) >= DARK_NIGHT) c.give(c.self, { power: 2000 });
    }),
  ],
  // Cardinal Mors, Orfist Masques
  'D-BT12/FFR07': [
    onlyRiddenFrom({ ...ORFIST, grade: 3 }),
    act(
      'VC',
      { idle: (c) => !c.drop(WORLD).length, cost: [removeKin('Orfist')], limit: 'turn' },
      function* (c) {
        c.toOrderZone(yield* c.choose(c.drop(WORLD), { intent: 'gain' }));
      },
    ),
    auto(
      when.attacks('VC'),
      { idle: (c) => !c.rears().length, cost: [counterBlast(1), worldsIntoDrop] },
      function* (c) {
        const open = c.open();
        const occupied = REAR_CIRCLES.filter((circle) => !open.includes(circle));
        const most = Math.min(c.paid.other.length, occupied.length);
        const army = yield* callTokensUpTo(c, SHADOW_ARMY, most, { to: occupied });
        if (army.length >= 2) c.give(c.self, { drive: 1 }, 'battle');
      },
    ),
  ],
  // Polarxis Dragon
  'D-SS08/008': [
    auto(
      when.placed('RC'),
      {
        if: (c) => c.vgIs(ORFIST),
        // The Soul-Blast itself may put one into the drop zone.
        idle: (c) => !newWorlds(c, [...c.drop(), ...c.soul()]).length,
        cost: [soulBlast(1)],
      },
      function* (c) {
        c.toOrderZone(yield* c.choose(newWorlds(c, c.drop()), { intent: 'gain' }));
      },
    ),
    auto(
      when.movedTo(
        'drop',
        (e, c) =>
          (e.from === 'hand' || (e.from === 'circle' && e.circle !== 'V')) &&
          c.myTurn &&
          c.phase === 'battle',
      ),
      { if: (c) => world(c) >= DARK_NIGHT, may: true },
      (c) => void c.draw(),
    ),
  ],
  // Cardinal Noid, Excessivm
  'DZ-BT10/027': [
    auto(
      // Once for all units retired at the same moment.
      when.event(
        'retired',
        'drop',
        (e, c) => c.myTurn && c.phase === 'battle' && e.circle !== null && e.uid === fallen(c, e.together)[0],
      ),
      {
        if: (c) => c.vgIs(ORFIST_3),
        idle: (c) => !fallen(c, c.on('retired').together).length,
        cost: [energyBlast(2), moveSelf('bind')],
      },
      function* (c) {
        c.toHand(yield* c.choose(fallen(c, c.on('retired').together), { intent: 'gain' }));
      },
    ),
  ],
  // Twilight Boundary
  'DZ-SS15/Re21': [
    auto(when.movedTo('order'), function* (c) {
      if (yield* mayRevealGrade3(c, ORFIST)) c.draw();
    }),
    note(),
    act(
      'order',
      {
        if: (c) => c.vgIs(ORFIST_3) && !enteredThisTurn(c, (e) => e.uid === c.self),
        cost: [soulBlast(1), restSelf()],
      },
      function* (c) {
        yield* c.callTokens(SHADOW_ARMY, 1);
        c.count(`own renamed.${c.self}`);
      },
    ),
  ],
});
