import {
  act,
  auto,
  type Cost,
  cont,
  defineCards,
  later,
  note,
  overDress,
  play,
  type When,
  when,
  xoverDress,
} from '#engine/abilities.ts';
import {
  counterBlast,
  custom,
  discard,
  energyBlast,
  move,
  moveSelf,
  retireSelf,
  soulBlast,
} from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import { payAll, payable } from '#engine/paying.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import type { Cause } from '#engine/state.ts';
import { REAR_CIRCLES, type Zone } from '#engine/types.ts';
import {
  anyOf,
  attacking,
  byVanguard,
  chooseAmong,
  chooseColumn,
  duringMyTurn,
  hasGrade3,
  isNewName,
  moveFrom,
  otherName,
  paidToVanguard,
  pairOf,
  perform,
  retireOne,
  revealGrade3,
  standRears,
  takeFromDrop,
  unmoved,
  vanguardAttacked,
  wasStood,
} from '../phrases.ts';

/** Whether there is nobody to retire. */
const noTarget = (c: Query): boolean => !c.oppRears({ without: 'resist' }).length;
/** Whether nobody is in the XoverDress state. */
const nobodyDressed = (c: Query): boolean => !c.rears(IN_XOVERDRESS).length;

const NIRVANA: Filter = { has: 'Nirvana' };
const NIRVANA_3: Filter = { has: 'Nirvana', minGrade: 3 };
const DIVINE_DRAGON: Filter = { name: 'Chakrabarthi Divine Dragon, Nirvana' };
const VAIRINA: Filter = { has: 'Vairina' };
const TRICKSTAR: Filter = { name: 'Trickstar' };
const SUENDI: Filter = { name: 'Trickstar & Suendi' };
const TALISMAN: Filter = { race: 'Talisman' };
const PRAYER_DRAGON: Filter = { race: 'Prayer Dragon' };
/** Cards with the [overDress] or [XoverDress] ability. No card has both, so these also tell the states apart. */
const OVER: Filter = { tag: 'overdress' };
const XOVER: Filter = { tag: 'xoverdress' };
const IN_OVERDRESS: Filter = { ...OVER, dressed: true };
const IN_XOVERDRESS: Filter = { ...XOVER, dressed: true };

/** "If this unit is in the [overDress]/[XoverDress] state", and the same for timings. */
const dressed = (c: Query): boolean => c.is(c.self, { dressed: true });
const whileDressed = (_: unknown, c: Query): boolean => dressed(c);

/** [overDress] on any one of these units. */
const overDressOn = (units: (c: Query) => number[]) => overDress((c) => units(c).map((u) => [u]));
const onTrickstar = () => overDressOn((c) => c.rears(TRICKSTAR));

/** Every selection of these units, from none to all of them. */
function selections(units: number[]): number[][] {
  const sets: number[][] = [[]];
  for (const u of units) sets.push(...sets.map((set) => [...set, u]));
  return sets;
}

/** [XoverDress] on a Trickstar and `min` to `max` Prayer Dragons with different card names. */
const xoverDressOn = (min = 1, max = min) =>
  xoverDress((c) => {
    const material = c.rears(anyOf(c, TRICKSTAR, PRAYER_DRAGON));
    return selections(material).filter((units) =>
      units.some((trickstar) => {
        if (!c.is(trickstar, TRICKSTAR)) return false;
        const others = units.filter((u) => u !== trickstar);
        // Trickstar & Suendi can stand for a Trickstar and a Prayer Dragon at once.
        const dragons = others.length < min && c.is(trickstar, SUENDI) ? units : others;
        return (
          dragons.length >= min &&
          dragons.length <= max &&
          dragons.every((u) => c.is(u, PRAYER_DRAGON)) &&
          c.distinct(dragons, 'name') === dragons.length
        );
      }),
    );
  });

/** "When this card becomes an originalDress". */
const becomesDress = (): When =>
  when.event('placed', 'under', (e, c) => e.how === 'dress' && c.under(e.uid).includes(c.self));
/** This card's outerDress. There is only ever one, and none once the stack is gone. */
const outerOf = (c: Query): number[] =>
  [...c.rears(), ...c.guardians()].filter((u) => c.under(u).includes(c.self));

