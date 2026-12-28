import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const RAIN = 'D-BT01/009';
const MASQUES = 'D-BT10/013';
const GRAVE = 'D-SS02/SSR03';
const NADIR = 'DZ-BT02/013';
const GRIEF = 'D-BT01/054';
const WILD_INTELLIGENCE = 'D-BT02/025';
const TOXIN = 'DZ-BT02/062';
const BRAND = 'DZ-BT02/112';
const KEEL = 'D-BT10/033';
const BIST = 'D-BT09/015';
const ABOMINATION = 'DZ-BT02/014';
const TRUDELIESE = 'DZ-BT02/038';
const SPLIT = 'DZ-BT02/106';
const FISHING = 'DZ-BT02/110';
const CARRION = 'DZ-BT11/015';
const VIGILAR = 'DZ-BT11/060';
const HOPPER = 'D-BT13/096';
const PRISON_DRAGON = 'D-BT04/015';
const SCISSORS = 'DZ-BT04/037';
const GUTTLER = 'DZ-BT04/108';
const SET_ORDER = 'D-BT08/053';

describe('Mysterious Rain Spiritualist, Zorga', () => {
  test('fuses two orders: both costs are paid, both effects happen, the second order is bound', () => {
    const t = scenario({
      me: { V: RAIN, hand: [GRIEF], drop: [WILD_INTELLIGENCE, GRIEF], deck: [G2, G1, G1], damage: 2 },
    });
    // Another Grief has the same name, so only Wild Intelligence can join.
    expect(t.play(GRIEF).expect('cards').from).toHaveLength(1);
    t.pick(WILD_INTELLIGENCE);
    // Grief: three units, but there is only the vanguard. Then Wild Intelligence calls from the drop.
    expect(t.me.power('V')).toBe(23_000);
    t.pick(G2).to('FL');
    expect([t.me.at('FL'), t.me.faceUpDamage]).toEqual([G2, 0]);
    expect(t.me.zone('bind')).toEqual([WILD_INTELLIGENCE]);
  });

  test('cannot fuse what it cannot pay for', () => {
    const t = scenario({ me: { V: RAIN, hand: [GRIEF], drop: [WILD_INTELLIGENCE], damage: 1 } });
    t.play(GRIEF);
    expect(t.expect('main')).toBeTruthy();
    expect(t.me.zone('drop')).toEqual([WILD_INTELLIGENCE, GRIEF]);
  });

  test('calls any unit from drop', () => {
    const t = scenario({ me: { V: RAIN, drop: [G3, GRIEF], damage: 1 } });
    t.act('V').pick(G3).to('FR');
    expect(t.me.at('FR')).toBe(G3);
  });
});

test('Zorga Masques takes back a unit or an order, and strengthens the front row after Alchemagic', () => {
  const t = scenario({
    me: { V: MASQUES, soul: [RAIN], hand: [TOXIN], drop: [GRIEF, G2], FL: G2, BL: G1, damage: 1 },
  });
  t.act('V').pick(GRIEF);
  expect(t.me.zone('hand')).toContain(GRIEF);
  // The same name is allowed for Masques.
  const fused = scenario({ me: { V: MASQUES, hand: [GRIEF], drop: [GRIEF], FL: G2, BL: G1, damage: 2 } });
  fused.play(GRIEF).pick(GRIEF);
  expect([fused.me.power('FL'), fused.me.power('BL')]).toEqual([20_000, 8000]);
});

test('Keel Severing appears on a Dragontree marker when Zorga Masques attacks', () => {
  const t = scenario({
    me: { V: MASQUES, hand: [BIST], drop: [KEEL], FL: G1, damage: 2 },
    opp: { hand: 0 },
  });
  t.call(BIST, 'BL').yes().to('FR').battle().attack('V', 'V').yes().pick('FL');
  expect([t.me.at('FR'), t.me.at('FL')]).toEqual([KEEL, null]);
  // 5,000 of its own and 5,000 for the marker.
  expect(t.me.power('FR')).toBe(10_000);

  // It needs a marker, and there must not be another one out.
  const attack = (more: SideSetup) => {
    const me = { V: MASQUES, drop: [KEEL], FL: G1, damage: 2, ...more };
    return scenario({ me, opp: { hand: 0 } })
      .battle()
      .attack('V', 'V');
  };
  const markers = { BL: ['Dragontree'] };
  expect(attack({ markers }).expect('option').idle).toBeUndefined();
  expect(attack({}).expect('option').idle).toBe(true);
  expect(attack({ markers, FR: KEEL }).asking.kind).not.toBe('option');
});

