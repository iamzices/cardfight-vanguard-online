import { act, auto, defineCards, note, when } from '#engine/abilities.ts';
import { counterBlast, discard, either, soulBlast } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import {
  byVanguard,
  isNewName,
  moveFrom,
  onlyRiddenFrom,
  perform,
  removeKin,
  retireOne,
  standRears,
  takeOneOf,
  topOrSoul,
  wasStood,
} from '../phrases.ts';

const ALMAJESTAR: Filter = { has: 'Almajestar' };
const ASTROEA: Filter = { has: 'Astroea' };
const TRIGGER: Filter = { trigger: true };
const CRITICAL: Filter = { trigger: 'critical' };

/** How many [Critical] triggers shine in your bind zone. */
const stars = (c: Query): number => c.bind({ ...CRITICAL, up: true }).length;
/** Whether there will be none in the bind zone, even after those from the soul are bound. */
const starless = (c: Query): boolean => !stars(c) && !c.soul(CRITICAL).length;
const starPairs = (c: Query): number => Math.floor(stars(c) / 2);

/**
 * "This cost can be paid with "bind a rear-guard"", for a grade 3 or greater vanguard and as long as no card of
 * this name has bound one of your cards this turn.
 */
const bindRear = moveFrom(
  'Bind a rear-guard',
  (c) => {
    const bound = c.past('moved', (e) => e.to === 'bind' && e.side === c.me && e.by?.def === c.ref.def);
    return c.vgGrade >= 3 && !bound.length ? c.rears() : [];
  },
  'bind',
);

/** Astroea: fuel the soul with trigger units, and let bound criticals pile up into an unstoppable attack. */
export default defineCards({
  // Almajestar, Astroea=Unica. Which effects happen is settled once the criticals have been bound.
  'D-BT09/004': [
    auto(
      when.event(
        'moved',
        'VC',
        (e, c) =>
          e.from === 'soul' &&
          e.to === 'drop' &&
          e.by?.cost === true &&
          e.by.uid === c.self &&
          c.is(e.uid, TRIGGER),
      ),
      function* (c) {
        c.give(yield* c.choose(c.units(), { intent: 'help' }), { power: 5000 }, 'turn');
      },
    ),
    auto(when.attacksVanguard('VC'), { idle: starless, cost: [soulBlast(3)] }, function* (c) {
      c.toBind(c.paid.soul.filter((uid) => c.is(uid, CRITICAL)));
      const count = stars(c);
      if (count >= 1) yield* retireOne(c);
      if (count >= 2) c.give(c.self, { critical: 1 }, 'battle');
      if (count >= 3) c.give(c.self, { drive: 1 }, 'battle');
    }),
  ],
  // Airam Capricornus
  'D-BT09/069': [
    auto(when.boosts(), { if: (c) => c.vgIs(ALMAJESTAR) }, function* (c) {
      const inHand = c.hand(TRIGGER);
      const [card] = yield* c.choose([...inHand, ...c.drop(TRIGGER)], {
        upTo: true,
        intent: 'gain',
        verb: 'To soul',
        prompt: 'Put a trigger unit into your soul; if it comes from your hand, draw a card',
      });
      if (card === undefined) return;
      c.toSoul(card);
      if (inHand.includes(card)) c.draw();
    }),
  ],
  // Xeno Almajestar, Astroea=Bico Masques
  'D-BT10/005': [
    onlyRiddenFrom({ ...ASTROEA, grade: 3 }),
    act('VC', { cost: [removeKin('Astroea')], limit: 'turn' }, function* (c) {
      yield* retireOne(c);
      c.give(c.self, { drive: 1 }, 'turn');
    }),
    auto(when.attacks('VC'), { cost: [counterBlast(1), soulBlast(3)] }, function* (c) {
      c.toBind(c.paid.soul.filter((uid) => c.is(uid, CRITICAL)));
      const unit = yield* standRears(c);
      c.give([...unit, c.self], { power: 5000 * starPairs(c) }, 'turn');
    }),
  ],
  // Griffith Chimaera
  'DZ-BT02/049': [
    auto(when.placed('RC'), { if: (c) => c.vgIs(ALMAJESTAR), cost: [discard(1)] }, function* (c) {
      yield* topOrSoul(c, yield* takeOneOf(c, 2));
      c.give(c.self, { power: 5000 }, 'turn');
    }),
  ],
  // Stjerneborg Chimaera
  'DZ-BT05/024': [
    auto(when.placed('RC'), { if: (c) => c.vgIs(ALMAJESTAR) }, function* (c) {
      const put = yield* c.choose(c.drop(), { upTo: true, intent: 'gain' });
      c.toSoul(put);
      if (c.vgGrade >= 3 && put.some((uid) => c.is(uid, TRIGGER))) c.give(c.self, { power: 5000 }, 'turn');
    }),
    auto(
      when.stands((e, c) => byVanguard(e, c, ASTROEA)),
      { if: (c) => stars(c) >= 4 },
      (c) => c.give(c.self, { critical: 1 }, 'turn'),
    ),
  ],
  // Mage of Self-virtue, Zelriteous. "Then, …" depends on the sentence before it, so the [Critical] too needs a
  // grade 3 or greater vanguard on the other side.
  'DZ-BT13/035': [
    note(),
    act(
      'drop',
      {
        if: (c) => c.vgIs(ALMAJESTAR) && isNewName(c),
        cost: [either([counterBlast(1)], [bindRear])],
      },
      (c) => c.call(c.self),
    ),
    auto(
      when.attacks('RC', (_, c) => c.vgIs(ALMAJESTAR)),
      (c) => {
        if (c.oppVgGrade < 3) {
          c.give(c.self, { power: 5000 }, 'battle');
          return;
        }
        const stood = wasStood(c, (e) => byVanguard(e, c));
        c.give(c.self, { power: 15_000, critical: stood ? 1 : 0 }, 'battle');
      },
    ),
  ],
  // Almajest Celestage
  'DZ-BT16/T01': [
    act(
      'order',
      {
        if: (c) => c.vgIs(ALMAJESTAR),
        limit: 'turn',
        cost: [
          moveFrom(
            'Put a critical trigger into the order zone',
            (c) => [...c.rears(CRITICAL), ...c.hand(CRITICAL)],
            'order',
          ),
        ],
      },
      function* (c) {
        const fromHand = c.past(
          'moved',
          (e) => c.paid.other.includes(e.uid) && e.from === 'hand' && e.to === 'order',
        );
        yield* perform(c, {
          'Draw a card': !fromHand.length && (() => void c.draw()),
          'Draw two cards': fromHand.length > 0 && (() => void c.draw(2)),
          'Search the deck for a Crimson Moon card': () =>
            c.search({ filter: { tag: 'crimson moon' }, into: 'hand' }),
        });
      },
    ),
  ],
});
