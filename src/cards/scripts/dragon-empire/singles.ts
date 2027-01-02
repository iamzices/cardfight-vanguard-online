import { act, auto, type Cost, cont, defineCards, later, play, when } from '#engine/abilities.ts';
import {
  counterBlast,
  custom,
  discard,
  moveSelf,
  restSelf,
  retire,
  soulBlast,
  unless,
} from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import { payable } from '#engine/paying.ts';
import { columnOf } from '#engine/types.ts';
import { byVanguard, dragonsInDrop, sameName } from '../phrases.ts';

const RADYLINA: Filter = { has: 'Radylina' };
const MOMOKKE: Filter = { name: 'Momokke', token: true };
const GRHY: Filter = { has: 'Grhy' };
const AUNDRA: Filter = { has: 'Aundra' };
const VERMILLION: Filter = { has: 'Vermillion', clan: 'Narukami' };
const MOONFLOWER: Filter = { has: 'Moonflower' };
/** "Put up to three cards with "Moonflower" in their card names on the bottom of the deck in any order". */
const threeFlowers = custom(
  'Put up to 3 cards on the bottom of the deck',
  () => true,
  function* (c) {
    const drop = c.drop({ ...MOONFLOWER, not: c.paid.soul });
    const cards = yield* c.choose([...drop, ...c.soul(MOONFLOWER), ...c.hand(MOONFLOWER)], {
      n: 3,
      min: 0,
      intent: 'arrange',
      verb: 'To the bottom',
      each: true,
    });
    c.paid.other.push(...cards);
    c.reveal(cards.filter((uid) => c.card(uid).zone === 'hand'));
    c.toBottom(cards);
  },
);
const BACK_OF = { L: 'BL', C: 'BC', R: 'BR' } as const;

