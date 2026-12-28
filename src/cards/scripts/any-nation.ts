/** Cards that belong to no nation, tokens, crests and markers. */
import type { MarkerEffect } from '#engine';
import {
  type Ability,
  act,
  additionalEffect,
  auto,
  cont,
  defineCards,
  note,
  play,
  when,
} from '#engine/abilities.ts';
import {
  counterBlast,
  discard,
  energyBlast,
  moveSelf,
  restSelf,
  reveal,
  soulBlast,
  unless,
} from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import type { Side } from '#engine/types.ts';
import { helpAttacked } from './phrases.ts';

/** "Choose one of your units, and it cannot be hit until end of that battle." */
function* protectOne(c: Ctx): Flow {
  const prompt = 'Choose a unit that cannot be hit';
  c.flag(yield* c.choose(c.units(), { intent: 'help', verb: 'Protect', prompt }), 'cannotBeHit', 'battle');
}

const MASQUES: Filter = { has: 'Masques', grade: 3, without: 'cannotBeRidden' };

/** Whether a player has a card in the crest zone other than "Energy Generator". */
const crested = (c: Query, side: Side): boolean =>
  c.g.s.players[side].crest.some((uid) => c.def(uid).name !== 'Energy Generator');
const hasOtherCrest = (c: Query): boolean => crested(c, c.opp);
const hasOwnCrest = (c: Query): boolean => crested(c, c.me);
/** The gift for riding from the ride deck. Its paragraphs are the same on the token and on the card. */
const personaShield = (): Ability[] => [
  play(function* (c) {
    yield* helpAttacked(c, hasOtherCrest(c) ? 15_000 : 10_000);
    c.rule('me', { ordersPerTurn: 2 }, 'turn');
  }),
  cont('hand', (c) => {
    if (c.myTurn) c.flag(c.self, 'staysInHand');
  }),
];
const rodeFromRideDeck = (c: Query): boolean =>
  c.past('placed', (e) => e.side === c.me && e.circle === 'V' && e.from === 'ride').length > 0;

