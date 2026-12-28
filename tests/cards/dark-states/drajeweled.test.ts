import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const DRAJEWELED = 'D-BT07/005'; // Demonic Jewel Dragon, Drajeweled
const FANG = 'D-TD02/001'; // Jewel-embracing Dragon Fang, Drajeweled
const MASQUES = 'D-BT10/004'; // Karmic Demonic Jewel Dragon, Drajeweled Masques
const IGNIS = 'D-BT13/004'; // Demonic Jewel True Dragon, Drajeweled Ignis
const MAGNUS = 'DZ-BT10/004'; // Demonic Jewel Dragon Emperor, Drajeweled Magnus
const GEODRAHL = 'DZ-BT10/005';
const LITHOSARGOUR = 'DZ-BT08/005';
const LAVENAJADER = 'DZ-BT11/006';
const LUSTER = 'DZ-BT10/080';
const GLINT = 'DZ-BT10/083';
/** One card of every grade. */
const SET = [G0, G1, G2, G3];
const CRITICAL_TRIGGER = 'D-BT01/077';
const PERFECT_GUARD = 'D-BT01/031';

describe('crushing the opposing vanguard', () => {
  test('Drajeweled spends four different grades to bring it down to 1, where bonuses still count', () => {
    const t = scenario({
      me: { V: DRAJEWELED, FL: G2, soul: [...SET, G1] },
      opp: { V: G3, hand: 1, deck: [CRITICAL_TRIGGER] },
    });
    t.battle()
      .attack('V', 'V')
      .yes()
      .pick(...SET);
    expect(t.me.zone('soul')).toEqual([G1]);
    expect(t.opp.power('V')).toBe(1);
    expect(t.me.critical('V')).toBe(2);
    // The damage trigger adds its power on top.
    t.noGuard().until('battle');
    expect(t.opp.power('V')).toBe(10_001);
  });
  test('needs four different grades', () => {
    const t = scenario({ me: { V: DRAJEWELED, soul: [G0, G1, G2, G2, G2] }, opp: { hand: 1 } });
    t.battle().attack('V', 'V').expect('guard');
  });
  test('Magnus takes all power away for the whole turn, damage triggers or not', () => {
    const t = scenario({
      me: { V: MAGNUS, FL: G2, soul: SET },
      opp: { V: G3, hand: 1, deck: [CRITICAL_TRIGGER] },
    });
    t.battle().attack('V', 'V').yes();
    expect(t.opp.power('V')).toBe(0);
    t.noGuard().until('battle');
    expect(t.opp.power('V')).toBe(0);
  });
  test('no shield helps a vanguard whose power Magnus has set, but a perfect guard does', () => {
    const guardedWith = (guardian: string) => {
      const opp = { V: G3, hand: [guardian, G1] };
      const t = scenario({ me: { V: MAGNUS, soul: SET }, opp })
        .battle()
        .attack('V', 'V')
        .yes();
      t.guard(guardian);
      const { defending } = t;
      t.noGuard().until('main', 'battle');
      return [defending, t.opp.count('damage')];
    };
    expect(guardedWith(CRITICAL_TRIGGER)).toEqual([0, 2]);
    expect(guardedWith(PERFECT_GUARD)).toEqual([0, 0]);
  });
});

