import { act, auto, defineCards, when } from '#engine/abilities.ts';
import { counterBlast, retireSelf } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';

const ARMS: Filter = { tag: 'arms' };
const spares = (c: Query): number[] => [...c.hand(ARMS), ...c.drop(ARMS)];

/** Bavsargra: a maiden with a sword in one hand and a shield in the other. */
export default defineCards({
  // Sealed Blaze Dragon, Samahdi
  'D-BT07/018': {
    partly: true,
    abilities: [
      act(
        'RC',
        {
          text: 2,
          if: (c) => c.beside('arms').length > 0,
          idle: (c) => !spares(c).length,
          cost: [retireSelf()],
        },
        function* (c) {
          const armed = c.arm(yield* c.choose(spares(c), { intent: 'gain', verb: 'Arm' }));
          if (armed.length) c.count('cannotArm');
        },
      ),
    ],
  },
  // Vairlord
  'D-BT12/FFR02': {
    partly: true,
    abilities: [
      auto(
        when.placedBy(['dress'], 'RC'),
        { text: 2, idle: (c) => !spares(c).length, cost: [counterBlast(1)] },
        function* (c) {
          const cards = yield* c.choose(spares(c), { n: 2, upTo: true, intent: 'gain', verb: 'Choose' });
          const [first] = yield* c.choose(cards, { intent: 'gain', verb: 'Arm' });
          if (first !== undefined) c.arm([first]);
          c.toSoul(cards.filter((uid) => uid !== first));
        },
      ),
    ],
  },
  // Sealed Blaze of Arbitration, Bavsargra Aksayya
  'DZ-BT07/001': {
    partly: true,
    abilities: [
      auto(
        when.custom('armed', 'VC', (e, c) => e.side === c.me),
        { text: 4, limit: 'turn' },
        function* (c) {
          c.energyCharge(1);
          const [card] = yield* c.choose(c.drop({ maxGrade: 1 }), {
            intent: 'call',
            verb: 'Call',
          });
          if (card === undefined) return;
          const moons = c.is(card, { has: 'Vairlord' }) ? c.rears({ name: 'Trickmoon' }) : [];
          const [moon] = moons.length
            ? yield* c.choose(moons, {
                upTo: true,
                intent: 'help',
                verb: 'Choose',
                prompt: 'overDress it on a Trickmoon?',
              })
            : [];
          if (moon === undefined) yield* c.call(card);
          else c.g.place(card, c.me, c.card(moon).circle!, 'dress', { onto: [moon], by: c.cause });
        },
      ),
    ],
  },
});
