/** Handing out what a trigger gives. */
import { type Answer, type DecisionOf, other } from '#engine';
import type { Game } from '#engine/game.ts';
import { threats } from './battle.ts';

/** Gives power to a unit that still needs it, and criticals to an attack that will get through. */
export function trigger(g: Game, d: DecisionOf<'trigger'>): Answer {
  const { side } = d;
  const { battle } = g.s;
  const vanguard = g.vanguard(side);
  const left = threats(g, side).filter((t) => t.uid !== battle?.attacker);
  const next = left.length ? left.reduce((a, b) => (b.power > a.power ? b : a)) : null;
  /** What the unit behind an attack gets counts for the attack as well, and some get twice as much. */
  const reaching = (uid: number, booster: number | null): number =>
    booster !== null && g.has(booster, 'doublesTriggers') ? booster : uid;
  /** Some units get what the vanguard gets, or the other way round, so that one gift is as good as two. */
  const by = (wanted: number): number =>
    wanted === vanguard
      ? ([next?.uid ?? vanguard, ...d.units].find((u) => g.has(u, 'passesTriggers')) ?? vanguard)
      : g.has(wanted, 'sharesTriggers')
        ? vanguard
        : wanted;
  const give = (power: number, critical: number): Answer => ({
    kind: 'trigger',
    power: by(power),
    ...(d.critical && { critical: by(critical) }),
  });
  if (g.s.active !== side || !battle) return give(vanguard, vanguard);
  const target = battle.attackerLeft ? undefined : battle.targets[0];
  const blocked = target === undefined || g.has(target, 'cannotBeHit');
  const missing = target === undefined ? 0 : g.defencePower(target) - g.attackPower();
  const attacker = d.units.includes(battle.attacker) ? battle.attacker : vanguard;
  const checksLeft = g.drive(battle.attacker) - battle.drivesDone;
  // Triggers can still break this guard if enough of them are left.
  const breaks = !blocked && missing > 0 && missing <= d.power * (1 + checksLeft);
  const hits = !blocked && missing <= 0;
  const onVanguard = target === g.vanguard(other(side));
  const power =
    breaks || !next ? reaching(attacker, battle.boosters[0] ?? null) : reaching(next.uid, next.booster);
  const critical =
    (hits || (breaks && missing <= d.power)) && onVanguard ? attacker : (next?.uid ?? attacker);
  return give(power, critical);
}
