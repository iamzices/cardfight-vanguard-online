/** Locked cards: rear-guards face down on their circles, which cannot do anything until they are unlocked. */
import { custom, lock } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import type { EventOf } from '#engine/state.ts';
import { isFront } from '#engine/types.ts';
import { define, say } from './phrases.ts';
import type { Which } from './slots.ts';
import { done, fate, idleFor, spoken } from './steps.ts';
import { more, on, wasOne } from './timings.ts';

const everyLocked = (c: Query): number[] => [...c.locked, ...c.oppLocked];
const wasRear = (c: Ctx, e: EventOf<'locked'>, whose: 'me' | 'opp'): boolean => e.side === c[whose];

define('step', [
  say('lock {them}', ({ them }) => done(them, fate('lose', 'harm', 'Lock'), (c, uids) => void c.lock(uids))),
  say('unlock {them}', ({ them }) =>
    done(them, fate('help', 'arrange', 'Unlock'), (c, uids) => void c.unlock(uids)),
  ),
  say('unlock that card locked by this ability', () =>
    done(spoken('opp'), fate('help', 'arrange'), (c, uids) => {
      c.unlock(uids);
    }),
  ),
  say('put {them} on an open (rc) as a locked card', ({ them }) => ({
    ...idleFor(them),
    *run(c, s): Flow {
      const [uid] = them.of(c, s);
      if (uid === undefined || !c.open().length) return;
      const circle = yield* c.chooseCircle('me', `Put ${c.name(uid)} on a circle`, c.open());
      if (circle) c.g.placeLocked(uid, circle);
    },
  })),
]);
define('them', [
  say('all of your locked cards', () => ({ whose: 'me' as const, of: (c) => c.locked })),
  say("all of your opponent's locked cards", () => ({ whose: 'opp' as const, of: (c) => c.oppLocked })),
]);
define('some', [
  say("{quantity} <of |>any player's locked cards", ({ quantity }) => ({
    quantity,
    whose: 'me' as const,
    of: everyLocked,
  })),
]);
define('cost', [
  say('lock this unit', () => [
    custom(
      'Lock this unit',
      (c) => c.unmoved && c.onField(c.self),
      (c) => void c.lock(c.self),
    ),
  ]),
  say('lock a rear-guard', () => [lock(1)]),
]);

define('test', [
  say('any player has a locked card', () => (c) => everyLocked(c).length > 0),
  say('your opponent has a locked card', () => (c) => c.oppLocked.length > 0),
  say(
    'your opponent has {n} or more locked cards',
    ({ n }) =>
      (c) =>
        c.oppLocked.length >= n,
  ),
  say(
    'their vanguard is grade {n} or greater',
    ({ n }) =>
      (c) =>
        c.oppVgGrade >= n,
  ),
  say(
    "your opponent's rear-guard was locked this turn",
    () => (c) => c.past('locked', (e) => e.side === c.opp).length > 0,
  ),
  say(
    'you did not lock a front row unit',
    () => (c, s) => !s.cardsOf(c, 'lock').some((uid) => isFront(c.card(uid).circle ?? 'BC')),
  ),
  say('you unlocked a card', () => (c, s) => s.cardsOf(c, 'unlock').length > 0),
]);
define('count', [
  say('of your locked cards', () => (c) => c.locked.length),
  say('<card|cards> unlocked by this <ability|effect>', () => (c, s) => s.cardsOf(c, 'unlock').length),
]);

const others: Which = () => ({ other: true });
define('happening', [say('unlocked{hows}', ({ hows }) => more(on('unlocked', true, 'anywhere'), hows))]);
define('event', [
  say('when <any|a> locked card is unlocked', () => on('unlocked', false, null)),
  say('when your other unit is unlocked', () =>
    on('unlocked', false, null, (e, c) => e.side === c.me && wasOne(c, e.uid, others)),
  ),
  say("when your opponent's rear-guard is locked{hows}", ({ hows }) =>
    more(
      on('locked', false, null, (e, c) => wasRear(c, e, 'opp')),
      hows,
    ),
  ),
]);
