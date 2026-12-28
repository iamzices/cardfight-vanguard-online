import { type Ability, act, auto, cont, defineCards, later, play, when } from '#engine/abilities.ts';
import { counterBlast, discard, energyBlast, move, moveSelf, soulBlast } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { Counter } from '#engine/state.ts';
import {
  anyOf,
  chargeOnce,
  perform,
  rearsDrove,
  retireOne,
  rodeOn,
  searchDeckOr,
  takeFromDrop,
} from '../phrases.ts';

const MICHU: Filter = { has: 'Michu' };
const MICHU_3: Filter = { has: 'Michu', minGrade: 3 };
const DREAM: Filter = { name: 'First to Head Towards a Dream! Michu' };
const NOQNO: Filter = { has: 'Noqno' };
const CANNONBALL: Filter = { tag: 'cannonball' };

/** "If you have an "All Set Up!" in your Order Zone". */
const allSet = (c: Query): boolean => c.orderZone({ name: 'All Set Up!' }).length > 0;

/** "[Glitter]-Michu": the ability exists only while your vanguard is a [Glitter] with "Michu" in its card name. */
const glitter = (c: Query): boolean => c.vgIs({ tag: 'glitter', ...MICHU });

/** How often Flower Cannonball has changed the Cannonball ability of a vanguard this turn. */
const flowers = (uid: number): Counter => `own flowers.${uid}`;
/** "Cannonball-[AUTO](VC): When this unit attacks a vanguard, …", and what Flower Cannonball changes it to. */
const cannonball = (text: number, power: number): Ability[] => {
  const options = { text, cost: [soulBlast(2)] };
  return [
    auto(
      when.attacksVanguard('VC', (_, c) => !c.turn(flowers(c.self))),
      options,
      function* (c) {
        yield* retireOne(c);
        c.give(c.self, { power }, 'battle');
      },
    ),
    auto(
      when.attacks('VC', (_, c) => c.turn(flowers(c.self)) > 0),
      options,
      function* (c) {
        c.give(yield* c.choose(c.units(), { n: 3, intent: 'help' }), { power: 10_000 }, 'turn');
      },
    ),
  ];
};

/** "If your Cannonball card was put from order zone into drop this turn". */
const fired = (c: Query): boolean =>
  c.past(
    'moved',
    (e, then) => e.side === c.me && e.from === 'order' && e.to === 'drop' && then.is(CANNONBALL),
  ).length > 0;