/** "Choose up to one Trickstar and up to one Prayer Dragon from your drop, and call them to (RC)." */
function* callPair(c: Ctx): Flow {
  yield* c.callFrom([...c.drop(TRICKSTAR), ...c.drop(PRAYER_DRAGON)], {
    n: 2,
    upTo: true,
    together: pairOf(c, TRICKSTAR, PRAYER_DRAGON),
    prompt: 'Call up to one Trickstar and up to one Prayer Dragon',
  });
}

/** "[Put a card with "Vairina" in its card name from this unit's originalDress into drop]". */
const vairinaBeneath = moveFrom(
  'Put a "Vairina" from below into drop',
  (c) => c.under(c.self).filter((u) => c.is(u, VAIRINA)),
  'drop',
);

/** Whether Chakrabarthi Dance, "Saien" will save a unit; other replacements then leave it alone. */
const saienSaves = (c: Query, to: Zone, by: Cause | null): boolean =>
  (to === 'deck' || to === 'bind') &&
  by?.side === c.opp &&
  c.vgIs(NIRVANA) &&
  c.orderZone({ name: 'Chakrabarthi Dance, "Saien"' }).length > 0;

/** "Remove all markers from your opponent's (RC), and retire all of your opponent's rear-guards." */
function clearOpposingRears(c: Ctx): void {
  for (const circle of REAR_CIRCLES)
    for (const name of c.g.s.players[c.opp].markers[circle] ?? []) c.removeMarker('opp', circle, name);
  c.retire(c.oppRears());
}

