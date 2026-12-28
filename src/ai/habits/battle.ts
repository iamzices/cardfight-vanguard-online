/** Choosing attacks: who goes next, at what, and what each attack is likely to cost the opponent. */
import { type Answer, type DecisionOf, isFront, other, type Side } from '#engine';
import type { Game } from '#engine/game.ts';
import { type AttackOrder, readingOf } from '../reading.ts';
import { TUNING as T } from '../tuning.ts';
import { damageWorth, unitWorth } from '../worth.ts';

/** An attack that could be made this turn. */
interface Threat {
  uid: number;
  booster: number | null;
  power: number;
  critical: number;
  drives: number;
}

function threat(g: Game, uid: number): Threat {
  const behind = g.boosterFor(uid);
  // Power can drop below zero, and then a boost would weaken the attack.
  const booster = behind !== null && g.power(behind) > 0 ? behind : null;
  return {
    uid,
    booster,
    power: g.power(uid) + (booster === null ? 0 : g.power(booster)),
    critical: g.critical(uid),
    drives: g.drive(uid),
  };
}

/** Everything a player could still attack with this turn. */
export function threats(g: Game, side: Side): Threat[] {
  return g
    .unitsOf(side)
    .filter((u) => {
      const { rest, circle } = g.card(u);
      return !rest && !g.has(u, 'cannotAttack') && (isFront(circle!) || g.has(u, 'attacksFromBack'));
    })
    .map((u) => threat(g, u));
}

/** Losing the match is worth a lot, but not everything: the last attack may still be guarded. */
const DEFEAT = 4;

/** What an attack of some strength on some unit would cost its owner. */
type Strike = (power: number, critical: number) => number;

/** The owner takes an attack or guards it, whichever hurts less. */
export function strikeOn(g: Game, target: number): Strike {
  const defender = g.card(target).side;
  const { hand, damage } = g.s.players[defender];
  const { loseAt } = g.rules(defender);
  const vanguard = g.card(target).circle === 'V';
  const defence = g.power(target);
  const shields = g.has(target, 'powerIsSet') ? 0 : hand.length * 2;
  const taken = damage.length;
  const before = damageWorth(taken, loseAt);
  const unit = vanguard ? 0 : T.hunt * unitWorth(g, target);
  return (power, critical) => {
    const over = power - defence;
    if (over < 0) return 0;
    const loss = !vanguard
      ? unit
      : taken + critical >= loseAt
        ? DEFEAT
        : before - damageWorth(taken + critical, loseAt);
    const steps = Math.floor(over / 5000) + 1;
    const guard = shields < steps ? Number.POSITIVE_INFINITY : steps * T.shieldStep;
    // Guarding well takes the right cards, so more power always helps a little.
    return Math.min(loss, guard) + 0.02 * steps;
  };
}

/** What the player usually does: whatever suits the vanguard, or the vanguard as second attacker. */
export const usualOrder = (g: Game, side: Side): AttackOrder =>
  readingOf(g.def(g.vanguard(side))).first ?? 'between';

/** An attack that is possible now, and what it is likely to cost the opponent. */
interface Attack {
  threat: Threat;
  target: number;
  value: number;
}

/** Every possible attack, most painful first. */
function attacksIn(g: Game, d: DecisionOf<'battle'>): Attack[] {
  const targets = new Set(d.attackers.flatMap((a) => a.targets));
  const strikes = new Map<number, Strike>(
    [...targets].map((t) => [t, g.has(t, 'cannotBeHit') ? () => 0 : strikeOn(g, t)]),
  );
  return d.attackers
    .flatMap(({ uid, targets: reach }) => {
      const attack = threat(g, uid);
      return reach.map((target) => ({
        threat: attack,
        target,
        value: strikes.get(target)!(attack.power, attack.critical),
      }));
    })
    .sort((a, b) => b.value - a.value);
}

const carryOut = (g: Game, { threat: { uid, booster }, target }: Attack): Answer => ({
  kind: 'battle',
  attacker: uid,
  target,
  boost: booster !== null && !readingOf(g.def(uid)).alone,
});

export const possibleAttacks = (g: Game, d: DecisionOf<'battle'>): Answer[] =>
  attacksIn(g, d).map((attack) => carryOut(g, attack));

export function battle(g: Game, d: DecisionOf<'battle'>, order = usualOrder(g, d.side)): Answer {
  const vanguard = g.vanguard(d.side);
  const theirs = g.vanguard(other(d.side));
  // Each unit's best attack.
  const best = new Map<number, Attack>();
  for (const attack of attacksIn(g, d)) if (!best.has(attack.threat.uid)) best.set(attack.threat.uid, attack);
  let lead = best.get(vanguard);
  // Drive checks are worth having even when the attack itself is hopeless.
  if (lead && lead.value <= 0 && d.attackers.some((a) => a.uid === vanguard && a.targets.includes(theirs)))
    lead = { ...lead, target: theirs };
  // Weak rear-guards attack before strong ones, which can still make use of triggers.
  const rears = [...best.values()]
    .filter((x) => x.threat.uid !== vanguard && x.value > 0)
    .sort((a, b) => a.threat.power - b.threat.power);

  const waiting = order === 'rears' ? 0 : order === 'vanguard' ? rears.length : 1;
  const next = lead && rears.length <= waiting ? lead : (rears[0] ?? lead);
  return next ? carryOut(g, next) : { kind: 'battle', attacker: null };
}
