/** Hollow and Dominate: units that are only there for a turn, and the opponent's units that attack for you. */
import { auto, when } from '#engine/abilities.ts';
import type { Query } from '#engine/query.ts';
import type { OrderedAttack } from '#engine/state.ts';
import { define, say } from './phrases.ts';
import { Scene } from './slots.ts';
import { atTheEnd, done, fate, spoken } from './steps.ts';
import { more, on } from './timings.ts';

// ── Hollow ───────────────────────────────────────────────────────────────────────────────────────

const HOLLOWED = 'hollowed';
define('entry', [
  say('[auto]:hollow<.|>', (_, text) => {
    const leaves = atTheEnd(
      'turnEnd',
      [done({ whose: 'me', of: (_c, s) => s.it }, fate('lose', 'lose'), (c, uids) => void c.retire(uids))],
      text,
    );
    return [
      auto(when.placed('RC'), { may: true }, (c) => {
        c.enterState(HOLLOWED, 'turn', c.self);
        c.raise(HOLLOWED);
        leaves.run(c, new Scene([c.self]), []);
      }),
    ];
  }),
]);
define('event', [
  say('when this unit becomes hollowed{hows}', ({ hows }) =>
    more(
      on('custom', true, 'RC', (e) => e.name === HOLLOWED),
      hows,
    ),
  ),
  say('when this hollowed unit is retired<| from (rc)>{hows}', ({ hows }) =>
    more(
      on('retired', true, 'anywhere', (e, c) => e.circle !== null && c.inState(HOLLOWED, c.self)),
      hows,
    ),
  ),
]);
define('test', [say('this unit is hollowed', () => (c) => c.inState(HOLLOWED, c.self))]);
define('adjective', [say('hollowed', () => (c) => ({ where: (uid) => c.inState(HOLLOWED, uid) }))]);

// ── Dominate ─────────────────────────────────────────────────────────────────────────────────────

const ATTACKED: [string, OrderedAttack['on']][] = [
  ["your opponent's vanguard", 'vanguard'],
  ["your opponent's rear-guard", 'rears'],
  ["your opponent's other unit", 'others'],
];
/** The stand is part of it, so that an attack never comes from a unit at rest. */
define('step', [
  say('[stand] and dominate {them}', () => done(spoken('opp'), fate('lose', 'harm'), () => {})),
  say('retire that dominated unit at the end of that battle', (_, text) =>
    atTheEnd(
      'battleEnd',
      [done(spoken('opp'), fate('lose', 'harm'), (c, uids) => void c.retire(uids))],
      text,
    ),
  ),
  ...ATTACKED.map(([words, at]) =>
    say(`<it |that unit |they |>attacks ${words}` as '', () =>
      done(spoken('opp'), fate('lose', 'harm'), (c, uids) => c.dominate(uids, at)),
    ),
  ),
]);

define('event', [
  say('when a unit dominated by you attacks', () =>
    on('attacked', false, null, (e, c) => e.dominated === true && e.side === c.me),
  ),
  say('when the attack by a unit dominated by you hits', () =>
    on('hit', false, null, (e, c) => e.dominated === true && e.side === c.me),
  ),
]);
const attacks = (c: Query): number =>
  c.past('attacked', (e) => e.dominated === true && e.side === c.me).length;
define('test', [say('a unit dominated by you attacked this turn', () => (c) => attacks(c) > 0)]);
define('count', [
  say('time a unit dominated by you attacked this turn', () => attacks),
  say(
    'time an attack by a unit dominated by you hit this turn',
    () => (c) => c.past('hit', (e) => e.dominated === true && e.side === c.me).length,
  ),
]);
