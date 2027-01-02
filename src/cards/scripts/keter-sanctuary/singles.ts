import { act, auto, cont, defineCards, later, note, play, when } from '#engine/abilities.ts';
import {
  counterBlast,
  custom,
  discard,
  energyBlast,
  move,
  moveSelf,
  rest,
  soulBlast,
} from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import { isDeity, REAR_CIRCLES, type TriggerKind } from '#engine/types.ts';
import { byVanguard, moveFrom, rearsDrove, searchDeckOr, unmoved } from '../phrases.ts';

const NEBULA: Filter = { has: 'Nebula Knight' };
/** Whether the drive checks of the battle that has just ended have revealed such a trigger. */
const revealed = (c: Ctx, trigger: TriggerKind): boolean =>
  c.battle?.revealed.some((card) => card.trigger === trigger) ?? false;
/** "[Rest] any number of your other rear-guards", which may be none. */
const restAny = custom(
  'Rest any number of rear-guards',
  () => true,
  function* (c) {
    const units = yield* c.choose(c.rears({ other: true, stand: true }), {
      any: true,
      intent: 'lose',
      verb: 'Rest',
    });
    rest(c, units);
  },
);
/** Cards in soul or drop that were in the ride deck. */
const ridden = (c: Ctx): number[] => [...c.soul(), ...c.drop()].filter((uid) => c.card(uid).home === 'ride');
/** "Put a total of two cards from soul or drop that were in the ride deck into ride deck face up". */
const twoToRideDeck = custom(
  'Put 2 cards into the ride deck',
  (c) => ridden(c).length >= 2,
  function* (c) {
    const cards = yield* c.choose(ridden(c), { n: 2, intent: 'arrange', verb: 'Return' });
    c.g.move(cards, 'ride', { by: c.cause });
  },
);

