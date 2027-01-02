/** Frieren: Beyond Journey's End: three vanguards, the spells that they cast, and the Grimoires of a silly journey. */
import { describe, expect, test } from 'vitest';
import { RECALLER } from '../../support/card.ts';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const FERN = 'DZ-BT13/EX01';
const FRIEREN = 'DZ-BT13/EX02';
const STARK = 'DZ-BT13/EX03';
const EINSAM = 'DZ-BT13/EX04';
const PEACEFUL_ERA = 'DZ-BT13/EX05';
const CONFRONTATION = 'DZ-BT13/EX06';
const BARRIER = 'DZ-BT13/EX07';
const SEIN = 'DZ-BT13/EX08';
const DAILY_LIFE = 'DZ-BT13/EX09';
const FLOWERS = 'DZ-BT13/EX10';
const LAWINE = 'DZ-BT13/EX11';
const UEBEL = 'DZ-BT13/EX12';
const WIRBEL = 'DZ-BT13/EX13';
const KANNE = 'DZ-BT13/EX14';
const EISEN = 'DZ-BT13/EX15';
const LAND = 'DZ-BT13/EX16';
const APPRENTICE = 'DZ-BT13/EX17';
const REASON = 'DZ-BT13/EX18';
const HEITER = 'DZ-BT13/EX19';
const DEFENSIVE_MAGIC = 'DZ-BT13/EX20';
const YOUNG_FRIEREN = 'DZ-BT13/EX21';
const HIMMEL = 'DZ-BT13/EX22';
const JUDRADJIM = 'DZ-BT13/EX23';
const STRIKE = 'DZ-BT13/EX24';
const GRAPES = 'DZ-BT13/EX25';
const ROCKS = 'DZ-BT13/EX26';
const SHAVED_ICE = 'DZ-BT13/EX27';
const ZOLTRAAK = 'DZ-BT13/EX28';
const STATUES = 'DZ-BT13/EX29';
const ACCESSORIES = 'DZ-BT13/EX30';
const FIELD_OF_FLOWERS = 'DZ-BT13/EX31';
const MIKHEIT = 'DZ-BT13/EX32';
const LEVITATION = 'DZ-BT13/EX33';
const JOURNEY = 'DZ-BT13/EX35';
const PLANT = 'DZ-BT06/T01';
const CRITICAL = 'D-BT01/102';
const HEAL = 'D-BT01/105';
/** A set order that is no Grimoire. */
const MOON_GATE = 'DZ-BT07/081';

const GRIMOIRES = [SHAVED_ICE, STATUES, FIELD_OF_FLOWERS, MIKHEIT, LEVITATION, ACCESSORIES, GRAPES];

describe('Fern', () => {
  const cast = (me: SideSetup, V: string): Scenario =>
    scenario({
      me: { V: FERN, hand: [ZOLTRAAK], energy: 1, damage: 1, ...me },
      opp: { V, hand: 1 },
    }).play(ZOLTRAAK);

  test('attacks as soon as she has cast a Zoltraak, before her battle phase', () => {
    const t = cast({ FL: G2 }, G3).yes();
    expect([t.me.drive(), t.me.rested('V'), t.attacking]).toEqual([1, true, 18_000]);
    t.noGuard();
    expect([t.expect('main').kind, t.me.count('hand'), t.opp.count('damage')]).toEqual(['main', 1, 1]);
    expect([t.me.drive(), t.me.rested('V')]).toEqual([2, false]);
    expect(t.battle().attack('V', 'V').noGuard().until('battle').me.count('hand')).toBe(3);
  });
  test('checks no cards for that attack against a vanguard below grade 3', () => {
    const t = cast({}, G2).yes();
    expect(t.me.drive()).toBe(0);
    expect(t.noGuard().until('main').me.count('hand')).toBe(0);
  });
  test('cannot be boosted for it', () => {
    const t = cast({ BC: G1 }, G3).yes();
    expect([t.attacking, t.me.rested('BC')]).toEqual([18_000, false]);
  });
  test('strengthens the front row for every two Zoltraaks that are bound', () => {
    const bind = [ZOLTRAAK, ZOLTRAAK, ZOLTRAAK, ZOLTRAAK, ZOLTRAAK, STRIKE];
    const me = { V: FERN, FL: G2, BL: G1, bind };
    const powers = ({ me: side }: Scenario): number[] => [
      side.power('V'),
      side.power('FL'),
      side.power('BL'),
    ];
    expect(powers(scenario({ me }))).toEqual([23_000, 20_000, 8000]);
    expect(powers(scenario({ me, active: 'opp' }))).toEqual([13_000, 10_000, 8000]);
  });
  test('looks for certain companions up to grade 2', () => {
    const deck = [EINSAM, LAWINE, STARK, PEACEFUL_ERA, CONFRONTATION, UEBEL, LAND];
    const t = scenario({ me: { V: FERN, hand: [G1], deck } }).act('V');
    expect(t.ids(t.expect('cards').from)).toEqual([PEACEFUL_ERA, CONFRONTATION, UEBEL, LAND]);
  });
});

