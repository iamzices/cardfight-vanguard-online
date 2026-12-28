import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const VARGA = 'DZ-BT01/001';
const RAKSHASA = 'DZ-BT05/001';
const HEAVENWAKE = 'DZ-BT17/001';
const SHUURA = 'DZ-BT01/002';
const ASHEN_SHUURA = 'DZ-BT17/002';
const ZALVA = 'DZ-BT14/003';

describe('Varga Dragres', () => {
  test('sweeps both front rows, stands without drive, and stands once more with a Divine Skill', () => {
    const t = scenario({
      me: { V: VARGA, FL: G2, BC: G1, damage: 2 },
      opp: { FL: G2, BL: G1, hand: 1, damage: 3 },
    });
    t.battle().attack('V', 'V').yes();
    expect([t.me.at('FL'), t.me.at('BC')]).toEqual([null, G1]);
    expect([t.opp.at('FL'), t.opp.at('BL')]).toEqual([null, G1]);
    expect(t.me.power('V')).toBe(23_000);
    t.until('battle');
    expect([t.me.rested('V'), t.me.drive(), t.me.count('hand')]).toEqual([false, 0, 2]);
    t.attack('V', 'V').until('option').yes();
    expect([t.me.rested('V'), t.me.drive(), t.me.count('hand')]).toEqual([false, 2, 2]);
    expect(t.opp.count('damage')).toBe(5);
    t.attack('V', 'V').until('battle');
    expect(t.match.winner).toBe(0);
  });

  test('its Divine Skill needs four damage on the other side', () => {
    const t = scenario({ me: { V: VARGA, damage: 2 }, opp: { damage: 1, hand: 0 } });
    t.battle().attack('V', 'V').yes().until('battle').attack('V', 'V').until('main', 'ride', 'option');
    expect(t.active).toBe('opp');
  });
});

describe('Varga Dragres "Rakshasa"', () => {
  test('enters the Malwyrm state on a different Varga and activates persona ride', () => {
    const t = scenario({
      me: { V: VARGA, FL: G2, BL: G1, hand: [RAKSHASA], damage: 2 },
      opp: { FL: G2, BC: G1, hand: 1 },
      phase: 'ride',
    });
    t.ride(RAKSHASA);
    expect(t.me.count('hand')).toBe(1);
    expect(t.me.power('V')).toBe(23_000);
    // The sweep itself is free, and like any [1/turn] ability it can be declined.
    t.battle().attack('V', 'V').yes();
    expect([t.me.at('FL'), t.opp.at('FL'), t.me.faceUpDamage]).toEqual([null, null, 2]);
    t.until('option').yes();
    expect([t.me.at('BL'), t.opp.at('BC'), t.me.faceUpDamage]).toEqual([null, null, 1]);
    expect([t.me.rested('V'), t.me.drive()]).toEqual([false, 0]);
    // The Divine Skill is open from here on, but it is worth an attack more once she rests again.
    t.no().attack('V', 'V').until('option').yes();
    expect([t.me.rested('V'), t.me.drive(), t.me.faceUpDamage]).toEqual([false, 2, 0]);
  });

  test('passes the state on to another Rakshasa, with a single persona ride', () => {
    const t = scenario({ me: { V: VARGA, hand: [RAKSHASA, RAKSHASA] }, phase: 'ride' });
    t.ride(RAKSHASA).endTurn().until('ride').ride(RAKSHASA);
    expect(t.match.game.s.turn).toBe(8);
    expect(t.me.power('V')).toBe(23_000);
    t.battle().attack('V', 'V').expect('option');
  });

  test('is seen to be in the state for as long as she is the vanguard', () => {
    const t = scenario({ me: { V: VARGA, hand: [RAKSHASA, HEAVENWAKE] }, phase: 'ride' });
    t.ride(RAKSHASA);
    expect(t.me.states('V')).toEqual(['Malwyrm']);
    t.endTurn().until('ride');
    expect(t.me.states('V')).toEqual(['Malwyrm']);
    t.ride(HEAVENWAKE);
    expect(t.me.states('V')).toEqual([]);
  });

  test('has neither when it is ridden from grade 2', () => {
    const t = scenario({
      me: { V: G2, FL: G2, ride: [RAKSHASA], hand: 1, damage: 1 },
      phase: 'ride',
      opp: { hand: 1 },
    });
    t.ride(RAKSHASA).battle().attack('V', 'V').expect('guard');
    expect([t.me.power('V'), t.me.at('FL')]).toEqual([13_000, G2]);
  });

  test('Storm Slasher returns to the back row and stands for a Soul-Blast', () => {
    const t = scenario({
      me: { V: VARGA, FL: 'DZ-BT05/022', hand: [RAKSHASA], soul: 1 },
      opp: { hand: 1 },
      phase: 'ride',
    });
    t.ride(RAKSHASA);
    expect(t.me.power('FL')).toBe(23_000);
    t.battle().attack('V', 'V').yes().yes().to('BL').yes().pick(G1);
    expect([t.me.at('BL'), t.me.rested('BL')]).toEqual(['DZ-BT05/022', false]);
  });
});