/** Single cards of Keter Sanctuary: too few of a line for a file of their own, or of no line at all. */
export default defineCards({
  // Soaring Dragon, Prideful Dragon
  'D-BT02/020': {
    partly: true,
    abilities: [
      auto(
        when.attacks('RC'),
        { text: 1, if: (c) => c.rears({ grade: 3 }).length >= 4, cost: [counterBlast(1), soulBlast(1)] },
        function* (c) {
          const [pick] = c.personaRode
            ? yield* c.option(null, ['Draw a card', '[Power] +5000/[Critical] +1 until end of turn'])
            : [0];
          if (pick === 0) c.draw();
          else c.give(c.self, { power: 5000, critical: 1 }, 'turn');
        },
      ),
    ],
  },
  // Heavenly Shock of Distinction, Lagrele
  'D-BT03/007': {
    partly: true,
    abilities: [
      auto(when.attacksVanguard('RC'), { text: 1, cost: [counterBlast(2), restAny] }, (c) => {
        c.flag(c.self, 'drives', 'battle');
        c.give(c.self, { power: 5000 }, 'battle');
        c.later('battleEnd', 'toll', undefined, { rested: c.paid.rest.length });
      }),
    ],
    grants: {
      toll: later(function* (c) {
        const { rested = 0 } = c.data;
        if (rested <= 3) yield* c.discard(3);
        if (rested <= 1) yield* c.discard(2);
      }),
    },
  },
  // Twinned Great Magic, Totohne
  'D-BT04/025': {
    partly: true,
    abilities: [
      auto(
        when.event('battleEnded', 'RC', (e, c) => e.side === c.me),
        {
          text: 1,
          idle: (c) => !revealed(c, 'critical') && !revealed(c, 'front'),
          cost: [counterBlast(1)],
        },
        function* (c) {
          if (revealed(c, 'critical'))
            c.toBottom(yield* c.choose(c.oppRears(), { intent: 'harm', verb: 'To the bottom' }));
          if (revealed(c, 'front'))
            c.stand(yield* c.choose(c.rears({ maxGrade: 2 }), { intent: 'help', verb: 'Stand' }));
        },
      ),
    ],
  },
  // Wisdom of Beginning That Cleared The World
  'D-BT08/049': [
    play({ cost: [counterBlast(1)] }, function* (c) {
      c.draw(2);
      const cards = yield* c.choose(c.hand(), { n: 2, intent: 'gain', verb: 'Choose' });
      if (cards.every((uid) => c.grade(uid) <= c.vgGrade)) yield* c.call(cards);
      else c.toDrop(cards);
    }),
  ],
  // Yellow Jeweled Beast, Tolpaz
  'D-BT12/012': {
    partly: true,
    abilities: [
      auto(
        {
          on: ['placed', 'guarded'],
          self: true,
          where: null,
          test: (e) => e.type === 'guarded' || (e.type === 'placed' && e.circle !== 'V'),
        },
        { text: 1, cost: [twoToRideDeck] },
        function* (c) {
          if (c.event?.type === 'guarded') {
            c.give(c.self, { shield: 15_000 }, 'battle');
            return;
          }
          const [unit] = yield* c.dig({
            look: 5,
            filter: { unit: true, maxGrade: c.vgGrade },
            into: 'call',
            others: 'shuffle',
          });
          if (unit !== undefined && !(c.myTurn && c.phase === 'main')) c.rest(unit);
        },
      ),
    ],
  },
  // Knight of Overwhelming Undercover, Arcieire
  'D-PR/1273': {
    partly: true,
    abilities: [
      auto(
        {
          on: ['moved', 'placed'],
          self: false,
          where: 'drop',
          test: (e, c) =>
            c.phase !== 'battle' &&
            (e.type === 'placed'
              ? e.side === c.me && e.circle !== 'V' && c.is(e.uid, { has: 'Obscudeid' })
              : e.type === 'moved' && e.side === c.me && e.to === 'gauge' && e.gauge === 'undercover'),
        },
        { text: 1, if: unmoved, cost: [soulBlast(1)] },
        (c) => c.call(c.self),
      ),
    ],
  },
  // Soul Awakening Guard, Leuhan
  'D-SS12/030': {
    partly: true,
    abilities: [
      auto(
        when.attackEnds('VC'),
        { text: 2, cost: [counterBlast(1), move(1, 'rears', 'soul', { has: 'Marris', grade: 2 })] },
        function* (c) {
          const rode = yield* searchDeckOr(c, ['hand'], { has: 'Leuhanmaris', minGrade: 3 }, 'ride');
          if (rode) c.flag(c.vg, 'drivesToBottom', 'turn');
        },
      ),
    ],
  },
  // Poison Knight of Silence Undercover, Mordalion
  'DZ-BT03/013': {
    partly: true,
    abilities: [
      act('VC', { text: 2, cost: [energyBlast(2)], limit: 'turn' }, function* (c) {
        const empty = c.orderZone({
          name: 'Monitored Tryst',
          where: (uid) => !c.gaugesOf(uid).length,
        });
        const seen = c.look(7);
        const cards = yield* c.choose(seen, { n: empty.length, upTo: true, intent: 'gain', among: seen });
        for (const [i, card] of cards.entries())
          c.toGauge(card, 'undercover', { of: empty[i]!, faceDown: true });
        c.shuffle();
      }),
    ],
  },
  // Blest Dragon, Gabwelius
  'DZ-BT05/011': {
    partly: true,
    abilities: [
      auto(when.attacks('RC'), { text: 2, if: (c) => c.damageCount >= 4 }, function* (c) {
        const came = c.arrival(c.self);
        const fated = !!came && byVanguard(came, c, { has: 'Fated One' });
        const drives = fated && !rearsDrove(c) && (yield* c.mayPay([counterBlast(1)]));
        if (!drives) {
          c.give(c.self, { power: 5000 }, 'battle');
          return;
        }
        c.give(c.self, { power: 10_000, drive: -1 }, 'battle');
        c.flag(c.self, 'drives', 'battle');
      }),
    ],
  },
  // Ultimate Regalia of Almighty, Minerva
  'DZ-BT09/010': {
    partly: true,
    abilities: [
      act(
        'soul',
        {
          text: 3,
          if: (c) => c.oppVgGrade >= 3,
          cost: [
            custom(
              'Bind your vanguard, Put a card from hand into soul',
              (c) => c.vgIs({ name: 'Omniscience Regalia, Minerva' }) && c.hand().length > 0,
              function* (c) {
                c.paid.toSoul.push(...(yield* c.choose(c.hand(), { intent: 'lose', verb: 'To soul' })));
                c.toSoul(c.paid.toSoul);
                c.paid.bind.push(c.vg);
                c.ride(c.self);
                c.toBind(c.paid.bind);
              },
            ),
          ],
        },
        (c) => {
          const rode = c.past(
            'placed',
            (e, { phase }) => e.side === c.me && e.circle === 'V' && phase === 'ride',
          );
          if (!rode.length && c.paid.toSoul.some((uid) => c.is(uid, { clan: 'Genesis' })))
            c.grant(c.self, 'light', 'turn');
          c.later('turnEnd', 'back', c.paid.bind);
        },
      ),
    ],
    grants: {
      light: cont('VC', (c) => c.give(c.allUnits({ row: 'front' }), { power: 5000 })),
      back: later((c) => {
        const old = c.vg;
        c.ride(c.targets[0]!, { rest: true });
        if (old === c.self) c.toDrop(old);
      }),
    },
  },
  // Blazing Lion, Platina Ezel
  'DZ-BT09/011': {
    partly: true,
    abilities: [
      cont(
        'VC',
        (c) => {
          const [ezel] = c.soul({ name: 'Incandescent Lion, Blond Ezel' });
          if (ezel === undefined) return;
          const { id } = c.def(ezel);
          for (const { kind, key } of c.g.db.script(id).abilities)
            if (kind === 'cont' || kind === 'auto') c.grant(c.self, { def: id, key });
          c.give(c.self, { power: 2000 });
        },
        { text: 1 },
      ),
    ],
  },
  // Glistening Nebula Knightlord, Serius
  'DZ-BT09/012': {
    partly: true,
    abilities: [
      act(
        'VC',
        {
          text: 1,
          limit: 'turn',
          cost: [
            custom(
              'Return 2 cards from drop to the deck',
              (c) => c.drop(NEBULA).length >= 2,
              function* (c) {
                c.toBottom(yield* c.choose(c.drop(NEBULA), { n: 2, intent: 'arrange', verb: 'Return' }));
                c.shuffle();
              },
            ),
          ],
        },
        function* (c) {
          const [unit] = yield* c.choose(c.rears(), { upTo: true, intent: 'lose', verb: 'Choose' });
          const circle = unit === undefined ? null : c.card(unit).circle;
          if (unit !== undefined && circle && circle !== 'V')
            yield* c.search({ filter: { ...NEBULA, grade: c.grade(unit) + 1 }, into: 'call', to: [circle] });
        },
      ),
    ],
  },
  // Nebula Knight of Mounted Shot, Hargena
  'DZ-BT09/032': {
    partly: true,
    abilities: [
      auto(
        when.attacksVanguard('RC', (e, c) => e.boosters.some((uid) => c.is(uid, NEBULA))),
        { text: 2, limit: 'turn', cost: [soulBlast(1), discard(1)] },
        function* (c) {
          const [card] = c.reveal(c.top(1));
          if (card === undefined) return;
          const row = c.is(card, { trigger: true }) ? 'front' : 'back';
          c.toBind(yield* c.choose(c.oppRears({ row }), { intent: 'harm', verb: 'Bind' }));
          const [pick] = yield* c.option(null, [
            'Put it on top of the deck',
            'Put it on the bottom of the deck',
          ]);
          if (pick === 1) c.toBottom(card);
        },
      ),
    ],
  },
  // Enlightening of Extirpation, Anlarcciæl
  'DZ-BT16/010': {
    partly: true,
    abilities: [
      act(
        'VC',
        {
          text: 4,
          limit: 'turn',
          cost: [
            counterBlast(1),
            moveFrom(
              'Bind a card from soul face down',
              (c) => c.soul({ has: 'Enlightening', minGrade: 3 }),
              'bind',
              { faceDown: true },
            ),
          ],
        },
        function* (c) {
          const taken = REAR_CIRCLES.filter((circle) => c.g.unitAt(c.opp, circle) !== null);
          const circle = yield* c.chooseCircle('opp', 'Bind everything on which circle?', taken);
          const unit = circle && c.g.unitAt(c.opp, circle);
          if (unit) c.toBind([unit, ...c.under(unit)], { faceDown: true });
          // "Until the end of that fighter's turn, the deleted unit … loses its [Power] and text."
          c.enterState('Deleted', 'opponentTurn', c.oppVg);
          c.flag(c.oppVg, ['noAct', 'noAuto', 'noCont'], 'opponentTurn');
          c.give(c.oppVg, { power: -(c.def(c.oppVg).power ?? 0) }, 'opponentTurn');
        },
      ),
    ],
  },
  // Quaking Heavenly Dragon, Astraios Dragon
  'DZ-SS15/FFR14': {
    partly: true,
    abilities: [
      auto(
        when.event('moved', 'VC/RC', (e, c) => e.side === c.me && e.from === 'trigger' && e.to === 'soul'),
        { text: 4 },
        (c) => c.give(c.self, { power: 2000 }, 'turn'),
      ),
      auto(
        when.event(
          'moved',
          'RC',
          (e, c) => e.side === c.me && e.from === 'circle' && e.to === 'deck' && isDeity(c.def(e.uid)),
        ),
        { text: 5, cost: [moveSelf('soul')] },
        (c) => void c.draw(),
      ),
    ],
  },
  // Giant Deity of Distant World, Valkerion. Leaving any other circle is a rule of the Astral Planes.
  'DZ-SS15/LG20': {
    partly: true,
    abilities: [
      cont('hand/ride', (c) => c.flag(c.self, 'cannotBeRidden'), { text: 1 }),
      cont('RC', (c) => c.flag(c.self, 'notStoodByCards'), { text: 1 }),
      cont(
        'hand/drop/soul/deck/bind/RC',
        (c) => {
          if (c.vgIs({ tag: 'shinemon icon' })) return;
          c.set(c.self, { grade: 0 });
          c.original(c.self, { power: 0 });
        },
        { text: 1 },
      ),
      note({ text: 3 }),
      auto(when.placed('RC'), { text: 4, if: (c) => c.gauges('Astral Plane').length >= 5 }, function* (c) {
        const seen = c.look(5);
        const [card] = yield* c.choose(seen, { intent: 'gain', verb: 'Discard' });
        c.toDrop(card === undefined ? [] : [card]);
        c.shuffle();
        if (card !== undefined && c.def(card).nation === 'keter-sanctuary')
          c.set(c.self, { drive: c.grade(card) }, 'turn');
      }),
    ],
  },
  // Magic That Controls Rocks Like Puppets
  'DZ-BT13/EX26': {
    partly: true,
    abilities: [
      auto(when.movedTo('order'), { text: 2 }, function* (c) {
        const healed = yield* c.heal();
        if (healed) c.g.move(c.top(1), 'damage', { by: c.cause, up: healed.up });
      }),
    ],
  },
});