/** Single cards of the Dragon Empire: too few of a line for a file of their own, or of no line at all. */
export default defineCards({
  // Undoubting Flame Sword, Radylina
  'D-BT08/011': {
    partly: true,
    abilities: [
      auto(
        when.event('battleEnded', 'hand', (e, c) => e.side === c.me && c.is(e.uid, RADYLINA)),
        {
          text: 2,
          if: (c) => c.vgIs({ tag: 'glitter', has: 'Rorowa' }) && c.oppVgGrade >= 3,
          cost: [retire(1, RADYLINA), retire(1, MOMOKKE)],
        },
        function* (c) {
          // Paid last. In the drop zone it may no longer be called Momokke.
          const { power } = c.valuesPaid(c.paid.retire.at(-1)!);
          c.give(yield* c.call(c.self), { power }, 'fight');
        },
      ),
    ],
  },
  // Shell-breaking Wings, Momokke
  'DZ-BT06/044': {
    partly: true,
    abilities: [
      cont('hand/drop/soul/deck/bind', (c) => c.flag(c.self, 'cannotBeCalledToRear'), { text: 1 }),
      cont(
        'RC',
        (c) => {
          c.alsoNamed(c.self, 'Momokke');
          c.flag(c.self, 'countsAsToken');
        },
        { text: 1 },
      ),
      act(
        'hand/drop',
        { text: 2, if: (c) => c.vgGrade >= 3, cost: [retire(1, { ...MOMOKKE, grade: 0 })] },
        (c) => c.call(c.self, { anyway: true }),
      ),
      cont(
        'RC',
        (c) => {
          const near = c.sameColumn(c.self).some((uid) => c.is(uid, RADYLINA));
          if (
            !c.vgIs({ tag: 'glitter', has: 'Rorowa' }) ||
            !near ||
            c.rears({ name: 'Momokke', other: true }).length
          )
            return;
          c.flag(c.self, 'attacksFromBack');
          if (c.oppVgGrade >= 3) c.give(c.self, { power: 10_000 });
        },
        { text: 4 },
      ),
    ],
  },
  // Broken Toys
  'D-SS12/094': [
    play({ if: (c) => c.vgIs({ has: 'Tamayura' }) }, function* (c) {
      const seen = c.look(7);
      const found: number[] = [];
      for (const has of ['Ririmi', 'Rarami'])
        found.push(
          ...(yield* c.choose(
            [...seen, ...c.drop()].filter((uid) => c.is(uid, { has }) && !found.includes(uid)),
            {
              upTo: true,
              intent: 'gain',
              verb: 'To soul',
              among: seen,
              prompt: `Choose a card with ${has} in its name`,
            },
          )),
        );
      c.toSoul(found);
      c.shuffle();
      if (['Ririmi', 'Rarami'].every((has) => c.soul({ has }).length > 0)) c.draw();
    }),
  ],
  // Dragconnector, Grhyaundra
  'DZ-BT02/001': {
    partly: true,
    abilities: [
      auto(when.phaseStarts('main', 'VC'), { text: 1, cost: [restSelf()] }, function* (c) {
        const found: number[] = [];
        for (const kind of [GRHY, AUNDRA])
          found.push(
            ...(yield* c.choose(c.soul({ ...kind, maxGrade: 2, where: (uid) => !found.includes(uid) }), {
              upTo: true,
              intent: 'call',
            })),
          );
        yield* c.call(found);
        c.grant(c.self, 'connect', 'turn');
      }),
    ],
    grants: {
      connect: auto(
        when.event('battleEnded', 'VC', (e, c) => e.uid !== c.vg && e.side === c.me && c.is(e.uid, AUNDRA)),
        {
          limit: 'turn',
          cost: [
            custom(
              'Put 2 rear-guards into soul',
              (c) => c.onField(c.event!.uid) && c.rears({ ...GRHY, not: c.event!.uid }).length > 0,
              function* (c) {
                const { uid } = c.event!;
                const other = yield* c.choose(c.rears({ ...GRHY, not: uid }), {
                  intent: 'lose',
                  verb: 'To soul',
                });
                c.paid.toSoul.push(uid, ...other);
                c.toSoul([uid, ...other]);
              },
            ),
          ],
        },
        (c) => {
          c.stand(c.self);
          c.give(c.allUnits({ row: 'front' }), { power: 10_000 }, 'turn');
        },
      ),
    },
  },
  // The Quintessential Quintuplets, Ichika Nakano
  'DZ-BT02/EX01': {
    partly: true,
    abilities: [
      auto(when.attacksVanguard('VC'), { text: 3, cost: [counterBlast(1)] }, function* (c) {
        const unit = yield* c.chooseOne(c.oppRears(), { intent: 'harm', verb: 'Retire' });
        const power = unit === null ? 0 : c.power(unit);
        const retired = unit !== null && c.retire(unit).length > 0;
        const other = yield* c.choose(c.rears({ race: 'Quintuplet' }), { intent: 'help' });
        // The card names no end, so that it lasts for the whole fight (11.3.1.2).
        c.give([...other, c.self], { power: retired ? power : 10_000 }, 'fight');
      }),
    ],
  },
  // Fiery Immolation Dragon, Kotihblaze
  'DZ-BT03/002': {
    partly: true,
    abilities: [
      auto(when.attackEnds('VC'), { text: 2 }, function* (c) {
        const twins = c.soul({ where: (uid) => sameName(c, uid, c.self) });
        const ways: [string, Cost[]][] = [
          ['Stand rear-guards named like what you Soul-Blast', [soulBlast(2)]],
          ['Stand this unit', [soulBlast(2, { where: (uid) => twins.includes(uid) }), discard(1)]],
        ];
        const open = ways.filter(([, cost]) => payable(c, cost));
        if (!open.length) return;
        const [pick] = yield* c.option(null, [...open.map(([words]) => words), 'Do nothing']);
        const chosen = open[pick ?? open.length];
        if (!chosen || !(yield* c.mayPay(chosen[1]))) return;
        if (chosen === ways[1]) {
          c.stand(c.self);
          c.give(c.self, { power: 5000, drive: -1 }, 'turn');
          return;
        }
        for (const card of c.paid.soul) {
          const alike = c.rears({ where: (uid) => sameName(c, uid, card) });
          const unit = yield* c.choose(alike, { upTo: true, intent: 'help', verb: 'Stand' });
          c.stand(unit);
          c.give(unit, { power: 5000 }, 'turn');
        }
      }),
    ],
  },
  // Defiance Dragon
  'DZ-BT16/022': {
    partly: true,
    abilities: [
      auto(
        when.discarded((_, c) => c.myTurn),
        { text: 1, if: (c) => c.vgIs({ has: 'Youth' }) },
        function* (c) {
          const byVg = byVanguard(c.on('discarded'), c);
          const fits: Filter = {
            where: (uid) => c.is(uid, { has: 'Youthberk' }) || (byVg && c.is(uid, { tag: 'crimson moon' })),
          };
          yield* c.dig({ look: 5, filter: fits, into: 'hand', others: 'shuffle' });
        },
      ),
    ],
  },
  // Two-war Dragon, Vitableraptor
  'DZ-BT16/079': {
    partly: true,
    abilities: [
      auto(
        { on: ['attacked', 'boosted'], self: true, where: 'RC' },
        { text: 1, limit: 'turn', cost: [counterBlast(1)] },
        function* (c) {
          if (c.is(c.self, { row: 'back' })) c.give(c.self, { power: 10_000 }, 'battle');
          else
            c.retire(
              yield* c.choose(
                c.oppRears({ row: 'front', where: (uid) => !c.battle?.targets.includes(uid) }),
                {
                  intent: 'harm',
                  verb: 'Retire',
                },
              ),
            );
        },
      ),
    ],
  },
  // Flare Cosmor
  'DZ-SS09/011': {
    partly: true,
    abilities: [
      auto(
        when.event(
          'placed',
          'drop',
          (e, c) => e.side === c.me && e.circle !== 'V' && c.is(e.uid, { has: 'Ezerwur' }),
        ),
        {
          text: 1,
          cost: [
            unless((c) => !!c.event && byVanguard(c.on('placed'), c, { has: 'Vyrgilla' }), counterBlast(1)),
          ],
        },
        function* (c) {
          const { circle } = c.card(c.event!.uid);
          if (circle && circle !== 'V') yield* c.call(c.self, { to: [BACK_OF[columnOf(circle)]] });
        },
      ),
    ],
  },
  // Vyrgilla, "Rewrite Form: Alfknights"
  'DZ-SS08/007': {
    partly: true,
    abilities: [
      act(
        'hand',
        {
          text: 1,
          if: (c) => c.oppVgGrade >= 3,
          cost: [
            custom(
              'Bind your vanguard',
              (c) => c.vgIs({ name: 'Rewrite the Star, Vyrgilla' }),
              (c) => {
                const old = c.vg;
                c.ride(c.self);
                c.toBind(old);
                c.paid.bind.push(old);
              },
            ),
          ],
        },
        function* (c) {
          for (const [filter, into] of [
            [{ race: 'Galaxian' }, 'call'],
            [{ tag: 'ultimate skill' }, 'hand'],
          ] as const) {
            const [card] = yield* c.choose([...c.deck(filter), ...c.drop(filter)], {
              upTo: true,
              intent: 'gain',
            });
            if (card === undefined) continue;
            if (into === 'call') yield* c.call(card);
            else {
              c.reveal(card);
              c.toHand(card);
            }
          }
          c.shuffle();
          c.grant(c.self, 'knights', 'turn');
          const same = c.soul({ where: (uid) => sameName(c, uid, c.self) }).length;
          c.give(c.allUnits({ row: 'front' }), { power: 5000 * same }, 'turn');
          c.later('turnEnd', 'back', c.paid.bind);
        },
      ),
    ],
    grants: {
      knights: auto(when.attacks('VC'), { limit: 'turn', cost: [counterBlast(1)] }, (c) => {
        c.stand(c.rears({ row: 'front' }));
        c.give(c.self, { drive: 1 }, 'battle');
      }),
      back: later((c) => c.ride(c.targets[0]!, { rest: true })),
    },
  },
  // Eternal Thunderbolt
  'D-BT11/FR07': {
    abilities: [
      play({ if: (c) => c.vgIs(VERMILLION) }, (c) => {
        c.grant(c.vg, 'thunder', 'turn');
        c.grant(c.vg, 'clear', 'turn');
        if (c.past('orderPlayed', (e) => e.uid === c.self).at(-1)?.from === 'drop') c.toBind(c.self);
      }),
      cont('drop', (c) => void (c.vgIs(VERMILLION) && c.flag(c.self, 'playableFromPile')), { text: 0 }),
    ],
    grants: {
      thunder: cont('VC', (c) => c.flag(c.self, 'bindsWhatItHits')),
      clear: cont('VC', (c) => {
        if (!c.oppRears().length) c.give(c.rears({ row: 'front' }), { power: 5000 });
      }),
    },
  },
  // Seal-break Dragon
  'D-BT09/020': {
    partly: true,
    abilities: [
      act('RC', { text: 1, if: (c) => c.beside('arms').length > 0, cost: [moveSelf('soul')] }, function* (c) {
        const arms = c.beside('arms', {
          name: ['Sealed Blaze Sword, Prithivih', 'Sealed Blaze Gun, Chandra'],
        });
        c.discount(yield* c.choose(arms, { intent: 'help' }), { counter: 1, kind: 'auto' }, 'turn');
      }),
    ],
  },
  // Youthberk "Drægforce Arms: Fantôme"
  'DZ-BT14/001': {
    partly: true,
    abilities: [
      auto(when.attackEnds('VC'), { text: 1 }, function* (c) {
        const [form] = yield* c.choose(c.hand({ has: 'DrægForm' }), {
          upTo: true,
          intent: 'gain',
          verb: 'Ride',
          prompt: 'Change into which form?',
        });
        if (form === undefined) return;
        c.ride(form);
        c.give(form, { drive: -2 }, 'turn');
        c.later('turnEnd', 'revert');
      }),
      auto(when.phaseStarts('main', 'VC'), { text: 3, ahead: true }, (c) => c.gain('hunt', 'turn')),
    ],
    grants: {
      revert: later(function* (c) {
        const [arms] = yield* c.choose(c.soul({ name: 'Youthberk "Drægforce Arms: Fantôme"' }), {
          intent: 'gain',
          verb: 'Ride',
        });
        if (arms !== undefined) c.ride(arms, { rest: true });
      }),
      hunt: auto(when.vanguardAttacks('VC'), (c) => {
        c.give(c.vg, { power: 1000 * dragonsInDrop(c) }, 'battle');
      }),
    },
  },
  // Moonflower Stealth Fiend, Cernacika
  'DZ-BT16/021': {
    partly: true,
    abilities: [
      auto(when.placed('RC'), { text: 2, cost: [soulBlast(1), threeFlowers] }, function* (c) {
        const kind: Filter = {
          ...MOONFLOWER,
          grade: c.paid.other.length,
          where: (uid) => !sameName(c, uid, c.self),
        };
        const [unit] = yield* c.callFrom([...c.soul(kind), ...c.drop(kind)]);
        if (unit !== undefined) c.grant(unit, 'fades', 'turn');
      }),
    ],
    grants: { fades: auto(when.turnEnds('RC'), (c) => c.toSoul(c.self)) },
  },
  // Obliteration Strategy: Resilience
  'DZ-BT07/123': {
    abilities: [
      auto(
        when.movedTo('soul', (e) => e.from === 'order'),
        function* (c) {
          const [pick] = yield* c.option(null, [
            'If the first battle of this turn does not hit, search for an Avantgarda card',
            'A unit that rides over your vanguard keeps its trigger effects and Strategy abilities',
          ]);
          if (pick === 1) c.rule('me', { passesOn: true }, 'turn');
          else c.gain('retry', 'turn');
        },
      ),
    ],
    grants: {
      retry: auto(
        when.event('battleEnded', 'VC', (e, c) => e.uid === c.vg && c.battleNumber === 1 && !e.hits.length),
        (c) => c.search({ filter: { has: 'Avantgarda', minGrade: 3 }, into: 'hand' }),
      ),
    },
  },
});
