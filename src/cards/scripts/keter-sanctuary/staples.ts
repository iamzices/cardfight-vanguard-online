import { auto, cont, defineCards, note, when } from '#engine/abilities.ts';
import { counterBlast, either, energyBlast, move } from '#engine/costs.ts';
import {
  isOldSchool,
  oppRevealedTrigger,
  replacesItself,
  sendsOrderAhead,
  takeOneOf,
  topOrSoul,
} from '../phrases.ts';

/** Cards of Keter Sanctuary that fit into many decks. */
export default defineCards({
  // Divine Sister, Biscotti
  'DZ-BT01/011': [
    ...replacesItself(),
    auto(
      when.placed('RC'),
      { if: (c) => c.personaRode, cost: [either([counterBlast(1)], [energyBlast(3)])] },
      function* (c) {
        const seen = c.top(3);
        const prompt = 'Choose up to one card to keep';
        const kept = yield* c.choose(seen, { upTo: true, intent: 'gain', verb: 'Keep', prompt });
        c.toBottom(seen.filter((u) => !kept.includes(u)));
        const [card] = kept;
        if (card === undefined || c.phase === 'battle') return;
        const [pick] = yield* c.option(c.name(card), ['Call it', 'Leave it on top of the deck']);
        if (pick === 0) yield* c.call(card);
      },
    ),
  ],
  // Battle Sister, Cocoa
  'DZ-BT06/015': [
    note(),
    auto(when.placed('RC'), { if: isOldSchool, cost: [move(1, 'hand', 'soul')] }, function* (c) {
      const charged = yield* topOrSoul(c, yield* takeOneOf(c, 2));
      if (charged) c.give(c.self, { power: 5000 }, 'turn');
    }),
    cont('RC/GC', (c) => {
      if (isOldSchool(c) && c.oppVgGrade >= 3 && oppRevealedTrigger(c))
        c.give(c.self, { power: 10_000, shield: 10_000 });
    }),
  ],
  // Obligator Dragon
  'DZ-BT02/032': [sendsOrderAhead()],
});