describe('Varga Dragres "Heavenwake"', () => {
  test('persona rides on and from other Vargas, but not from grade 2', () => {
    for (const [from, to, bonus] of [
      [VARGA, HEAVENWAKE, 10_000],
      [HEAVENWAKE, VARGA, 10_000],
      [RAKSHASA, VARGA, 0],
    ] as const) {
      const t = scenario({ me: { V: from, hand: [to] }, phase: 'ride' });
      t.ride(to);
      expect(t.me.power('V')).toBe(13_000 + bonus);
      expect(t.me.count('hand')).toBe(bonus ? 1 : 0);
    }
    // Rakshasa brings its own persona ride, which must not come on top of Heavenwake's.
    const both = scenario({ me: { V: HEAVENWAKE, hand: [RAKSHASA] }, phase: 'ride' });
    both.ride(RAKSHASA);
    expect(both.me.count('hand')).toBe(1);
    expect(both.me.power('V')).toBe(23_000);
  });

  test('calls different grades that fit its damage, and protects a called Valorous Blade', () => {
    const t = scenario({
      me: {
        V: HEAVENWAKE,
        soul: [VARGA],
        drop: [G2, G2, G1, 'DZ-BT17/080', 'DZ-BT13/078'],
        damage: 2,
      },
    });
    t.act('V');
    expect(t.me.zone('bind')).toEqual([VARGA]);
    // The sentinel is not on offer.
    expect(t.expect('cards').from).toHaveLength(4);
    expect(() => t.pick(G2, G2)).toThrow();
    expect(() => t.pick(G2, G1)).toThrow();
    t.pick(G2, 'DZ-BT17/080').to('FL').to('BL');
    t.endTurn().until('battle').attack('V', 'V');
    expect(t.expect('guard').intercept).toHaveLength(2);
    t.guard('BL');
    // 5,000 and the +5,000 it has as a guardian.
    expect(t.defending).toBe(23_000);
  });

  test('stands stronger, and its drive becomes 2 with the Divine Skill', () => {
    const t = scenario({
      me: { V: HEAVENWAKE, FL: 'DZ-BT01/051', BR: G2, damage: 4 },
      opp: { hand: 0 },
    });
    t.battle().attack('V', 'V').yes().until('battle');
    // 13,000 + 10,000 + 5,000, and Obduracy Glaive (13,000 + 10,000 + 5,000) was not swept away.
    expect([t.me.power('V'), t.me.drive()]).toEqual([28_000, 0]);
    expect([t.me.at('FL'), t.me.power('FL')]).toEqual(['DZ-BT01/051', 28_000]);
    t.attack('V', 'V').until('option').yes();
    expect([t.me.rested('V'), t.me.drive()]).toEqual([false, 2]);
  });
});

describe('the ride line', () => {
  test('"Fugen" and "Touen" come back from the soul, and the first Counter-Blast is free', () => {
    const t = scenario({
      me: { V: 'DZ-BT17/074', ride: [HEAVENWAKE], hand: 1, soul: ['DZ-BT17/079'], damage: 1 },
      opp: { hand: 0 },
      phase: 'ride',
    });
    t.ride(HEAVENWAKE).to('FL').battle();
    t.attack('V', 'V');
    expect(t.expect('option').cost ?? '').not.toContain('Counter-Blast');
    t.yes().until('battle');
    expect(t.me.faceUpDamage).toBe(1);
    expect(t.me.rested('V')).toBe(false);
  });

  test('Boulder Axe Dragon has to retire after attacking, and draws', () => {
    const t = scenario({ me: { V: VARGA, FL: 'DZ-BT01/079' }, opp: { hand: 1 } });
    t.battle().attack('FL', 'V');
    expect(t.me.power('FL')).toBe(15_000);
    t.until('battle');
    expect([t.me.at('FL'), t.me.count('hand')]).toEqual([null, 1]);
  });
});