describe('Zoltraak', () => {
  const me = { V: FERN, drop: [ZOLTRAAK], energy: 1 };

  test('can be cast from drop, and is bound afterwards', () => {
    const t = scenario({ me, opp: { V: G2, FL: G2, FR: G1 } })
      .play(ZOLTRAAK)
      .pick('FL');
    expect([t.opp.at('FL'), t.me.zone('bind'), t.me.energy]).toEqual([null, [ZOLTRAAK], 0]);
    expect(t.me.power('V')).toBe(13_000);
  });
  test('gives power if nobody is retired, or against grade 3', () => {
    expect(
      scenario({ me, opp: { V: G2 } })
        .play(ZOLTRAAK)
        .me.power('V'),
    ).toBe(18_000);
    expect(
      scenario({ me, opp: { V: G3, FL: G2 } })
        .play(ZOLTRAAK)
        .me.power('V'),
    ).toBe(18_000);
  });
  test('is only for Fern', () => {
    expect(scenario({ me: { ...me, V: FRIEREN } }).expect('main').order).toEqual([]);
  });
});

describe('Frieren', () => {
  test('does more the more Grimoires she has', () => {
    const studies = [2, 3, 5, 7].map((n) => {
      const me = { V: FRIEREN, FL: G2, damage: 1, order: GRIMOIRES.slice(0, n) };
      const t = scenario({ me }).act('V');
      return [t.me.count('hand'), t.me.power('FL'), t.me.drive()];
    });
    expect(studies).toEqual([
      [0, 10_000, 2],
      [1, 10_000, 2],
      [1, 15_000, 2],
      [1, 15_000, 3],
    ]);
  });

  describe('opens a Grimoire for each energy that she pays', () => {
    const me: SideSetup = { V: FRIEREN, FL: G2, rested: ['FL'], energy: 2, drop: [G0] };

    test('and uses what it does when it comes into the order zone', () => {
      const t = scenario({ me: { ...me, order: [SHAVED_ICE, STATUES, MIKHEIT] } }).act('V');
      expect(t.expect('option').options).toEqual(['Energy-Blast 1', 'Energy-Blast 2']);
      t.choose('Energy-Blast 2').pick(SHAVED_ICE, STATUES).first(STATUES).pick('FL').until('main');
      expect([t.me.rested('FL'), t.me.count('hand'), t.me.energy]).toEqual([false, 1, 0]);
    });
    test('but none with the same card name as another one', () => {
      const t = scenario({ me: { ...me, order: [SHAVED_ICE, SHAVED_ICE, SHAVED_ICE] } }).act('V');
      expect(t.choose('2').pick(SHAVED_ICE, SHAVED_ICE).until('main').me.count('hand')).toBe(0);
    });
    test('and only Grimoires', () => {
      const t = scenario({ me: { ...me, order: [SHAVED_ICE, MIKHEIT, JOURNEY] } })
        .act('V')
        .choose('1');
      expect(t.ids(t.expect('cards').from)).toEqual([SHAVED_ICE, MIKHEIT]);
    });
  });
});