/** Nirvana: stack units on top of each other for big attacks that keep coming back. */
export default defineCards({
  // Vairina Valiente
  'D-BT01/001': [
    overDressOn((c) => [...c.rears(TRICKSTAR), ...c.rears({ ...IN_OVERDRESS, maxGrade: 3 })]),
    cont('RC', (c) => c.give(c.self, { power: 5000 * c.under(c.self).length })),
    auto(
      when.hits('RC', whileDressed),
      { cost: [counterBlast(1), discard(1)], limit: 'turn' },
      (c) => void c.stand(c.self),
    ),
  ],
  // Vairina Arcs
  'D-BT01/011': [
    onTrickstar(),
    auto(when.placedBy(['dress'], 'RC'), { cost: [counterBlast(1)] }, (c) => {
      c.draw(2);
      c.give(c.self, { power: 5000 }, 'turn');
    }),
  ],
  // Vairina Erger
  'D-BT02/002': [
    onTrickstar(),
    auto(
      when.event(
        'battleEnded',
        'hand',
        (e, c) => e.side === c.me && c.is(e.uid, TRICKSTAR) && e.targets.includes(c.oppVg),
      ),
      {
        if: (c) => c.unmoved && c.vgIs(DIVINE_DRAGON),
        idle: (c) => !c.rears(TRICKSTAR).length && !c.damage({ up: false }).length,
        cost: [soulBlast(2)],
      },
      function* (c) {
        const prompt = 'Choose a Trickstar to overDress';
        const onto = yield* c.choose(c.rears(TRICKSTAR), { intent: 'help', prompt });
        for (const trickstar of onto)
          c.g.place(c.self, c.me, c.card(trickstar).circle!, 'dress', { onto, by: c.cause });
        c.counterCharge(1);
      },
    ),
    cont('RC/GC', (c) => {
      if (dressed(c)) c.give(c.self, { power: 10_000, shield: 10_000 });
    }),
  ],
  // Vairina Exspecta
  'D-BT03/001': {
    abilities: [
      overDressOn((c) => c.rears(IN_OVERDRESS)),
      cont('RC', (c) => {
        const power = c.under(c.self).reduce((sum, u) => sum + c.def(u).power, 0);
        c.give(c.self, { power });
      }),
      auto(
        when.attacksVanguard('RC', (_, c) => c.oppVgGrade >= 3),
        { if: dressed, cost: [counterBlast(1)] },
        (c) => {
          c.give(c.self, { power: 15_000, critical: 1 }, 'battle');
          c.later('battleEnd', 'undress', c.self);
        },
      ),
    ],
    grants: { undress: later((c) => c.toDrop(c.targets.flatMap((u) => c.under(u)))) },
  },
  // Vairina Esperaridea
  'D-BT04/001': [
    onTrickstar(),
    auto(when.placedBy(['dress'], 'RC'), { if: unmoved }, (c) =>
      c.putUnder(c.drop(anyOf(c, TRICKSTAR, OVER)), c.self),
    ),
    auto(when.vanguardAttacks('RC'), { cost: [soulBlast(1)], limit: 'turn' }, (c) => {
      c.stand(c.self);
      c.give(c.self, { power: 5000 * c.under(c.self).length }, 'turn');
    }),
  ],
  // Trickmoon
  'D-BT04/003': [
    auto(
      when.placedFrom('drop', 'RC', (e) => e.circle === 'BC'),
      (c) => c.counterCharge(1),
    ),
    auto(when.boosts(), { if: (c) => c.vgIs({ name: 'Sealed Blaze Maiden, Bavsargra' }) }, (c) =>
      c.give(c.battle!.attacker, { power: 10_000 * c.beside('arms').length }, 'battle'),
    ),
  ],
  // Chakrabarthi Phoenix Dragon, Nirvana Jheva
  'D-BT06/001': [
    act('VC', { cost: [discard(1)], limit: 'turn' }, callPair),
    auto(when.attacks('VC'), { idle: nobodyDressed, cost: [counterBlast(1)] }, (c) =>
      standRears(c, c.rears(IN_XOVERDRESS)),
    ),
  ],
  // Brilliant Equip, Bram Vairina
  'D-BT06/002': [
    xoverDressOn(),
    cont('RC', (c) => {
      if (c.myTurn && dressed(c)) c.give(c.self, { power: c.oppVgGrade >= 3 ? 20_000 : 10_000 });
    }),
    auto(
      when.hitsVanguard('RC'),
      { if: dressed, idle: (c) => !c.oppRears().length, cost: [soulBlast(1)], limit: 'turn' },
      function* (c) {
        c.retire(yield* chooseColumn(c, c.oppRears()));
      },
    ),
  ],
  // Jeweled Sword Equip, Garou Vairina
  'D-BT06/003': [
    xoverDressOn(),
    cont('RC', (c) => {
      if (!dressed(c)) return;
      c.give(c.self, { power: 10_000 });
      if (attacking(c)) c.rule('opp', { guardAtLeast: 2 });
    }),
  ],
  // Sturdy Wall Equip, Vils Vairina
  'D-BT06/021': [
    xoverDressOn(),
    auto(when.placedBy(['dress'], 'RC'), (c) => takeFromDrop(c, { ...XOVER, where: otherName(c) })),
    cont('RC/GC', (c) => {
      if (!dressed(c)) return;
      c.flag(c.self, 'resist');
      c.give(c.self, { power: 5000, shield: 10_000 });
    }),
  ],
  // Sword Equip Dragon, Galondight
  'D-BT06/036': [
    auto(becomesDress(), { ahead: true }, (c) => {
      for (const outer of outerOf(c)) {
        const isGarou = c.is(outer, { name: 'Jeweled Sword Equip, Garou Vairina' });
        c.give(outer, { power: isGarou ? 10_000 : 5000 }, 'turn');
      }
    }),
  ],
  // Flaring Cannon Equip, Baur Vairina
  'D-BT07/001': [
    xoverDressOn(),
    act('RC', { if: dressed, idle: noTarget, cost: [soulBlast(2)] }, retireOne),
    auto(when.attacksVanguard('RC', whileDressed), function* (c) {
      c.give(c.self, { power: 2000 * c.oppOpen().length }, 'battle');
      if (c.oppRears().length > 1 || !(yield* c.mayPay([counterBlast(1)]))) return;
      c.give(c.self, { drive: -1 }, 'battle');
      c.flag(c.self, 'drives', 'battle');
    }),
  ],
  // Pierce Equip Dragon, Halbados
  'D-BT09/018': [
    auto(
      when.placedFrom('hand'),
      { if: (c) => c.vgIs(NIRVANA), cost: [counterBlast(1), move(1, 'drop', 'bottom', VAIRINA)] },
      function* (c) {
        const taken = yield* c.dig({ look: 5, filter: VAIRINA, into: 'hand', others: 'shuffle' });
        if (!taken.length) c.counterCharge(1);
      },
    ),
  ],
  // Clad in Prayer
  'D-BT09/040': {
    abilities: [
      play(
        {
          if: (c) => c.vgIs(NIRVANA) && c.rears(IN_OVERDRESS).length > 0 && c.rears(IN_XOVERDRESS).length > 0,
        },
        function* (c) {
          c.grant(yield* c.choose(c.rears(IN_OVERDRESS), { intent: 'help' }), 'standAgain', 'turn');
          const other = yield* c.choose(c.rears(IN_XOVERDRESS), { intent: 'help' });
          c.give(other, { power: 10_000 }, 'turn');
        },
      ),
    ],
    grants: {
      standAgain: auto(when.vanguardAttacks('RC'), { limit: 'turn' }, (c) => void c.stand(c.self)),
    },
  },
  // Mirror Reflection Equip, Mirrors Vairina
  'D-BT10/003': [
    xoverDressOn(),
    auto(when.placedBy(['dress'], 'RC'), { if: unmoved }, function* (c) {
      const more = yield* c.choose(c.drop(VAIRINA), {
        n: 2,
        upTo: true,
        intent: 'gain',
        verb: 'Choose',
        prompt: 'Choose up to two cards to put beneath this unit',
      });
      c.putUnder(more, c.self);
    }),
    auto(when.attacks('RC', whileDressed), function* (c) {
      c.give(c.self, { power: 10_000 }, 'battle');
      if (yield* c.mayPay([vairinaBeneath]))
        yield* perform(c, {
          'Draw a card': () => void c.draw(),
          'Counter-Charge 1': () => c.counterCharge(1),
        });
    }),
  ],
  // Explosives Equip Dragon, Launcharred
  'D-BT12/016': [
    auto(
      when.discarded((e, c) => paidToVanguard(e, c, NIRVANA)),
      { if: unmoved, cost: [soulBlast(1)] },
      (c) => c.call(c.self),
    ),
    cont('RC', (c) => {
      if (c.myTurn && c.rears(IN_XOVERDRESS).length) c.flag(c.self, 'boost');
    }),
  ],
  // Blazing Holy Sword Equip, Stravairina
  'D-BT13/001': [
    xoverDressOn(2, 4),
    cont('RC', (c) => {
      if (!c.myTurn || !c.is(c.self, { row: 'front', dressed: true })) return;
      c.give(c.self, { power: 10_000 });
      const named = c.vanguards.filter((uid) => c.is(uid, NIRVANA));
      c.give(named, { power: 10_000 });
      c.flag(named, 'tripleDrive');
    }),
    auto(
      when.stands((e, c) => dressed(c) && byVanguard(e, c)),
      { if: (c) => c.oppVgGrade >= 3, cost: [counterBlast(1)] },
      (c) => {
        c.stand(c.rears({ race: ['Talisman', 'Prayer Dragon'] }));
        if (c.under(c.self).length >= 5) clearOpposingRears(c);
      },
    ),
    // "If your opponent's vanguard is grade 3 or greater" covers its own sentence only (11.2.2).
    auto(
      when.stands((e, c) => dressed(c) && byVanguard(e, c)),
      { text: 2, if: (c) => c.oppVgGrade < 3 && c.under(c.self).length >= 5 },
      clearOpposingRears,
    ),
  ],
  // Blazing Heavenly Render Equip Dragon, Aparajea
  'D-BT13/003': [
    auto(
      when.placed('RC', (e) => e.from !== 'deck'),
      { cost: [soulBlast(1), discard(1)] },
      (c) => c.search({ filter: PRAYER_DRAGON, into: 'call' }),
    ),
    auto(becomesDress(), (c) => {
      c.draw();
      c.flag(outerOf(c), 'resist', 'opponentTurn');
    }),
  ],
  // Blazing Heavenly Slash Equip Dragon, Drahas
  'D-BT13/019': [
    auto(
      when.placed('RC'),
      {
        if: (c) => c.vgIs(NIRVANA),
        cost: [
          counterBlast(1),
          custom(
            'Retire another rear-guard',
            (c) => c.rears({ other: true }).length > 0,
            function* (c) {
              const prompt = 'Retire another rear-guard';
              const unit = yield* c.choose(c.rears({ other: true }), {
                intent: 'lose',
                verb: 'Retire',
                prompt,
              });
              // Kept for "if you retired a rear-guard in the XoverDress state", a state it is about to lose.
              c.paid.other.push(...unit.filter((uid) => c.is(uid, IN_XOVERDRESS)));
              c.g.retire(unit, c.cause);
            },
            () => ({ rears: 1 }),
          ),
        ],
      },
      function* (c) {
        const heavenly: Filter = { has: 'Blazing Heavenly' };
        const found = yield* chooseAmong(c, [...c.deck(), ...c.drop(heavenly)], heavenly, {
          n: 2,
          distinct: 'name',
          intent: 'call',
        });
        yield* c.call(found, { rest: true });
        c.shuffle();
        if (c.paid.other.length) c.draw();
      },
    ),
  ],
  // Blazing Heavenly Break Equip Dragon, Kalmodak
  'D-BT13/061': {
    abilities: [cont('under', (c) => c.grant(outerOf(c), 'strongerPerGrade'))],
    grants: {
      strongerPerGrade: auto(when.attacks('RC'), { ahead: true }, (c) =>
        c.give(c.self, { power: 2000 * c.oppVgGrade }, 'battle'),
      ),
    },
  },
  // Chakrabarthi Divine Dragon, Nirvana
  'D-SD01/001': [
    act('VC', { cost: [discard(1)], limit: 'turn' }, (c) => c.callFrom(c.drop({ grade: 0 }))),
    auto(when.attacks('VC'), { cost: [counterBlast(1)] }, (c) =>
      c.give([c.self, ...c.rears(OVER)], { power: 10_000 }, 'turn'),
    ),
  ],
  // Vairina
  'D-SD01/006': [
    onTrickstar(),
    auto(when.attacksVanguard('RC', whileDressed), function* (c) {
      c.give(c.self, { power: 10_000 }, 'battle');
      if (yield* c.mayPay([soulBlast(2)], noTarget(c))) yield* retireOne(c);
    }),
  ],
  // Blaze Maiden, Amelia
  'D-SS02/002': [
    act(
      'RC',
      {
        if: (c) => c.vgIs(NIRVANA) && c.oppVgGrade >= 3 && !c.turn('own rodeByAmelia'),
        cost: [counterBlast(1), moveSelf('soul')],
      },
      function* (c) {
        const card = yield* c.chooseOne(c.hand({ ...NIRVANA, unit: true, without: 'cannotBeRidden' }), {
          upTo: true,
          intent: 'gain',
          verb: 'Ride',
          prompt: 'Choose a card to ride',
        });
        if (card === null) return;
        c.ride(card);
        // "You cannot ride by card effects": with a Nirvana vanguard, only another Amelia could.
        c.count('own rodeByAmelia');
      },
    ),
  ],
  // Judgment Blades Equip, Ars Vairina
  'DZ-BT11/001': {
    abilities: [
      xoverDressOn(1, 4),
      auto(when.discarded(duringMyTurn), function* (c) {
        c.toSoul(c.self);
        yield* c.search({ filter: TALISMAN, into: 'drop' });
      }),
      // Cards put beneath a unit like this never announce it, so their own abilities stay quiet.
      auto(when.placedBy(['dress'], 'RC'), { if: unmoved }, (c) => c.putUnder(c.drop(), c.self)),
      cont('RC', (c) =>
        c.reroute(c.self, (to, by) =>
          to === 'drop' || saienSaves(c, to, by) ? null : { under: () => 'drop' },
        ),
      ),
      auto(when.attacks('RC', whileDressed), function* (c) {
        c.give(c.self, { power: 1000 * c.under(c.self).length }, 'battle');
        if (!wasStood(c, (e) => e.by?.side === c.me)) return;
        if (!(yield* c.confirm('Get [Critical] +1, and retire this unit at the end of the turn?'))) return;
        c.give(c.self, { critical: 1 }, 'battle');
        c.later('turnEnd', 'retire', c.self);
      }),
    ],
    grants: { retire: later((c) => void c.retire(c.targets)) },
  },
  // Trickstar & Suendi
  'DZ-BT11/003': [
    // An originalDress still lies on (RC).
    cont('RC/under/deck/drop', (c) => c.alsoNamed(c.self, 'Trickstar'), { text: 1 }),
    // Counting as two cards is part of `xoverDressOn` above.
    note(),
    auto(
      when.event('attacked', 'under', (e, c) => e.side === c.opp),
      { if: unmoved, may: true },
      function* (c) {
        yield* c.toGuard(c.self);
        c.give(c.self, { shield: 5000 }, 'battle');
      },
    ),
    cont('under', (c) =>
      c.reroute(outerOf(c), (to, by) =>
        (to === 'deck' || to === 'bind') && !saienSaves(c, to, by) ? { under: () => 'drop' } : null,
      ),
    ),
  ],
  // Blaze Maiden, Blessia
  'DZ-BT13/034': [
    auto(when.discarded(duringMyTurn), { if: hasGrade3(NIRVANA), cost: [energyBlast(3)] }, function* (c) {
      revealGrade3(c, NIRVANA);
      yield* c.search({ filter: anyOf(c, OVER, XOVER), into: 'hand' });
    }),
    act(
      'RC',
      {
        if: (c) => c.vgIs(NIRVANA_3),
        // What is paid from the soul lies in the drop zone by then.
        idle: (c) => !c.drop(PRAYER_DRAGON).length && !c.soul(PRAYER_DRAGON).length,
        cost: [soulBlast(2), retireSelf()],
      },
      (c) => c.callFrom(c.drop(PRAYER_DRAGON)),
    ),
  ],
  // Chakrabarthi Dance, "Saien"
  'DZ-SS01/Re07': [
    ...[when.movedTo('order'), when.discarded(paidToVanguard)].map((timing) =>
      auto(timing, { text: 1, if: (c) => c.vgIs(NIRVANA) }, (c) => void c.draw()),
    ),
    cont('order', (c) =>
      c.reroute(c.rears(VAIRINA), (to, by) =>
        saienSaves(c, to, by) ? { to: 'drop', under: (u) => (c.is(u, TRICKSTAR) ? 'hand' : 'drop') } : null,
      ),
    ),
  ],
  // Blaze Maiden, Cindi
  'DZ-SS08/FFR03': [
    act(
      'RC',
      { if: (c) => c.vgIs({ has: ['Nirvana', 'Bavsargra'], minGrade: 3 }), cost: [moveSelf('soul')] },
      (c) => takeFromDrop(c, anyOf(c, { tag: 'arms' }, OVER, XOVER)),
    ),
    auto(
      when.event(
        'placed',
        'drop',
        (e, c) =>
          e.circle !== 'V' &&
          c.phase !== 'battle' &&
          byVanguard(e, c, { minGrade: 3 }) &&
          c.is(e.uid, { has: ['Trickstar', 'Trickmoon'] }),
      ),
      { if: (c) => c.unmoved && isNewName(c), may: true },
      (c) => c.call(c.self),
    ),
  ],
  // Chakrabarthi Deity Dragon, Nirvana Bagarvan
  'DZ-SS15/15thSP01': [
    act('VC', { cost: [discard(1)], limit: 'turn' }, callPair),
    act('VC', { idle: noTarget, cost: [soulBlast(2)], limit: 'turn' }, retireOne),
    auto(when.attacks('VC'), { idle: nobodyDressed, cost: [counterBlast(1)], limit: 'turn' }, function* (c) {
      // After a persona ride, "any number" covers the first choice of the two as well.
      const units = yield* c.choose(c.rears(IN_XOVERDRESS), {
        intent: 'help',
        ...(c.personaRode && { any: true, distinct: 'name' }),
      });
      c.stand(units);
    }),
  ],
  // Deity Strike Equip, Garna Vairina
  'DZ-SS15/FFR03': [
    xoverDressOn(),
    auto(when.placedBy(['dress'], 'RC'), { cost: [counterBlast(1)] }, (c) => void c.draw()),
    cont('RC', (c) => {
      if (c.oppVgGrade >= 3 && dressed(c)) c.flag(c.self, 'boost');
    }),
    auto(when.attacks('RC'), { if: (c) => c.vgIs(NIRVANA_3), ahead: true }, (c) =>
      c.give(c.self, { power: 5000 }, 'battle'),
    ),
  ],
  // Blaze Equip Dragon, Vaikal
  'DZ-SS15/LG11': [
    auto(when.discarded(duringMyTurn), { if: (c) => c.unmoved && hasGrade3(NIRVANA)(c) }, (c) => {
      const call = (cost: Cost[], rest: boolean) =>
        function* () {
          revealGrade3(c, NIRVANA);
          yield* payAll(c, cost);
          yield* c.call(c.self, { rest });
        };
      const cost = [soulBlast(1)];
      return perform(c, {
        'Call it as [Rest]': call([], true),
        'Soul-Blast 1, and call it as [Stand]': payable(c, cost) && call(cost, false),
        // Not revealing a card, or not paying, leaves this card where it is.
        'Do nothing': () => {},
      });
    }),
    auto(vanguardAttacked('drop/under'), { if: (c) => c.vgIs(NIRVANA_3), cost: [moveSelf('bind')] }, (c) =>
      c.give(c.vg, { power: 5000 }, 'battle'),
    ),
  ],
});
