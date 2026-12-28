import { auto, defineCards, when } from '#engine/abilities.ts';
import { counterBlast, either, energyBlast, onlyIf } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import { byVanguard, perform } from '../phrases.ts';

/** "If this unit was placed by the ability of your heart with "Nightrose" in its card name". */
const byHeart = (c: Ctx): boolean => {
  const by = c.event?.type === 'placed' ? c.event.by : null;
  return by !== null && c.hearts({ has: 'Nightrose' }).includes(by.uid);
};

/** Nightrose: ghosts that come out of the drop zone for a turn. */
export default defineCards({
  // The crest: Vampire Princess of Night Fog, Nightrose
  'DZ-SS03/T01': {
    partly: true,
    abilities: [
      auto(
        when.event(
          'moved',
          'crest',
          (e, c) =>
            e.side === c.me &&
            e.from === 'deck' &&
            e.to === 'drop' &&
            byVanguard(e, c) &&
            // Once for all of them
            e.together.length >= 3 &&
            e.together[0] === e.uid,
        ),
        { text: 4 },
        function* (c) {
          const from = c.on('moved').together.filter((uid) => c.card(uid).zone === 'drop');
          c.toBottom(yield* c.choose(from, { upTo: true, intent: 'arrange', verb: 'To the bottom' }));
        },
      ),
    ],
  },
  // Ransack Shade
  'DZ-BT15/019': {
    partly: true,
    abilities: [
      auto(
        when.placed('RC', (_, c) => c.phase === 'ride' || c.phase === 'main'),
        {
          text: 2,
          if: (c) => c.vgIs({ clan: 'Granblue' }),
          cost: [either([counterBlast(1)], [onlyIf(byHeart, energyBlast(3))])],
        },
        (c) =>
          perform(c, {
            'Draw a card': () => void c.draw(),
            'Call a card from drop': c.vgGrade >= 3 && (() => c.callFrom(c.drop())),
          }),
      ),
    ],
  },
});