/** Michu: load Cannonball orders with "All Set Up!", then fire them while Noqno steps in for a second attack. */
export default defineCards({
  // First to Head Towards a Dream! Michu
  'D-LBT03/007': { partly: true, abilities: cannonball(2, 5000) },
  // Shy Vocal, Noqno
  'D-LBT03/015': {
    abilities: [
      auto(
        when.event('moved', 'drop', (e, c) => e.to === 'order' && e.side === c.me),
        { if: (c) => c.unmoved && !c.units(NOQNO).length, cost: [soulBlast(1)] },
        (c) => c.call(c.self, { to: ['BC'] }),
      ),
      auto(
        when.vanguardAttackEnds('RC', (_, c) => glitter(c) && c.is(c.self, { at: 'BC' })),
        { if: (c) => c.unmoved && c.oppVgGrade >= 3, cost: [counterBlast(1), discard(1)] },
        (c) => {
          const michu = c.vg;
          c.stand(c.self);
          c.swap(c.self, michu);
          c.later('turnEnd', 'swapBack', [michu, c.self]);
        },
      ),
    ],
    grants: {
      swapBack: later((c) => {
        const [michu, noqno] = c.targets;
        if (michu !== undefined && noqno !== undefined) c.swap(michu, noqno);
      }),
    },
  },
  // Flower Cannonball
  'D-LBT03/050': [
    play({ cost: [counterBlast(1)] }, () => {}),
    auto(when.movedTo('order'), (c) => void c.draw()),
    act('order', { if: (c) => c.vgIs(MICHU_3), cost: [moveSelf('drop')] }, (c) => c.count(flowers(c.vg))),
  ],
  // Brighter than the Sun, Viine
  'D-LBT03/055': [
    auto(when.attacksVanguard('RC'), { if: allSet }, function* (c) {
      c.give(c.self, { power: 5000 }, 'battle');
      if (yield* c.mayPay([move(1, 'drop', 'bottom', { order: 'set' })]))
        c.give(c.self, { power: 5000 }, 'battle');
    }),
  ],
  // Sparkling Summer! Michu
  'D-LBT03/062': [
    auto(rodeOn({ ...MICHU, grade: 1 }), (c) =>
      c.dig({ look: 5, filter: anyOf(c, NOQNO, CANNONBALL), into: 'hand', others: 'shuffle' }),
    ),
  ],
  // I'monStage! Ronovea
  'D-LBT03/073': [
    cont('RC/GC', (c) => {
      if (allSet(c)) c.give(c.self, { power: 5000, shield: 5000 });
    }),
  ],
  // Revere One, Milagros
  'D-LBT04/021': [
    auto(when.placed('RC'), { if: (c) => c.vgIs(MICHU), cost: [move(1, 'hand', 'soul')] }, function* (c) {
      yield* takeFromDrop(c, CANNONBALL);
      if (c.damage({ up: false }).length >= 3) chargeOnce(c);
    }),
    cont('RC', (c) => {
      if (fired(c)) c.give(c.self, { power: 10_000 });
    }),
  ],
  // Light My Fire! Enthouz
  'D-PR/1277': [
    cont('deck', (c) => {
      if (c.vgIs(MICHU)) c.alsoNamed(c.self, "Michu and Noqno's Supporter");
    }),
    auto(when.placed('RC'), { if: (c) => c.vgIs(MICHU), cost: [energyBlast(3)] }, function* (c) {
      yield* perform(c, {
        'Search your deck or drop for a Cannonball card': () => searchDeckOr(c, ['drop'], CANNONBALL, 'hand'),
        'Take a card with "Michu" in its name from your soul':
          c.soul(MICHU).length > 0 &&
          function* () {
            c.toHand(yield* c.choose(c.soul(MICHU), { intent: 'gain' }));
          },
      });
      if (c.vgGrade >= 3) c.give(c.self, { power: 5000 }, 'turn');
    }),
    // "If you have a … Michu" covers its own sentence only (11.2.2).
    auto(when.placed('RC'), { text: 2, if: (c) => !c.vgIs(MICHU) && c.vgGrade >= 3 }, (c) =>
      c.give(c.self, { power: 5000 }, 'turn'),
    ),
    cont('GC', (c) => {
      if (allSet(c)) c.give(c.self, { shield: 5000 });
    }),
  ],
  // Light that Shines on Solitude
  'D-PR/166': [
    play({ if: (c) => c.vgIs(MICHU) }, (c) =>
      perform(c, {
        'Discard a unit with "Noqno" in its name from your deck': () =>
          c.search({ filter: { ...NOQNO, unit: true }, into: 'drop' }),
        'Counter-Charge 1': c.rears({ ...NOQNO, at: 'BC' }).length > 0 && (() => c.counterCharge(1)),
      }),
    ),
  ],
  // Glistening Mood, Michu
  'DZ-LBT01/004': {
    abilities: [
      auto(rodeOn(DREAM), function* (c) {
        yield* searchDeckOr(c, ['drop'], anyOf(c, NOQNO, CANNONBALL), 'hand');
        c.personaRide();
      }),
      act('VC', { cost: [move(1, 'soul', 'bind', DREAM)], limit: 'turn' }, function* (c) {
        yield* retireOne(c);
        c.discount(c.self, { soul: 2, kind: 'auto' }, 'turn');
        c.later('turnEnd', 'rideBack', c.paid.bind);
      }),
      ...cannonball(3, 10_000),
    ],
    grants: {
      rideBack: later((c) => {
        if (c.vg === c.self) c.ride(c.targets[0]!, { rest: true });
      }),
    },
  },
  // Starsong Prayer, Noqno
  'DZ-LBT01/012': {
    abilities: [
      cont('RC', (c) => {
        if (fired(c)) c.give(c.self, { power: 10_000 });
      }),
      act(
        'RC',
        {
          if: (c) => glitter(c) && c.vgGrade >= 3,
          cost: [counterBlast(1), soulBlast(1)],
          limit: 'turn',
        },
        (c) => c.grant(c.self, 'solo', 'turn'),
      ),
    ],
    grants: {
      solo: auto(
        when.attacks('RC'),
        {
          if: (c) => !rearsDrove(c),
        },
        (c) => c.flag(c.self, 'drives', 'battle'),
      ),
    },
  },
  // Beware The Sneeze of Fireworks
  'DZ-SS08/Re37': [
    play({ cost: [counterBlast(1)] }, () => {}),
    auto(when.movedTo('order'), (c) => void c.draw()),
    act('order', { if: (c) => c.vgIs(MICHU_3), cost: [moveSelf('drop')] }, function* (c) {
      c.give(yield* c.choose(c.units(), { intent: 'help' }), { power: 10_000 }, 'turn');
      const dazed = yield* c.choose(c.oppRears(), {
        intent: 'harm',
        prompt: 'Choose a rear-guard that cannot intercept or stand up next turn',
      });
      c.flag(dazed, ['cannotIntercept', 'doesNotStand'], 'opponentTurn');
    }),
  ],
});
