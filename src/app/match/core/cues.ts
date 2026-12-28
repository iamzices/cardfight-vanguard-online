/**
 * When, within its moment, the decisive thing happens: the card lands, the blade strikes, the face appears. The
 * movement of the cards, the light, the sound and the shaking of the table all go by these, so that they hit on the
 * same beat. Milliseconds at normal speed.
 */
export const CUES = {
  /** A new vanguard comes down on its circle. */
  ride: 230,
  /** Both first vanguards show their faces, once the words have been said. */
  standUp: 820,
  /** An attack that has got this far meets its target or its shield. */
  strike: 260,
  /** Then everything stands still for an instant, which is what gives a blow its weight. */
  stop: 70,
  /** A card that is turned over in the middle stands on its edge. */
  face: 200,
  /** From here on one can see what it is, and only from here on may anything else give it away. */
  seen: 290,
  /** A unit that is retired has burnt away. */
  burnt: 430,
  /** A card put on a circle arrives there. */
  call: 250,
  guard: 210,
  /** Its shield has flashed up and is about to go, before a check comes to lie in the same place. */
  guarded: 480,
  /** One that has waited above its circle comes down. */
  drop: 130,
  /** What a trigger or an ability gives reaches the unit it is for, whose number goes up from then on. */
  gain: 320,
  /** Power comes first, and the critical this much behind it. */
  criticalLater: 110,
  /** The light of a persona ride gets to the vanguard, and to the units beside it. */
  personaV: 120,
  personaRow: 330,
} as const;
