import { act, auto, defineCards, play, when } from '#engine/abilities.ts';
import { counterBlast, custom, energyBlast, moveSelf, retireSelf, soulBlast } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import { anyOf, byVanguard, moveFrom, notRegalis, sameName } from '../phrases.ts';
import { SET_ORDER } from './common.ts';

const BLITZ: Filter = { order: 'blitz' };

/** Single cards of Brandt Gate: too few of a line for a file of their own, or of no line at all. */
export default defineCards({
  // Aurora Battle Princess, Detain Seekler
  'D-BT06/045': {
    partly: true,
    abilities: [
      auto(when.own('retired'), { text: 2 }, function* (c) {
        const freed = yield* c.choose(c.prisoners(), {
          n: 2,
          by: 'opp',
          intent: 'gain',
          verb: 'Choose',
          prompt: 'Choose two of your cards in the Prison',
        });
        const them = c.asOpponent();
        for (const uid of freed) {
          const [pick] = c.is(uid, { unit: true })
            ? yield* them.option(c.name(uid), ['Call it', 'Put it into hand'])
            : [1];
          if (pick === 0) yield* them.call(uid);
          else them.toHand(uid);
        }
      }),
    ],
  },
  // Aurora Battle Princess, Welt Khipple
  'DZ-BT07/039': {
    partly: true,
    abilities: [
      auto(when.placed('RC'), { text: 1, idle: (c) => !c.hasPrison, cost: [energyBlast(3)] }, function* (c) {
        if (!c.hasPrison) return;
        const given = yield* c.choose(c.asOpponent().hand(), {
          upTo: true,
          by: 'opp',
          intent: 'lose',
          verb: 'Imprison',
          prompt: 'Imprison a card from your hand, or two units from your drop instead?',
        });
        if (given.length) c.imprison(given);
        else
          c.imprison(
            yield* c.choose(c.oppDrop({ unit: true }), { n: 2, by: 'opp', intent: 'lose', verb: 'Imprison' }),
          );
      }),
    ],
  },
  // Lady Fencer of Bipolar Nebula
  'D-BT11/FFR09': {
    partly: true,
    abilities: [
      auto(
        when.attackEnds('RC', (e, c) =>
          e.targets.some((uid) => c.is(uid, { where: (u) => c.card(u).circle === 'V' })),
        ),
        { text: 2, cost: [counterBlast(1), moveSelf('bind')] },
        (c) => {
          const wanted = c.drop(BLITZ).length ? anyOf(c, BLITZ, SET_ORDER) : BLITZ;
          const where = (uid: number): boolean => c.is(uid, wanted) && notRegalis(c)(uid);
          return c.search({ filter: { minGrade: 2, where }, into: 'hand' });
        },
      ),
    ],
  },
  // Assemblead Dragon
  'DZ-BT02/028': {
    partly: true,
    abilities: [
      auto(when.placed('RC'), { text: 1, cost: [soulBlast(2)] }, function* (c) {
        const alike = (uid: number): number[] => c.orderZone({ where: (other) => sameName(c, other, uid) });
        const three = c.orderZone({ ...SET_ORDER, where: (uid) => alike(uid).length >= 3 });
        const [pick] = yield* c.option(null, [
          'Search for a set order that the order zone has already',
          ...(three.length ? ['Counter-Charge 1'] : []),
        ]);
        if (pick === 1) c.counterCharge(1);
        else {
          const found = yield* c.choose(c.deck(SET_ORDER), { upTo: true, intent: 'gain', among: c.deck() });
          c.reveal(found);
          c.toHand(found.filter((uid) => alike(uid).length > 0));
          c.shuffle();
        }
      }),
    ],
  },
  // Innocent Monster in Paradise, Arkhite
  'DZ-BT03/009': {
    partly: true,
    abilities: [
      auto(
        when.event(
          'placed',
          'VC',
          (e, c) => e.side === c.me && e.circle !== 'V' && c.is(e.uid, { has: 'Monster' }),
        ),
        {
          text: 3,
          cost: [
            moveFrom(
              'Put a card from the order zone into drop',
              (c) => c.orderZone({ where: (uid) => !!c.event && sameName(c, uid, c.event.uid) }),
              'drop',
            ),
          ],
        },
        (c) => c.give(c.event!.uid, { power: 10_000 }, 'turn'),
      ),
    ],
  },
  // Lightning Heat Monster, Moeflash
  'DZ-BT05/093': {
    partly: true,
    abilities: [
      act(
        'RC',
        {
          text: 1,
          if: (c) => c.vgIs({ has: 'Eledglema', minGrade: 3 }),
          cost: [
            retireSelf(),
            custom(
              'Reveal 3 or more set orders',
              (c) => c.choosable(c.hand(SET_ORDER), 'name') >= 3,
              function* (c) {
                const cards = yield* c.choose(c.hand(SET_ORDER), {
                  any: true,
                  min: 3,
                  distinct: 'name',
                  intent: 'gain',
                });
                c.paid.reveal.push(...cards);
                c.reveal(cards);
              },
            ),
          ],
        },
        (c) => {
          c.toOrderZone(c.paid.reveal);
          c.draw();
        },
      ),
    ],
  },
  // Librate Wingman, Roubroy
  'DZ-BT14/058': {
    partly: true,
    abilities: [
      auto(
        when.chosen('RC', (e, c) => byVanguard(e, c, { has: 'Aelquilibra', minGrade: 3 })),
        {
          text: 3,
          limit: 'fight',
          if: (c) => c.is(c.self, { at: 'BC' }) && c.oppDamageCount <= 4 && c.personaRode,
        },
        (c) => c.dealDamage('opp', 1),
      ),
    ],
  },
  // Sharpened Fighting Spirit
  'DZ-BT01/107': [
    play({ cost: [energyBlast(2)] }, function* (c) {
      const targets = c.battle?.targets.filter((uid) => c.card(uid).side === c.me) ?? [];
      const unit = yield* c.choose(targets, { intent: 'help' });
      const spare = custom(
        'Discard up to 2 set orders',
        (x) => x.hand(SET_ORDER).length > 0,
        function* (x) {
          const cards = yield* x.choose(x.hand(SET_ORDER), { n: 2, min: 1, intent: 'lose', verb: 'Discard' });
          x.paid.discard.push(...cards);
          x.toDrop(cards);
        },
      );
      c.give(unit, { power: 10_000 }, 'battle');
      if (!(yield* c.mayPay([spare]))) return;
      const n = c.paid.discard.length;
      c.draw(n);
      c.give(unit, { power: 5000 * n }, 'battle');
    }),
  ],
  // Destined One of Scales, Aelquilibra
  'DZ-BT04/002': {
    partly: true,
    abilities: [
      act(
        'VC',
        { text: 2, limit: 'divine', if: (c) => c.oppVgGrade >= 3, cost: [counterBlast(1)] },
        function* (c) {
          c.give(yield* c.choose(c.rears(), { n: 2, intent: 'help' }), { power: 5000 }, 'turn');
          if (c.oppDamageCount > 4) return;
          // "The [Power] increase of trigger effects revealed for this effect's damage check gets -10000."
          const them = c.asOpponent();
          them.count('weakTriggers');
          yield* c.dealDamage('opp', 1);
          them.count('weakTriggers', -1);
        },
      ),
    ],
  },
});