describe('Stark', () => {
  test('strengthens the rear-guards in front of him against grade 3, all the time', () => {
    const powers = [
      scenario({ me: { V: STARK, FL: G2, BL: G1 } }),
      scenario({ me: { V: STARK, FL: G2, BL: G1 }, active: 'opp' }),
      scenario({ me: { V: STARK, FL: G2, BL: G1 }, opp: { V: G2 } }),
    ].map(({ me }) => [me.power('V'), me.power('FL'), me.power('BL')]);
    expect(powers).toEqual([
      [13_000, 15_000, 8000],
      [13_000, 15_000, 8000],
      [13_000, 10_000, 8000],
    ]);
  });
  test('stands a companion when he attacks', () => {
    const me = { V: STARK, FL: G2, FR: G2, rested: ['FL' as const], damage: 1 };
    const t = scenario({ me }).battle().attack('V', 'V').yes().pick('FL');
    expect(t.me.rested('FL')).toBe(false);
  });
  test('withstands an attack for a card from hand', () => {
    const me = { V: STARK, hand: [G1, G2] };
    const t = scenario({ active: 'opp', phase: 'battle', me }).attack('V', 'V').yes().pick(G1);
    expect(t.defending).toBe(28_000);
  });

  describe('survives the last damage', () => {
    /** Two attacks on him, for one damage each. */
    const survives = (checks: string[], damage: number, V = STARK): (number | null)[] => {
      const me = { V, damage, deck: checks };
      const t = scenario({ active: 'opp', phase: 'battle', me, opp: { V: G2, FL: G3, FR: G3 } });
      return (['FL', 'FR'] as const).map((circle) => {
        if (t.match.decisions.length) t.attack(circle, 'V').until('battle');
        return t.match.game.s.winner ?? t.me.count('damage');
      });
    };
    const LOST = 1;

    test('once in a fight, if the check reveals a strike or himself', () => {
      expect(survives([STRIKE, STRIKE], 5)).toEqual([5, LOST]);
      expect(survives([CONFRONTATION, G1], 5)).toEqual([5, LOST]);
      expect(survives([STARK, G1], 5)).toEqual([5, LOST]);
      expect(survives([G1], 5)).toEqual([LOST, LOST]);
      expect(survives([STRIKE], 5, FERN)).toEqual([LOST, LOST]);
    });
    test('and heals nothing below five damage', () => {
      expect(survives([STRIKE, G1], 3)).toEqual([4, 5]);
    });
  });
});

describe('Dragon Slaying Strike', () => {
  const me = { V: STARK, FL: G2, drop: [STRIKE] };

  test('can be used from drop, and draws a card for a hit', () => {
    const t = scenario({ me }).play(STRIKE);
    expect([t.me.power('V'), t.me.zone('bind')]).toEqual([23_000, [STRIKE]]);
    t.battle().attack('V', 'V').until('option').yes().until('battle');
    expect(t.me.count('hand')).toBe(3);
  });
  test('gives half as much against a vanguard below grade 3', () => {
    expect(
      scenario({ me, opp: { V: G2 } })
        .play(STRIKE)
        .me.power('V'),
    ).toBe(18_000);
  });
});

test('Judradjim clears a column, and only against grade 3', () => {
  const me = { V: FRIEREN, FL: G2, BL: G1, hand: [JUDRADJIM], energy: 2 };
  const t = scenario({ me, opp: { FL: G2, BL: G1, FR: G2 } });
  t.play(JUDRADJIM).to('FL');
  expect([t.opp.at('FL'), t.opp.at('BL'), t.opp.at('FR')]).toEqual([null, null, G2]);
  expect([t.me.power('V'), t.me.power('FL'), t.me.power('BL')]).toEqual([18_000, 15_000, 8000]);
  expect(t.me.critical('V')).toBe(2);
  expect(scenario({ me, opp: { V: G2 } }).expect('main').order).toEqual([]);
});