describe('Magnus', () => {
  test('refills the soul in the ride phase and strengthens the front row for the battle', () => {
    const t = scenario({
      phase: 'ride',
      fresh: true,
      me: { V: MAGNUS, FL: G2, BL: G1, drop: [G0, G1, G2], soul: [DRAJEWELED] },
    });
    t.pick(G0, G2).until('main');
    expect(t.me.zone('soul')).toEqual([DRAJEWELED, G0, G2]);
    t.battle();
    expect(t.me.power('V')).toBe(18_000);
    expect(t.me.power('FL')).toBe(15_000);
    expect(t.me.power('BL')).toBe(8000);
  });

  const withFourDamage = () =>
    scenario({
      me: { V: MAGNUS, FL: GEODRAHL, hand: 2, soul: SET, damage: 4 },
      opp: { V: G3, hand: 0 },
    })
      .battle()
      .attack('V', 'V')
      .yes()
      .until('battle');

  test('lets a Demonic Jewel Dragon perform a drive check at the price of a card', () => {
    const t = withFourDamage();
    const before = t.me.count('hand');
    // Only Magnus's gift is used: one drive check.
    t.attack('FL', 'V').first(MAGNUS).yes().pick(G1).no();
    t.until('main', 'battle');
    expect(t.me.count('hand')).toBe(before - 1 + 1);
  });
  test('lets Geodrahl perform two, provided that its own ability comes last', () => {
    const well = withFourDamage();
    const before = well.me.count('hand');
    well.attack('FL', 'V').first(MAGNUS).yes().pick(G1).yes();
    well.until('main', 'battle');
    expect(well.me.count('hand')).toBe(before - 1 + 2);
    const badly = withFourDamage();
    badly.attack('FL', 'V').first(GEODRAHL).yes().yes().pick(G1);
    badly.until('main', 'battle');
    expect(badly.me.count('hand')).toBe(before - 1 + 1);
  });
  test('gives nothing extra below four damage without a persona ride', () => {
    const t = scenario({
      me: { V: MAGNUS, FL: GEODRAHL, hand: 2, soul: SET, damage: 3 },
      opp: { V: G3, hand: 0 },
    });
    t.battle().attack('V', 'V').yes().until('battle');
    t.attack('FL', 'V').until('main', 'battle');
    expect(t.me.count('hand')).toBe(2 + 2);
  });
});

test('Geodrahl alone performs no drive check, whatever its drive', () => {
  const t = scenario({ me: { V: DRAJEWELED, FL: GEODRAHL, damage: 4 }, opp: { V: G3, hand: 0 } });
  t.battle().attack('FL', 'V').yes().until('battle');
  expect(t.me.count('hand')).toBe(0);
});

test('Geodrahl fetches a unit from the soul when placed in the main phase', () => {
  const t = scenario({ me: { V: MAGNUS, hand: [GEODRAHL], soul: [GEODRAHL, G2], energy: 3 } });
  t.call(GEODRAHL, 'FL').no().yes().to('BL');
  expect(t.me.at('BL')).toBe(G2);
  expect(t.me.energy).toBe(0);
});

describe('units that stand up when four cards are spent', () => {
  test('Lithosargour does so for one damage', () => {
    const t = scenario({
      me: { V: DRAJEWELED, FL: LITHOSARGOUR, soul: SET, damage: 1 },
      opp: { V: G3, hand: 0 },
    });
    t.battle().attack('FL', 'V').yes().until('battle');
    expect(t.me.power('FL')).toBe(20_000);
    t.attack('V', 'V').yes().yes().until('battle');
    expect(t.me.rested('FL')).toBe(false);
    expect(t.me.faceUpDamage).toBe(0);
  });
  test('Lavenajader too, but only against a grade 3', () => {
    const early = scenario({
      me: { V: DRAJEWELED, FL: LAVENAJADER, rested: ['FL'], soul: SET, damage: 1 },
      opp: { V: G2, hand: 1 },
    });
    early.battle().attack('V', 'V').yes().expect('guard');
    expect(early.me.rested('FL')).toBe(true);
    expect(early.me.critical('V')).toBe(1);
  });
  test('Carvuneil stands another one, unless a rear-guard already stood this battle phase', () => {
    const board = { V: DRAJEWELED, FL: G2, FR: LITHOSARGOUR, BC: 'DZ-BT13/005', soul: SET, damage: 1 };
    const t = scenario({ me: { ...board, rested: ['FL', 'FR'] }, opp: { V: G3, hand: 1 } });
    t.battle().attack('V', 'V').yes().first('DZ-BT13/005').yes().pick('FL').yes();
    expect([t.me.rested('FL'), t.me.rested('FR')]).toEqual([false, false]);
    const late = scenario({ me: { ...board, rested: ['FL', 'FR'] }, opp: { V: G3, hand: 1 } });
    late.battle().attack('V', 'V').yes().first(LITHOSARGOUR).yes().yes().expect('guard');
    expect([late.me.rested('FL'), late.me.rested('FR')]).toEqual([true, false]);
  });
});

