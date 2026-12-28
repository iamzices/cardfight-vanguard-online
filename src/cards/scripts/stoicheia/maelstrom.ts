import { act, auto, cont, defineCards, play, type Run, when } from '#engine/abilities.ts';
import { counterBlast, discard, either, move, soulBlast, unless } from '#engine/costs.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import {
  anyOf,
  hasGrade3,
  helpAttacked,
  oneOfEach,
  otherName,
  rearsDrove,
  restFrom,
  retireOne,
  revealGrade3,
} from '../phrases.ts';

const MAELSTROM: Filter = { has: 'Maelstrom' };
const MAELSTROM_3: Filter = { has: 'Maelstrom', minGrade: 3 };
const BLUE_STORM: Filter = { name: 'Blue Storm Dragon, Maelstrom' };
/** "A Blue Storm Armada card" is a type of order, whatever its name. */
const ARMADA: Filter = { tag: 'blue storm armada' };

const armadas = (c: Query): number => c.orderZone(ARMADA).length;

/** "A unit card with only <Aqua Force> for its clan or a <Tear Dragon>". */
const fleet = (c: Query): Filter => ({
  ...anyOf(c, { clan: 'Aqua Force' }, { race: 'Tear Dragon' }),
  unit: true,
});

const swappers = (c: Query): number[] => c.rears(anyOf(c, { clan: 'Aqua Force' }, { race: 'Tear Dragon' }));

/** "Choose one of your rear-guards, and swap that unit's position with this unit." */
const swapWithThis: Run = function* (c) {
  const prompt = 'Choose a rear-guard to trade places with';
  const [other] = yield* c.choose(c.rears({ other: true }), { intent: 'arrange', verb: 'Swap', prompt });
  if (other !== undefined && c.onField(c.self)) c.swap(other, c.self);
};

/** "[[Rest] two Blue Storm Armada cards in your order zone]". */
const restTwoArmadas = restFrom(
  'Rest 2 Blue Storm Armadas',
  (c) => c.orderZone({ ...ARMADA, stand: true }),
  2,
);

/** Maelstrom: calls ships back from the soul, and rewards the fourth battle of a turn. */
export default defineCards({
  // Onslaught Surf Dragon
  'D-PR/1112': [
    auto(when.placed('RC'), { if: hasGrade3(MAELSTROM), cost: [counterBlast(1)] }, function* (c) {
      revealGrade3(c, MAELSTROM);
      const ship: Filter = { where: (uid) => c.is(uid, fleet(c)) && otherName(c)(uid) };
      const prompt = 'Choose up to one Blue Storm Armada and up to one unit';
      c.toHand(yield* oneOfEach(c, c.top(7), [ARMADA, ship], { prompt }));
      c.shuffle();
    }),
    auto(when.attacks('RC'), { if: (c) => c.vgIs(MAELSTROM_3) }, function* (c) {
      c.give(c.self, { power: 5000 }, 'turn');
      if (c.battleNumber >= 4 && !rearsDrove(c) && (yield* c.mayPay([move(1, 'hand', 'soul')])))
        c.flag(c.self, 'drives', 'battle');
    }),
  ],
  // Blue Storm Supreme Dragon, Glory Maelstrom
  'DZ-BT06/018': [
    cont('VC', (c) => {
      const ships = [...c.rears(BLUE_STORM), ...c.soul(BLUE_STORM)];
      if (!c.myTurn || !ships.length) return;
      // Each of them lends its own ability, so each can be used once per turn.
      for (const ship of ships)
        c.grant(c.self, { def: 'D-BT08/009', key: '1', data: { ship, life: c.card(ship).life } });
      c.give(c.allUnits({ row: 'front' }), { power: 5000 * armadas(c) });
    }),
    auto(
      when.event(
        'attacked',
        'VC',
        (e, c) => e.side === c.me && c.is(e.uid, BLUE_STORM) && e.targets.includes(c.oppVg),
      ),
      function* (c) {
        c.give(c.on('attacked').uid, { power: 5000 }, 'turn');
        if (c.battleNumber < 4) return;
        c.draw();
        yield* retireOne(c);
      },
    ),
    auto(
      when.event('attacked', 'VC', (e, c) => e.side === c.me && c.is(e.uid, MAELSTROM)),
      { cost: [restTwoArmadas] },
      (c) => c.rule('opp', { noSentinels: true }, 'battle'),
    ),
  ],
  // Flow Strike Brave Shooter
  'DZ-SS01/Re26': [
    cont('RC', (c) => c.give(c.self, { power: 5000 * armadas(c) })),
    auto(
      when.event(
        'battleEnded',
        'RC',
        (e, c) => c.is(c.self, { row: 'back' }) && e.uid !== c.vg && c.sameColumn(c.self).includes(e.uid),
      ),
      { if: (c) => c.vgIs(MAELSTROM), cost: [counterBlast(1)] },
      swapWithThis,
    ),
  ],
  // Blue Storm Karma Dragon, Maelstrom "Яeverse"
  'DZ-BT15/017': {
    partly: true,
    abilities: [
      act(
        'VC',
        { text: 2, limit: 'turn', idle: (c) => !swappers(c).length, cost: [soulBlast(1)] },
        function* (c) {
          const [unit] = yield* c.choose(swappers(c), { intent: 'help' });
          if (unit !== undefined) c.grant(unit, 'swaps', 'turn');
        },
      ),
      auto(
        when.event('battleEnded', 'VC', (e, c) => e.side === c.me && e.uid !== c.vg),
        { text: 3 },
        function* (c) {
          const { uid } = c.on('battleEnded');
          if (!c.rears().includes(uid) || !c.g.tookPart(uid)) return;
          if (yield* c.confirm(`Lock ${c.name(uid)}?`)) c.lock(uid);
        },
      ),
    ],
    grants: {
      swaps: auto(
        when.attackEnds('RC'),
        {
          text: 2,
          if: (c) => c.battleNumber === 1,
          cost: [either([soulBlast(1, { has: 'Maelstrom' })], [counterBlast(1)])],
        },
        swapWithThis,
      ),
    },
  },
  // Estuary Assault
  'DZ-BT15/058': {
    partly: true,
    abilities: [
      auto(
        when.own('unlocked', (_, c) => c.myTurn),
        { text: 3 },
        (c) => c.setMark(c.self, 'unlocked', c.g.s.turn),
      ),
      cont(
        'RC/GC',
        (c) => {
          if (c.myTurn || c.card(c.self).marks.unlocked !== c.g.s.turn - 1) return;
          c.flag(c.self, 'interceptsFromBack');
          c.give(c.self, { shield: 5000 });
        },
        { text: 3 },
      ),
    ],
  },
  // Secret Recipe! Aqua Force's Exquisite Curry!
  'DZ-BT05/112': [
    play({ cost: [unless((c) => c.oppGzone({ up: true }).length > 0, discard(1))] }, function* (c) {
      yield* helpAttacked(c, 10_000);
      const from = c.drop({ trigger: 'draw', sentinel: false });
      yield* c.toGuard(yield* c.choose(from, { n: 4, upTo: true, intent: 'gain', verb: 'Guard' }));
    }),
  ],
});
