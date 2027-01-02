/** Orders that are triggers: what they say about being played, and about guarding "as a trigger unit" (17.16.13). */
import { cont, note } from '#engine/abilities.ts';
import { lend, played } from './abilities.ts';
import { define, say } from './phrases.ts';
import { Scene } from './slots.ts';

const GUARDS =
  "[cont]<:|: >during your opponent's turn's guard step, this card can be called to (gc) as a trigger unit";

define('entry', [
  say('play effect<-| - >{sentences}<!|>', ({ sentences }) => played(sentences)),
  // That it can guard, and the shield that it then has, is in the card's data.
  say(`${GUARDS}, <and it becomes|and becomes> a grade 0</| / >[shield] {digits} guardian.`, () => [note()]),
  say(
    `${GUARDS}, <it becomes|becomes> a grade 0</| / >[shield] {digits} guardian, <and it |and >{gifts}.`,
    ({ gifts }) => [cont('GC', (c) => lend(c, new Scene([c.self]), [c.self], gifts))],
  ),
]);
