/** Drive checks, damage checks and trigger effects. */
import { Ctx } from './ctx.ts';
import type { Game } from './game.ts';
import { ask, chooseLoss, type Flow, type Source } from './questions.ts';
import { type AbilityRef, type Cause, circleOf } from './state.ts';
import { checkTiming, ruleProcesses, runEffect } from './timing.ts';
import { isDeity, isFront, other, type Side, type TriggerKind } from './types.ts';

const TRIGGER_POWER = 10_000;
const OVER_POWER = 100_000_000;
/** The power that a trigger of this kind gives this player, whatever card it is on. */
const powerOfKind = (g: Game, side: Side, kind: TriggerKind): number =>
  g.rules(side).triggersGive[kind] ??
  (kind === 'over' ? OVER_POWER : TRIGGER_POWER) +
    g.rules(side).triggerBonus -
    TRIGGER_POWER * (g.s.players[side].turn.weakTriggers ?? 0);
/** The power that this card gives as a trigger. */
function powerFrom(g: Game, side: Side, uid: number, kind: TriggerKind): number {
  const more = g.rules(side).triggerBonusOf.filter(({ cards }) => g.matches(uid, cards));
  return more.reduce((sum, { by }) => sum + by, powerOfKind(g, side, kind));
}
/** The most that a single trigger can give this player at the moment, leaving aside an over trigger. */
export function mostPerTrigger(g: Game, side: Side): number {
  const { triggerBonusOf, triggersTwice } = g.rules(side);
  const kinds = (['critical', 'draw', 'front', 'heal'] as const).map((kind) => powerOfKind(g, side, kind));
  const once = triggerBonusOf.reduce((sum, { by }) => sum + by, Math.max(...kinds));
  return triggersTwice ? 2 * once : once;
}

/** "Choose a card from your damage zone, and heal it." Spent damage is suggested, since the rest can still pay. */
export function* heal(g: Game, side: Side, source: Source, by: Cause | null): Flow {
  const damage = g.s.players[side].damage.slice();
  const kinds = new Set(damage.map((u) => `${g.card(u).def} ${g.card(u).up}`));
  const spent = damage.find((u) => !g.card(u).up) ?? damage[0];
  if (spent === undefined) return;
  const words = { prompt: 'Choose a card to heal', verb: 'Heal' } as const;
  const healed = kinds.size > 1 ? yield* chooseLoss({ side, source }, damage, words, spent) : spent;
  g.move([healed], 'drop', { by, why: 'heal' });
}

/** Applies the trigger of a revealed card. `drive` also activates an over trigger's additional effect. */
export function* applyTrigger(g: Game, side: Side, uid: number, drive: boolean): Flow {
  const { trigger } = g.def(uid);
  if (!trigger) return;
  if (trigger === 'over' && g.card(uid).zone === 'trigger') g.move([uid], 'removed');
  const times = g.rules(side).triggersTwice ? 2 : 1;
  const without = trigger === 'critical' && drive ? yield* dulled(g, side, uid) : null;
  // They come first, so that a unit they bring can be given what the trigger gives.
  if (drive) for (const also of g.rules(side).triggersAlso) yield* runLater(g, { ...also, side });
  for (let i = 0; i < times; i++) yield* triggerEffect(g, side, uid, trigger, without);
  if (trigger === 'over' && drive) {
    const def = g.card(uid).def;
    const extra = g.db.script(def).abilities.find((a) => a.kind === 'over');
    if (extra?.kind === 'over') yield* runEffect(new Ctx(g, { def, key: extra.key, uid, side }), extra.run);
  }
}

/** Runs an ability that a card keeps for such a moment. */
function* runLater(g: Game, who: AbilityRef & { uid: number; side: Side }): Flow {
  const ability = g.ability(who);
  if (ability?.kind === 'later') yield* runEffect(new Ctx(g, who), ability.run);
}

/** The half of a [Critical] that the other player has announced to nullify, and now chooses. */
function* dulled(g: Game, side: Side, uid: number): Flow<'power' | 'critical' | null> {
  if (!g.rules(side).dullsCritical || g.s.players[side].turn.dulled) return null;
  g.count(side, 'dulled');
  const their = new Ctx(g, { def: g.card(uid).def, key: '', uid, side: other(side) });
  const [pick] = yield* their.option('Nullify which effect?', ['[Power] +10000', '[Critical] +1']);
  const half = pick === 0 ? 'power' : 'critical';
  their.count(`dulled ${half}`, 1, 'fight');
  return half;
}

