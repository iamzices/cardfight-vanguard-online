import { act, auto, defineCards, when } from '#engine/abilities.ts';
import { custom, discard, moveSelf } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import { type Circle, REAR_CIRCLES, type RearCircle } from '#engine/types.ts';
import { anyOf, moveFrom, unmarkedRears } from './phrases.ts';

const DRAGONTREE = 'Dragontree';
const CALAMITY: Filter = { tag: 'calamity' };
const BLESSING: Filter = { tag: 'blessing' };

/** "Choose one of your (RC), and put a Dragontree marker", on one of these circles. */
function* plant(c: Ctx, circles: readonly RearCircle[] = REAR_CIRCLES): Flow<Circle | null> {
  const circle = yield* c.chooseCircle('me', 'Put a Dragontree marker on which circle?', circles);
  if (circle) c.addMarker('me', circle, DRAGONTREE);
  return circle;
}
/** "Search your hand or deck for up to one …, ride it as [Stand], and if you searched your deck, shuffle your deck." */
function* emerge(c: Ctx, name: string): Flow<boolean> {
  const found = yield* c.choose([...c.hand({ name }), ...c.deck({ name })], {
    upTo: true,
    intent: 'gain',
    verb: 'Ride',
    prompt: `Ride ${name}?`,
  });
  const [tree] = found;
  if (tree !== undefined) c.ride(tree);
  c.shuffle();
  return tree !== undefined && c.vg === tree;
}
/**
 * "Choose a face up Calamity card from your ride deck, and remove it. If you did not remove a card, choose a trigger
 * from your ride deck, activate all of its effects, remove it, and [Stand] all of your rear-guards on (RC) with a
 * Dragontree marker."
 */
const devour = (text: number, trigger: Filter) =>
  auto(when.attacksVanguard('VC'), { text, limit: 'turn' }, function* (c) {
    const calamity = yield* c.choose(c.rideDeck({ ...CALAMITY, up: true }), {
      intent: 'lose',
      verb: 'Remove',
    });
    c.remove(calamity);
    if (calamity.length) return;
    const [end] = yield* c.choose(c.rideDeck(trigger), { intent: 'gain', verb: 'Reveal' });
    if (end !== undefined) {
      c.reveal(end);
      yield* c.activateTrigger(end);
      c.remove(end);
    }
    c.stand(c.rears({ marked: DRAGONTREE }));
  });

/** What Sephirogila feeds on. */
const fuel = (c: Query): number[] => {
  const kind = anyOf(c, { has: DRAGONTREE }, { name: 'Masque of Hydragrum' });
  return [...c.hand(kind), ...c.drop(kind)];
};

/** The Dragontrees: they grow from a seed, and what they feed on lies in the ride deck. */
export default defineCards({
  // Griphosid
  'D-BT09/097': {
    partly: true,
    abilities: [
      auto(when.phaseStarts('main', 'VC'), { text: 2 }, function* (c) {
        c.toSoul(yield* c.choose(c.rideDeck(CALAMITY), { intent: 'gain', verb: 'To soul' }));
        const back = (q: Query): number[] =>
          q.soul({ ...CALAMITY, where: (uid) => q.card(uid).home === 'ride' });
        const price = custom(
          'Put 3 cards into the ride deck',
          (x) => back(x).length >= 3,
          function* (x) {
            const cards = yield* x.choose(back(x), { n: 3, intent: 'arrange' });
            x.g.move(cards, 'ride', { by: x.cause });
          },
        );
        if (!(yield* c.mayPay([price]))) return;
        if (!(yield* emerge(c, 'Dragontree of Ecliptic Decimation, Griphogila'))) return;
        const first = yield* plant(c);
        yield* plant(
          c,
          REAR_CIRCLES.filter((circle) => circle !== first),
        );
      }),
    ],
  },
  // Dragontree of Ecliptic Decimation, Griphogila
  'D-BT09/016': { partly: true, abilities: [devour(2, { trigger: 'over' })] },
  // Supreme Dragontree of Annihilation, Griphogila Vartex
  'D-BT13/016': { partly: true, abilities: [devour(4, { trigger: true })] },
  // Gripho Eschatologui
  'D-BT13/T01': [
    auto(when.phaseStarts('main', 'order'), { may: true }, function* (c) {
      const [found] = yield* c.choose(c.deck({ trigger: true }), {
        upTo: true,
        intent: 'gain',
        among: c.deck(),
      });
      if (found !== undefined) c.g.move([found], 'ride', { by: c.cause });
      c.shuffle();
      if (found !== undefined) yield* c.callFrom(c.drop({ race: 'Hydragrum', unit: true }), { upTo: true });
    }),
    act('order', { cost: [discard(1, { has: 'Griphogila' })], limit: 'turn' }, function* (c) {
      c.draw();
      yield* plant(c);
      const toll = custom(
        'Put the top card into the damage zone',
        (x) => x.deck().length > 0,
        (x) => x.g.move(x.top(1), 'damage', { by: x.cause, up: false }),
      );
      if (yield* c.mayPay([toll]))
        c.remove(yield* c.choose(c.rideDeck({ ...CALAMITY, up: true }), { intent: 'gain', verb: 'Remove' }));
    }),
  ],
  // Sephirosid
  'DZ-BT07/151': {
    partly: true,
    abilities: [
      auto(when.phaseStarts('main', 'VC'), { text: 2 }, function* (c) {
        c.toSoul(yield* c.choose(c.rideDeck(BLESSING), { upTo: true, intent: 'gain', verb: 'To soul' }));
        if (c.vgGrade === 1) {
          const crest = yield* c.choose(c.rideDeck({ name: 'Energy Generator' }), {
            upTo: true,
            intent: 'gain',
          });
          c.g.move(crest, 'crest', { by: c.cause });
          if (crest.length && c.wentSecond) c.energyCharge(3);
        }
        if (c.vgGrade !== 3 || !(yield* emerge(c, 'Dragontree of Advent, Sephirogila'))) return;
        const free = unmarkedRears(c, DRAGONTREE);
        if (free.length) yield* plant(c, free);
      }),
    ],
  },
  // Dragontree of Advent, Sephirogila
  'DZ-BT07/019': {
    partly: true,
    abilities: [
      act(
        'VC',
        {
          text: 3,
          limit: 'turn',
          cost: [moveFrom('Bind a card from hand or drop', fuel, 'bind')],
        },
        (c) => {
          const n = c.marked(DRAGONTREE).length;
          c.energyCharge(n);
          c.give(c.self, { power: 5000 * n, ...(n >= 5 && { drive: 1 }) }, 'turn');
        },
      ),
    ],
  },
  // Dragontree Wretch, Eleme Daat
  'DZ-BT12/017': {
    partly: true,
    abilities: [
      act('drop', { text: 2, idle: (c) => !c.vgIs({ has: 'Masques' }), cost: [moveSelf('removed')] }, (c) => {
        if (c.vgIs({ has: 'Masques' })) c.count('spared');
      }),
    ],
  },
});
