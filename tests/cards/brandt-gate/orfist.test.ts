import { describe, expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const DEUS = 'D-BT01/005';
const REGIS = 'D-SS02/SSR02';
const MASQUES = 'D-BT12/FFR07';
const TWILIGHT = 'DZ-SS15/Re21';
const HOLLOWING = 'D-BT01/043';
const ECLIPSED = 'D-BT02/094';
const DARKNESS = 'D-BT01/094';
const ETERNITY = 'D-BT03/043';
const POLARXIS = 'D-SS08/008';
const EXCESSIVM = 'DZ-BT10/027';
const TOKEN = 'TOKEN/shadow-army';

describe('Cardinal Deus, Orfist', () => {
  test('gains power at night, which other cards in the order zone prevent', () => {
    const power = (order: string[]) => scenario({ me: { V: DEUS, order } }).me.power('V');
    expect(power([])).toBe(13_000);
    expect(power([HOLLOWING])).toBe(18_000);
    expect(power([HOLLOWING, HOLLOWING])).toBe(18_000);
    expect(power([HOLLOWING, 'D-BT07/073'])).toBe(13_000);
  });

  test('calls up to three tokens during Abyssal Dark Night', () => {
    const t = scenario({ me: { V: DEUS, FL: G1, order: [HOLLOWING], hand: [ECLIPSED], soul: 0, damage: 3 } });
    expect(t.canAct('V')).toBe(false);
    t.play(ECLIPSED).to('BL');
    expect([t.me.at('BL'), t.me.power('BL')]).toEqual([TOKEN, 15_000]);
    t.act('V').choose(1).to('FL').to('FR');
    expect([t.me.at('FL'), t.me.at('FR')]).toEqual([TOKEN, TOKEN]);
    expect(t.me.faceUpDamage).toBe(0);
  });
});

test('Cardinal Dominus, Orfist Regis sets a World and marches for every two of them', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: 'D-BT01/039', ride: [REGIS], hand: [G1, G2], drop: [DARKNESS], damage: 1 },
    opp: { hand: 1 },
  });
  t.ride(REGIS, G1).pick(DARKNESS);
  expect(t.me.zone('order')).toEqual([DARKNESS]);
  const attackWith = (order: string[]) => {
    const night = scenario({ me: { V: REGIS, order, hand: 1, damage: 1 }, opp: { hand: 1 } });
    night.battle().attack('V', 'V').yes().choose(0).until('guard');
    return [night.me.power('V'), night.me.count('order')];
  };
  expect(attackWith([HOLLOWING, HOLLOWING, HOLLOWING])).toEqual([18_000, 3]);
  expect(attackWith([HOLLOWING, HOLLOWING, HOLLOWING, HOLLOWING])).toEqual([23_000, 4]);
});