/** Cards that any nation can play. */
export default defineCards({
  // Energy Generator
  'DZ-TD01/005': [
    auto(
      when.event('placed', 'ride', (e, c) => e.side === c.me && e.circle === 'V'),
      { ahead: true },
      (c) => {
        c.g.move([c.self], 'crest', { by: c.cause });
        if (c.wentSecond) c.energyCharge(3);
      },
    ),
    cont('crest', (c) => c.rule('me', { maxEnergy: 10 })),
    auto(when.phaseStarts('ride', 'crest'), { ahead: true }, (c) => c.energyCharge(3)),
    act('crest', { cost: [energyBlast(7)], limit: 'turn' }, (c) => void c.draw()),
  ],
  // Elementaria Sanctitude
  'D-SS08/023': [
    note(),
    note(),
    play(
      { if: (c) => c.vgGrade <= 3, cost: [unless((c) => c.hasTripleDrive(c.oppVg), discard(1))] },
      function* (c) {
        yield* protectOne(c);
        c.remove(c.self);
      },
    ),
  ],
  // Protection: Twincast
  'DZ-BT03/043': [
    play((c) => helpAttacked(c, 10_000)),
    note(),
    auto(
      when.event('attacked', 'drop', (e, c) => e.side === c.opp),
      { cost: [moveSelf('removed')] },
      function* (c) {
        const unit = yield* c.chooseOne(c.battle?.targets ?? [], { intent: 'help' });
        if (unit !== null) c.give(unit, { power: 5000 * c.grade(unit) }, 'battle');
      },
    ),
  ],
  // Masque of Hydragrum
  'D-BT10/036': [
    play((c) =>
      c.dig({
        look: 5,
        filter: { unit: true, has: ['Dragontree', 'Masques'] },
        into: 'hand',
        others: 'shuffle',
      }),
    ),
    act(
      'drop',
      {
        text: 1,
        if: (c) => c.vgIs({ grade: 3 }) && !c.vgIs({ has: 'Masques' }),
        cost: [reveal(1, 'hand', MASQUES)],
      },
      (c) => {
        c.ride(c.paid.reveal[0]!);
        c.toSoul(c.self);
        if (c.oppVgGrade >= 3 && !c.personaRode) c.personaRide();
      },
    ),
  ],
  // The SYSTEM CODE: X-ceed token
  'DZ-BT14/T02': {
    partly: true,
    abilities: [
      auto(
        when.event('moved', 'order', (e, c) => e.side === c.me && e.to === 'damage' && !c.myTurn),
        { text: 2 },
        function* (c) {
          const { event } = c;
          c.toGauge(yield* c.choose(c.drop(), { intent: 'gain' }), 'AutoMOD');
          const checked = event?.type === 'moved' && event.from === 'trigger' && !c.def(event.uid).trigger;
          if (checked || c.gauges('AutoMOD').length >= 4) c.give(c.vg, { power: 5000 }, 'turn');
        },
      ),
    ],
  },
  // Momokke
  'D-BT05/T01': {
    partly: true,
    abilities: [
      cont(
        'RC',
        (c) => {
          const near = c.sameColumn(c.self).some((uid) => c.is(uid, { has: 'Radylina' }));
          if (c.vgIs({ tag: 'glitter', has: 'Rorowa' }) && near) c.flag(c.self, 'attacksFromBack');
        },
        { text: 2 },
      ),
    ],
  },
  // Persona Shield
  'TOKEN/persona-shield': personaShield(),
  // Primordial Heartblaze
  'DZ-BT09/018': {
    partly: true,
    abilities: [
      cont('drop', (c) => c.flag(c.self, 'playableFromPile'), { text: 0 }),
      play({ if: (c) => c.g.clan(c.vg) !== undefined }, (c) => {
        if (c.vgIs({ persona: true }) && !c.rodeThisTurn) {
          c.remove(c.self);
          c.personaRide();
        }
        c.rule('me', { rideOnly: [{ has: [] }], noPersonaRide: true }, 'turn');
      }),
      cont(
        'hand/drop',
        (c) => {
          if (c.g.clan(c.vg) !== undefined) c.flag(c.self, 'paysForStride');
        },
        { text: 1 },
      ),
    ],
  },
  // Persona Shield, as an order that can be put into a deck
  'D-PR/772': personaShield(),
  // Forbidoll Surrogate
  'D-SS05/003': [
    play(function* (c) {
      const kind: Filter = { unit: true, grade: [3, 4] };
      const cards = yield* c.choose([...c.deck(kind), ...c.drop(kind)], {
        n: 2,
        upTo: true,
        distinct: 'name',
        intent: 'gain',
      });
      c.reveal(cards);
      yield* c.call(cards.filter((uid) => c.grade(uid) === 3));
      c.toHand(cards.filter((uid) => c.grade(uid) === 4));
      c.shuffle();
    }),
  ],
  // Evergreen Transphere
  'D-SS05/004': {
    abilities: [
      play({ cost: [soulBlast(1)] }, function* (c) {
        c.give(yield* c.choose(c.units(), { intent: 'help' }), { power: 25_000 }, 'battle');
        c.grant(c.vg, 'dims', 'turn');
      }),
    ],
    grants: {
      dims: cont('VC', (c) =>
        c.give(c.oppUnits({ where: (uid) => c.power(uid) >= 100_000_000 }), { critical: -1 }),
      ),
    },
  },
  // Bracing Angel Ladder
  'D-SS12/045': {
    abilities: [
      play((c) => {
        c.draw();
        c.toSoul(c.self);
        c.gain('ladder', 'opponentTurn');
        c.gain('shelter', 'opponentTurn');
      }),
    ],
    grants: {
      ladder: cont('VC', (c) => void (c.myTurn && c.give(c.vanguards, { power: 5000 }))),
      shelter: cont('VC', (c) => c.flag(c.rears(), 'resist', 'immovable')),
    },
  },
  // Planetary Replication
  'DZ-BT16/020': {
    partly: true,
    abilities: [
      cont('hand/deck/drop/soul/bind', (c) => c.flag(c.self, 'playedOnly'), { text: 1 }),
      auto(when.movedTo('order'), { text: 2 }, (c) => {
        c.draw();
        c.g.modify({ on: [c.self], flags: ['losesRegalis'] }, 'fight', c.me);
      }),
      act('order', { text: 3, cost: [restSelf()] }, function* (c) {
        const [card] = c.reveal(c.top(1));
        if (card === undefined) return;
        const [pick] = yield* c.option(c.name(card), ['Leave it on top of the deck', 'Discard it']);
        if (pick === 1) c.toDrop(card);
        else c.g.leaveOpen(card);
      }),
    ],
  },
  // Spiritual King of Brightsky, Meridzanblia
  'DZ-SS01/001': [
    additionalEffect(function* (c) {
      const open = c.oppOpen().length + (c.oppGuardians().length ? 0 : 1);
      const most = Math.floor(open / 2);
      const [n = 0] = most
        ? yield* c.option(
            'Draw how many cards?',
            Array.from({ length: most + 1 }, (_, i) => `${most - i}`),
          )
        : [0];
      c.draw(most - n);
      c.retire([...c.oppRears(), ...c.oppGuardians()]);
    }),
  ],
  // Elementaria Sanctitude
  'DZ-SS01/004': [
    note(),
    note(),
    play({ if: (c) => !hasOwnCrest(c), cost: [unless(hasOtherCrest, discard(1))] }, function* (c) {
      yield* protectOne(c);
      c.remove(c.self);
    }),
  ],
  // Shroud in Darkness
  'DZ-SS07/019': [
    play({ cost: [unless((c) => !rodeFromRideDeck(c), counterBlast(1))] }, function* (c) {
      const called = yield* c.callFrom(c.drop({ normal: true, sentinel: false, maxGrade: c.vgGrade }), {
        n: 2,
        upTo: true,
        distinct: 'name',
        together: (a, b) => c.grade(a) + c.grade(b) <= c.vgGrade,
        prompt: `Choose up to two units, adding up to grade ${c.vgGrade} or less`,
      });
      if (called.length <= 1) c.toSoul(c.self);
    }),
  ],
});

/** Markers that lie on circles and work by themselves. */
export const MARKERS: Record<string, MarkerEffect> = {
  Dragontree: (c, circles) => {
    if (c.myTurn && c.vgIs({ has: ['Dragontree', 'Masques'] }))
      c.give(c.allUnits({ at: circles }), { power: 5000 });
  },
  'X-ceed NET': (c, circles) => {
    if (!c.vgIs({ has: 'Impauldio' })) return;
    const units = c.allUnits({ at: circles });
    c.grant(units, { def: 'MARKER/x-ceed-net', key: 'home' });
    if (c.myTurn) c.give(units, { power: 5000 * Math.floor(c.gauges('AutoMOD').length / 2) });
  },
};
