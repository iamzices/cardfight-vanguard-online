/**
 * Cards that lie on the vanguard circle together with the vanguard: Arms it holds (17.7), units attached to it (6.9),
 * and the mate of a legion (6.4). They keep to a zone of their own here, which is on that circle by the rules.
 */
import type { Filter } from './filter.ts';
import type { Game } from './game.ts';
import { ask, type Flow } from './questions.ts';
import { type Beside, BUDDYFIGHTER, type Cause } from './state.ts';
import { type CardDef, REAR_CIRCLES, type RearCircle, type Side } from './types.ts';

/** What Arms say first: their name, and the vanguard that can hold them. */
interface Arms {
  name: string;
  holder: Filter;
  /** Only a Buddyfighter can play them (17.16.10.3). */
  forBuddyfighter?: true;
}
/** `Right Deity Arms - "…"` or `[Völundr] - "…"`. */
const NAMED_ARMS = /^\[?((?:Right|Left) Deity Arms|Völundr)\]? ?[-–—] ?"(.+?)"\s*(?:\(|$)/;
/** `Arms - Vanguard` or `Arms - Grade 3 or greater unit with "…" in its card name` (17.16.10.1). */
const ARMS =
  /^Arms ?[-–—] ?(?:Vanguard|Grade (\d+) or greater (?:card|unit) with "(.+?)" in its card name)\s*(?:\(|$)/;
export function armsOf(def: CardDef): Arms | null {
  const text = def.text[0] ?? '';
  const [, name, vanguard] = text.match(NAMED_ARMS) ?? [];
  if (name && vanguard) return { name, holder: { name: vanguard } };
  const arms = text.match(ARMS);
  if (!arms) return null;
  const [, grade, has] = arms;
  return { name: 'Arms', holder: grade && has ? { minGrade: +grade, has } : {}, forBuddyfighter: true };
}
/** Whether an order is an Arms order that this player can play. */
export function canPlayArms(g: Game, side: Side, uid: number): boolean {
  const arms = armsOf(g.def(uid));
  return !!arms && (!arms.forBuddyfighter || g.isInState(side, BUDDYFIGHTER));
}
/** Whether a unit with [Völundr] is an Arms order now: while it is played as one, and once it is armed (17.9.5). */
export const servesAsArms = (g: Game, uid: number): boolean =>
  g.card(uid).beside === 'arms' && g.def(uid).kind === 'unit';

export const besideVanguard = (g: Game, side: Side, what?: Beside): number[] =>
  g.s.players[side].beside.filter((uid) => !what || g.card(uid).beside === what);
/** The other vanguard, while yours is a legion. */
export const mateOf = (g: Game, side: Side): number | null => besideVanguard(g, side, 'mate')[0] ?? null;
/** This unit, and the other one if it is a vanguard of a legion. Those two attack, stand and rest as one (6.4). */
export function legionOf(g: Game, uid: number): number[] {
  const { side } = g.card(uid);
  const both = [g.vanguard(side), mateOf(g, side)].filter((u) => u !== null);
  return both.includes(uid) ? both : [uid];
}
/** Units that are on the vanguard circle without being the one that is attacked. */
export const unitsBeside = (g: Game, side: Side): number[] =>
  besideVanguard(g, side).filter((uid) => g.card(uid).beside !== 'arms');

const canHold = (g: Game, side: Side, uid: number): boolean => {
  const arms = armsOf(g.def(uid));
  return !!arms && g.matches(g.vanguard(side), arms.holder);
};

/** Whether the vanguard can be armed with it now, by this ability or by playing it. */
export function canArm(g: Game, side: Side, uid: number, by: Cause | null = null): boolean {
  const { armedOnlyBy } = g.values(uid);
  return (
    canHold(g, side, uid) &&
    !g.s.players[side].turn.cannotArm &&
    (!armedOnlyBy || (by !== null && g.matches(by.uid, armedOnlyBy)))
  );
}

/** Arms of the same name, which make room for this one (17.7.8.2). */
export function armsBefore(g: Game, side: Side, uid: number): number[] {
  const arms = armsOf(g.def(uid));
  return besideVanguard(g, side, 'arms').filter((held) => armsOf(g.def(held))?.name === arms?.name);
}
/** Gives an Arms order to the vanguard, if it is one that can hold it. What it replaces goes to the drop zone. */
export function arm(g: Game, side: Side, uid: number, by: Cause | null): boolean {
  if (!canArm(g, side, uid, by)) return false;
  const before = armsBefore(g, side, uid);
  if (before.length) g.move(before, 'drop', { by });
  g.move([uid], 'beside', { side, by, beside: 'arms' });
  g.emit({ type: 'custom', name: 'armed', uid, side });
  return true;
}
/** Once another vanguard has taken the circle: what it can hold it keeps, and everything else goes. */
export function changeHands(g: Game, side: Side): void {
  const arms = besideVanguard(g, side, 'arms').filter((uid) => !canHold(g, side, uid));
  if (arms.length) g.move(arms, 'drop');
  for (const uid of besideVanguard(g, side, 'attached')) {
    const circles = circlesFor(g, side, uid);
    const circle = circles.find((c) => g.unitAt(side, c) === null) ?? circles.at(-1);
    if (circle) g.detach(uid, circle, { rest: true });
  }
}

/**
 * Places the mate of a legion next to the vanguard, in the same position (6.4.1.3). It is a vanguard as well and attacks
 * together with the other. Only that one, the leader, can be attacked though, and only its [Power] defends.
 */
export function dLegion(g: Game, side: Side, uid: number, by: Cause | null): void {
  const from = g.card(uid).zone;
  g.move([uid], 'beside', { side, by, beside: 'mate' });
  g.card(uid).rest = g.card(g.vanguard(side)).rest;
  g.count(side, 'legion');
  g.emit({ type: 'placed', uid, side, circle: 'V', from, how: 'effect', by });
}
/** Attaches rear-guards to the vanguard. */
export const attach = (g: Game, side: Side, uids: number[], by: Cause | null): void =>
  g.move(uids, 'beside', { side, by, beside: 'attached' });
/** Where a unit that is attached can go. */
const circlesFor = (g: Game, side: Side, uid: number): RearCircle[] =>
  REAR_CIRCLES.filter((circle) => g.mayStandOn(uid, side, circle));
/** "They are moved to (RC) as [Rest] at the end of turn", to circles that their player chooses. */
export function* detachAll(g: Game, side: Side): Flow {
  for (const uid of besideVanguard(g, side, 'attached')) {
    const circles = circlesFor(g, side, uid);
    if (!circles.length) continue;
    const { circle } = yield* ask<'circle'>({
      side,
      source: { uid, def: g.card(uid).def, text: null },
      body: { kind: 'circle', prompt: `Where does ${g.def(uid).name} go?`, of: side, circles, card: uid },
      check: (a) => (circles.includes(a.circle as RearCircle) ? null : 'Choose one of those circles.'),
    });
    g.detach(uid, circle as RearCircle, { rest: true });
  }
}