describe('Cardinal Mors, Orfist Masques', () => {
  test('gives up another Orfist to set a World from drop', () => {
    const t = scenario({
      me: { V: MASQUES, soul: [G1, REGIS], hand: [MASQUES], drop: [HOLLOWING], deck: [G2] },
    });
    t.act('V');
    expect(t.me.zone('removed')).toEqual([REGIS]);
    expect(t.me.zone('order')).toEqual([HOLLOWING]);
    expect(t.me.zone('hand')).toEqual([MASQUES, G2]);
    expect(t.canAct('V')).toBe(false);
  });

  test('replaces units that have attacked with tokens, checking three drives', () => {
    const t = scenario({
      me: { V: MASQUES, FL: G2, FR: G2, order: [HOLLOWING, ECLIPSED, DARKNESS], damage: 1 },
      opp: { hand: 1 },
    });
    t.battle().attack('FL', 'V').noGuard().attack('FR', 'V').noGuard().attack('V', 'V').yes();
    t.pick(HOLLOWING, ECLIPSED, DARKNESS).choose(0);
    // Three World cards were put into drop, but only two circles have a unit to make room.
    expect(t.expect('circle').circles).toEqual(['FL', 'FR']);
    t.to('FL').expect('guard');
    expect([t.me.at('FL'), t.me.at('FR'), t.me.at('BL')]).toEqual([TOKEN, TOKEN, null]);
    expect([t.me.rested('FL'), t.me.drive()]).toEqual([false, 3]);
    expect(t.me.count('order')).toBe(0);
  });

  test('lets Cardinal Noid, Excessivm take back one of the units it replaced', () => {
    const t = scenario({
      me: {
        V: MASQUES,
        FL: POLARXIS,
        FR: G2,
        rested: ['FL', 'FR'],
        order: [HOLLOWING, ECLIPSED],
        drop: [EXCESSIVM],
        damage: 1,
        energy: 2,
      },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').yes().pick(HOLLOWING, ECLIPSED).choose(0).to('FL');
    // Asked once for both units, not once for each.
    t.yes().pick(POLARXIS).expect('guard');
    expect(t.me.zone('hand')).toEqual([POLARXIS]);
    expect(t.me.zone('bind')).toEqual([EXCESSIVM]);
  });
});

describe('Twilight Boundary', () => {
  test('draws a card if you can show an Orfist in your ride deck', () => {
    const t = scenario({ me: { V: G1, ride: [REGIS], hand: [TWILIGHT] } });
    t.play(TWILIGHT).yes();
    expect(t.me.count('hand')).toBe(1);
    const none = scenario({ me: { V: G1, ride: [G3], hand: [TWILIGHT] } });
    none.play(TWILIGHT);
    expect(none.me.count('hand')).toBe(0);
  });

  test('calls a token from the turn after it was set, taking another name for the turn', () => {
    const fresh = scenario({ me: { V: DEUS, hand: [TWILIGHT], soul: 1 } });
    fresh.play(TWILIGHT);
    expect(fresh.expect('main').act).toHaveLength(0);

    const t = scenario({
      me: { V: DEUS, order: [TWILIGHT], drop: [TWILIGHT], hand: [POLARXIS, POLARXIS], soul: 3 },
    });
    // The World in drop has the same name as the one in the order zone.
    t.call(POLARXIS, 'FL');
    expect(t.expect('option').idle).toBe(true);
    t.no().act(TWILIGHT).pick(G1).to('BL').call(POLARXIS, 'FR').yes().pick(G1);
    expect(t.me.zone('order')).toEqual([TWILIGHT, TWILIGHT]);
  });
});

test('Polarxis Dragon draws a card when it makes room during the battle phase', () => {
  const t = scenario({
    me: { V: MASQUES, FL: POLARXIS, rested: ['FL'], order: [HOLLOWING, ECLIPSED], damage: 1 },
    opp: { hand: 1 },
  });
  t.battle().attack('V', 'V').yes().pick(HOLLOWING).choose(0).yes().expect('guard');
  expect(t.me.count('hand')).toBe(1);
});

test('Cardinal Noid, Graphim stands when a token arrives in front of it', () => {
  const t = scenario({
    me: { V: MASQUES, FL: G2, BL: 'DZ-BT02/052', order: [HOLLOWING, ECLIPSED], damage: 1 },
    opp: { hand: 1 },
  });
  t.battle().attack('FL', 'V', true).noGuard().attack('V', 'V').yes().pick(HOLLOWING).choose(0).to('FL');
  expect([t.me.at('FL'), t.me.rested('BL')]).toEqual([TOKEN, false]);
});

test('Overcoming an Eternity strengthens tokens as they arrive', () => {
  const t = scenario({ me: { V: DEUS, order: [ETERNITY], hand: [ECLIPSED], damage: 1 } });
  t.play(ECLIPSED).to('FL');
  expect(t.me.power('FL')).toBe(20_000);
});

test('the ride line finds a World and is strengthened by it', () => {
  const [routis, cubisia] = ['D-BT01/084', 'D-BT01/039'];
  const first = scenario({
    phase: 'ride',
    me: { V: 'D-BT01/087', ride: [routis], hand: [G1], deck: [G2, HOLLOWING] },
  });
  first.ride(routis).first(routis).pick(HOLLOWING);
  expect(first.me.zone('hand')).toContain(HOLLOWING);
  const second = scenario({ me: { V: cubisia, FL: G2, hand: [HOLLOWING], soul: 1, deck: [G3] } });
  second.play(HOLLOWING).first(cubisia).pick('FL');
  expect(second.me.power('FL')).toBe(15_000);
  expect(second.me.zone('hand')).toEqual([G3]);
});

test('Cardinal Draco, Delcomanis prepares Worlds and later calls a token from drop', () => {
  const delcomanis = 'DZ-BT08/030';
  const t = scenario({
    me: {
      V: DEUS,
      order: [HOLLOWING],
      hand: [delcomanis],
      deck: [G1, DARKNESS],
      drop: [delcomanis],
      energy: 2,
    },
  });
  t.call(delcomanis, 'BL').pick(DARKNESS);
  expect(t.me.zone('drop')).toEqual([delcomanis, DARKNESS]);
  expect(t.me.power('BL')).toBe(10_000);
  t.act(delcomanis).to('FL');
  expect(t.me.at('FL')).toBe(TOKEN);
  expect(t.me.zone('bind')).toEqual([delcomanis]);
});

test('Cardinal Principle, Opart prepares a World and leaves a token behind for Masques', () => {
  const opart = 'D-BT12/025';
  const t = scenario({ me: { V: MASQUES, hand: [opart, G1], deck: [G2, DARKNESS], damage: 1 } });
  t.call(opart, 'BL').yes().pick(DARKNESS);
  expect(t.me.zone('drop')).toEqual([DARKNESS]);
  t.call(G1, 'BL').yes().to('FL');
  expect(t.me.at('FL')).toBe(TOKEN);
});

test('Cardinal Fang, Purisma turns into two tokens, and Polizeiaroto serves Masques', () => {
  const [purisma, patrol] = ['DZ-BT08/051', 'D-BT12/076'];
  const t = scenario({ me: { V: MASQUES, FL: purisma, FR: patrol, damage: 1, soul: 1 } });
  expect(t.me.power('FR')).toBe(15_000);
  t.act('FL').choose(0).to('FL').to('BL');
  expect([t.me.at('FL'), t.me.at('BL')]).toEqual([TOKEN, TOKEN]);
});

test('Cardinal Fang, Rayosia looks for a World and can turn into a token for Deus', () => {
  const rayosia = 'D-BT03/040';
  const t = scenario({ me: { V: DEUS, hand: [rayosia], deck: [G1, DARKNESS, G2, HOLLOWING], soul: 1 } });
  t.call(rayosia, 'BL');
  expect(t.expect('cards').from).toHaveLength(1);
  t.pick(DARKNESS);
  expect(t.me.zone('hand')).toEqual([DARKNESS]);
  expect(t.me.zone('deck')[0]).toBe(HOLLOWING);
  expect(t.me.zone('deck').slice(-2)).toEqual([G1, G2]);
  t.act('BL').to('FL');
  expect([t.me.at('FL'), t.me.at('BL')]).toEqual([TOKEN, null]);
});
