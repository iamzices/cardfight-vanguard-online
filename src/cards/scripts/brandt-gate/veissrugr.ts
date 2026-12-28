import { act, auto, defineCards, note, when } from '#engine/abilities.ts';
import { custom, energyBlast, restSelf } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import { chooseAmong, thisBattle } from '../phrases.ts';

const VEISSRUGR: Filter = { has: 'Veissrugr' };
const FIRST = ['Roztnir', 'Garzorums', 'Helgvarr'];

/** "If your unit with "Mythisch" in its card name was put into deck this battle". */
const returnedThisBattle = (c: Query): boolean =>
  thisBattle(c).some(
    (e) =>
      e.type === 'moved' &&
      e.side === c.me &&
      e.circle !== null &&
      e.to === 'deck' &&
      c.is(e.uid, { has: 'Mythisch' }),
  );
/** Three cards with one of the first names each, one or more of them from the rear-guards. */
const reunited = (c: Query): Filter => ({
  unit: true,
  where: (uid) => FIRST.some((name) => c.is(uid, { has: name })),
});
const firstOf = (c: Query, uid: number): string | undefined => FIRST.find((name) => c.is(uid, { has: name }));
const reunion = custom(
  'Put 3 cards on the bottom of the deck',
  (c) => {
    const rears = c.rears(reunited(c));
    const all = [...rears, ...c.drop(reunited(c))];
    return rears.length > 0 && FIRST.every((name) => all.some((uid) => firstOf(c, uid) === name));
  },
  function* (c: Ctx) {
    const [first] = yield* c.choose(c.rears(reunited(c)), { intent: 'lose', verb: 'To the bottom' });
    if (first === undefined) return;
    const others = [...c.rears(reunited(c)), ...c.drop(reunited(c))].filter(
      (uid) => firstOf(c, uid) !== firstOf(c, first),
    );
    const two = yield* c.choose(others, {
      n: 2,
      intent: 'lose',
      verb: 'To the bottom',
      together: (a, b) => firstOf(c, a) !== firstOf(c, b),
    });
    c.paid.other.push(first, ...two);
    c.toBottom([first, ...two]);
  },
);

/** Veissrugr: Mythisch that come and go through the Moon Gate. */
export default defineCards({
  // Mythisch Machine Deity, "Mondgestirn" Angrbold
  'DZ-BT14/009': {
    partly: true,
    abilities: [
      auto(
        when.vanguardAttacks('order', (e, c) => c.is(e.uid, VEISSRUGR)),
        {
          text: 3,
          cost: [reunion],
          if: (c) => !returnedThisBattle(c),
        },
        (c) => c.flag(c.self, 'noCont', 'turn'),
      ),
    ],
  },
  // Moon Gate
  'DZ-BT07/081': [
    note(),
    act('order', { cost: [energyBlast(3), restSelf()] }, function* (c) {
      const mythisch: Filter = { unit: true, has: 'Mythisch', maxGrade: c.vgGrade };
      if (!c.vgIs({ ...VEISSRUGR, minGrade: 3 })) {
        yield* c.dig({ look: 7, filter: mythisch, into: 'call', others: 'shuffle' });
        return;
      }
      const prompt = 'Choose up to three units. You call one of them, and the others wait in the order zone.';
      const found = yield* chooseAmong(c, c.look(7), mythisch, { n: 3, prompt });
      const called = yield* c.callFrom(found, { upTo: true });
      c.toOrderZone(found.filter((uid) => !called.includes(uid)));
      c.shuffle();
    }),
  ],
});
