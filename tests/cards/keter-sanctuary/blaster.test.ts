import { describe, expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const MAJESTY = 'D-BT05/004';
const BLADE = 'D-BT05/005';
const DARK = 'D-BT02/046';
const THE_VANGUARD = 'DZ-SS08/FFR12';
const ALFRED = 'DZ-SS08/012';
const PHANTOM_DRAGON = 'D-BT02/008';
const PHANTOM_OVERLORD = 'D-BT05/003';
const BRUNNER = 'D-BT02/047';
const CLIODHNA = 'D-SS12/107';
const CORDIELA = 'D-SS12/110';
const GANCELOT = 'DZ-BT12/012';

describe('Majesty Lord Blaster', () => {
  test('is stronger on both turns while Blaster Blade and Blaster Dark are in the soul', () => {
    const both = scenario({ active: 'opp', me: { V: MAJESTY, soul: [BLADE, DARK] } });
    expect([both.me.power('V'), both.me.critical('V')]).toEqual([15_000, 2]);
    const one = scenario({ me: { V: MAJESTY, soul: [BLADE] } });
    expect([one.me.power('V'), one.me.critical('V')]).toEqual([13_000, 1]);
  });

  test('takes in Blade to retire and Dark for a drive check, each on its own', () => {
    const board = { me: { V: MAJESTY, FL: BLADE, FR: DARK }, opp: { FL: G1, hand: 1 } };
    const both = scenario(board);
    both.battle().attack('V', 'V').yes().yes().expect('guard');
    expect(both.opp.at('FL')).toBeNull();
    expect([both.me.drive(), both.me.critical('V')]).toEqual([3, 2]);
    expect(both.me.zone('soul')).toEqual([BLADE, DARK]);
    const onlyDark = scenario(board);
    onlyDark.battle().attack('V', 'V').no().yes().expect('guard');
    expect(onlyDark.opp.at('FL')).toBe(G1);
    expect([onlyDark.me.drive(), onlyDark.me.at('FL')]).toEqual([3, BLADE]);
  });
});

test('Blaster Blade retires anything as the vanguard, but only grade 2 or greater from a rear-guard circle', () => {
  const ride = (opp: { FL?: string }) =>
    scenario({
      phase: 'ride',
      me: { V: 'D-BT05/051', ride: [BLADE], hand: 1, damage: 1, deck: 8 },
      opp,
    })
      .ride(BLADE)
      .until('option');
  const retired = ride({ FL: G1 }).yes();
  expect([retired.opp.at('FL'), retired.me.count('hand')]).toEqual([null, 0]);
  // Nobody to retire: a card is drawn instead.
  const drew = ride({}).yes();
  expect(drew.me.count('hand')).toBe(1);

  const t = scenario({ me: { V: MAJESTY, hand: [BLADE], damage: 1 }, opp: { FL: G1, FR: G2 } });
  t.call(BLADE, 'FL').yes();
  expect([t.opp.at('FL'), t.opp.at('FR')]).toEqual([G1, null]);
});

describe('Blaster Blade, The Vanguard!!!', () => {
  test('takes over after the vanguard has attacked, attacks as well, and gives the circle back', () => {
    const t = scenario({
      me: { V: MAJESTY, soul: [BLADE, DARK], hand: [THE_VANGUARD], damage: 1, deck: 8 },
      opp: { hand: 0 },
    });
    t.battle().attack('V', 'V').until('option').yes().until('battle');
    expect(t.me.at('V')).toBe(THE_VANGUARD);
    expect([t.me.rested('V'), t.me.power('V')]).toEqual([false, 15_000]);
    expect(t.me.zone('bind')).toEqual([MAJESTY]);
    t.attack('V', 'V').until('ride', 'main');
    expect([t.me.at('V'), t.me.rested('V')]).toEqual([MAJESTY, true]);
    expect(t.me.zone('bind')).toEqual([]);
    // It now lies in the soul, where it raises Majesty's printed 13,000 to 18,000; Majesty adds 2,000.
    expect(t.me.power('V')).toBe(20_000);
  });

  test('raises the original power only once, however many are in the soul', () => {
    const t = scenario({ me: { V: MAJESTY, soul: [THE_VANGUARD, THE_VANGUARD] } });
    expect(t.me.power('V')).toBe(18_000);
  });

  test('cannot be used by a vanguard that is not a Royal Paladin Blaster', () => {
    const t = scenario({
      me: { V: PHANTOM_DRAGON, hand: [THE_VANGUARD], damage: 1, deck: 8 },
      opp: { hand: 0 },
    });
    expect(t.battle().attack('V', 'V').until('option', 'ride', 'main').asking.kind).not.toBe('option');
  });
});

test('Blaster Dark on a rear-guard circle retires a unit but performs no drive check', () => {
  const t = scenario({
    me: { V: PHANTOM_DRAGON, hand: [DARK], BL: G1, damage: 1 },
    opp: { FL: G1, hand: 1 },
  });
  t.call(DARK, 'FL').yes();
  expect([t.opp.at('FL'), t.me.at('BL')]).toEqual([null, null]);
  expect(t.me.power('FL')).toBe(15_000);
  t.battle().attack('FL', 'V').noGuard();
  expect(t.me.count('hand')).toBe(0);
});

test('Blaster Dark may give up a unit that cannot be retired by card effects, since a cost is none', () => {
  const [ASCENSIOR, REZAEL, PRISTINE] = ['DZ-BT01/112', 'DZ-BT01/010', 'DZ-BT17/107'] as const;
  const t = scenario({
    phase: 'ride',
    me: { V: ASCENSIOR, drop: [PRISTINE], damage: 1, hand: [REZAEL, DARK] },
    opp: { FL: G1 },
  });
  t.ride(REZAEL).pick(PRISTINE).to('FL');
  t.call(DARK, 'FR').yes();
  expect([t.me.at('FL'), t.opp.at('FL')]).toEqual([null, null]);
});

test('Blaster Dark gives up another unit, never itself, and one is not enough for Delbaeth', () => {
  const alone = scenario({ me: { V: PHANTOM_DRAGON, hand: [DARK], damage: 1 }, opp: { FL: G1 } });
  alone.call(DARK, 'FL').expect('main');
  expect([alone.me.at('FL'), alone.opp.at('FL')]).toEqual([DARK, G1]);
  const t = scenario({
    me: { V: PHANTOM_DRAGON, hand: [DARK], FR: 'D-BT04/102', BL: BRUNNER, damage: 1 },
    opp: { FL: G1 },
  });
  t.call(DARK, 'FL').yes().pick(BRUNNER);
  expect([t.me.at('BL'), t.opp.at('FL')]).toEqual([null, null]);
  expect(t.me.power('FR')).toBe(10_000);
});

describe('Phantom Blaster Dragon', () => {
  test('calls a Blaster out of the soul when ridden', () => {
    const t = scenario({ phase: 'ride', me: { V: DARK, ride: [PHANTOM_DRAGON], hand: 1 } });
    t.ride(PHANTOM_DRAGON).pick(DARK).to('FL');
    expect(t.me.at('FL')).toBe(DARK);
  });

  test('may count Witch of Pandering, Brunner as two of the three units it gives up', () => {
    const t = scenario({
      me: { V: PHANTOM_DRAGON, FL: 'D-BT04/102', BL: BRUNNER, BR: G1, FR: G2, damage: 1 },
      opp: { FL: G1, FR: G2, BL: G1 },
    });
    t.act('V').pick(BRUNNER, G1).pick('FL', 'FR');
    expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BL')]).toEqual([null, null, G1]);
    expect([t.me.power('V'), t.me.critical('V')]).toEqual([23_000, 2]);
    expect(t.me.at('FR')).toBe(G2);
    // Unnatural Knight, Delbaeth has seen two or more units go for a Blaster's cost.
    expect(t.me.power('FL')).toBe(20_000);
  });

  test('cannot pay with two ordinary units', () => {
    const t = scenario({ me: { V: PHANTOM_DRAGON, FL: G1, FR: G2, damage: 1 } });
    expect(t.canAct('V')).toBe(false);
  });
});

test('Phantom Blaster Overlord calls Blaster Dark, whom Cliodhna lets perform drive checks', () => {
  const t = scenario({
    me: {
      V: PHANTOM_OVERLORD,
      BL: CLIODHNA,
      soul: [PHANTOM_DRAGON],
      drop: [DARK],
      hand: [G1, G1],
      deck: 8,
    },
    opp: { hand: 2 },
  });
  expect(t.me.critical('V')).toBe(2);
  // Cliodhna alone is worth the two units.
  t.battle().attack('V', 'V').yes().to('FL');
  expect([t.me.power('V'), t.me.power('FL')]).toEqual([23_000, 25_000]);
  // Dark's own ability cannot be paid without damage, so Cliodhna's follows at once.
  t.noGuard().until('battle');
  const hand = t.me.count('hand');
  t.attack('FL', 'V').yes().pick(G1).noGuard();
  expect(t.me.count('hand')).toBe(hand); // one discarded, one from the drive check
  expect(t.me.at('FL')).toBeNull();
});

describe('two rear-guards retired for the cost of Phantom Blaster Overlord', () => {
  const DELBAETH = 'D-BT04/102';
  const opp = { V: G3, FL: G1, hand: 0 };

  test('are what Witch of Pandering, Brunner stands for, and Unnatural Knight, Delbaeth has seen them go', () => {
    const t = scenario({ me: { V: PHANTOM_OVERLORD, FL: DELBAETH, BL: BRUNNER, soul: [DARK] }, opp });
    // Delbaeth could go too, but she alone would not be enough.
    t.battle().attack('V', 'V').yes().pick(BRUNNER).to('FR').until('battle');
    expect([t.me.at('BL'), t.me.at('FR')]).toEqual([null, DARK]);
    expect(t.me.power('FL')).toBe(20_000);
  });

  test('count for Delbaeth when nobody stands for two', () => {
    const t = scenario({ me: { V: PHANTOM_OVERLORD, FL: DELBAETH, BL: G1, BC: G1, soul: [DARK] }, opp });
    expect(t.me.power('FL')).toBe(10_000);
    t.battle().attack('V', 'V').yes().pick('BL', 'BC').to('FR').until('battle');
    expect(t.me.power('FL')).toBe(20_000);
  });
});

test('units given up for a cost answer it: Virulence Dragon, Geid, and Erunmes for a vanguard only', () => {
  const [VIRULENCE, GEID, ERUNMES] = ['D-BT02/095', 'D-BT03/044', 'D-BT05/032'];
  const t = scenario({
    me: {
      V: PHANTOM_DRAGON,
      FL: VIRULENCE,
      BL: GEID,
      BR: ERUNMES,
      soul: 3,
      damage: 2,
      deck: [G1, DARK],
    },
    opp: { FL: G1, FR: G1, BL: G1 },
  });
  t.act('V').pick('FL', 'FR');
  t.first(VIRULENCE).yes().pick(G1);
  expect(t.me.power('V')).toBe(28_000);
  t.first(GEID).pick(DARK);
  expect(t.me.zone('hand')).toEqual([DARK]);
  t.yes();
  expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BL')]).toEqual([null, null, null]);

  const rear = scenario({
    me: { V: PHANTOM_DRAGON, FL: ERUNMES, hand: [DARK], soul: 2, damage: 1 },
    opp: { FL: G1, FR: G1 },
  });
  expect(rear.call(DARK, 'FR').yes().pick('FL').asking.kind).toBe('main');
});

test('Blaster Javelin brings the top card along for Blaster Dark, at rest, or discards it', () => {
  const JAVELIN = 'D-BT02/104';
  const riding = (top: string) =>
    scenario({ phase: 'ride', me: { V: JAVELIN, hand: [DARK], deck: [top] } }).ride(DARK);
  const called = riding(G1).to('FL');
  expect([called.me.at('FL'), called.me.rested('FL')]).toEqual([G1, true]);
  const SPRINGS = 'DZ-BT06/050';
  expect(riding(SPRINGS).me.zone('drop')).toEqual([SPRINGS]);
});

test('Black Sage, Charon calls the top card for this turn only', () => {
  const CHARON = 'D-BT02/105';
  const t = scenario({ me: { V: PHANTOM_DRAGON, FR: G1, hand: [CHARON], deck: [G2] } });
  t.call(CHARON, 'BL').yes().pick(G2).to('FL');
  expect([t.me.rested('BL'), t.me.rested('FL')]).toEqual([true, false]);
  t.endTurn().until('ride');
  expect([t.me.at('FL'), t.me.at('BL'), t.me.at('FR')]).toEqual([null, CHARON, G1]);
});

test('Knight of Inheritance, Emmeline finds a Blaster to call or, for a discard, to keep', () => {
  const EMMELINE = 'D-SS05/Re44';
  const look = () =>
    scenario({
      me: { V: MAJESTY, hand: [EMMELINE, G1], soul: 1, deck: [BLADE, G2] },
      opp: { hand: 1 },
    })
      .call(EMMELINE, 'FL')
      .yes()
      .pick(BLADE);
  const kept = look().choose(0).pick(G1);
  expect(kept.me.zone('hand')).toEqual([BLADE]);
  // Each attack of a Blaster strengthens her for the turn.
  kept.battle().attack('V', 'V').expect('guard');
  expect(kept.me.power('FL')).toBe(15_000);
  const called = look().choose(1).to('FR');
  expect([called.me.at('FR'), called.me.zone('hand')]).toEqual([BLADE, [G1]]);
});

test('Knight of Old Fate, Cordiela calls Blade and Dark from the soul into one column', () => {
  const t = scenario({
    me: { V: MAJESTY, BC: CORDIELA, soul: [BLADE, DARK], damage: 1, deck: 8 },
    opp: { hand: 0 },
  });
  t.battle().attack('V', 'V', true).until('option').yes().pick(BLADE).pick(DARK);
  expect(t.expect('circle').circles).toEqual(['FL', 'FR', 'BL', 'BR']);
  t.to('FR');
  expect([t.me.at('FR'), t.me.at('BR')]).toEqual([BLADE, DARK]);
  // Her other ability lets grade 2 rear-guards boost.
  t.until('battle').attack('FR', 'V', true);
  expect(t.me.rested('BR')).toBe(true);
});

describe('Solitary Knight, Gancelot', () => {
  test('turns into a Blaster Blade when discarded', () => {
    const t = scenario({ phase: 'ride', me: { V: BLADE, ride: [MAJESTY], hand: [GANCELOT], deck: [BLADE] } });
    t.ride(MAJESTY, GANCELOT).yes().pick(BLADE);
    expect(t.me.zone('hand')).toEqual([BLADE]);
    expect(t.me.zone('drop')).toEqual([]);
  });

  test('may trade itself for a critical and a Blaster Blade', () => {
    const t = scenario({
      me: { V: MAJESTY, FL: GANCELOT, soul: [BLADE] },
      opp: { hand: 1 },
    });
    t.battle().attack('FL', 'V').yes().expect('guard');
    expect([t.me.power('FL'), t.me.critical('FL')]).toEqual([28_000, 2]);
    t.noGuard().pick(BLADE);
    expect(t.me.at('FL')).toBeNull();
    expect(t.me.zone('hand')).toEqual([BLADE]);
    expect(t.me.zone('deck').at(-1)).toBe(GANCELOT);
  });
});

describe('King of Knights, Alfred', () => {
  test('calls a Royal Paladin whose next Counter-Blast is one cheaper', () => {
    const t = scenario({
      me: { V: ALFRED, soul: [BLADE], deck: [BLADE], energy: 3 },
      opp: { FL: G2 },
    });
    // Without any damage to turn, Blaster Blade could not normally pay.
    t.act('V').pick(BLADE).to('FL').yes();
    expect(t.opp.at('FL')).toBeNull();
    expect(t.me.power('V')).toBe(15_000);
  });

  test('fights alone at the front with full rows behind him', () => {
    const t = scenario({
      me: { V: ALFRED, FL: BLADE, FR: BLADE, BL: G1, BC: G1, soul: [BLADE], damage: 1 },
      opp: { hand: 1 },
    });
    expect([t.me.power('V'), t.me.critical('V')]).toEqual([21_000, 2]);
    t.battle();
    const alfred = t.expect('battle').attackers.find((a) => a.uid === t.me.uid('V'))!;
    expect(alfred.booster).toBeNull();
    t.attack('FL', 'V').noGuard().attack('FR', 'V').noGuard();
    t.attack('V', 'V').yes().expect('guard');
    expect([t.me.rested('FL'), t.me.rested('FR')]).toEqual([false, false]);
  });
});

test('Blessing of the Hell Dragon gives 30000 power if a rear-guard is given up', () => {
  const t = scenario({
    active: 'opp',
    me: { V: PHANTOM_DRAGON, FL: G1, hand: ['D-BT04/108', G1] },
    opp: { V: G3 },
  });
  t.battle().attack('V', 'V').blitz('D-BT04/108').pick('FL').expect('guard');
  expect(t.me.power('V')).toBe(43_000);
  expect(t.me.at('FL')).toBeNull();
});

test('Ordeal Dragon is stronger with both Blasters in the soul and fetches another one afterwards', () => {
  const t = scenario({
    me: { V: MAJESTY, FL: 'DZ-SS08/Re23', soul: [BLADE, DARK], deck: [G1, MAJESTY] },
    opp: { hand: 0 },
  });
  expect(t.me.power('FL')).toBe(13_000);
  t.battle().attack('FL', 'V').yes().pick(MAJESTY);
  expect(t.me.zone('hand')).toEqual([MAJESTY]);
  expect(t.me.zone('soul')).toContain('DZ-SS08/Re23');
});
