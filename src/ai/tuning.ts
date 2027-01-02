/** What everything is worth to the computer. */
import { IN_HAND } from '#engine/worth.ts';

/**
 * The numbers behind the computer's habits, all in one currency: how much something moves the log-odds of
 * winning. They describe how to play, not how good a position is, which is what `position.ts` is about.
 *
 * Most of them were found in some 150,000 matches of the habits against themselves: change all numbers a
 * little at random, see which way wins more, take a small step that way, repeat (SPSA). What one of them
 * says alone is therefore not always plausible. `rideNamed`, `firstSet`, `music`, `arms`, `suited`, `center`,
 * `gauge`, `parting`, `giveUp`, `hunt` and `protect` were chosen by hand. Before changing anything, compare with
 * `tools/arena.ts habit habit@…`: a difference of one percent takes about 10,000 matches to show.
 */
export const TUNING = {
  // ── Damage ─────────────────────────────────────────────────────────────────────────────────────
  /** What each further point of damage costs, from the first to the fifth. The sixth loses the match. */
  damage1: 0.21,
  damage2: 0.22,
  damage3: 0.34,
  damage4: 0.78,
  damage5: 4.16,
  /** Face-up damage, which pays for Counter-Blasts. */
  counter: 0.13,

  // ── Cards in hand, beyond what is printed on them ───────────────────────────────────────────────
  ...IN_HAND,
  /** Extra for a set order as long as none has been played. */
  firstSet: 0.4,
  /** Music, for a vanguard with which several can be played in a turn. */
  music: 0.6,
  /** A unit to be stacked on another one (overDress, Explosive Growth) that is within reach. */
  piece: 1.1,
  /** Arms that a vanguard can hold, now or later, for as long as it has none of that name. */
  arms: 0.3,
  /** For every line of an Attack that suits a vanguard of the player. */
  suited: 0.05,

  // ── Units on the field ─────────────────────────────────────────────────────────────────────────
  front: 0.73,
  back: -0.13,
  /** Attacking from the back row center, which leaves the front row to others and is out of reach of any attack. */
  center: 0.4,
  /** For every 5,000 power. */
  frontPower: 0.058,
  backPower: 0.15,
  /** Triggers and sentinels, which only fill a gap. */
  stopgap: 0.066,
  /** A rear-guard that the vanguard is going to give up for one of its abilities. */
  fuel: 0.55,
  /** One more unit on the field, as long as abilities ask for a crowd. */
  crowd: 0.057,
  /** How much of what its abilities promise counts while the unit stays. */
  lasting: 1.09,

  // ── Other resources ────────────────────────────────────────────────────────────────────────────
  soul: 0.02,
  energy: 0.02,
  gauge: 0.05,

  // ── Riding another vanguard ────────────────────────────────────────────────────────────────────
  /** Holding a card that would make a better vanguard. */
  upgrade: 0.8,
  rideHigher: 0.5,
  /** It mentions the present vanguard by name. */
  rideNamed: 0.5,
  /** For every copy more in the deck than of the present vanguard. */
  rideMeant: 0.25,
  /** Weight of the abilities it promises, compared with those of the present vanguard. */
  rideLeader: 0.5,

  // ── Habits ─────────────────────────────────────────────────────────────────────────────────────
  /** What an extra 5,000 shield costs a defender. */
  shieldStep: 0.16,
  /** How keenly rear-guards are attacked, and protected. */
  hunt: 0.05,
  protect: 0,
  /** Weight of this turn's attacks, of an ability used on arrival, and of the card itself, when calling. */
  callAttack: 9.8,
  callArrival: 4.38,
  callCard: 4.33,
  /** Reluctance to replace a unit. */
  replace: -0.009,
  /** Set orders keep working for the rest of the match. */
  setOrder: 1.83,
  /** Using an ability at all, extra for one of the vanguard, and the weight of what its text promises. */
  use: 0.63,
  useVanguard: 0.57,
  useText: 0.13,
  /** Reluctance to shorten a deck that is running out, for every card. */
  shortDeck: 0.25,
  /** Weight of what a card does when it is discarded or given up. */
  parting: 1,
  /** How much of a unit's worth is felt when it is given up to pay for something. */
  giveUp: 0.5,
  /** How much of a card's worth is felt when it is discarded to pay for something. */
  discard: 0.77,
  /** Spending a Counter-Blast that the vanguard will want this turn. */
  reserve: 0.54,
};
