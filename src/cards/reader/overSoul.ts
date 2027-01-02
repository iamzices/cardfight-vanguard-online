/** [OverSoul]: abilities of a shaman that put a spirit into the soul for their cost (17.8). */
import type { Ability } from '#engine/abilities.ts';
import type { Query } from '#engine/query.ts';
import { unitsOf } from './cards.ts';
import { define, say } from './phrases.ts';

const OVERSOUL = 'OverSoul';
/** The unit that uses such an ability stays in a state of that name for the turn, which other abilities ask for. */
const overSoul = (ability: Ability): Ability | undefined =>
  ability.kind === 'act'
    ? {
        ...ability,
        *run(c) {
          c.enterState(OVERSOUL, 'turn', c.self);
          const flow = ability.run(c);
          if (flow) yield* flow;
        },
      }
    : undefined;
define('entry', [
  say('[oversoul] - {ability}', ({ ability }) => {
    const own = overSoul(ability);
    return own && [own];
  }),
]);

const overSouled = (c: Query, uids: number[]): boolean => uids.some((uid) => c.inState(OVERSOUL, uid));
define('test', [
  say('this unit [oversoul] this turn', () => (c) => overSouled(c, [c.self])),
  say(
    'your {unit} [oversoul] this turn',
    ({ unit }) =>
      (c, s) =>
        overSouled(c, unitsOf(unit.rank, unit.which, 'me')(c, s)),
  ),
  // The unit spoken of is the vanguard: no other unit can do it.
  say('<that vanguard|that unit> [oversoul] this turn', () => (c) => overSouled(c, [c.vg])),
  say('<that vanguard|that unit> did not [oversoul] this turn', () => (c) => !overSouled(c, [c.vg])),
]);
define('how', [
  say(
    ' for the cost of [oversoul]',
    () => (e, c) => e.type === 'moved' && !!e.by?.cost && c.isSkill(e.by, OVERSOUL),
  ),
]);
