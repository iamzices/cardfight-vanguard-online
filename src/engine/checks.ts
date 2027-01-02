/** Drive checks, damage checks and trigger effects. */
import { Ctx } from './ctx.ts';
import type { Game } from './game.ts';
import { ask, chooseLoss, type Flow, type Source } from './questions.ts';
import { type AbilityRef, type CardState, type Cause, circleOf, type Stats } from './state.ts';
import { checkTiming, ruleProcesses, runEffect } from './timing.ts';
import { isDeity, isFront, other, type Side, type TriggerKind, type Until } from './types.ts';

const TRIGGER_POWER = 10_000;
const OVER_POWER = 100_000_000;
/** The power that a trigger of this kind gives this player, whatever card it is on. */
const powerOfKind = (g: Game, side: Side, kind: TriggerKind): number =>
  g.rules(side).triggersGive[kind] ??
  (kind === 'over' ? OVER_POWER : TRIGGER_POWER) +
    g.rules(side).triggerBonus -
    TRIGGER_POWER * (g.s.players[side].turn.weakTriggers ?? 0);
/** The power that this card gives as a trigger, which can depend on whether a drive check has revealed it. */
function powerFrom(g: Game, side: Side, uid: number, kind: TriggerKind, checked: boolean): number {
  const more = g
    .rules(side)
    .triggerBonusOf.filter(({ cards, drive }) => (checked || !drive) && g.matches(uid, cards));
  return more.reduce((sum, { by }) => sum + by, powerOfKind(g, side, kind));
}
/**
 * The most that a single trigger can add to an attack of this player at the moment, leaving aside an over trigger. What
 * it gives to a boosting unit counts for the attack as well.
 */
export function mostPerTrigger(g: Game, side: Side): number {
  const { triggerBonusOf, triggersTwice } = g.rules(side);
  const kinds = (['critical', 'draw', 'front', 'heal'] as const).map((kind) => powerOfKind(g, side, kind));
  const once = triggerBonusOf.reduce((sum, { by }) => sum + by, Math.max(...kinds));
  const { boosters = [] } = g.s.battle ?? {};
  const doubles = boosters.some((u) => g.card(u).side === side && g.has(u, 'doublesTriggers'));
  return once * (triggersTwice ? 2 : 1) * (doubles ? 2 : 1);
}

/** Gives units what a trigger effect of their player gives. For some of them the [Power] that it adds is doubled. */
export function giveByTrigger(
  g: Game,
  side: Side,
  on: number[],
  give: Stats,
  until: Until = 'turn',
  cause: Cause | null = null,
): void {
  const { power = 0 } = give;
  // What triggers give is an effect, too.
  const open = on.filter((u) => !g.has(u, 'unaffected'));
  const twice = power > 0 ? open.filter((u) => g.has(u, 'doublesTriggers')) : [];
  const once = open.filter((u) => !twice.includes(u));
  const add = (on: number[], give: Stats): void => g.modify({ on, give, trigger: true }, until, side, cause);
  if (once.length || !twice.length) add(once, give);
  if (twice.length) add(twice, { ...give, power: 2 * power });
}

/**
 * "Choose a card from your damage zone, and heal it." Spent damage is suggested, since the rest can still pay. Returns
 * the card as it was there.
 */
export function* heal(g: Game, side: Side, source: Source, by: Cause | null): Flow<CardState | null> {
  const damage = g.s.players[side].damage.slice();
  const kinds = new Set(damage.map((u) => `${g.card(u).def} ${g.card(u).up}`));
  const spent = damage.find((u) => !g.card(u).up) ?? damage[0];
  if (spent === undefined) return null;
  const words = { prompt: 'Choose a card to heal', verb: 'Heal' } as const;
  const healed = kinds.size > 1 ? yield* chooseLoss({ side, source }, damage, words, spent) : spent;
  const card = { ...g.card(healed) };
  g.move([healed], 'drop', { by, why: 'heal' });
  return card;
}

/**
 * Applies the trigger of a revealed card. `drive` also activates an over trigger's additional effect. `attacker` is the
 * unit whose drive check has revealed it.
 */
export function* applyTrigger(
  g: Game,
  side: Side,
  uid: number,
  drive: boolean,
  attacker: number | null = null,
): Flow {
  const { trigger } = g.def(uid);
  if (!trigger) return;
  if (trigger === 'over' && g.card(uid).zone === 'trigger') yield* remove(g, side, uid);
  if (drive)
    for (const met of g.rules(other(side)).meetsTriggers)
      yield* runLater(g, { ...met, side: other(side) }, [uid]);
  const times = g.rules(side).triggersTwice ? 2 : 1;
  const without = trigger === 'critical' && drive ? yield* dulled(g, side, uid) : null;
  // They come first, so that a unit they bring can be given what the trigger gives.
  if (drive) for (const also of g.rules(side).triggersAlso) yield* runLater(g, { ...also, side });
  for (let i = 0; i < times; i++) yield* triggerEffect(g, side, uid, trigger, without, attacker);
  if (trigger === 'over' && drive) {
    const def = g.card(uid).def;
    const extra = g.db.script(def).abilities.find((a) => a.kind === 'over');
    if (extra?.kind === 'over') yield* runEffect(new Ctx(g, { def, key: extra.key, uid, side }), extra.run);
  }
}

