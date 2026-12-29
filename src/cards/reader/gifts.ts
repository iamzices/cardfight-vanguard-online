/** What units get, and for how long. */
import type { Ctx } from '#engine/ctx.ts';
import type { Query } from '#engine/query.ts';
import type { Flag, Stats } from '#engine/state.ts';
import type { Until } from '#engine/types.ts';
import { define, say } from './phrases.ts';
import { type Count, forEvery, type Gift, type Group, type Scene, type Step } from './slots.ts';
import { fate, idleFor, staysNothing } from './steps.ts';

define('until', [
  say('until end of <turn|that turn>', (): Until => 'turn'),
  say('until end of <that battle|battle>', (): Until => 'battle'),
  say("until end of your opponent's next turn", (): Until => 'opponentTurn'),
  say('until end of <this fight|the fight|fight|the game|this game>', (): Until => 'fight'),
  say('during this fight', (): Until => 'fight'),
]);

// ── What units get ───────────────────────────────────────────────────────────────────────────────
define('stat', [
  say('[power]', () => 'power' as const),
  say('[shield]', () => 'shield' as const),
  say('[critical]', () => 'critical' as const),
  say('<drive|[drive]>', () => 'drive' as const),
]);

const stats = (stat: keyof Stats, n: number): Gift => ({ stats: () => ({ [stat]: n }), harm: n < 0 });

const FLAGS: [string, Flag, 'harm'?][] = [
  ['cannot be hit', 'cannotBeHit'],
  ["cannot be chosen by your opponent's card <effects|effect>", 'resist'],
  ["cannot be retired by your opponent's card <effects|effect>", 'cannotBeRetired'],
  ["cannot be put into soul by your vanguard's ability", 'refusesSoul'],
  ['cannot attack', 'cannotAttack', 'harm'],
  ['<lose|loses> all of their [cont] abilities, and cannot gain them', 'noCont', 'harm'],
  ['<perform|performs> drive checks', 'drives'],
  ['can attack from the back row center (rc)', 'attacksFromCenterBack'],
  ['cannot attack vanguards', 'cannotAttackVanguards', 'harm'],
  ['cannot be attacked', 'cannotBeAttacked'],
  ["cannot be attacked by your opponent's <rear-guard|rear-guards>", 'safeFromRears'],
  ["cannot be affected by your opponent's cards", 'immune'],
  ['cannot boost', 'cannotBoost', 'harm'],
  ['cannot intercept', 'cannotIntercept', 'harm'],
  ['cannot move from (rc) to (gc)', 'cannotMoveToGuard', 'harm'],
  ['cannot [stand] during the stand phase', 'doesNotStand', 'harm'],
  ['cannot move to <another|other> (rc)', 'cannotMove', 'harm'],
  ['can attack from the back row', 'attacksFromBack'],
  ['can intercept from the back row', 'interceptsFromBack'],
  ['<get |gets |><"boost"|[boost]|boost>', 'boost'],
  ['<get |gets |><"intercept"|[intercept]|intercept>', 'intercept'],
  ['<get |gets |><"triple drive"|[triple drive]|triple drive>', 'tripleDrive'],
  ['<"resist"|resist>', 'resist'],
];

define('gift', [
  say('<gets |get |>grade -{digits}', ({ digits }) => ({ stats: () => ({ grade: -digits }), harm: true })),

  say('<gets |get |>{stat} +{digits}', ({ stat, digits }) => stats(stat, digits)),
  say('<gets |get |>{stat} -{digits}', ({ stat, digits }) => stats(stat, -digits)),
  say('<gets |get |>{stat} +{digits} for <each|every> {count}', ({ stat, digits, count }) => ({
    ...stats(stat, digits),
    times: count,
  })),
  say(
    '<gets |get |>grade +{digits}/{stat} +{digits2} for <each|every> {count}',
    ({ digits, stat, digits2, count }) => ({
      stats: () => ({ grade: digits, [stat]: digits2 }),
      times: count,
    }),
  ),
  say('<gets |get |>{stat} +{digits} for every {n} {count}', ({ stat, digits, n, count }) => ({
    ...stats(stat, digits),
    times: forEvery(n, count),
  })),
  say('<gets |get |>{stat} -{digits} instead of -{digits2}', ({ stat, digits, digits2 }) => ({
    stats: () => ({ [stat]: digits2 - digits }),
    instead: { stat, from: -digits2, to: -digits },
    adds: true,
    harm: true,
  })),
  say('<gets |get |>{stat} +{digits} instead of +{digits2}', ({ stat, digits, digits2 }) => ({
    stats: () => ({ [stat]: digits - digits2 }),
    instead: { stat, from: digits2, to: digits },
    adds: true,
  })),
  say("cannot be chosen or retired by your opponent's card<'s ability| effects| effect>", () => ({
    flags: ['resist', 'cannotBeRetired'],
  })),
  ...FLAGS.map(([words, flag, harm]) => say(words, () => ({ flags: [flag], harm: !!harm }))),
  say(
    '<gets |get |>{stat} +{digits}/{stat2} +{digits2} instead of {stat3} +{digits3}/{stat4} +{digits4}',
    (g) => ({
      stats: () => ({ [g.stat]: g.digits - g.digits3, [g.stat2]: g.digits2 - g.digits4 }),
      adds: true,
    }),
  ),
  say('<gets |get |>grade +{digits}', ({ digits }) => ({ stats: () => ({ grade: digits }) })),
  say('<gets |get |>{quoted}', ({ quoted }) => ({ ability: quoted })),
]);