test('Grave=Zorga takes an order back and may fuse for the rest of the turn', () => {
  const t = scenario({
    me: { V: GRAVE, hand: [G1, WILD_INTELLIGENCE], drop: [GRIEF], soul: 1, damage: 2, FL: G2, deck: [G1] },
  });
  t.act('V').pick(G1).play(GRIEF);
  // Nothing in drop fits yet: the grade 1 cards are units.
  expect(t.me.zone('drop')).not.toContain(WILD_INTELLIGENCE);
  const fused = scenario({
    me: { V: GRAVE, hand: 1, drop: [GRIEF, WILD_INTELLIGENCE], soul: 1, damage: 2, FL: G2 },
  });
  fused.act('V').pick(GRIEF).play(GRIEF).pick(WILD_INTELLIGENCE);
  expect(fused.me.power('FL')).toBe(15_000);
});

describe('Zorga Nadir', () => {
  const bound = { bind: [WILD_INTELLIGENCE], energy: 4 };

  test('calls two units for the turn, stronger for each different order bound', () => {
    const t = scenario({ me: { V: NADIR, ...bound, drop: [GRIEF, G2, VIGILAR, G1] } });
    t.act('V').pick(G2, VIGILAR).to('FL').to('FR');
    // Two different orders are bound now; Vigilar gives an energy back.
    expect([t.me.power('FL'), t.me.power('FR'), t.me.energy]).toEqual([20_000, 18_000, 3]);
    t.endTurn();
    expect([t.me.at('FL'), t.me.at('FR')]).toEqual([null, null]);
  });

  test('fuses with orders from the bind zone', () => {
    const t = scenario({ me: { V: NADIR, bind: [GRIEF], hand: [WILD_INTELLIGENCE], damage: 2, deck: [G2] } });
    t.play(WILD_INTELLIGENCE).pick(GRIEF).pick(G2).to('FL');
    expect(t.me.at('FL')).toBe(G2);
    expect(t.me.zone('bind')).toEqual([GRIEF]);
  });

  test('stands a whole column up, once per fight', () => {
    const t = scenario({
      me: { V: NADIR, FL: G2, BL: G1, FR: G2, rested: ['FL', 'BL', 'FR'], soul: 2 },
      opp: { hand: 0 },
    });
    t.battle().attack('V', 'V').yes().pick(G1).to('BL');
    expect(['FL', 'BL', 'FR'].map((c) => t.me.rested(c as 'FL'))).toEqual([false, false, true]);
    t.endTurn();
    expect([t.me.at('FL'), t.me.at('BL'), t.me.at('FR')]).toEqual([null, null, G2]);
    t.until('main').until('battle').attack('V', 'V').until('main');
    expect(t.me.count('soul')).toBe(1);
  });

  test('gains an attack that trades rear-guards, or power for units back from drop', () => {
    const toxin = scenario({ me: { V: NADIR, hand: [TOXIN], FL: G1 }, opp: { FL: G2, hand: 1 } });
    toxin.play(TOXIN).battle().attack('V', 'V').yes();
    expect([toxin.me.at('FL'), toxin.opp.at('FL'), toxin.me.power('V')]).toEqual([null, null, 23_000]);
    const brand = scenario({ me: { V: NADIR, hand: [BRAND], drop: [GRIEF, G2], energy: 2, FR: G2 } });
    brand.act('V').pick(G2).to('FL').play(BRAND);
    expect([brand.me.power('FL'), brand.me.power('FR')]).toEqual([20_000, 10_000]);
  });
});

test('Carrion Crush comes from hand or drop when Zorga Nadir attacks, but only one', () => {
  const t = scenario({
    me: { V: NADIR, hand: [CARRION], drop: [CARRION], bind: [GRIEF, TOXIN], FL: G1, FR: G1, damage: 3 },
    opp: { hand: 0 },
  });
  t.battle().attack('V', 'V').yes().pick('FL').to('FL');
  expect([t.me.at('FL'), t.me.power('FL')]).toEqual([CARRION, 18_000]);
  expect(t.me.at('FR')).toBe(G1);
  // After its own attack it binds itself to bring an order back.
  t.attack('FL', 'V').yes().pick(TOXIN);
  expect(t.me.zone('bind')).toEqual([GRIEF, CARRION]);
  expect(t.me.zone('hand')).toContain(TOXIN);
});