/** An over trigger is removed before it does anything else. Some cards let its player take it into hand instead. */
function* remove(g: Game, side: Side, uid: number): Flow {
  const c = new Ctx(g, { def: g.card(uid).def, key: '', uid, side });
  const isKept =
    g.rules(side).keepsOver && (yield* c.confirm('Put it into your hand instead of removing it?'));
  g.move([uid], isKept ? 'hand' : 'removed');
}

/** Runs an ability that a card keeps for such a moment. */
function* runLater(g: Game, who: AbilityRef & { uid: number; side: Side }, targets: number[] = []): Flow {
  const ability = g.ability(who);
  if (ability?.kind === 'later' || ability?.kind === 'over')
    yield* runEffect(new Ctx(g, who, null, targets), ability.run);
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
  attacker: number | null,
): Flow {
  const changes = attacker === g.vanguard(side) ? g.rules(side).triggersChanged : [];
  const changed = changes.find(({ cards }) => g.matches(uid, cards));
  if (changed) yield* runLater(g, { ...changed, side });
  else if (trigger === 'draw' || trigger === 'over') g.draw(side, 1);
  // A dominated unit counts as one of yours for as long as it attacks (7.39.2).
  const { battle } = g.s;
  const units = [...g.unitsOf(side), ...(battle?.dominated && battle.side === side ? [battle.attacker] : [])];
  /** What one unit gets, another may get as well (11.10.4.1). */
  const give = (to: number[], stats: Stats): void => {
    const vanguard = g.vanguard(side);
    const others = to.flatMap((u) =>
      u === vanguard
        ? units.filter((other) => other !== u && g.has(other, 'sharesTriggers'))
        : g.has(u, 'passesTriggers')
          ? [vanguard]
          : [],
    );
    giveByTrigger(g, side, [...to, ...others], stats);
  };
  const givesPower = without !== 'power' && !g.has(uid, 'givesNoPower');
  const power = givesPower ? powerFrom(g, side, uid, trigger, attacker !== null) : 0;
  if (trigger === 'front') {
    const front = g.allUnitsOf(side).filter((u) => isFront(circleOf(g.card(u))!));
    return give(front, { power });
  }
  const source: Source = { uid, def: g.card(uid).def, text: null };
  const critical = trigger === 'critical' && without !== 'critical' && !changed;
  const answer =
    units.length === 1 || !(power || critical)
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
  give([answer.power], { power });
  if (critical) give([answer.critical!], { critical: 1 });
  if (trigger !== 'heal' || changed) return;
  if (g.s.players[side].damage.length >= g.s.players[other(side)].damage.length)
    yield* heal(g, side, source, null);
}

/** Reveals a card for the drive check of a unit or, if there is no `attacker`, for a damage check. */
function* reveal(
  g: Game,
  side: Side,
  attacker: number | null,
  index: number,
  of: number,
): Flow<number | null> {
  const uid = g.s.players[side].deck[0];
  if (uid === undefined) return null;
  g.move([uid], 'trigger', { why: 'check' });
  const { trigger = null } = g.def(uid);
  const drive = attacker !== null;
  const power = trigger ? powerFrom(g, side, uid, trigger, drive) : 0;
  g.beat({ t: 'check', side, uid, def: g.card(uid).def, drive, trigger, power, index, of });
  yield* applyTrigger(g, side, uid, drive, attacker);
  return uid;
}

/** Lets the player look at the top two cards, and leaves the one that the drive check is to reveal on top. */
function* chooseChecked(g: Game, side: Side, attacker: number): Flow {
  const c = new Ctx(g, { def: g.card(attacker).def, key: '', uid: attacker, side });
  const seen = c.look(2);
  const prompt = 'Choose a card for the drive check';
  const checked = yield* c.choose(seen, { intent: 'gain', verb: 'Check', prompt });
  c.toBottom(seen.filter((uid) => !checked.includes(uid)));
}

/** One drive check for the attacking unit. The card ends up in hand. */
export function* driveCheck(g: Game, side: Side, attacker: number, index: number, of: number): Flow {
  if (g.has(attacker, 'drivesOneOfTwo')) yield* chooseChecked(g, side, attacker);
  const uid = yield* reveal(g, side, attacker, index, of);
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
    const uid = yield* reveal(g, side, null, i, amount);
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
