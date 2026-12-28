import { describe, expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const DIVINE_DRAGON = 'D-SD01/001';
const JHEVA = 'D-BT06/001';
const BAGARVAN = 'DZ-SS15/15thSP01';
const TRICKSTAR = 'D-SD01/009';
const SUENDI = 'DZ-BT11/003';
const VAIRINA = 'D-SD01/006';
const GAROU = 'D-BT06/003';
const BRAM = 'D-BT06/002';
const ARS = 'DZ-BT11/001';
const GALONDIGHT = 'D-BT06/036';
const LAUNCHARRED = 'D-BT12/016';
const HALBADOS = 'D-BT09/018';
const SHOJODOJI = 'D-BT08/001';

describe('Nirvana, the vanguards', () => {
  test('Divine Dragon calls a grade 0 from drop, then strengthens itself and every overDress unit', () => {
    const t = scenario({
      me: { V: DIVINE_DRAGON, FL: VAIRINA, FR: G2, drop: [TRICKSTAR], hand: 2, damage: 1 },
    });
    t.act('V').pick(G1).to('BC');
    expect(t.me.at('BC')).toBe(TRICKSTAR);
    t.battle().attack('V', 'V').yes();
    expect(t.me.power('V')).toBe(23_000);
    expect(t.me.power('FL')).toBe(20_000);
    expect(t.me.power('FR')).toBe(10_000);
    expect(t.me.faceUpDamage).toBe(0);
  });

  test('Jheva calls one Trickstar and one Prayer Dragon, and stands an XoverDress unit', () => {
    const t = scenario({
      me: { V: JHEVA, hand: [GAROU, G1], drop: [TRICKSTAR, TRICKSTAR, GALONDIGHT], damage: 1 },
      opp: { hand: 0 },
    });
    t.act('V').pick(G1);
    expect(() => t.pick(TRICKSTAR, TRICKSTAR)).toThrow();
    t.pick(TRICKSTAR, GALONDIGHT).to('BL').to('FL');
    t.dress(GAROU, 'FL', 'BL');
    expect(t.me.at('BL')).toBeNull();
    // 10,000, +10,000 in the XoverDress state, +10,000 from Galondight beneath Garou.
    expect(t.me.power('FL')).toBe(30_000);
    t.battle().attack('FL', 'V').until('battle');
    expect(t.me.rested('FL')).toBe(true);
    t.attack('V', 'V').yes();
    expect(t.me.rested('FL')).toBe(false);
  });

  test('Bagarvan stands several units after a persona ride', () => {
    const board = {
      V: BAGARVAN,
      FL: GAROU,
      FR: BRAM,
      under: { FL: [TRICKSTAR, GALONDIGHT], FR: [TRICKSTAR, HALBADOS] },
      rested: ['FL', 'FR'] as ('FL' | 'FR')[],
      hand: [BAGARVAN],
      damage: 1,
    };
    const plain = scenario({ me: board });
    plain.battle().attack('V', 'V').yes().pick('FL');
    expect([plain.me.rested('FL'), plain.me.rested('FR')]).toEqual([false, true]);

    const persona = scenario({ me: board, phase: 'ride' });
    persona.ride(BAGARVAN).battle();
    // Standing up at the start of the turn is not part of this board, so both are still resting.
    persona.attack('V', 'V').yes().pick('FL', 'FR');
    expect([persona.me.rested('FL'), persona.me.rested('FR')]).toEqual([false, false]);
  });

  test('Mahar Nirvana strengthens the front row and deals one damage up to four', () => {
    const board = {
      me: {
        V: 'D-BT04/002',
        FL: VAIRINA,
        FR: G2,
        under: { FL: [TRICKSTAR] },
        soul: [DIVINE_DRAGON],
        drop: [TRICKSTAR],
        damage: 1,
      },
    };
    const t = scenario({ ...board, opp: { damage: 4 } });
    expect([t.me.power('V'), t.me.power('FL'), t.me.power('FR')]).toEqual([23_000, 20_000, 20_000]);
    t.act('V').to('BC');
    expect(t.me.zone('drop')).toContain(DIVINE_DRAGON);
    expect(t.opp.count('damage')).toBe(5);
    const late = scenario({ ...board, opp: { damage: 5 } });
    late.act('V').to('BC');
    expect(late.opp.count('damage')).toBe(5);
  });

  test('the classic ride line finds Trickstar and Vairina', () => {
    const t = scenario({
      me: { V: 'D-SD01/002', ride: [DIVINE_DRAGON], hand: 1, deck: [G1, VAIRINA], soul: 1 },
      phase: 'ride',
    });
    t.ride(DIVINE_DRAGON).yes().pick('D-SD01/002').pick(VAIRINA);
    expect(t.me.zone('hand')).toEqual([VAIRINA]);
    const first = scenario({
      me: { V: 'D-SD01/003', ride: ['D-SD01/002'], hand: 1, deck: [G1, TRICKSTAR] },
      phase: 'ride',
      turn: 4,
    });
    first.ride('D-SD01/002').pick(TRICKSTAR).to('BL');
    expect(first.me.at('BL')).toBe(TRICKSTAR);
  });
});

describe('overDress', () => {
  test('Vairina needs a Trickstar beneath to hit harder', () => {
    const t = scenario({
      me: { V: DIVINE_DRAGON, FL: TRICKSTAR, hand: [VAIRINA], soul: 2 },
      opp: { FR: VAIRINA },
    });
    t.dress(VAIRINA, 'FL').battle().attack('FL', 'V');
    expect(t.me.power('FL')).toBe(20_000);
    t.yes();
    expect(t.opp.at('FR')).toBeNull();
    const plain = scenario({ me: { V: DIVINE_DRAGON, FL: VAIRINA, soul: 2 }, opp: { FR: VAIRINA, hand: 1 } });
    plain.battle().attack('FL', 'V').expect('guard');
    expect(plain.me.power('FL')).toBe(10_000);
  });

  test('Valiente grows with everything beneath it and stands when it hits', () => {
    const t = scenario({
      me: {
        V: DIVINE_DRAGON,
        FL: VAIRINA,
        under: { FL: [TRICKSTAR] },
        hand: ['D-BT01/001', G1],
        damage: 1,
      },
    });
    t.dress('D-BT01/001', 'FL');
    expect(t.me.power('FL')).toBe(23_000);
    t.battle().attack('FL', 'V').yes();
    expect(t.me.rested('FL')).toBe(false);
    t.attack('FL', 'V').until('battle', 'main');
    expect(t.me.rested('FL')).toBe(true);
  });

  test('Exspecta takes over original power and loses its stack after the big attack', () => {
    const t = scenario({
      me: { V: DIVINE_DRAGON, FL: 'D-BT03/001', under: { FL: [VAIRINA, TRICKSTAR] }, damage: 1 },
      opp: { hand: 1 },
    });
    expect(t.me.power('FL')).toBe(28_000);
    t.battle().attack('FL', 'V').yes();
    expect([t.me.power('FL'), t.me.critical('FL')]).toEqual([43_000, 2]);
    t.until('battle', 'main');
    expect(t.me.zone('drop')).toEqual([VAIRINA, TRICKSTAR]);
    expect(t.opp.count('damage')).toBe(2);
  });

  test('Erger takes the place of a Trickstar that attacked, and guards with its stack', () => {
    const t = scenario({
      me: { V: DIVINE_DRAGON, FL: TRICKSTAR, hand: ['D-BT02/002', G1], soul: 2, spent: 1 },
    });
    t.battle().attack('FL', 'V').yes();
    expect(t.me.at('FL')).toBe('D-BT02/002');
    expect([t.me.power('FL'), t.me.rested('FL'), t.me.faceUpDamage]).toEqual([20_000, false, 1]);
    t.endTurn().until('battle').attack('V', 'V').guard('FL');
    // One guardian with 5,000 + 10,000 [Shield]; the Trickstar beneath it does not guard by itself.
    expect(t.defending).toBe(28_000);
    t.noGuard();
    expect(t.me.zone('drop')).toEqual(expect.arrayContaining(['D-BT02/002', TRICKSTAR]));
  });

  test('Esperaridea gathers every Trickstar and overDress card from the drop zone', () => {
    const t = scenario({
      me: {
        V: 'D-BT04/002',
        FL: TRICKSTAR,
        hand: ['D-BT04/001'],
        drop: [TRICKSTAR, VAIRINA, GAROU, G1],
        soul: 1,
      },
    });
    t.dress('D-BT04/001', 'FL');
    expect(t.me.zone('drop')).toEqual([GAROU, G1]);
    t.battle().attack('FL', 'V').until('battle').attack('V', 'V').yes();
    expect(t.me.rested('FL')).toBe(false);
    // 13,000, +10,000 from Mahar Nirvana, +5,000 for each of the three cards beneath it.
    expect(t.me.power('FL')).toBe(38_000);
  });
});

describe('XoverDress', () => {
  test('goes to any circle, in place of a unit that is no part of it', () => {
    const board = { V: JHEVA, FL: G2, BL: GALONDIGHT, BC: TRICKSTAR, hand: [GAROU] };
    const open = scenario({ me: board }).dressAt('FR', GAROU, 'BC', 'BL');
    expect([open.me.at('FR'), open.me.at('FL'), open.me.at('BC'), open.me.at('BL')]).toEqual([
      GAROU,
      G2,
      null,
      null,
    ]);
    const taken = scenario({ me: board }).dressAt('FL', GAROU, 'BC', 'BL');
    expect([taken.me.at('FL'), taken.me.zone('drop')]).toEqual([GAROU, [G2]]);
  });

  test('is not overDress: Valiente and Clad in Prayer tell them apart', () => {
    const t = scenario({
      me: {
        V: DIVINE_DRAGON,
        FL: GAROU,
        FR: VAIRINA,
        under: { FL: [TRICKSTAR, GALONDIGHT], FR: [TRICKSTAR] },
        hand: ['D-BT01/001', 'D-BT09/040'],
      },
    });
    const { dress } = t.expect('main');
    expect(dress.map((d) => d.onto)).toEqual([[[t.me.uid('FR')]]]);
    t.play('D-BT09/040');
    expect(t.me.power('FL')).toBe(30_000);
    t.battle().attack('FR', 'V').until('battle').attack('V', 'V').yes();
    expect(t.me.rested('FR')).toBe(false);
  });

  test('Garou forces the opponent to guard with two cards at once', () => {
    const t = scenario({
      me: { V: JHEVA, FL: GAROU, under: { FL: [TRICKSTAR, GALONDIGHT] } },
      opp: { hand: 2 },
    });
    t.battle().attack('FL', 'V');
    expect(t.expect('guard').atLeast).toBe(2);
    expect(() => t.guard(G1)).toThrow();
    t.guard(G1, G1);
  });

  test('Bram retires a whole column after hitting the vanguard', () => {
    const t = scenario({
      me: { V: JHEVA, FL: BRAM, under: { FL: [TRICKSTAR, GALONDIGHT] }, soul: 1 },
      opp: { FL: G2, BL: G1, FR: G2 },
    });
    expect(t.me.power('FL')).toBe(33_000);
    t.battle().attack('FL', 'V').until('option').yes().to('BL');
    expect([t.opp.at('FL'), t.opp.at('BL'), t.opp.at('FR')]).toEqual([null, null, G2]);
  });

  test('Baur performs a single drive check against an empty field', () => {
    const t = scenario({
      me: { V: JHEVA, FL: 'D-BT07/001', under: { FL: [TRICKSTAR, GALONDIGHT] }, damage: 1 },
      opp: { hand: 1 },
    });
    t.battle().attack('FL', 'V').yes();
    expect(t.me.power('FL')).toBe(23_000);
    t.until('battle', 'main');
    expect(t.me.count('hand')).toBe(1);
  });

  test('Stravairina gives triple drive and wakes everyone up when the vanguard stands it', () => {
    const t = scenario({
      me: {
        V: JHEVA,
        FL: 'D-BT13/001',
        FR: GAROU,
        BC: G1,
        under: { FL: [TRICKSTAR, GALONDIGHT, HALBADOS, VAIRINA, VAIRINA], FR: [TRICKSTAR, GALONDIGHT] },
        rested: ['FL', 'FR', 'BC'],
        damage: 2,
      },
      opp: { FL: G2, BR: G1 },
    });
    expect([t.me.drive(), t.me.power('V'), t.me.power('FL')]).toEqual([3, 23_000, 23_000]);
    t.battle().attack('V', 'V').yes().pick('FL').yes();
    expect([t.me.rested('FL'), t.me.rested('FR'), t.me.rested('BC')]).toEqual([false, false, true]);
    expect([t.opp.at('FL'), t.opp.at('BR')]).toEqual([null, null]);
  });

  test('Vils cannot be chosen, and brings back another XoverDress unit', () => {
    const t = scenario({
      me: { V: JHEVA, FL: TRICKSTAR, BL: GALONDIGHT, hand: ['D-BT06/021'], drop: [GAROU] },
      opp: { V: DIVINE_DRAGON, FL: VAIRINA, FR: 'D-BT07/031', under: { FL: [TRICKSTAR] }, soul: 2 },
    });
    t.dress('D-BT06/021', 'FL', 'BL');
    expect(t.me.zone('hand')).toEqual([GAROU]);
    // Vairina finds nobody to choose.
    expect(t.endTurn().until('battle').attack('FL', 'V').expect('option').idle).toBe(true);
  });
});

describe('Ars Vairina, Suendi and the cards that leave the field', () => {
  test('Ars takes the whole drop zone along, and trades itself for a critical once it stood up', () => {
    const t = scenario({
      me: {
        V: JHEVA,
        FL: TRICKSTAR,
        BL: GALONDIGHT,
        hand: [ARS],
        drop: [G1, G2, 'D-BT06/069'],
        damage: 1,
      },
      opp: { hand: 3 },
    });
    t.dress(ARS, 'FL', 'BL');
    expect(t.me.count('drop')).toBe(0);
    t.battle().attack('FL', 'V');
    // 13,000, +5,000 from Galondight, +1,000 for each of five cards. It has not stood up yet.
    expect(t.me.power('FL')).toBe(23_000);
    t.until('battle').attack('V', 'V').yes().until('battle').attack('FL', 'V').yes();
    expect(t.me.critical('FL')).toBe(2);
    t.endTurn().until('ride', 'main');
    expect(t.me.at('FL')).toBeNull();
    expect(t.me.zone('drop')).toEqual(expect.arrayContaining([ARS, TRICKSTAR, G2]));
  });

  test('Ars leaves its stack in the drop zone when it is bound', () => {
    const t = scenario({
      active: 'opp',
      turn: 5,
      me: { V: JHEVA, FL: ARS, under: { FL: [TRICKSTAR, GALONDIGHT] } },
      opp: { V: SHOJODOJI, soul: ['D-BT08/002', 'D-BT08/002'] },
    });
    t.answer({ kind: 'main', do: 'act', uid: t.opp.uid('V'), key: '1' }).to('FL');
    expect(t.me.zone('bind')).toEqual([ARS]);
    expect(t.me.zone('drop')).toEqual([TRICKSTAR, GALONDIGHT]);
  });

  test('Saien saves a Vairina from being bound', () => {
    const t = scenario({
      active: 'opp',
      turn: 5,
      me: { V: JHEVA, FL: ARS, under: { FL: [TRICKSTAR, GALONDIGHT] }, order: ['DZ-SS01/Re07'] },
      opp: { V: SHOJODOJI, soul: ['D-BT08/002', 'D-BT08/002'] },
    });
    t.answer({ kind: 'main', do: 'act', uid: t.opp.uid('V'), key: '1' }).to('FL');
    expect(t.me.zone('bind')).toEqual([]);
    expect(t.me.zone('hand')).toEqual([TRICKSTAR]);
    expect(t.me.zone('drop')).toEqual([ARS, GALONDIGHT]);
  });

  test('Suendi is a Prayer Dragon as well, and goes with another Trickstar', () => {
    const drop = [TRICKSTAR, TRICKSTAR, SUENDI, SUENDI, GALONDIGHT, HALBADOS];
    const called = (...pair: string[]) =>
      scenario({ me: { V: BAGARVAN, hand: [G1, GAROU], drop } })
        .act('V')
        .pick(G1)
        .pick(...pair)
        .to('BL')
        .to('FL');
    expect(called(TRICKSTAR, SUENDI).dress(GAROU, 'FL', 'BL').me.at('FL')).toBe(GAROU);
    called(SUENDI, GALONDIGHT);
    called(SUENDI, SUENDI);
    expect(() => called(TRICKSTAR, TRICKSTAR)).toThrow('do not go together');
    expect(() => called(GALONDIGHT, HALBADOS)).toThrow('do not go together');
  });

  test('Suendi counts twice for an XoverDress, but not as a second Suendi', () => {
    const offered = (hand: string, ...rears: string[]): number => {
      const [FL, FR, BL] = rears;
      const t = scenario({ me: { V: JHEVA, FL: FL!, ...(FR && { FR }), ...(BL && { BL }), hand: [hand] } });
      return t.expect('main').dress.flatMap((d) => d.onto).length;
    };
    const STRAVAIRINA = 'D-BT13/001';
    expect(offered(GAROU, SUENDI)).toBe(1);
    expect(offered(GAROU, GALONDIGHT)).toBe(0);
    // Alone, or with the Galondight.
    expect(offered(GAROU, SUENDI, GALONDIGHT)).toBe(2);
    // Each Suendi alone, or both together.
    expect(offered(GAROU, SUENDI, SUENDI)).toBe(3);
    // It wants two Prayer Dragons with different names.
    expect(offered(STRAVAIRINA, SUENDI)).toBe(0);
    expect(offered(STRAVAIRINA, SUENDI, GALONDIGHT)).toBe(1);
    expect(offered(STRAVAIRINA, SUENDI, SUENDI)).toBe(0);
    expect(offered(STRAVAIRINA, TRICKSTAR, SUENDI, GALONDIGHT)).toBe(2);
    expect(offered(STRAVAIRINA, TRICKSTAR, GALONDIGHT, GALONDIGHT)).toBe(0);
  });

  test('Suendi stands for a Trickstar and a Prayer Dragon, and guards from beneath', () => {
    const t = scenario({ me: { V: JHEVA, FL: SUENDI, hand: [GAROU] } });
    t.dress(GAROU, 'FL');
    expect(t.me.at('FL')).toBe(GAROU);
    t.endTurn().until('battle').attack('V', 'V').yes();
    expect(t.me.zone('gc')).toEqual([SUENDI]);
    // 13,000 + 5,000 + 5,000.
    expect(t.defending).toBe(23_000);
  });
});

describe('the rest of the line', () => {
  test('Launcharred and Vaikal come back when Nirvana discards them', () => {
    const t = scenario({ me: { V: JHEVA, hand: [LAUNCHARRED], soul: 1 } });
    t.act('V').pick().yes().to('FL');
    expect(t.me.at('FL')).toBe(LAUNCHARRED);
    const vaikal = scenario({ me: { V: JHEVA, hand: ['DZ-SS15/LG11'], soul: 1 } });
    vaikal.act('V').pick().choose(0).to('BL');
    expect([vaikal.me.at('BL'), vaikal.me.rested('BL')]).toEqual(['DZ-SS15/LG11', true]);
  });

  test('Vaikal leaves the drop zone to protect the vanguard', () => {
    const t = scenario({
      active: 'opp',
      turn: 5,
      phase: 'battle',
      me: { V: JHEVA, drop: ['DZ-SS15/LG11'], hand: 1 },
    });
    t.attack('V', 'V').yes();
    expect(t.me.power('V')).toBe(18_000);
    expect(t.me.zone('bind')).toEqual(['DZ-SS15/LG11']);
  });

  test('Blessia needs a grade 3 Nirvana on the field or in the ride deck', () => {
    const board = { V: G2, hand: ['DZ-BT13/034'], deck: [G1, GAROU], energy: 3 };
    const t = scenario({ me: { ...board, ride: [JHEVA] }, phase: 'ride' });
    t.ride(JHEVA).yes().pick(GAROU);
    expect(t.me.zone('hand')).toEqual([GAROU]);
    const without = scenario({ me: { ...board, ride: [G3] }, phase: 'ride' });
    without.ride(G3).expect('main');
  });

  test('Blessia may call the very Prayer Dragon she pays with', () => {
    const t = scenario({
      me: { V: JHEVA, BL: 'DZ-BT13/034', soul: [GALONDIGHT, G1] },
    });
    t.act('BL').to('FL');
    expect([t.me.at('FL'), t.me.zone('drop')]).toEqual([GALONDIGHT, [G1, 'DZ-BT13/034']]);
    const without = scenario({ me: { V: JHEVA, BL: 'DZ-BT13/034', soul: 2 } });
    expect(without.acts('BL')[0]!.idle).toBe(true);
  });

  test('Amelia rides a Nirvana from hand, once per turn', () => {
    const t = scenario({
      me: { V: JHEVA, FL: 'D-SS02/002', FR: 'D-SS02/002', hand: [JHEVA, JHEVA], damage: 2, rested: ['V'] },
    });
    t.act('FL').pick(JHEVA);
    expect(t.me.rested('V')).toBe(false);
    // Riding by an ability is not a persona ride.
    expect([t.me.count('hand'), t.me.power('V')]).toEqual([1, 13_000]);
    expect(t.canAct('FR')).toBe(false);
  });

  test('Graillumirror reveals two cards, keeps one and discards the other', () => {
    const t = scenario({
      me: {
        V: JHEVA,
        FL: TRICKSTAR,
        BL: 'D-BT10/019',
        hand: [GAROU],
        soul: 1,
        deck: [BRAM, G1, ARS],
      },
    });
    t.dress(GAROU, 'FL', 'BL').yes().pick(BRAM, ARS).pick(BRAM);
    expect(t.me.zone('hand')).toEqual([BRAM]);
    expect(t.me.zone('drop')).toEqual([G1, ARS]);
  });

  test('Buzzsaw comes from the drop zone for a turn', () => {
    const t = scenario({ me: { V: JHEVA, FL: TRICKSTAR, drop: ['DZ-SS15/Re06'], soul: 1 } });
    t.act('DZ-SS15/Re06').to('BL');
    expect(t.me.at('BL')).toBe('DZ-SS15/Re06');
    t.endTurn().until('ride', 'main');
    expect(t.me.at('BL')).toBeNull();
  });
});

describe('support for the stacks', () => {
  test('Arcs draws two cards when it overDresses, but not when it is called', () => {
    const t = scenario({
      me: { V: DIVINE_DRAGON, FL: TRICKSTAR, hand: ['D-BT01/011', 'D-BT01/011'], damage: 1 },
    });
    t.call('D-BT01/011', 'FR').dress('D-BT01/011', 'FL').yes();
    expect([t.me.count('hand'), t.me.power('FL'), t.me.power('FR')]).toEqual([2, 15_000, 10_000]);
  });

  test('Damari and Gyoukou retire for the first Nirvana', () => {
    const damari = scenario({
      me: { V: DIVINE_DRAGON, FL: 'D-BT02/011', damage: 1, soul: 1, drop: [TRICKSTAR] },
      opp: { FL: G2, BL: G1, hand: 0 },
    });
    damari.battle().attack('FL', 'V').until('option').yes().pick(TRICKSTAR).to('BL');
    expect([damari.opp.at('FL'), damari.opp.at('BL'), damari.me.at('BL')]).toEqual([null, G1, TRICKSTAR]);
    // With another vanguard and an empty front row there is nothing to pay for.
    const idle = scenario({
      me: { V: JHEVA, FL: 'D-BT02/011', damage: 1, soul: 1 },
      opp: { BL: G1, hand: 0 },
    });
    expect(idle.battle().attack('FL', 'V').until('option').expect('option').idle).toBe(true);
    const gyoukou = scenario({
      me: { V: DIVINE_DRAGON, hand: ['D-BT03/026'], soul: 1 },
      opp: { BL: G1 },
    });
    gyoukou.act('V').yes();
    expect(gyoukou.opp.at('BL')).toBeNull();
  });

  test('Mirrors lies on more Vairinas and trades them for cards', () => {
    const t = scenario({
      me: { V: JHEVA, FL: TRICKSTAR, BL: HALBADOS, hand: ['D-BT10/003'], drop: [GAROU, BRAM, TRICKSTAR] },
      opp: { hand: 1 },
    });
    t.dress('D-BT10/003', 'FL', 'BL').pick(GAROU, BRAM);
    expect(t.me.zone('drop')).toEqual([TRICKSTAR]);
    t.battle().attack('FL', 'V').yes().pick(BRAM).choose(0);
    expect([t.me.power('FL'), t.me.count('hand')]).toEqual([20_000, 1]);
    expect(t.me.zone('drop')).toEqual([TRICKSTAR, BRAM]);
  });

  test('Stragallio finds a Trickstar in the deck, and another in the drop zone once it is beneath', () => {
    const t = scenario({
      me: {
        V: JHEVA,
        FL: TRICKSTAR,
        hand: ['D-BT09/002', GAROU, G1],
        deck: [G1, SUENDI],
        drop: [TRICKSTAR],
        damage: 1,
      },
    });
    t.call('D-BT09/002', 'BL').yes().pick(G1).pick(SUENDI);
    expect(t.me.zone('hand')).toEqual([GAROU, SUENDI]);
    t.dress(GAROU, 'FL', 'BL').yes().to('FR');
    expect(t.me.at('FR')).toBe(TRICKSTAR);
  });

  test('Halbados swaps a Vairina, or gets its Counter-Blast back', () => {
    const board = { V: JHEVA, hand: [HALBADOS], drop: [VAIRINA], damage: 1 };
    const found = scenario({ me: { ...board, deck: [GAROU] } });
    found.call(HALBADOS, 'BL').yes().pick(GAROU);
    expect([found.me.zone('hand'), found.me.faceUpDamage]).toEqual([[GAROU], 0]);
    const missed = scenario({ me: board });
    missed.call(HALBADOS, 'BL').yes().pick();
    expect([missed.me.count('hand'), missed.me.faceUpDamage]).toEqual([0, 1]);
  });

  test('Chainzown and Argneas bring back Vairinas', () => {
    const chainzown = scenario({
      me: { V: JHEVA, hand: ['D-BT09/058'], drop: [VAIRINA], damage: 1, soul: 1 },
    });
    // It is a Prayer Dragon itself, so Nirvana may call it as well.
    chainzown.act('V').pick().yes();
    expect(chainzown.me.zone('hand')).toEqual([VAIRINA]);
    const argneas = scenario({
      me: {
        V: JHEVA,
        FL: TRICKSTAR,
        hand: ['DZ-BT02/022'],
        drop: [GAROU, VAIRINA],
        energy: 3,
        soul: 1,
        spent: 1,
      },
    });
    argneas.call('DZ-BT02/022', 'BL').yes();
    expect(argneas.me.zone('hand')).toEqual([GAROU]);
    argneas.dress(GAROU, 'FL', 'BL').yes();
    expect(argneas.me.faceUpDamage).toBe(1);
  });

  test('Drahas trades a stack for another Drahas and a card', () => {
    const t = scenario({
      me: {
        V: JHEVA,
        FL: GAROU,
        under: { FL: [TRICKSTAR, GALONDIGHT] },
        hand: ['D-BT13/019'],
        deck: [G1, 'D-BT13/019'],
        damage: 1,
      },
    });
    t.call('D-BT13/019', 'BL').yes().pick('D-BT13/019').to('BR');
    expect([t.me.at('FL'), t.me.at('BR'), t.me.rested('BR')]).toEqual([null, 'D-BT13/019', true]);
    expect(t.me.count('hand')).toBe(1);
  });

  test('Eesure takes back a Vairina and makes room for a Prayer Dragon', () => {
    const t = scenario({
      me: { V: JHEVA, hand: ['DZ-BT11/022'], drop: [VAIRINA, GALONDIGHT], energy: 3 },
    });
    t.call('DZ-BT11/022', 'BL').yes();
    expect(t.me.zone('hand')).toEqual([VAIRINA]);
    t.act('BL').to('FL');
    expect([t.me.at('BL'), t.me.at('FL')]).toEqual([null, GALONDIGHT]);
  });

  test('Cindi follows a Trickstar out of the drop zone, and Shahdia sends one there', () => {
    const cindi = scenario({ me: { V: JHEVA, hand: 1, drop: [TRICKSTAR, 'DZ-SS08/FFR03', GAROU] } });
    cindi.act('V').pick(TRICKSTAR).to('FL').yes().to('BL');
    expect(cindi.me.at('BL')).toBe('DZ-SS08/FFR03');
    cindi.act('BL');
    expect(cindi.me.zone('hand')).toEqual([GAROU]);
    const shahdia = scenario({
      me: { V: 'D-SD01/002', hand: ['D-SS05/Re41'], soul: 1, deck: [G1, TRICKSTAR] },
    });
    shahdia.call('D-SS05/Re41', 'BL').yes().pick(TRICKSTAR);
    expect(shahdia.me.zone('drop')).toEqual([G1, TRICKSTAR]);
  });

  test('Artolay helps every small Talisman to guard', () => {
    const t = scenario({
      active: 'opp',
      turn: 5,
      phase: 'battle',
      me: { V: JHEVA, BL: 'DZ-BT11/046', hand: [TRICKSTAR, G1] },
    });
    t.attack('V', 'V').guard(TRICKSTAR);
    expect(t.defending).toBe(23_000);
  });

  test('Lavamane, Holy Flames and Sunburst Evolution add power', () => {
    const lavamane = scenario({
      me: { V: JHEVA, FL: GAROU, BC: 'D-BT07/033', under: { FL: [TRICKSTAR, GALONDIGHT] } },
      opp: { hand: 0 },
    });
    lavamane.battle().attack('V', 'V', true).until('option').yes();
    expect(lavamane.me.power('FL')).toBe(30_000);
    const flames = scenario({
      active: 'opp',
      turn: 5,
      phase: 'battle',
      me: { V: JHEVA, hand: ['D-BT06/069', G1] },
    });
    flames.attack('V', 'V').blitz('D-BT06/069');
    expect(flames.me.power('V')).toBe(33_000);
    const sunburst = scenario({
      me: { V: DIVINE_DRAGON, hand: ['D-SD01/015'], drop: [VAIRINA, GAROU], damage: 1 },
    });
    sunburst.play('D-SD01/015');
    expect([sunburst.me.power('V'), sunburst.me.zone('hand')]).toEqual([18_000, [VAIRINA]]);
  });
});

describe('the Blazing Heavenly Prayer Dragons', () => {
  const APARAJEA = 'D-BT13/003';
  const NANDEEKA = 'D-BT13/037';
  const KALMODAK = 'D-BT13/061';

  test('Aparajea calls another Prayer Dragon, then draws and protects the unit on top of it', () => {
    const t = scenario({
      me: {
        V: JHEVA,
        FL: TRICKSTAR,
        hand: [APARAJEA, GAROU, G1],
        deck: [G1, KALMODAK],
        soul: 1,
      },
      opp: { FL: 'D-BT07/031', V: 'D-BT01/002' },
    });
    t.call(APARAJEA, 'BL').yes().pick(G1).pick(KALMODAK).to('BR');
    expect(t.me.at('BR')).toBe(KALMODAK);
    t.dress(GAROU, 'FL', 'BL');
    expect(t.me.count('hand')).toBe(1);
    // On the opponent's turn, Andrea finds nothing but the Kalmodak to choose.
    t.endTurn().until('main');
    t.answer({ kind: 'main', do: 'act', uid: t.opp.uid('FL'), key: '1' });
    expect([t.me.at('FL'), t.me.at('BR')]).toEqual([GAROU, null]);
    // The protection ends with that turn.
    expect(t.me.has('FL', 'resist')).toBe(true);
    t.endTurn().until('ride', 'main');
    expect(t.me.has('FL', 'resist')).toBe(false);
  });

  test('Nandeeka has nobody to help when the stack is gone before its turn comes', () => {
    const t = scenario({
      me: {
        V: JHEVA,
        FL: TRICKSTAR,
        BL: 'D-BT09/002',
        BR: NANDEEKA,
        hand: ['D-BT13/001'],
        drop: [TRICKSTAR],
        soul: 1,
        damage: 1,
      },
    });
    // Stragallio calls a Trickstar right onto the unit it lies beneath.
    t.dress('D-BT13/001', 'FL', 'BL', 'BR').first('D-BT09/002').yes().to('FL');
    expect([t.me.at('FL'), t.expect('option').idle]).toEqual([TRICKSTAR, true]);
  });

  test('nothing goes beneath a unit that is gone before its turn comes', () => {
    for (const unit of ['D-BT10/003', ARS]) {
      const t = scenario({
        me: {
          V: JHEVA,
          FL: TRICKSTAR,
          BL: 'D-BT09/002',
          hand: [unit],
          drop: [TRICKSTAR, VAIRINA],
          damage: 1,
        },
      });
      t.dress(unit, 'FL', 'BL').first('D-BT09/002').yes().to('FL').expect('main');
      expect(t.me.at('FL')).toBe(TRICKSTAR);
      expect(t.me.zone('drop')).toEqual([VAIRINA, unit, TRICKSTAR, 'D-BT09/002']);
    }
  });

  test('Drahas takes one from the deck and one from the drop zone, but no two of a name', () => {
    const t = scenario({
      me: {
        V: JHEVA,
        FL: G2,
        hand: ['D-BT13/019'],
        deck: [G1, KALMODAK],
        drop: [NANDEEKA, NANDEEKA],
        damage: 1,
      },
    });
    t.call('D-BT13/019', 'BL').yes();
    expect(() => t.pick(NANDEEKA, NANDEEKA)).toThrow('do not go together');
    t.pick(NANDEEKA, KALMODAK).to('FL').to('FR');
    expect([t.me.at('FL'), t.me.at('FR')]).toEqual([NANDEEKA, KALMODAK]);
    expect([t.me.rested('FL'), t.me.rested('FR')]).toEqual([true, true]);
    expect(t.me.zone('drop')).toEqual([NANDEEKA, G2]);
  });

  test('an Aparajea from the deck does nothing until it is stacked upon', () => {
    const t = scenario({
      me: { V: JHEVA, FL: G2, hand: ['D-BT13/019'], deck: [APARAJEA], soul: 1, damage: 1 },
    });
    t.call('D-BT13/019', 'BL').yes().pick(APARAJEA).to('FR').expect('main');
    expect(t.me.rested('FR')).toBe(true);
  });

  test('Nandeeka and Kalmodak hand their abilities to the unit on top', () => {
    const t = scenario({
      me: {
        V: JHEVA,
        FL: TRICKSTAR,
        BL: NANDEEKA,
        BR: KALMODAK,
        hand: ['D-BT13/001', 'D-BT10/003'],
        soul: 1,
      },
      opp: { hand: 2 },
    });
    // Stravairina goes on a Trickstar and both of them.
    t.dress('D-BT13/001', 'FL', 'BL', 'BR').yes();
    t.battle().attack('FL', 'V');
    expect(t.expect('guard').atLeast).toBe(2);
    // 13,000 + 10,000 of its own + 2,000 for each of three grades.
    expect(t.me.power('FL')).toBe(29_000);
  });
});

describe('the ride lines', () => {
  test('Bagarvan: Rino finds a Trickstar, Reiyu a Prayer Dragon', () => {
    const [RINO, REIYU] = ['DZ-SS15/15thSP03', 'DZ-SS15/15thSP02'];
    const rino = scenario({
      me: { V: 'D-SD01/004', ride: [RINO, REIYU, BAGARVAN], hand: 1, deck: [G1, TRICKSTAR] },
      phase: 'ride',
      turn: 2,
    });
    rino.ride(RINO).until('option').yes().pick(TRICKSTAR);
    expect(rino.me.zone('hand')).toContain(TRICKSTAR);
    const reiyu = scenario({
      me: { V: REIYU, ride: [BAGARVAN], hand: 1, deck: [G1, GALONDIGHT] },
      phase: 'ride',
    });
    reiyu.ride(BAGARVAN).yes().pick(GALONDIGHT);
    expect([reiyu.me.zone('hand'), reiyu.me.zone('drop')]).toEqual([[GALONDIGHT], [G1, REIYU]]);
  });

  test('Jheva: Rino calls a Trickstar, Reiyu finds a Prayer Dragon, and both like one in their column', () => {
    const [RINO, REIYU] = ['D-BT06/062', 'D-BT06/059'];
    const rino = scenario({
      me: { V: RINO, ride: [REIYU], hand: 1, deck: [G1, TRICKSTAR] },
      phase: 'ride',
      turn: 4,
    });
    rino.ride(REIYU).pick(TRICKSTAR).to('BC');
    expect(rino.me.at('BC')).toBe(TRICKSTAR);
    const reiyu = scenario({
      me: { V: REIYU, ride: [JHEVA], hand: 1, deck: [G1, GALONDIGHT] },
      phase: 'ride',
    });
    reiyu.ride(JHEVA).pick(GALONDIGHT);
    expect(reiyu.me.zone('hand')).toEqual([GALONDIGHT]);
    const columns = scenario({ me: { V: JHEVA, FL: GALONDIGHT, BL: RINO, FR: REIYU, BR: G1 } });
    expect([columns.me.power('BL'), columns.me.power('FR')]).toEqual([13_000, 10_000]);
  });
});

test('Garna draws when it is stacked, grows with Nirvana, and boosts from the back row', () => {
  const GARNA = 'DZ-SS15/FFR03';
  const board = { V: JHEVA, FL: TRICKSTAR, BL: GALONDIGHT, hand: [GARNA], damage: 1 };
  const front = scenario({ me: board, opp: { hand: 1 } });
  front.dress(GARNA, 'FL', 'BL').yes();
  expect(front.me.count('hand')).toBe(1);
  front.battle().attack('FL', 'V');
  // 10,000 + 5,000 from Galondight + 5,000 of its own.
  expect(front.attacking).toBe(20_000);
  const back = scenario({ me: board, opp: { hand: 1 } });
  back.dress(GARNA, 'BL', 'FL').no();
  expect(back.me.has('BL', 'boost')).toBe(true);
  const early = scenario({ me: board, opp: { V: G2, hand: 1 } });
  early.dress(GARNA, 'BL', 'FL').no();
  expect(early.me.has('BL', 'boost')).toBe(false);
});

test('Trickmoon recovers damage only in the middle of the back row, and only from the drop zone', () => {
  const charge = (circle: 'BL' | 'BC'): number => {
    const t = scenario({ me: { V: DIVINE_DRAGON, hand: 1, drop: ['D-BT04/003'], spent: 1 } });
    return t.act('V').to(circle).me.faceUpDamage;
  };
  expect([charge('BC'), charge('BL')]).toEqual([1, 0]);
});

describe('abilities that cost soul or a card', () => {
  test('Baur shoots from its stack, and Bagarvan from the vanguard circle', () => {
    const BAUR = 'D-BT07/001';
    const opp = { BL: G1 };
    const baur = scenario({
      me: { V: JHEVA, FL: BAUR, under: { FL: [TRICKSTAR, GALONDIGHT] }, soul: 2 },
      opp,
    });
    baur.act('FL');
    expect([baur.opp.at('BL'), baur.me.count('soul')]).toEqual([null, 0]);
    expect(scenario({ me: { V: JHEVA, FL: BAUR, soul: 2 }, opp }).canAct('FL')).toBe(false);
    const bagarvan = scenario({ me: { V: BAGARVAN, soul: 2 }, opp });
    bagarvan.act('V');
    expect([bagarvan.opp.at('BL'), bagarvan.me.count('soul')]).toEqual([null, 0]);
  });

  test('Mirrors recovers damage instead of drawing', () => {
    const t = scenario({
      me: { V: JHEVA, FL: 'D-BT10/003', under: { FL: [TRICKSTAR, GALONDIGHT, GAROU] }, spent: 1 },
      opp: { hand: 1 },
    });
    t.battle().attack('FL', 'V').yes().choose(1).expect('guard');
    expect([t.me.faceUpDamage, t.me.count('hand'), t.me.zone('drop')]).toEqual([1, 0, [GAROU]]);
  });

  test('a discarded Ars slips into the soul and sends a Talisman to the drop zone', () => {
    const t = scenario({ me: { V: JHEVA, hand: [ARS, G1], deck: [G1, TRICKSTAR] } });
    t.act('V').pick(ARS).pick(TRICKSTAR);
    expect([t.me.zone('soul'), t.me.zone('drop')]).toEqual([[ARS], [TRICKSTAR]]);
  });
});