describe('a silly but fun journey', () => {
  const me: SideSetup = {
    V: HIMMEL,
    ride: [REASON, FRIEREN],
    hand: [G1, SEIN],
    deck: [G1, MIKHEIT, SHAVED_ICE],
    drop: [FIELD_OF_FLOWERS],
  };

  test('begins when Himmel rides, and collects Grimoires from deck and drop', () => {
    const t = scenario({ phase: 'ride', me }).ride(REASON, G1).first(REASON).yes().first(JOURNEY).yes();
    t.choose('deck').pick(SHAVED_ICE).until('main');
    expect(t.me.zone('order')).toEqual([JOURNEY, SHAVED_ICE]);
    t.call(SEIN, 'FL').first(JOURNEY).yes().choose('drop').pick(FIELD_OF_FLOWERS).until('main');
    expect(t.me.zone('order')).toEqual([JOURNEY, SHAVED_ICE, FIELD_OF_FLOWERS]);
  });
  test('needs a Frieren of grade 3 in the ride deck', () => {
    const t = scenario({ phase: 'ride', me: { ...me, ride: [REASON, STARK] } }).ride(REASON, G1);
    expect(t.until('main').me.zone('order')).toEqual([]);
  });
  test('goes on when Frieren becomes the vanguard', () => {
    const t = scenario({ phase: 'ride', me: { ...me, V: FLOWERS, ride: [FRIEREN], order: [JOURNEY] } });
    t.ride(FRIEREN, G1).first(JOURNEY).yes().choose('deck').pick(MIKHEIT).until('main');
    expect(t.me.zone('order')).toEqual([JOURNEY, MIKHEIT]);
  });
  test('finds nothing for a unit that is called in the battle phase', () => {
    const party = { V: FRIEREN, FL: RECALLER, FR: LAND, order: [JOURNEY], deck: [MIKHEIT] };
    const battle = scenario({ me: party }).battle().attack('FL', 'V').until('battle');
    expect([battle.me.at('FR'), battle.me.zone('order')]).toEqual([LAND, [JOURNEY]]);
    const main = scenario({ me: party }).act('FL').yes().pick(MIKHEIT).until('main');
    expect([main.me.at('FR'), main.me.zone('order')]).toEqual([LAND, [JOURNEY, MIKHEIT]]);
  });
  test('has no room for other set orders', () => {
    const orders = { V: FRIEREN, hand: [MOON_GATE], order: [JOURNEY, MIKHEIT] };
    const t = scenario({ me: orders }).play(MOON_GATE);
    expect([t.me.zone('order'), t.me.zone('drop')]).toEqual([[JOURNEY, MIKHEIT], [MOON_GATE]]);
  });
});

describe('a Grimoire', () => {
  const read = (id: string, setup: SideSetup = {}): Scenario =>
    scenario({ me: { V: FRIEREN, hand: [id], energy: 2, ...setup } }).play(id);

  test('is only for Frieren', () => {
    const hand = [SHAVED_ICE];
    const orders = [FRIEREN, FERN].map(
      (V) => scenario({ me: { V, hand, energy: 2 } }).expect('main').order.length,
    );
    expect(orders).toEqual([1, 0]);
  });
  test('turns sweet grapes into a card from drop', () => {
    const drop = [G1, G3, ZOLTRAAK, DEFENSIVE_MAGIC, CRITICAL];
    const t = read(GRAPES, { hand: [GRAPES, G2], drop }).pick(G2);
    expect(t.ids(t.expect('cards').from)).toEqual([G1, ZOLTRAAK, G2]);
    expect(t.pick(ZOLTRAAK).me.zone('hand')).toEqual([ZOLTRAAK]);
    expect(
      read(GRAPES, { hand: [GRAPES, G2], drop })
        .pick()
        .me.zone('hand'),
    ).toEqual([G2]);
  });
  test('moves rocks, so that new damage lies as the healed card did', () => {
    const damage = { damage: [G2], spent: 1, deck: [G3] };
    const [up, down] = [G2, G1].map((healed) => read(ROCKS, damage).pick(healed).me);
    expect([up!.zone('damage'), up!.faceUpDamage]).toEqual([[G1, G3], 1]);
    expect([down!.zone('damage'), down!.faceUpDamage]).toEqual([[G2, G3], 1]);
    expect(read(ROCKS).me.count('damage')).toBe(0);
  });
  test('brings a statue back to life', () => {
    const t = read(STATUES, { FL: G2, rested: ['V', 'FL'] });
    expect(t.pick('V').me.rested('V')).toBe(false);
  });
  test('frees a unit that is locked', () => {
    const t = scenario({ me: { V: FRIEREN, FL: G2, hand: [STATUES], energy: 2 } });
    t.match.game.lock([t.me.uid('FL')], null);
    t.play(STATUES).pick('FL');
    expect([t.me.rested('FL'), t.match.game.lockedOf(0)]).toEqual([false, []]);
  });
  test('finds a lost trigger, but neither [Heal] nor [Over]', () => {
    const t = read(ACCESSORIES, { drop: [CRITICAL, HEAL, 'D-BT06/WO01', G1] });
    expect(t.ids(t.expect('cards').from)).toEqual([CRITICAL]);
    expect(t.pick(CRITICAL).me.zone('drop')).toEqual([HEAL, 'D-BT06/WO01', G1]);
  });
  test('makes flowers grow', () => {
    expect(read(FIELD_OF_FLOWERS).yes().to('BC').me.at('BC')).toBe(PLANT);
  });
  test('looks ahead', () => {
    expect(
      read(MIKHEIT, { deck: [G3] })
        .pick(G3)
        .me.zone('deck')
        .at(-1),
    ).toBe(G3);
    expect(
      read(MIKHEIT, { deck: [G3] })
        .pick()
        .me.zone('deck')[0],
    ).toBe(G3);
  });
  test('lifts a card from drop into soul', () => {
    expect(
      read(LEVITATION, { drop: [G0] })
        .pick(G0)
        .me.zone('soul'),
    ).toEqual([G0]);
  });
});

