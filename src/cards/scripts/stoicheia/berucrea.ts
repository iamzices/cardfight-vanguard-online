import { act, auto, defineCards, later, note, type Run, when } from '#engine/abilities.ts';
import { energyBlast, moveSelf, onlyIf, restSelf, retireSelf, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import { REAR_CIRCLES } from '#engine/types.ts';
import { isNewName, restFrom } from '../phrases.ts';

const BERUCREA: Filter = { has: 'Berucrea' };
const MAGICK: Filter = { tag: 'magick' };
const CASTER = 'Magick Caster';
const NILSVEIGGR = 'Mythisch of Eternity, Nilsveiggr';
const AEXLUNUS = 'Healing Magick, Aexlunus';
const VOXTOL = 'Growth Magick, Voxtol';
const STARYLKING = 'Enhance Magick, Starylking';

/**
 * "[[Rest] this card]", with "You cannot [Rest] any Magicks other than by the ability of a unit with "Magick Caster"
 * in its card name until end of turn": only one Magick a turn can be used without a caster.
 */
const oneATurn = onlyIf((c) => !c.turn('own magick'), restSelf());
/** A Magick for vanguards of some grade, and what else has to be so. */
const magick = (grade: number, run: Run, also: (c: Ctx) => boolean = () => true) =>
  act(
    'order',
    { if: (c) => c.vgIs({ has: CASTER, minGrade: grade }) && also(c), cost: [oneATurn] },
    function* (c) {
      c.count('own magick');
      const flow = run(c);
      if (flow) yield* flow;
    },
  );
/** "Until end of turn, when you would choose for that ability, choose up to … instead of one". */
const widens =
  (name: string, by: number): Run =>
  (c) =>
    // "Up to three instead of one" is no more the second time.
    c.count(`own ${name}`, by - c.turn(`own ${name}`));
const lacks =
  (name: string) =>
  (c: Ctx): boolean =>
    !c.orderZone({ name }).length;

/** Berucrea: Magicks in the order zone that she uses again and again. */
export default defineCards({
  // Great Magick Caster of Eternity, Berucrea
  'DZ-BT13/014': {
    partly: true,
    abilities: [
      auto(
        {
          on: ['orderPlayed', 'custom'],
          self: false,
          where: 'VC',
          test: (e, c) =>
            (e.type === 'orderPlayed' && e.side === c.me && c.is(e.uid, { tag: 'gran magick' })) ||
            (e.type === 'custom' && e.name === 'activated' && e.side === c.me && c.is(e.uid, MAGICK)),
        },
        { text: 1 },
        function* (c) {
          c.give(yield* c.choose(c.units(), { intent: 'help' }), { power: 5000 }, 'turn');
        },
      ),
      act(
        'VC',
        {
          text: 2,
          limit: 'turn',
          cost: [soulBlast(1), restFrom('Rest a Magick', (c) => c.orderZone({ ...MAGICK, stand: true }))],
        },
        function* (c) {
          for (const uid of c.paid.rest) yield* c.activate(uid);
        },
      ),
    ],
  },
  // Healing Magick, Aexlunus
  'DZ-BT13/141': [
    note(),
    note(),
    magick(3, function* (c) {
      const extra = c.turn(`own ${AEXLUNUS}`);
      const cards = yield* c.choose(c.drop({ normal: true, sentinel: false }), {
        n: 1 + extra,
        ...(extra && { upTo: true }),
        intent: 'call',
        verb: 'Call',
      });
      // "That called unit's [AUTO] abilities do not activate from that call." Nilsveiggr says that hers do.
      const called: number[] = [];
      for (const uid of cards) {
        const quiet = !c.is(uid, { name: NILSVEIGGR }) || !c.vgIs(BERUCREA);
        const free = REAR_CIRCLES.filter((at) => !called.some((other) => c.card(other).circle === at));
        called.push(...(yield* c.call(uid, { quiet, to: free })));
      }
    }),
  ],
  // Growth Magick, Voxtol
  'DZ-BT13/142': [
    note(),
    magick(
      2,
      (c) => {
        c.draw();
        c.count(`own ${VOXTOL}`, 1, 'fight');
      },
      (c) => !c.fight(`own ${VOXTOL}`),
    ),
    magick(2, function* (c) {
      c.draw();
      if (!c.turn(`own ${VOXTOL}`)) yield* c.discard();
    }),
  ],
  // Enhance Magick, Starylking
  'DZ-BT13/143': [
    note(),
    magick(1, function* (c) {
      const extra = c.turn(`own ${STARYLKING}`);
      const units = yield* c.choose(c.units(), {
        n: 1 + extra,
        ...(extra && { upTo: true }),
        intent: 'help',
      });
      c.give(units, { power: 5000 }, 'turn');
    }),
  ],
  // Mythisch of Eternity, Nilsveiggr. Its first line is part of what Aexlunus does.
  'DZ-BT13/016': { partly: true, abilities: [note({ text: 2 })] },
  // Affinity Hunter, Syllbiose
  'DZ-BT14/039': {
    partly: true,
    abilities: [
      auto(
        when.movedTo(
          'drop',
          (e, c) =>
            c.myTurn && (e.from === 'deck' || (e.from === 'hand' && e.by !== null && c.is(e.by.uid, MAGICK))),
        ),
        { text: 1, may: true, if: (c) => c.unmoved && c.vgIs({ ...BERUCREA, minGrade: 3 }) && isNewName(c) },
        function* (c) {
          if ((yield* c.call(c.self)).length) c.later('turnEnd', 'leave', c.self);
        },
      ),
    ],
    grants: { leave: later((c) => c.toSoul(c.targets)) },
  },
  // Profusion Dragon
  'DZ-BT17/064': [
    act(
      'RC',
      { if: (c) => c.vgIs(BERUCREA), idle: lacks(STARYLKING!), cost: [moveSelf('soul')] },
      widens(STARYLKING!, 2),
    ),
  ],
  // Fan Blade Heiress
  'DZ-BT17/109': [
    act(
      'RC',
      {
        if: (c) => c.vgIs({ has: 'Zerith' }),
        idle: lacks(AEXLUNUS!),
        cost: [energyBlast(3), retireSelf()],
      },
      widens(AEXLUNUS!, 1),
    ),
  ],
  // Vagrancy Entrust
  'DZ-BT17/111': [
    act(
      'RC',
      { if: (c) => c.vgIs({ has: 'Zerith' }), cost: [soulBlast(1), retireSelf()] },
      widens(VOXTOL!, 1),
    ),
  ],
});