describe('units that like to be retired', () => {
  test('Shuura saves another unit, and comes back stronger herself', () => {
    const t = scenario({
      me: { V: VARGA, FL: SHUURA, FR: G2, damage: 2, energy: 2 },
      opp: { hand: 0 },
    });
    t.battle().attack('FL', 'V').yes().pick('FR').until('battle');
    t.attack('V', 'V').yes().first(SHUURA).yes().to('FL');
    expect(t.me.zone('hand')).toContain(G2);
    expect([t.me.power('FL'), t.me.rested('FL')]).toEqual([20_000, false]);
  });

  test('Ashen Flower Shuura only returns when no other copy is on the field', () => {
    const t = scenario({
      me: { V: VARGA, FL: ASHEN_SHUURA, BL: ASHEN_SHUURA, damage: 2, energy: 3 },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').yes().expect('guard');
    expect(t.me.at('FL')).toBeNull();
  });

  test('Ashen Flower Shuura pays with energy or soul when discarded', () => {
    const t = scenario({
      me: { V: G2, ride: [VARGA], hand: [ASHEN_SHUURA], soul: 1, energy: 3 },
      phase: 'ride',
    });
    t.ride(VARGA).yes().choose(1);
    expect([t.me.count('hand'), t.me.count('soul')]).toEqual([1, 2]);
  });

  test('Zalva stays with its vanguard, and gets critical 2 once a Divine Skill was used', () => {
    const t = scenario({
      me: { V: VARGA, FL: ZALVA, damage: 2, energy: 3 },
      opp: { hand: 0, damage: 3 },
    });
    expect(t.me.power('FL')).toBe(15_000);
    t.battle().attack('V', 'V').yes();
    // Saves the once-per-turn ability for later.
    t.until('option').no();
    t.attack('V', 'V').until('option').yes().yes().yes();
    expect([t.me.at('FL'), t.me.power('FL'), t.me.critical('FL')]).toEqual([ZALVA, 20_000, 2]);
  });
});

test('Rokusei stops intercepts and draws when a unit in its column is swept away', () => {
  const t = scenario({
    me: { V: VARGA, BL: G1, hand: ['DZ-BT02/003'], damage: 1 },
    opp: { FR: G2, FL: G2, hand: 1 },
  });
  // The opponent's right column faces your left one.
  t.call('DZ-BT02/003', 'BL').battle().attack('V', 'V').yes().yes();
  expect([t.me.at('BL'), t.me.count('hand')]).toEqual([null, 1]);
  const other = scenario({
    me: { V: VARGA, FL: 'DZ-BT02/003', damage: 1 },
    opp: { FL: G2, hand: 1 },
  });
  // Swept away itself, it can no longer retire for the draw.
  other.battle().attack('V', 'V').yes().expect('guard');
  expect(other.me.count('hand')).toBe(0);
});

test('only one Nabilla per turn protects the vanguard', () => {
  const t = scenario({
    active: 'opp',
    turn: 5,
    phase: 'battle',
    me: { V: VARGA, drop: ['DZ-BT17/049', 'DZ-BT17/049'], hand: 1 },
    opp: { FL: G2 },
  });
  t.attack('V', 'V').yes().expect('guard');
  expect(t.me.power('V')).toBe(23_000);
  t.until('battle').attack('FL', 'V').expect('guard');
  expect(t.me.zone('drop')).toContain('DZ-BT17/049');
});

test('Yamihyouri can pay with energy once the vanguard is grade 3', () => {
  const t = scenario({
    me: { V: VARGA, hand: ['D-PR/1072'], damage: 0, energy: 3, deck: [G3, G2] },
  });
  t.call('D-PR/1072', 'FL').yes().pick(G2).to('FR');
  expect([t.me.energy, t.me.at('FR'), t.me.power('FL')]).toEqual([0, G2, 15_000]);
  const early = scenario({
    me: { V: G2, ride: [VARGA], hand: ['D-PR/1072'], energy: 3 },
  });
  early.call('D-PR/1072', 'FL').expect('main');
});

describe('the rest of the line', () => {
  test('what the front row does when it is swept away', () => {
    const sweep = (front: string, options: { soul?: number; opp?: SideSetup } = {}) => {
      const t = scenario({
        me: { V: VARGA, FL: front, soul: options.soul ?? 0, damage: 1 },
        opp: { BL: G1, hand: 1, ...options.opp },
      });
      return t.battle().attack('V', 'V').yes();
    };
    // Beadroll Crow takes a back row unit along.
    expect(sweep('DZ-BT02/044').opp.at('BL')).toBeNull();
    // Twinpulsive and Ushionimaru strengthen the vanguard.
    expect(sweep('DZ-BT04/001').me.power('V')).toBe(28_000);
    expect(sweep('DZ-BT05/046').me.power('V')).toBe(28_000);
    // Eluding Dragon and "Touen" return to the hand.
    for (const card of ['DZ-BT08/019', 'DZ-BT17/079'])
      expect(sweep(card, { soul: 1 }).yes().me.zone('hand')).toEqual([card]);
  });

  test('Impale Horn and Asma boost and leave for something', () => {
    const horn = scenario({ me: { V: VARGA, BC: 'DZ-BT01/028', soul: 1 }, opp: { hand: 1 } });
    horn.battle().attack('V', 'V', true);
    expect(horn.attacking).toBe(13_000 + 15_000);
    horn.noGuard().until('option').yes();
    expect([horn.me.at('BC'), horn.me.count('hand')]).toEqual([null, 3]);
    const asma = scenario({ me: { V: VARGA, FL: G2, BL: 'DZ-BT11/070' }, opp: { hand: 0 } });
    asma.battle().attack('FL', 'V', true).yes();
    expect([asma.me.at('BL'), asma.me.energy]).toEqual([null, 1]);
  });

  test('Taijou counts retired units, and Koufu guards better', () => {
    const t = scenario({
      me: { V: VARGA, BC: 'DZ-BT04/073', damage: 1 },
      opp: { FL: G2, FR: G2, hand: 1 },
    });
    t.battle().attack('V', 'V', true).yes().expect('guard');
    expect(t.me.power('BC')).toBe(18_000);
    const guard = scenario({
      active: 'opp',
      turn: 5,
      phase: 'battle',
      me: { V: VARGA, hand: ['DZ-BT01/082', G1] },
    });
    guard.attack('V', 'V').guard('DZ-BT01/082');
    expect(guard.defending).toBe(23_000);
  });

  test('Twinpulsive and Rockbound Edge spend energy to call units', () => {
    const t = scenario({
      me: { V: VARGA, hand: ['DZ-BT04/001'], energy: 6, deck: [G3, G2], drop: ['DZ-BT11/020'] },
      opp: { hand: 1 },
    });
    t.call('DZ-BT04/001', 'FL').yes().pick(G2).to('BL');
    expect(t.me.at('BL')).toBe(G2);
    t.act('DZ-BT11/020').to('FR').battle().attack('FR', 'V').yes();
    expect([t.me.power('FR'), t.me.count('soul'), t.me.energy]).toEqual([15_000, 1, 0]);
  });

  test('Parching Axe finds Zalva after a hit, even before grade 3', () => {
    const t = scenario({
      me: { V: G2, FL: G2, BL: 'DZ-BT14/050', ride: [VARGA], deck: [G1, ZALVA] },
      opp: { V: G2, hand: 0 },
      turn: 4,
    });
    t.battle().attack('FL', 'V', true).yes().pick(ZALVA);
    expect([t.me.zone('hand'), t.me.zone('soul')]).toEqual([[ZALVA], ['DZ-BT14/050']]);
  });
});

test('Blazembar returns to the field when Boulder Axe is ridden, and boosts Varga better', () => {
  const t = scenario({
    me: { V: 'DZ-BT01/081', ride: ['DZ-BT01/079'], hand: 1, deck: [G3] },
    phase: 'ride',
    turn: 4,
  });
  t.ride('DZ-BT01/079').to('BC');
  expect([t.me.at('BC'), t.me.zone('soul')]).toEqual(['DZ-BT01/081', [G3]]);
  expect(t.me.power('BC')).toBe(8000);
  expect(scenario({ me: { V: VARGA, BC: 'DZ-BT01/081' } }).me.power('BC')).toBe(10_000);
});

test('Boulder Axe and "Touen" return to the field when they are ridden upon', () => {
  const axe = scenario({ me: { V: 'DZ-BT01/079', ride: [VARGA], hand: 1 }, phase: 'ride' });
  axe.ride(VARGA).to('BC');
  expect(axe.me.at('BC')).toBe('DZ-BT01/079');
  const touen = scenario({
    me: { V: 'DZ-BT17/079', ride: ['DZ-BT17/074'], hand: 1, deck: [G3] },
    phase: 'ride',
    turn: 4,
  });
  touen.ride('DZ-BT17/074').to('BC');
  expect([touen.me.at('BC'), touen.me.zone('soul')]).toEqual(['DZ-BT17/079', [G3]]);
});

test('Zalva finds a Varga, and the second Shuura comes back stronger from the sweep', () => {
  const zalva = scenario({ me: { V: VARGA, hand: [ZALVA], soul: 1, deck: [G3, VARGA] } });
  zalva.call(ZALVA, 'FL').yes().pick(VARGA);
  expect(zalva.me.zone('hand')).toEqual([VARGA]);
  const shuura = scenario({ me: { V: VARGA, FL: ASHEN_SHUURA, damage: 2 }, opp: { hand: 1 } });
  shuura.battle().attack('V', 'V').yes().yes().to('FR').expect('guard');
  // 10,000 + 5,000 under Varga + 10,000 for returning.
  expect([shuura.me.power('FR'), shuura.me.faceUpDamage]).toEqual([25_000, 0]);
});