describe('the ride line', () => {
  test('looks for two normal orders with the pupil, and two more with Stark', () => {
    const deck = [G1, STRIKE, ZOLTRAAK, MIKHEIT];
    for (const [V, next] of [
      [YOUNG_FRIEREN, APPRENTICE],
      [APPRENTICE, DAILY_LIFE],
    ] as const) {
      const t = scenario({ phase: 'ride', me: { V, ride: [next], hand: [G0], deck } }).ride(next, G0);
      expect(t.until('cards').pick(STRIKE, ZOLTRAAK).until('main').me.zone('hand')).toContain(ZOLTRAAK);
      const other = scenario({ phase: 'ride', me: { V: G1, hand: [next], deck } });
      expect(other.ride(next).until('main').me.count('hand')).toBe(0);
    }
  });
  test('looks for a normal unit when Frieren sets out', () => {
    const deck = [DEFENSIVE_MAGIC, CRITICAL, ZOLTRAAK, SEIN];
    const t = scenario({ phase: 'ride', me: { V: FLOWERS, ride: [FRIEREN], hand: [G0], deck } });
    t.ride(FRIEREN, G0);
    expect(t.ids(t.expect('cards').from)).toEqual([SEIN]);
  });
});

describe('the companions', () => {
  test('Fern draws for a counter or three energy, and hits harder after an order', () => {
    const me = { V: FERN, hand: [EINSAM], energy: 3, damage: 1 };
    const t = scenario({ me }).call(EINSAM, 'FL').yes().choose('Energy-Blast 3');
    expect([t.me.energy, t.me.faceUpDamage, t.me.count('hand')]).toEqual([0, 1, 1]);
    const attack = (orders: string[]): number => {
      const party = { V: FRIEREN, FL: EINSAM, hand: orders, energy: 2 };
      const fight = scenario({ me: party, opp: { hand: 1 } });
      for (const order of orders) fight.play(order);
      return fight.battle().attack('FL', 'V').attacking;
    };
    // Judradjim itself gives the front row 5000.
    expect([attack([]), attack([JUDRADJIM])]).toEqual([15_000, 25_000]);
  });
  test('Frieren calls a unit or takes a normal order, once an order has been played', () => {
    const me = {
      V: FRIEREN,
      hand: [PEACEFUL_ERA, JUDRADJIM],
      energy: 2,
      soul: 2,
      deck: [PEACEFUL_ERA, ZOLTRAAK, MIKHEIT],
    };
    const t = scenario({ me }).play(JUDRADJIM).call(PEACEFUL_ERA, 'FL').yes().pick(G1);
    t.pick(PEACEFUL_ERA).to('FR');
    // The second one was called by a unit.
    expect([t.expect('main').kind, t.me.at('FR'), t.me.count('soul')]).toEqual(['main', PEACEFUL_ERA, 1]);
    const order = scenario({ me }).play(JUDRADJIM).call(PEACEFUL_ERA, 'FL').yes().pick(G1);
    expect(order.pick(ZOLTRAAK).me.zone('hand')).toEqual([ZOLTRAAK]);
    expect(scenario({ me }).call(PEACEFUL_ERA, 'FL').asking.kind).toBe('main');
  });
  test('Frieren needs a party of four against grade 3', () => {
    const attack = (me: SideSetup, target: 'V' | 'FL'): number =>
      scenario({ me: { V: FRIEREN, FL: PEACEFUL_ERA, ...me }, opp: { FL: G2, hand: 1 } })
        .battle()
        .attack('FL', target).attacking;
    expect(attack({ FR: G1, BL: G1 }, 'V')).toBe(20_000);
    expect(attack({ FR: G1, BL: G1 }, 'FL')).toBe(10_000);
    expect(attack({ FR: G1 }, 'V')).toBe(10_000);
  });
  test('Stark comes back from drop for an order, unless he is there', () => {
    const me = { V: STARK, hand: [STRIKE], drop: [CONFRONTATION, CONFRONTATION] };
    const t = scenario({ me }).play(STRIKE).until('circle').to('FR').until('main');
    expect([t.me.at('FR'), t.me.zone('drop')]).toEqual([CONFRONTATION, [CONFRONTATION]]);
  });
  test('Stark stands after the first battle, and after no other', () => {
    const me = { V: STARK, FL: CONFRONTATION, FR: G2, soul: 2 };
    const first = scenario({ me }).battle().attack('FL', 'V').until('option').yes();
    expect([first.me.rested('FL'), first.me.count('soul')]).toEqual([false, 0]);
    const second = scenario({ me: { ...me, BR: G1 } })
      .battle()
      .attack('FR', 'V')
      .until('battle')
      .attack('FL', 'V');
    expect(second.until('battle').me.rested('FL')).toBe(true);
  });
  test('Frieren pays for a spell with a counter or a card from hand', () => {
    const me = { V: FRIEREN, hand: [BARRIER, G2], damage: 1, deck: [ZOLTRAAK] };
    const call = (): Scenario => scenario({ me }).call(BARRIER, 'BL');
    expect(call().pick(ZOLTRAAK).yes().until('main').me.zone('hand')).toEqual([G2, ZOLTRAAK]);
    const t = call().pick(ZOLTRAAK).no().pick(G2);
    expect([t.me.zone('hand'), t.me.zone('soul')]).toEqual([[ZOLTRAAK], [G2]]);
    expect(call().pick().asking.kind).toBe('main');
  });
  test('Frieren helps the unit in front of her if nobody boosts it', () => {
    const attacks = [false, true].map((boost) => {
      const t = scenario({ me: { V: FRIEREN, FL: G2, BL: BARRIER }, opp: { hand: 1 } });
      return t.battle().attack('FL', 'V', boost).attacking;
    });
    expect(attacks).toEqual([15_000, 18_000]);
  });
  test('Sein goes into soul for three energy', () => {
    const t = scenario({ me: { V: FRIEREN, BC: SEIN } }).act('BC');
    expect([t.me.energy, t.me.zone('soul')]).toEqual([3, [SEIN]]);
  });
  test('Lawine and Kanne fight together', () => {
    const me = { V: FRIEREN, FL: LAWINE, BL: KANNE, energy: 2 };
    const opp = { FL: G2, hand: ['D-BT01/109'] };
    const t = scenario({ me, opp }).battle().attack('FL', 'V', true).yes();
    expect([t.attacking, t.opp.at('FL'), t.expect('guard').blitz]).toEqual([23_000, null, []]);
    expect(scenario({ me: { ...me, BL: SEIN } }).me.power('BL')).toBe(8000);
  });
  test('Kanne guards better once ten cards are in drop', () => {
    const shields = [9, 10].map((drop) => {
      const me = { V: FRIEREN, hand: [KANNE, G1], energy: 2, drop };
      const t = scenario({ active: 'opp', phase: 'battle', me }).attack('V', 'V').guard(KANNE);
      if (t.asking.kind === 'option') t.yes();
      return t.me.shield;
    });
    expect(shields).toEqual([5000, 15_000]);
  });
  test('Übel cuts, or holds somebody in place', () => {
    const me = { V: FRIEREN, FL: UEBEL, energy: 2 };
    const opp = { V: G3, FR: G2, FL: G2, rested: ['FR' as const, 'FL' as const] };
    const cut = scenario({ me, opp }).act('FL').choose(0);
    expect([cut.opp.at('FR'), cut.opp.at('FL'), cut.me.power('FL')]).toEqual([null, G2, 15_000]);
    const held = scenario({ me, opp }).act('FL').choose(1);
    expect([held.opp.has('FR', 'cannotIntercept'), held.opp.has('FL', 'cannotIntercept')]).toEqual([
      true,
      false,
    ]);
    held.endTurn().until('main');
    expect([held.active, held.opp.rested('FR'), held.opp.rested('FL')]).toEqual(['opp', true, false]);
  });
  test('Wirbel pays only against grade 3', () => {
    const me = { V: FRIEREN, FL: WIRBEL, energy: 2 };
    const attack = (V: string): Scenario =>
      scenario({ me, opp: { V, FL: G2, hand: 1 } })
        .battle()
        .attack('FL', 'V')
        .yes();
    const t = attack(G3).yes();
    expect([t.attacking, t.me.energy, t.opp.has('FL', 'doesNotStand')]).toEqual([20_000, 0, true]);
    expect([attack(G2).attacking, attack(G2).me.energy]).toEqual([15_000, 2]);
  });
  test('Eisen sends Stark against a whole column', () => {
    const me = { V: STARK, BC: EISEN };
    const t = scenario({ me, opp: { FL: G2, BL: G1, hand: 1 } })
      .act('BC')
      .yes();
    expect([t.me.power('V'), t.me.count('soul')]).toEqual([18_000, 1]);
    const { targets } = t.battle().attack('V', 'FL').expect('guard');
    expect(targets.map(({ uid }) => uid)).toEqual([t.opp.uid('FL'), t.opp.uid('BL')]);
    expect(scenario({ me: { V: STARK, BL: EISEN } }).canAct('BL')).toBe(false);
    expect(scenario({ me: { V: FRIEREN, BC: EISEN } }).canAct('BC')).toBe(false);
  });
  test('Land intercepts from the back row, and comes back if he is beaten', () => {
    const me = { V: FRIEREN, FL: LAND, BL: LAND, energy: 2, hand: 1 };
    const guard = scenario({ active: 'opp', phase: 'battle', me }).attack('V', 'V').expect('guard');
    expect(guard.intercept.length).toBe(2);
    const t = scenario({ active: 'opp', phase: 'battle', me }).attack('V', 'FL').noGuard();
    expect(t.yes().me.zone('hand')).toContain(LAND);
  });
  test('Heiter guides Fern to Frieren, or charges a counter', () => {
    const me = { V: FERN, hand: [HEITER], damage: 2, deck: [BARRIER, EINSAM, JUDRADJIM] };
    const call = (): Scenario => scenario({ me }).call(HEITER, 'FL').yes();
    expect(call().pick(BARRIER).me.faceUpDamage).toBe(1);
    expect(call().pick().me.faceUpDamage).toBe(2);
  });
  test('the sentinel costs a card only if two are left', () => {
    const hands = [
      [DEFENSIVE_MAGIC, G1, G2],
      [DEFENSIVE_MAGIC, G1],
    ].map((hand) => {
      const t = scenario({ active: 'opp', phase: 'battle', me: { V: FERN, hand } }).attack('V', 'V');
      t.guard(DEFENSIVE_MAGIC).until('guard');
      expect(t.expect('guard').targets[0]!.cannotBeHit).toBe(true);
      return t.me.count('hand');
    });
    expect(hands).toEqual([1, 1]);
  });
});