define('gifts', [
  say('{gift}', ({ gift }) => [gift]),
  say('{gift}<, and |, | and |/>{gifts}', ({ gift, gifts }) => [gift, ...gifts]),
]);

define('quoted', [say('"{ability}"', ({ ability }, text) => text.grant(ability))]);

/** The number that a later sentence puts in the place of this one: "it gets +10000 instead of +5000". */
function amended(given: Stats, c: Query, s: Scene, after: readonly Step[]): Stats {
  const out = { ...given };
  const look = (steps: readonly Step[]): void => {
    for (const step of steps) {
      const { instead } = step;
      if (instead && out[instead.stat] === instead.from) {
        out[instead.stat] = instead.to;
        s.amended.add(step);
      }
      // Whether a price is paid later on is not known yet.
      if (step.steps && !step.cost && (!step.if || step.if(c, s))) look(step.steps);
    }
  };
  look(after);
  return out;
}

/** The numbers of a gift right now. */
export function statsOf(gift: Gift, c: Query, s: Scene, after: readonly Step[] = []): Stats {
  const one = amended(gift.stats?.(c, s) ?? {}, c, s, after);
  const n = gift.times?.(c, s) ?? 1;
  return Object.fromEntries(Object.entries(one).map(([stat, by]) => [stat, by * n]));
}

export function hand(
  c: Ctx,
  s: Scene,
  after: readonly Step[],
  uids: number[],
  gifts: Gift[],
  until: Until,
): void {
  const sum: Stats = {};
  for (const gift of gifts)
    if (gift.stats && !gift.instead)
      for (const [stat, n] of Object.entries(statsOf(gift, c, s, after)) as [keyof Stats, number][])
        sum[stat] = (sum[stat] ?? 0) + n;
  s.given = sum;
  if (Object.values(sum).some((n) => n !== 0)) c.give(uids, sum, until);
  const flags = gifts.flatMap((gift) => gift.flags ?? []);
  if (flags.length) c.flag(uids, flags, until);
  for (const { ability } of gifts) if (ability) c.grant(uids, ability, until);
}

/** The same gift so many times over. */
export const over =
  (times: Count | undefined) =>
  (gift: Gift): Gift =>
    times ? { ...gift, times } : gift;

/** Whether it is given not even once. */
const isNever = ({ times, flags, ability }: Gift, c: Ctx, s: Scene): boolean =>
  !!times && !flags && !ability && staysNothing(times, c, s);

/** "{them} {gifts} until …". */
export function giving(them: Group, gifts: Gift[], until: Until): Step {
  const bad = gifts.some((gift) => gift.harm);
  const instead = gifts.length === 1 ? gifts[0]!.instead : undefined;
  if (instead) return replacing(instead.stat, instead.from, instead.to);
  return {
    fate: bad ? fate('lose', 'harm') : fate('help', 'help'),
    ...(gifts.some((gift) => gift.adds) && { adds: true }),
    idle: (c, s, after) => idleFor(them).idle(c, s, after) || gifts.every((gift) => isNever(gift, c, s)),
    run(c, s, after) {
      const uids = them.of(c, s);
      hand(c, s, after, uids, gifts, until);
      s.it = uids;
      s.gifted = uids;
      s.until = until;
    },
  };
}

/** "It also gets …" speaks of whatever got something before, not of a card that was chosen in between. */
export const givingAlso = (them: Group, gifts: Gift[], until: Until): Step =>
  giving(them.spokenOf ? { ...them, of: (c, s) => s.gifted ?? them.of(c, s) } : them, gifts, until);

/** "+10000 instead of +5000". If its condition came true only now, the difference is made up for. */
export function replacing(stat: keyof Stats, from: number, to: number): Step {
  const step: Step = {
    instead: { stat, from, to },
    adds: true,
    run(c, s) {
      if (!s.amended.has(step)) c.give(s.gifted ?? s.it, { [stat]: to - from }, s.until);
      s.amended.add(step);
    },
  };
  return step;
}
