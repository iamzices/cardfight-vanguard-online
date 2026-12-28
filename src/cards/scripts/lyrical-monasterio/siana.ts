import { act, auto, cont, defineCards, when } from '#engine/abilities.ts';
import { counterBlast, energyBlast, move, moveSelf, soulBlast } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import {
  alsoRegardedAs,
  anyOf,
  callOrTake,
  chooseAmong,
  isNewName,
  rodeOn,
  rodeUponBy,
  takeFromDrop,
} from '../phrases.ts';

const SIANA: Filter = { has: 'Siana' };
const EYES = 'Gorgon Eyes, Siana';
const TRIGGER: Filter = { trigger: true };

/** "Your opponent's front row rear-guards". */
const oppFront = (c: Query): number[] => c.oppRears({ row: 'front' });
/** "For each of your opponent's open front row (RC)". */
const openFront = (c: Query): number => c.oppOpen('front').length;

/** "If your opponent's (GC) and front row (RC) have a total of two or less units, … [Critical] +1/drive +1." */
const gaze = () =>
  cont('VC', (c) => {
    if (c.oppGuardians().length + oppFront(c).length <= 2) c.give(c.self, { critical: 1, drive: 1 });
  });

/**
 * "At the end of the battle this unit was attacked by a rear-guard, if no cards were put on (GC) this battle,
 * your opponent chooses a card from their hand, and they may discard it. If they did not discard a card, bind
 * the rear-guard that attacked."
 */
const petrify = () =>
  auto(
    when.event(
      'battleEnded',
      'VC',
      (e, c) => e.side === c.opp && e.targets.includes(c.self) && e.uid !== c.oppVg,
    ),
    { if: (c) => c.on('battleEnded').guards === 0 },
    function* (c) {
      const { uid } = c.on('battleEnded');
      const discarded = yield* c.choose(c.asOpponent().hand(), {
        by: 'opp',
        upTo: true,
        intent: 'lose',
        verb: 'Discard',
        prompt: `Discard a card, or ${c.name(uid)} is bound`,
      });
      c.toDrop(discarded);
      if (!discarded.length) c.toBind(uid);
    },
  );

/** Siana: a wall that petrifies attackers, and an empty front row before her makes her strike harder. */
export default defineCards({
  // Gorgon Eyes, Siana
  'D-LBT04/002': [
    gaze(),
    auto(when.attacked('VC'), { cost: [move(1, 'hand', 'soul', TRIGGER)] }, (c) =>
      c.give(c.self, { power: 15_000 }, 'battle'),
    ),
    petrify(),
  ],
  // Jack o' Parade, Theretheas
  'D-LBT04/010': [
    auto(when.placed('RC'), function* (c) {
      const prompt = "Choose up to one rear-guard to return to your opponent's hand";
      c.toHand(yield* c.choose(oppFront(c), { upTo: true, intent: 'harm', verb: 'Return', prompt }));
    }),
    auto(
      when.attacksVanguard('RC'),
      { if: (c) => c.vgIs(SIANA), idle: (c) => !openFront(c), cost: [counterBlast(1)] },
      (c) => {
        const power = 5000 * openFront(c);
        c.give(c.self, { power }, 'battle');
        if (power >= 10_000) c.draw();
      },
    ),
  ],
  // Prepared for the Heat, Siana
  'D-LBT04/059': [
    petrify(),
    auto(rodeUponBy({ ...SIANA, grade: 3 }), (c) => takeFromDrop(c, anyOf(c, TRIGGER, { order: 'blitz' }))),
  ],
  // Second Snake's Opinion, Siana
  'D-LBT04/077': [
    petrify(),
    auto(rodeUponBy({ ...SIANA, grade: 2 }), { cost: [soulBlast(1)] }, (c) => {
      c.draw();
      c.toHand(oppFront(c));
    }),
  ],
  // Gorgon Gift, Siana
  'DZ-LBT02/003': [
    ...alsoRegardedAs(EYES, 0),
    auto(rodeOn({ name: EYES }), function* (c) {
      const unit: Filter = { normal: true, sentinel: false };
      const [card] = yield* chooseAmong(c, c.top(5), anyOf(c, unit, { order: 'blitz' }));
      if (card !== undefined) yield* callOrTake(c, card, unit);
      c.shuffle();
    }),
    gaze(),
    auto(when.turnEnds('VC'), (c) => {
      // "Original card name", so another copy of this card does not count. All that fit are the same card.
      const [eyes] = c.soul({ where: (u) => c.name(u) === EYES });
      if (eyes !== undefined) c.ride(eyes, { rest: true });
    }),
  ],
  // Build a Snowman, Whiero
  'DZ-LBT02/041': [
    act('drop', { if: (c) => isNewName(c) && !oppFront(c).length, cost: [energyBlast(3)] }, (c) =>
      c.call(c.self, { give: { power: 2000 } }),
    ),
    act('RC', { if: (c) => c.name(c.vg) === EYES, cost: [moveSelf('soul')] }, function* (c) {
      const normalRide = c.past('placed', (e) => e.side === c.me && e.how === 'ride').length > 0;
      const rode = yield* c.search({ filter: { name: 'Gorgon Gift, Siana' }, into: 'ride' });
      if (rode.length && !normalRide && !c.personaRode) c.personaRide();
    }),
  ],
  // Possibly Embarrassed? Araheil
  'DZ-LBT02/058': [
    auto(
      {
        on: ['placed', 'guarded'],
        self: true,
        where: 'RC/GC',
        test: (e) => (e.type === 'placed' || e.type === 'guarded') && ['hand', 'deck'].includes(e.from),
      },
      function* (c) {
        const siana = yield* c.chooseOne(c.drop({ ...SIANA, unit: true }), { upTo: true, intent: 'gain' });
        if (siana === null) return;
        const [way] = yield* c.option(c.name(siana), [
          'Put it into soul',
          'Put it on the bottom of the deck',
        ]);
        if (way === 0) c.toSoul(siana);
        else c.toBottom(siana);
      },
    ),
  ],
});
