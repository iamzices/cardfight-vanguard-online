/** Explosive Growth: a unit is called onto another, which stays beneath it as its growth factor (17.15.6). */
import { cont } from '#engine/abilities.ts';
import type { RearCircle } from '#engine/types.ts';
import { define, say } from './phrases.ts';
import { Scene } from './slots.ts';
import { done, fate, idleFor, spoken } from './steps.ts';

const IN_STATE = 'Explosive Growth';

define('entry', [
  say('[explosive growth] - <a |>{card}', ({ card }) => [
    cont('hand/drop/soul/deck/bind', (c) => c.growsFrom(c.self, card(c, new Scene())), { text: 0 }),
    cont(
      'RC/GC',
      (c) => {
        if (c.growthFactorOf(c.self) !== undefined) c.state(c.self, IN_STATE);
      },
      { text: 0 },
    ),
  ]),
]);
define('how', [
  say(
    ' by [explosive growth]',
    () => (e, c) => e.type === 'placed' && e.previous !== undefined && e.previous === c.growthFactorOf(e.uid),
  ),
]);
define('step', [
  // The card is called to the circle of the unit, which is all it takes (17.15.6.6).
  say('[explosive growth] that unit as [stand]', () => ({
    ...idleFor(spoken()),
    fate: fate('call', 'harm', 'Call'),
    *run(c, s) {
      const circle = s.taken.map((uid) => c.card(uid).circle).find((at) => at !== null && at !== 'V');
      if (circle) s.it = yield* c.call(s.it, { to: [circle as RearCircle] });
    },
  })),
  say("leave this unit's growth factor on this (rc) as [rest] and return this unit <into|to> hand", () =>
    done({ whose: 'me', of: (c) => [c.self], itself: true }, fate('arrange', 'harm', 'Return'), (c) =>
      c.leaveGrowthFactor({ rest: true }),
    ),
  ),
]);
