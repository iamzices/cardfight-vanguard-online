/**
 * The easy opponent: somebody who knows the rules and is still learning to play well. Some turns go the
 * way an experienced player would play them, others just the obvious way, and on top of that come the slips
 * everybody makes at first: overlooking an ability, attacking in an awkward order, forgetting a boost or
 * that a drive check may break the guard, and leaning on the vanguard.
 */
import { type Answer, type Decision, type DecisionOf, type Match, other } from '#engine';
import type { Game } from '#engine/game.ts';
import { nextFloat, nextInt, type RngState, seedRng } from '#engine/rng.ts';
import { rank } from './habits/choices.ts';
import { type GuardOption, guardOptions } from './habits/guard.ts';
import type { Mind } from './mind.ts';
import { readingOf } from './reading.ts';
import { simpleAnswer } from './simple.ts';
import { isPersonaCopy } from './worth.ts';

/** How often each of these happens. */
const SLIPS = {
  obviousTurn: 0.7,
  overlook: 0.4,
  attackOrder: 0.5,
  forgetBoost: 0.25,
  forgetTriggers: 0.7,
  /** Spread of the error in judging a guard, as a chance of winning. */
  misjudge: 0.1,
  strengthenVanguard: 0.7,
  /** Takes any card that looks fine instead of comparing them all, or passes on an ability. */
  careless: 0.5,
};

/** Whether an attack is strong enough as it is. The vanguard can also hope for triggers. */
function reaches(g: Game, answer: Answer): boolean {
  if (answer.kind !== 'battle' || answer.attacker === null) return true;
  const booster = answer.boost ? g.boosterFor(answer.attacker) : null;
  const power = g.power(answer.attacker) + (booster === null ? 0 : g.power(booster));
  return power >= g.power(answer.target!) || g.drive(answer.attacker) > 0;
}

/** Whether an ability of the main phase brings a new vanguard. */
const rides = (g: Game, { def, text }: DecisionOf<'main'>['act'][number]): boolean =>
  text !== null && !!readingOf(g.db.def(def)).abilities[text - 1]?.effects.ride;

export function beginnerAnswer(
  world: Match,
  d: Decision,
  { habits, mood }: Pick<Mind, 'habits' | 'mood'>,
  rng: RngState,
): Answer {
  const { game } = world;
  const slips = (chance: number): boolean => nextFloat(rng) < chance;
  /** The same all turn long, for whatever `what` names. */
  const always = (what: string, chance: number): boolean => nextFloat(seedRng(`${mood}/${what}`)) < chance;
  const obvious = always('obvious', SLIPS.obviousTurn);
  // What a starting vanguard does when the match begins makes its deck work, and its player knows that much.
  if (game.s.turn === 1 && game.s.phase === 'stand') return habits.answer(world, d);

  switch (d.kind) {
    case 'main': {
      // Nobody overlooks the ability that has to go on where the ride deck ends below grade 3.
      const isStuck = !game.s.players[d.side].ride.length && game.grade(game.vanguard(d.side)) < 3;
      const climb = isStuck && d.act.find((act) => !act.idle && rides(game, act));
      if (climb) return { kind: 'main', do: 'act', uid: climb.uid, key: climb.key };
      if (obvious) return simpleAnswer(world, d.side);
      return habits.answer(world, {
        ...d,
        act: d.act.filter((a) => !always(`${a.uid}/${a.key}`, SLIPS.overlook)),
        order: d.order.filter((uid) => !always(`${uid}`, SLIPS.overlook)),
      });
    }

    case 'battle': {
      let answer = obvious ? simpleAnswer(world, d.side) : habits.answer(world, d);
      if (obvious && !reaches(game, answer)) answer = habits.answer(world, d);
      if (answer.kind !== 'battle' || answer.attacker === null) return answer;
      // Nobody misses the chance to win.
      const defender = other(d.side);
      const left = game.rules(defender).loseAt - game.s.players[defender].damage.length;
      if (answer.target === game.vanguard(defender) && game.critical(answer.attacker) >= left) return answer;
      if (slips(SLIPS.attackOrder)) {
        // Any attacker will do, as long as it attacks something it can hit.
        const { uid } = d.attackers[nextInt(rng, d.attackers.length)]!;
        const other = habits.answer(world, { ...d, attackers: d.attackers.filter((a) => a.uid === uid) });
        if (other.kind === 'battle' && other.attacker !== null) return other;
      }
      // The booster is forgotten when the attack looks strong enough without it.
      const alone = { ...answer, boost: false };
      return answer.boost && reaches(game, alone) && slips(SLIPS.forgetBoost) ? alone : answer;
    }

    case 'guard': {
      let options = guardOptions(game, d);
      const [first] = options as [GuardOption];
      // Nobody lets an attack through that loses the match. Otherwise the first option is not to guard,
      // and the second a guard that only just holds.
      const deadly = first.answer.kind === 'guard' && first.answer.do !== 'done';
      if (!deadly && obvious) return simpleAnswer(world, d.side);
      if (!deadly && options.length > 2 && slips(SLIPS.forgetTriggers)) options = options.slice(0, 2);
      const judged = options.map((o) => ({
        ...o,
        value: o.value + (nextFloat(rng) - 0.5) * 2 * SLIPS.misjudge,
      }));
      return judged.reduce((a, b) => (b.value > a.value ? b : a)).answer;
    }

    case 'trigger': {
      const vanguard = game.vanguard(d.side);
      return slips(SLIPS.strengthenVanguard)
        ? { kind: 'trigger', power: vanguard, ...(d.critical && { critical: vanguard }) }
        : habits.answer(world, d);
    }

    case 'cards': {
      const answer = habits.answer(world, d);
      if (d.max !== 1 || !slips(SLIPS.careless)) return answer;
      // Something always has to be given up, but nobody picks what would do harm.
      const fine = rank(game, d).filter((x) => d.intent === 'lose' || x.score > 0);
      if (!fine.length) return answer;
      const { uid } = fine[nextInt(rng, Math.min(4, fine.length))]!;
      const pick: Answer = { kind: 'cards', cards: [uid] };
      return world.whyIllegal(d.side, pick) === null ? pick : answer;
    }

    case 'option': {
      // What a guardian does for a cost is why it was called.
      const guards = game.card(d.source?.uid ?? 0).zone === 'gc';
      return (d.confirm || !d.min) && !guards && slips(SLIPS.careless / 2)
        ? { kind: 'option', picks: d.confirm ? [1] : [] }
        : habits.answer(world, d);
    }

    case 'ride': {
      const answer = habits.answer(world, d);
      if (answer.kind !== 'ride' || answer.discard === undefined || !slips(SLIPS.careless)) return answer;
      const spare = d.discard.filter((u) => !isPersonaCopy(game, d.side, u));
      return spare.length ? { ...answer, discard: spare[nextInt(rng, spare.length)]! } : answer;
    }

    default:
      return habits.answer(world, d);
  }
}