function* triggerEffect(
  g: Game,
  side: Side,
  uid: number,
  trigger: TriggerKind,
  without: 'power' | 'critical' | null,
): Flow {
  if (trigger === 'draw' || trigger === 'over') g.draw(side, 1);
  const power = without === 'power' ? 0 : powerFrom(g, side, uid, trigger);
  if (trigger === 'front') {
    const front = g.allUnitsOf(side).filter((u) => isFront(circleOf(g.card(u))!));
    g.modify({ on: front, give: { power }, trigger: true }, 'turn', side);
    return;
  }
  const source: Source = { uid, def: g.card(uid).def, text: null };
  // A dominated unit counts as one of yours for as long as it attacks (7.39.2).
  const { battle } = g.s;
  const units = [...g.unitsOf(side), ...(battle?.dominated && battle.side === side ? [battle.attacker] : [])];
  const critical = trigger === 'critical' && without !== 'critical';
  const answer =
    units.length === 1
      ? { power: units[0]!, critical: units[0] }
      : yield* ask<'trigger'>({
          side,
          source,
          body: { kind: 'trigger', trigger, power, units, critical },
          check: (a) =>
            units.includes(a.power) && (!critical || (a.critical !== undefined && units.includes(a.critical)))
              ? null
              : 'Choose one of your units.',
        });
  /** The vanguard may have company that gets the same. */
  const reached = (unit: number): number[] =>
    unit === g.vanguard(side)
      ? [unit, ...units.filter((u) => u !== unit && g.has(u, 'sharesTriggers'))]
      : [unit];
  g.modify({ on: reached(answer.power), give: { power }, trigger: true }, 'turn', side);
  if (critical)
    g.modify({ on: reached(answer.critical!), give: { critical: 1 }, trigger: true }, 'turn', side);
  if (trigger === 'heal' && g.s.players[side].damage.length >= g.s.players[other(side)].damage.length)
    yield* heal(g, side, source, null);
}

function* reveal(g: Game, side: Side, drive: boolean, index: number, of: number): Flow<number | null> {
  const uid = g.s.players[side].deck[0];
  if (uid === undefined) return null;
  g.move([uid], 'trigger', { why: 'check' });
  const { trigger = null } = g.def(uid);
  const power = trigger ? powerFrom(g, side, uid, trigger) : 0;
  g.beat({ t: 'check', side, uid, def: g.card(uid).def, drive, trigger, power, index, of });
  yield* applyTrigger(g, side, uid, drive);
  return uid;
}

/** One drive check for the attacking unit. The card ends up in hand. */
export function* driveCheck(g: Game, side: Side, attacker: number, index: number, of: number): Flow {
  const uid = yield* reveal(g, side, true, index, of);
  if (uid === null) return ruleProcesses(g);
  g.s.battle?.revealed.push({ uid, grade: g.grade(uid), trigger: g.def(uid).trigger ?? null });
  g.emit({ type: 'driveChecked', uid, side, trigger: g.def(uid).trigger ?? null, attacker });
  yield* checkTiming(g);
  if (g.card(uid).zone === 'trigger')
    if (g.has(attacker, 'drivesToBottom')) g.move([uid], 'deck', { at: 'bottom' });
    else if (isDeity(g.def(attacker))) g.move([uid], 'soul', { why: null });
    else g.move([uid], 'hand', { why: 'draw' });
  yield* checkTiming(g);
}

/** A vanguard takes damage: one check at a time, ending the match as soon as the limit is reached. */
export function* checkDamage(g: Game, side: Side, amount: number): Flow {
  for (let i = 0; i < amount && !g.over; i++) {
    const uid = yield* reveal(g, side, false, i, amount);
    if (uid === null) return ruleProcesses(g);
    g.emit({ type: 'damageChecked', uid, side, trigger: g.def(uid).trigger ?? null });
    // Whatever this set off is resolved before the card becomes damage.
    yield* checkTiming(g);
    if (g.over) return;
    if (g.card(uid).zone === 'trigger') g.move([uid], 'damage', { why: 'damage' });
    ruleProcesses(g);
  }
  yield* checkTiming(g);
}
