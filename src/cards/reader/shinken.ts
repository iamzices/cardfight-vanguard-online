/** Shinken Hissatsu: abilities that are active as long as the damage zone has three or more cards (17.13.1). */
import { define, say } from './phrases.ts';
import { also } from './stride.ts';

define('head', [
  say('{head}<:|>shinken hissatsu (this ability is active if you have three or more damage)', ({ head }) =>
    also(head, (c) => c.damageCount >= 3),
  ),
]);
