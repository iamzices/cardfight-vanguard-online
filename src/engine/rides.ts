/** Riding: what may be ridden, what comes along, and persona rides. */
import { mateOf } from './beside.ts';
import type { Game } from './game.ts';
import type { Cause } from './state.ts';
import { isInName, type Side } from './types.ts';

/** What a persona ride gives every unit in the front row. */
export const PERSONA_POWER = 10_000;

/** "Draw a card, and all of your front row units get [Power] +10000 this turn." */
export function personaRide(g: Game, side: Side, uid: number): void {
  if (g.rules(side).noPersonaRide) return;
  // The bonus itself is applied in `computeBoard`, so that it also reaches units called later this turn.
  const { personaPower, personaDraw } = g.rules(side);
  const power = PERSONA_POWER + personaPower;
  g.emit({ type: 'personaRode', uid, side, power });
  g.count(side, 'personaRode', 1, 'fight');
  g.beat({ t: 'persona', side, uid });
  g.draw(side, 1 + personaDraw);
}

/**
 * Whether riding this card from hand would be a persona ride: both cards have the icon and share a name, or one of
 * them says that the other counts. They are compared as they are on the vanguard circle, where the new card is
 * placed before the old one leaves (6.3.3.4, 6.3.8).
 */
export function isPersonaRide(g: Game, side: Side, uid: number): boolean {
  const vanguard = g.vanguard(side);
  // The two of a legion lose their icons (6.4.1.3.1).
  if (!g.def(uid).persona || !g.def(vanguard).persona || mateOf(g, side) !== null) return false;
  if (g.def(uid).name === g.def(vanguard).name) return true;
  return g.asIfRidden(uid, () => {
    const names = g.names(vanguard);
    return (
      g.names(uid).some((n) => names.includes(n)) ||
      g.values(uid).personaWith.some((f) => g.matches(vanguard, f, uid)) ||
      g.values(vanguard).personaWith.some((f) => g.matches(uid, f, vanguard))
    );
  });
}

/**
 * The unit that persona rides start from: the last one in the ride deck, or the vanguard once that has been climbed.
 */
export function lastOfLine(g: Game, side: Side): number {
  const vanguard = g.vanguard(side);
  if (g.grade(vanguard) >= 3) return vanguard;
  return g.s.players[side].ride.find((u) => g.def(u).kind === 'unit' && g.def(u).grade === 3) ?? vanguard;
}
/** Whether a card of the first name can be ridden once one of the second name has conducted Training. */
export const isTrained = (form: string, name: string): boolean =>
  isInName(name, form) && isInName('Kiwame', form);
/** Whether riding this card would be a persona ride, now or once the ride deck has been climbed. */
export function couldPersonaRide(g: Game, side: Side, uid: number): boolean {
  const { name } = g.def(uid);
  // The crest that comes with the first of them gives the others the icon.
  const training = g.s.players[side].order.filter((u) => g.matches(u, { mark: 'training' }));
  if (training.some((u) => isTrained(name, g.def(u).name))) return true;
  const last = lastOfLine(g, side);
  if (last === g.vanguard(side)) return isPersonaRide(g, side, uid);
  return g.def(uid).persona === true && name === g.def(last).name;
}

/** Whether a card may be ridden at all right now, by rule or by an ability. */
export function mayRide(g: Game, side: Side, uid: number, by: Cause | null = null): boolean {
  const { riddenBy } = g.values(uid);
  if (!g.isAllowed(uid) || (riddenBy && !(by && g.matches(by.uid, riddenBy, uid)))) return false;
  return g
    .rules(side)
    .rideOnly.every(
      ({ from = 0, zone, ...wanted }) =>
        (zone && g.card(uid).zone !== zone) || g.grade(uid) < from || g.matches(uid, wanted),
    );
}

/** Puts a card on the vanguard circle. Only a normal ride from hand can be a persona ride. */
export function rideCard(
  g: Game,
  side: Side,
  uid: number,
  how: 'ride' | 'superiorRide',
  options: { rest?: boolean; by?: Cause | null; keepsTriggers?: boolean } = {},
): void {
  if (!mayRide(g, side, uid, options.by)) return;
  const old = g.vanguard(side);
  const { passesOn } = g.rules(side);
  /** What the riding unit is placed with, of all that the old vanguard has got this turn. */
  const kept = g.s.mods.filter(
    (m) =>
      m.on.includes(old) &&
      ((m.trigger && (passesOn || options.keepsTriggers)) ||
        (passesOn && m.grant?.some(({ def }) => g.db.def(def).tags?.includes('strategy')))),
  );
  const persona = how === 'ride' && g.card(uid).zone === 'hand' && isPersonaRide(g, side, uid);
  g.place(uid, side, 'V', how, options);
  for (const { give, grant, trigger } of kept)
    g.modify(
      { on: [uid], ...(give && { give }), ...(grant && { grant }), ...(trigger && { trigger }) },
      'turn',
      side,
    );
  if (persona) personaRide(g, side, uid);
}