test('Abomination joins the battle phase after Alchemagic, with an extra critical', () => {
  const t = scenario({
    me: { V: NADIR, bind: [GRIEF], hand: [WILD_INTELLIGENCE], drop: [ABOMINATION], damage: 2 },
  });
  t.play(WILD_INTELLIGENCE).pick(GRIEF).pick().battle().yes().to('FL');
  expect([t.me.at('FL'), t.me.critical('FL')]).toEqual([ABOMINATION, 2]);
  const plain = scenario({ me: { V: NADIR, hand: [WILD_INTELLIGENCE], drop: [ABOMINATION], damage: 1 } });
  plain.play(WILD_INTELLIGENCE).pick().battle();
  expect(plain.asking.kind).toBe('battle');
});

test('Trudeliese lends 10,000 to a rear-guard that is gone at the end of the turn', () => {
  const t = scenario({
    me: { V: NADIR, BC: TRUDELIESE, FL: G2, bind: [GRIEF, TOXIN] },
    opp: { hand: 1 },
  });
  t.battle().attack('V', 'V', true).pick('FL');
  // 13,000 and a boost of 8,000 + 5,000 + 2,000.
  expect(t.attacking).toBe(28_000);
  expect(t.me.power('FL')).toBe(20_000);
  t.noGuard().endTurn();
  expect(t.me.at('FL')).toBeNull();
});

test('the ride line fishes for an order, and Bribe Hopper brings bound ones back', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: FISHING, ride: [SPLIT, NADIR], hand: 2, soul: 1, deck: [G2, GRIEF, TOXIN, G3] },
  });
  t.ride(SPLIT).yes().pick(G1);
  expect(() => t.pick(G2, G3)).toThrow();
  t.pick(G3, GRIEF);
  expect(t.me.zone('hand')).toContain(GRIEF);
  expect(t.me.zone('drop')).toContain(G3);

  const hopper = scenario({ me: { V: RAIN, BC: HOPPER, bind: [GRIEF], damage: 1 }, opp: { hand: 1 } });
  hopper.battle().attack('V', 'V', true).yes();
  expect(hopper.me.zone('hand')).toEqual([GRIEF]);
});

test('Roaming Prison Dragon answers a normal order, with both bonuses after Alchemagic', () => {
  const plain = scenario({ me: { V: RAIN, hand: [GRIEF], drop: [PRISON_DRAGON], damage: 1 } });
  plain.play(GRIEF).yes().to('FL').choose(1);
  expect([plain.me.power('FL'), plain.me.critical('FL')]).toEqual([5000, 2]);
  const fused = scenario({
    me: { V: RAIN, hand: [GRIEF], drop: [PRISON_DRAGON, WILD_INTELLIGENCE], damage: 2 },
  });
  fused.play(GRIEF).pick(WILD_INTELLIGENCE).pick().yes().to('FL');
  expect([fused.me.power('FL'), fused.me.critical('FL')]).toEqual([15_000, 2]);
  // One that the order itself discards was not in drop when the order was played.
  const milled = scenario({ me: { V: RAIN, hand: [WILD_INTELLIGENCE], deck: [PRISON_DRAGON], damage: 1 } });
  milled.play(WILD_INTELLIGENCE).pick();
  expect(milled.asking.kind).toBe('main');
});

test('Sea Scissors trades two units for an order, and Guttler is strong under a Divine Skill', () => {
  const t = scenario({ me: { V: NADIR, BL: SCISSORS, FL: G1, FR: G1, drop: [GRIEF, G2] } }).act('BL');
  expect([t.me.at('FL'), t.me.at('FR'), t.me.at('BL')]).toEqual([null, null, SCISSORS]);
  expect(t.me.zone('hand')).toEqual([GRIEF]);
  const guttler = (V: string): number => scenario({ me: { V, BL: GUTTLER } }).me.power('BL');
  expect([guttler(NADIR), guttler(MASQUES)]).toEqual([13_000, 8000]);
});

test('Split the Preordained is stronger in a turn in which you played an order', () => {
  const t = scenario({ me: { V: NADIR, FL: SPLIT, hand: [WILD_INTELLIGENCE], damage: 1 } });
  expect(t.me.power('FL')).toBe(10_000);
  expect(t.play(WILD_INTELLIGENCE).pick().me.power('FL')).toBe(15_000);
});

test('Abyss Fishing shows the seven cards even if none of them fits', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: FISHING, ride: [SPLIT], hand: 1, soul: 1, deck: Array<string>(7).fill(SET_ORDER) },
  });
  const seen = t.ride(SPLIT).yes().pick(G1).expect('cards');
  expect([seen.from.length, seen.among.length]).toEqual([0, 7]);
});