test('Carvuneil reserves the energy it brings for the jewel dragons', () => {
  const t = scenario({
    me: { V: MAGNUS, hand: ['DZ-BT13/005', LITHOSARGOUR], energy: 7 },
  });
  // Energy Generator would normally sell a card for seven energy.
  expect(t.expect('main').act).toHaveLength(1);
  t.call('DZ-BT13/005', 'BC');
  expect(t.me.energy).toBe(10);
  expect(t.expect('main').act).toHaveLength(0);
  t.call(LITHOSARGOUR, 'FL').yes();
  expect(t.me.energy).toBe(7);
});

describe('Drajeweled Masques', () => {
  test('removes a differently named Drajeweled for a critical and two cards from drop', () => {
    const t = scenario({ me: { V: MASQUES, soul: [DRAJEWELED, MASQUES], drop: [G0, G1, G2] } });
    t.act('V').pick(G0, G1);
    expect(t.me.zone('removed')).toEqual([DRAJEWELED]);
    expect(t.me.zone('soul')).toEqual([MASQUES, G0, G1]);
    expect(t.me.critical('V')).toBe(2);
    expect(t.canAct('V')).toBe(false);
  });
});

describe('Drajeweled Ignis', () => {
  test('is a grade 4 that needs a Drajeweled beneath it', () => {
    const ride = (V: string) => scenario({ phase: 'ride', me: { V, hand: [IGNIS, G2] } }).asking.kind;
    expect(ride(MAGNUS)).toBe('ride');
    expect(ride(G3)).toBe('main');
  });
  test('lets Drajeweled cards stand in for missing grades', () => {
    const t = scenario({
      me: { V: IGNIS, FL: G2, soul: [G0, G1, G2, DRAJEWELED, FANG, G2] },
      opp: { V: G3, FL: G2, BL: G1, BC: G1, hand: 1 },
    });
    t.battle().attack('V', 'V').yes();
    expect(() => t.pick(G0, G1, G2, G2, FANG)).toThrow('do not go together');
    t.pick(G0, G1, G2, DRAJEWELED, FANG);
    expect(t.me.zone('soul')).toEqual([G2]);
    expect([t.opp.at('BL'), t.opp.at('BC')]).toEqual([null, null]);
    expect([t.opp.power('V'), t.opp.power('FL')]).toEqual([0, 0]);
    expect(t.me.critical('V')).toBe(2);
  });
  test('can be copied and saved while a rear-guard answers the payment', () => {
    const VARPULA = 'D-BT13/024';
    const t = scenario({
      me: { V: IGNIS, FL: VARPULA, soul: [G0, G1, G2, G3, DRAJEWELED, FANG] },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').yes().pick(G0, G1, G2, G3, FANG);
    // Varpula answers the payment, so the match is not between two actions yet.
    t.expect('option');
    expect(t.match.fork().decisions.map((d) => d.kind)).toEqual(['option']);
  });
  test('cannot attack like that when even they do not fill the gaps', () => {
    const t = scenario({ me: { V: IGNIS, soul: [G0, G1, G1, G2, DRAJEWELED] }, opp: { hand: 1 } });
    t.battle().attack('V', 'V').expect('guard');
  });
});

test('the Magnus ride line sets up the soul', () => {
  const t = scenario({
    phase: 'ride',
    turn: 4,
    me: { V: GLINT, hand: 1, ride: [LUSTER, MAGNUS], deck: [G1, G0, G3, G3, G2] },
  });
  t.ride(LUSTER);
  t.pick(G0, G3);
  expect(t.me.zone('soul')).toEqual([GLINT, G0, G3]);
  const next = scenario({
    phase: 'ride',
    me: { V: LUSTER, hand: 1, ride: [MAGNUS], soul: [GLINT] },
  });
  next.ride(MAGNUS);
  expect(next.me.count('soul')).toBe(3);
  expect(next.me.count('hand')).toBe(1);
});

test('Pregiastone Dragon returns from the drop zone when Magnus is or could be the vanguard', () => {
  const setup = (extra: SideSetup) =>
    scenario({ phase: 'ride', me: { V: DRAJEWELED, drop: ['D-PR/1223', 'D-PR/1223'], hand: 1, ...extra } });
  const t = setup({ hand: [DRAJEWELED], ride: [MAGNUS] });
  // Both copies react, but the second one finds its own name on the field.
  t.ride(DRAJEWELED).yes().to('BC').expect('main');
  expect(t.me.at('BC')).toBe('D-PR/1223');
  expect(t.me.zone('drop')).toEqual(['D-PR/1223']);
  setup({ hand: [DRAJEWELED] })
    .ride(DRAJEWELED)
    .expect('main');
});

test('Corinna borrows a unit from the soul until the end of the turn', () => {
  const t = scenario({ me: { V: MAGNUS, hand: ['DZ-BT11/050'], soul: [G3, G2] }, opp: { hand: 0 } });
  t.call('DZ-BT11/050', 'BL').pick(G3).to('FL');
  expect(t.me.at('FL')).toBe(G3);
  t.endTurn();
  expect(t.me.at('FL')).toBeNull();
  expect(t.me.zone('soul').toSorted()).toEqual([G2, G3]);
});

describe('cards that look forward to a grade 4', () => {
  test('Hoardslash Dracokid finds Ignis, or draws when one is already in hand', () => {
    const found = scenario({
      me: { V: MAGNUS, hand: ['D-BT13/043'], deck: [G1, IGNIS], damage: 1 },
    });
    found.call('D-BT13/043', 'BL').yes().pick(IGNIS);
    expect(found.me.zone('hand')).toEqual([IGNIS]);
    const missed = scenario({ me: { V: MAGNUS, hand: ['D-BT13/043', IGNIS], damage: 1 } });
    missed.call('D-BT13/043', 'BL').yes().pick().pick(IGNIS);
    expect(missed.me.count('hand')).toBe(2);
  });
  test('Zagan only calls from the soul with a grade 4 in hand or as the vanguard', () => {
    const t = scenario({ me: { V: MAGNUS, hand: ['D-BT13/022', IGNIS], soul: [G2] } });
    t.call('D-BT13/022', 'FL').no().pick(IGNIS).pick(G2).to('FR');
    expect(t.me.at('FR')).toBe(G2);
    const without = scenario({ me: { V: MAGNUS, hand: ['D-BT13/022'], soul: [G2] } });
    without.call('D-BT13/022', 'FL').no().expect('main');
  });
});

describe('Cranium Burner', () => {
  test('may be retired for a damage after the vanguard spent four cards', () => {
    const t = scenario({
      me: { V: DRAJEWELED, FL: 'D-BT10/041', soul: SET, spent: 1 },
      opp: { V: G3, hand: 0 },
    });
    t.battle().attack('V', 'V').yes().until('battle');
    t.attack('FL', 'V').until('option');
    expect(t.me.power('FL')).toBe(12_000);
    t.yes();
    expect(t.me.at('FL')).toBeNull();
    expect(t.me.faceUpDamage).toBe(1);
  });
  test('does that for any vanguard; only its own power needs a Drajeweled', () => {
    const t = scenario({
      phase: 'ride',
      fresh: true,
      me: { V: 'D-SD02/001', FL: 'D-BT10/041', FR: G2, rested: ['FR'], soul: 5, spent: 1 },
      opp: { V: G3, hand: 0 },
    });
    t.until('main').battle().attack('V', 'V').yes().until('battle');
    t.attack('FL', 'V').until('option');
    expect(t.me.power('FL')).toBe(10_000);
    t.yes();
    expect(t.me.faceUpDamage).toBe(1);
  });
});

describe('the supporting cast', () => {
  const call = (id: string, me: SideSetup = {}) =>
    scenario({ me: { V: MAGNUS, hand: [id], damage: 2, energy: 3, ...me } }).call(id, 'FL');

  test('units that fetch something when called', () => {
    const vesper = call('DZ-BT10/048', { hand: ['DZ-BT10/048', G3], deck: [G2] }).yes();
    expect([vesper.me.zone('hand'), vesper.me.zone('soul')]).toEqual([[G2], [G3]]);
    expect(vesper.me.power('FL')).toBe(15_000);
    const furgres = call('D-TD02/010', { soul: [G1], drop: [G3] })
      .yes()
      .pick(G3);
    expect(furgres.me.zone('soul')).toEqual([G3]);
    expect(furgres.me.power('FL')).toBe(10_000);
    const found = call('DZ-BT08/024', { deck: [G1, LITHOSARGOUR] })
      .yes()
      .pick(LITHOSARGOUR);
    expect(found.me.zone('hand')).toEqual([LITHOSARGOUR]);
    const missed = call('DZ-BT08/024').yes().pick();
    expect(missed.me.count('soul')).toBe(2);
  });
  test('Dimmea may show Drajeweled from the ride deck before he is the vanguard', () => {
    const t = call('DZ-BT08/024', { V: LUSTER, ride: [MAGNUS] })
      .yes()
      .pick();
    expect(t.me.count('soul')).toBe(2);
    call('DZ-BT08/024', { V: LUSTER }).expect('main');
  });
  test('units that attack once and slip into the soul', () => {
    const attack = (id: string, pay: boolean) => {
      const t = scenario({ me: { V: MAGNUS, FL: id, damage: 1 }, opp: { hand: 1 } });
      t.battle().attack('FL', 'V');
      if (pay) t.yes();
      const power = t.me.power('FL');
      t.noGuard().until('battle');
      return [power, t.me.at('FL'), t.me.zone('soul').includes(id)];
    };
    expect(attack('D-TD02/005', true)).toEqual([23_000, null, true]);
    expect(attack('DZ-BT10/077', false)).toEqual([18_000, null, true]);
    expect(attack('D-TD02/003', false)).toEqual([13_000, null, true]);
  });
  test('the first ride line keeps a unit on the field and draws from a varied soul', () => {
    const t = scenario({
      phase: 'ride',
      turn: 4,
      me: { V: 'D-TD02/003', hand: 1, ride: ['D-TD02/002', DRAJEWELED] },
    });
    t.ride('D-TD02/002').to('BC');
    expect(t.me.at('BC')).toBe('D-TD02/003');
    const next = scenario({
      phase: 'ride',
      me: { V: 'D-TD02/002', hand: 1, ride: [DRAJEWELED], soul: [G0], deck: [G1] },
    });
    next.ride(DRAJEWELED);
    expect(next.me.count('hand')).toBe(1);
  });
  test('Yasmah gives way for the Masques', () => {
    const t = scenario({ phase: 'ride', me: { V: DRAJEWELED, BC: 'D-BT10/070', hand: [MASQUES] } });
    t.ride(MASQUES).yes();
    expect(t.me.at('BC')).toBeNull();
    expect(t.me.count('hand')).toBe(1);
  });
  test('Altaterma pays the soul back when it is spent', () => {
    const t = scenario({
      me: { V: DRAJEWELED, soul: [G0, G1, G2, 'DZ-BT04/077'] },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').yes();
    expect(t.me.count('soul')).toBe(2);
  });
  test('Compositive Freaks lifts a grade 3 from drop to soul', () => {
    const t = scenario({ me: { V: MAGNUS, drop: ['DZ-BT04/026', G3, G2] } });
    t.act('DZ-BT04/026');
    expect([t.me.zone('soul'), t.me.zone('bind')]).toEqual([[G3], ['DZ-BT04/026']]);
  });
  test('Varpula stands a unit for a grade 4 in hand, unless one stood this turn', () => {
    const t = scenario({
      me: { V: DRAJEWELED, FL: G2, BL: 'D-BT13/024', rested: ['FL'], soul: SET, hand: [IGNIS] },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').yes().yes().pick(IGNIS);
    expect(t.me.rested('FL')).toBe(false);
    expect(t.me.at('BL')).toBeNull();
  });
  test('Lithosargour draws for energy, Lavenajader feeds the soul when discarded', () => {
    expect(call(LITHOSARGOUR).yes().me.count('hand')).toBe(1);
    const t = scenario({ phase: 'ride', me: { V: LUSTER, hand: [LAVENAJADER], ride: [MAGNUS], soul: [G0] } });
    t.ride(MAGNUS).first(LAVENAJADER).pick(LAVENAJADER);
    expect(t.me.zone('soul')).toContain(LAVENAJADER);
  });
});

describe('Drajeweled and his kin', () => {
  test('Drajeweled charges two, and draws if their grades differ', () => {
    const charge = (...deck: string[]) => scenario({ me: { V: DRAJEWELED, damage: 1, deck } }).act('V');
    const varied = charge(G1, G2, G3).yes();
    expect([varied.me.zone('soul'), varied.me.zone('hand')]).toEqual([[G1, G2], [G3]]);
    expect(varied.canAct('V')).toBe(false);
    const alike = charge(G1, G1);
    expect(alike.expect('main').act).toHaveLength(0);
    expect([alike.me.count('soul'), alike.me.count('hand')]).toEqual([2, 0]);
  });
  test('the Masques retire two units and crush the vanguard', () => {
    const t = scenario({
      me: { V: MASQUES, soul: SET, damage: 1 },
      opp: { V: G3, FL: G2, FR: G2, BL: G1, hand: 1 },
    });
    t.battle().attack('V', 'V').yes().pick('FL', 'BL');
    expect([t.opp.at('FL'), t.opp.at('BL'), t.opp.at('FR')]).toEqual([null, null, G2]);
    expect([t.opp.power('V'), t.me.critical('V')]).toEqual([1, 1]);
    expect([t.me.count('soul'), t.me.faceUpDamage]).toEqual([0, 0]);
  });
  test('Dragon Fang crushes as well, and grows on a rear-guard circle when four cards were spent', () => {
    const t = scenario({ me: { V: FANG, FR: FANG, soul: SET }, opp: { V: G3, hand: 1 } });
    expect(t.me.power('FR')).toBe(13_000);
    t.battle().attack('V', 'V').yes();
    expect([t.opp.power('V'), t.me.critical('V')]).toEqual([1, 2]);
    expect(t.me.power('FR')).toBe(18_000);
  });
  test('Jewelneel charges when it hits a vanguard, from either kind of circle', () => {
    const JEWELNEEL = 'D-TD02/002';
    const strike = (target: 'V' | 'FL') => {
      const t = scenario({ me: { V: DRAJEWELED, FL: JEWELNEEL, BL: G1 }, opp: { FL: G1, hand: 0 } });
      return t.battle().attack('FL', target, true).until('battle').me.count('soul');
    };
    expect([strike('V'), strike('FL')]).toEqual([1, 0]);
    const vanguard = scenario({ me: { V: JEWELNEEL }, opp: { V: G2, hand: 0 } });
    expect(vanguard.battle().attack('V', 'V').until('main').me.count('soul')).toBe(1);
  });
  test('Jewel Core Dragon also gives its all as a booster', () => {
    const t = scenario({ me: { V: DRAJEWELED, FL: G2, BL: 'D-TD02/003' }, opp: { hand: 1 } });
    t.battle().attack('FL', 'V', true);
    expect(t.me.power('BL')).toBe(13_000);
    t.noGuard().until('battle');
    expect([t.me.at('BL'), t.me.zone('soul')]).toEqual([null, ['D-TD02/003']]);
  });
  test('Luster is stronger beside Magnus, on your own turn', () => {
    const power = (V: string, active: 'me' | 'opp' = 'me') =>
      scenario({ active, me: { V, FL: LUSTER } }).me.power('FL');
    expect([power(MAGNUS), power(DRAJEWELED), power(MAGNUS, 'opp')]).toEqual([15_000, 10_000, 10_000]);
  });
  test('Lavenajader strikes harder with a full set, then stands up for a damage', () => {
    const t = scenario({
      me: { V: MAGNUS, FL: LAVENAJADER, soul: SET, damage: 1 },
      opp: { V: G3, hand: 1 },
    });
    t.battle().attack('FL', 'V').until('battle');
    expect(t.me.power('FL')).toBe(23_000);
    t.attack('V', 'V').yes().yes().until('battle');
    expect([t.me.rested('FL'), t.me.faceUpDamage]).toEqual([false, 0]);
    // Only once per turn, and nothing is left in the soul.
    t.attack('FL', 'V');
    expect(t.me.power('FL')).toBe(23_000);
  });
  test('Corinna completes the set as she boosts, in time for Magnus to spend it', () => {
    const t = scenario({
      me: { V: MAGNUS, BC: 'DZ-BT11/050', soul: [G0, G1, G3], drop: [G1, G2] },
      opp: { V: G3, hand: 1 },
    });
    t.battle().attack('V', 'V', true);
    // The grade 1 in the drop zone would not add anything.
    expect(t.expect('cards').from).toHaveLength(1);
    t.pick(G2).yes();
    expect(t.opp.power('V')).toBe(0);
  });
  test('guardians that count on Drajeweled, Geodrahl even before he is the vanguard', () => {
    const shield = (id: string, me: SideSetup, vanguard = 13_000) => {
      const t = scenario({
        active: 'opp',
        phase: 'battle',
        me: { V: DRAJEWELED, hand: [id, G1], ...me },
        opp: { V: G3 },
      });
      t.attack('V', 'V').guard(id);
      if (t.asking.kind === 'option') t.yes();
      return t.defending - vanguard;
    };
    expect(shield(GEODRAHL, {})).toBe(5000);
    expect(shield(GEODRAHL, { V: LUSTER, ride: [MAGNUS] }, 10_000)).toBe(5000);
    expect(shield(GEODRAHL, { V: G3 })).toBe(0);
    expect(shield('DZ-BT04/026', {})).toBe(10_000);
    expect(shield('DZ-BT04/026', { V: G3 })).toBe(5000);
  });
  test('Pregiastone Dragon leaves with a jewel dragon for a card', () => {
    const t = scenario({
      me: { V: MAGNUS, FL: LITHOSARGOUR, BL: 'D-PR/1223', FR: G2 },
      opp: { hand: 0 },
    });
    t.battle().attack('FL', 'V', true).until('option').yes();
    expect([t.me.at('FL'), t.me.at('BL'), t.me.at('FR')]).toEqual([null, null, G2]);
    expect([t.me.count('soul'), t.me.count('hand')]).toEqual([2, 1]);
  });
  test('what Zagan called returns to the soul at the end of the turn', () => {
    const t = scenario({ me: { V: MAGNUS, hand: ['D-BT13/022', IGNIS], soul: [G2] } });
    t.call('D-BT13/022', 'FL').no().pick(IGNIS).pick(G2).to('FR').endTurn().until('main');
    expect([t.me.at('FR'), t.me.zone('soul')]).toEqual([null, [G2]]);
    expect(t.me.at('FL')).toBe('D-BT13/022');
  });
  test('Cranium Burner may leave without a damage to recover, as a grade 2 for the soul', () => {
    const t = scenario({
      me: { V: MAGNUS, FL: 'D-BT10/041', soul: SET, damage: 1 },
      opp: { V: G3, hand: 0 },
    });
    t.battle().attack('V', 'V').yes().until('battle').attack('FL', 'V').until('option').yes();
    expect([t.me.at('FL'), t.me.zone('drop')]).toEqual([null, [...SET, 'D-BT10/041']]);
  });
});
