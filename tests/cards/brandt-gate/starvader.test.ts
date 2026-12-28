import { expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const CHAOS_BREAKER = 'DZ-BT15/010';
const INFINITE_ZERO = 'DZ-BT15/009';

test('Infinite Zero Dragon locks up to two units for a Soul-Blast 2, so one is enough', () => {
  const t = scenario({
    me: { V: CHAOS_BREAKER, hand: [INFINITE_ZERO], soul: 2, damage: 4 },
    opp: { V: G3, FL: G2, FR: G2, BL: G1 },
  });
  t.call(INFINITE_ZERO, 'FL').yes();
  expect(t.expect('cards')).toMatchObject({ min: 0, max: 2 });
  t.pick('BL');
  const { game } = t.match;
  expect([t.me.count('soul'), game.lockedOf(1).map((uid) => game.card(uid).def)]).toEqual([0, [G1]]);
});

test('Chaos Breaker Dragon gives the front row more power after a lock with four damage or a persona ride', () => {
  const after = (me: object): number[] => {
    const t = scenario({ me: { V: CHAOS_BREAKER, FL: INFINITE_ZERO, ...me }, opp: { V: G3, FL: G2 } });
    t.act('V').until('main');
    return [t.me.power('V'), t.me.critical('V'), t.me.power('FL')];
  };
  expect(after({ damage: 3 })).toEqual([13_000, 1, 13_000]);
  expect(after({ damage: 4 })).toEqual([23_000, 2, 18_000]);
});
