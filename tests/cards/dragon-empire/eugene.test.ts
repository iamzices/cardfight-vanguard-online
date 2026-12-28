import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, scenario } from '../../support/scenario.ts';

const HEAVY_ARTILLERY = 'D-BT01/002';
const INFERNO = 'DZ-BT05/020';
const RANDOR = 'D-BT01/027';
const DIRGHAM = 'DZ-BT02/002';

describe('Heavy Artillery of Dust Storm, Eugene', () => {
  test('rests two units to retire one, then calls units for every open circle', () => {
    const t = scenario({
      me: {
        V: HEAVY_ARTILLERY,
        BL: G1,
        BR: G1,
        soul: 5,
        deck: [G2, 'D-BT03/068', G3, G0],
      },
      opp: { FL: G2, FR: G2, BC: G1 },
    });
    expect(t.expect('main').act).toHaveLength(1);
    t.act('V').pick('FL');
    expect([t.me.power('V'), t.me.rested('BL'), t.me.rested('BR')]).toEqual([23_000, true, true]);
    expect(t.opp.at('FL')).toBeNull();
    // Three open circles: the order among the three cards cannot be called and goes to the soul.
    t.act('V').pick(G2, G3).to('FL').to('FR');
    expect([t.me.at('FL'), t.me.at('FR')]).toEqual([G2, G3]);
    expect(t.me.zone('soul')).toEqual(['D-BT03/068']);
  });

  test('an Inferno is also a Heavy Artillery for the cards that ask for one', () => {
    const t = scenario({ me: { V: INFERNO, FL: 'D-BT02/026', soul: 1 }, opp: { FL: G2 } });
    t.act('FL');
    expect(t.opp.at('FL')).toBeNull();
  });
});

describe('Inferno of Dust Storm, Eugene', () => {
  test('retires a column', () => {
    const t = scenario({
      me: { V: INFERNO, BL: G1, BR: G1 },
      opp: { FL: G2, BL: G1, FR: G2, BC: G1 },
    });
    t.act('V').to('FL');
    expect([t.opp.at('FL'), t.opp.at('BL')]).toEqual([null, null]);
    expect([t.opp.at('FR'), t.opp.at('BC')]).toEqual([G2, G1]);
  });

  test('calls two units into the same column, stronger against an open field', () => {
    const t = scenario({
      me: { V: INFERNO, soul: 1, damage: 1, deck: [G2, G1, G3] },
      opp: { FL: G2, FR: G2, hand: 1 },
    });
    t.battle().attack('V', 'V').yes().pick(G2, G1);
    expect(t.expect('circle').circles).toEqual(['FL', 'FR', 'BL', 'BR']);
    t.to('FR');
    // The second unit has only one place to go.
    expect([t.me.at('FR'), t.me.at('BR')]).toEqual([G2, G1]);
    expect([t.me.power('V'), t.me.power('FR'), t.me.power('BR')]).toEqual([18_000, 15_000, 13_000]);
  });
});

test('the grade 2s prepare the first big turn', () => {
  const randor = scenario({
    me: { V: RANDOR, ride: [HEAVY_ARTILLERY], hand: 1, drop: [G2] },
    phase: 'ride',
  });
  randor.ride(HEAVY_ARTILLERY).pick(G2);
  expect(randor.me.zone('soul')).toEqual([RANDOR, G2]);
  expect(randor.me.count('hand')).toBe(1);
  const roanoad = scenario({
    me: { V: 'DZ-BT05/068', ride: [INFERNO], hand: 1, energy: 0 },
    phase: 'ride',
    fresh: true,
  });
  roanoad.ride(INFERNO).yes().pick(G1);
  expect([roanoad.me.count('hand'), roanoad.me.count('soul'), roanoad.me.energy]).toEqual([1, 2, 0]);
});

test('Nigel and Roderick reward riding Randor', () => {
  const nigel = scenario({ me: { V: 'D-BT01/060', ride: [RANDOR], hand: 1 }, phase: 'ride', turn: 4 });
  nigel.ride(RANDOR);
  expect(nigel.me.count('soul')).toBe(2);
  const board = { V: 'D-BT12/059', ride: [RANDOR], hand: 1 };
  const open = scenario({ me: board, phase: 'ride', turn: 4 });
  expect(open.ride(RANDOR).me.count('hand')).toBe(1);
  const crowded = scenario({ me: board, opp: { BL: G1 }, phase: 'ride', turn: 4 });
  expect(crowded.ride(RANDOR).me.count('hand')).toBe(0);
  // Later, Roderick replaces a unit that is resting.
  const t = scenario({
    me: { V: HEAVY_ARTILLERY, FL: G2, FR: G2, soul: ['D-BT12/059'], rested: ['FL'] },
  });
  t.act('D-BT12/059').to('BL');
  expect([t.me.at('FL'), t.me.at('BL'), t.me.power('BL')]).toEqual([null, 'D-BT12/059', 13_000]);
});

describe('units that react when the opponent loses rear-guards', () => {
  test('Firas stands up and Nigel retires another unit when one is retired in your main phase', () => {
    const t = scenario({
      me: { V: HEAVY_ARTILLERY, FL: 'D-BT09/017', BL: 'D-BT01/060', BR: G1, soul: 1, damage: 1 },
      opp: { FL: G2, FR: G2, BC: G1 },
    });
    t.act('V').pick('FL', 'BR').pick('FL');
    t.first('D-BT09/017').yes();
    expect(t.me.rested('FL')).toBe(false);
    t.yes().pick('FR');
    expect([t.opp.at('FR'), t.me.at('BL')]).toEqual([null, null]);
  });

  test('Glynis can keep her once-per-turn stand for later', () => {
    const t = scenario({
      me: { V: HEAVY_ARTILLERY, BL: 'DZ-BT01/030', BR: G1, FL: 'D-BT07/031' },
      opp: { FL: G2, FR: G2 },
    });
    t.act('FL').pick('FL').no();
    t.act('V').yes();
    expect([t.me.rested('BL'), t.me.power('BL')]).toEqual([false, 13_000]);
  });

  test('Clifton and Thruston ask whether the vanguard did it', () => {
    const board = {
      V: HEAVY_ARTILLERY,
      FL: 'D-BT07/031',
      FR: 'DZ-BT10/019',
      BC: 'D-BT12/019',
      BL: G1,
      BR: G1,
      soul: 1,
      spent: 1,
    };
    const byAndrea = scenario({ me: board, opp: { FL: G2, hand: 1 } });
    byAndrea.act('FL').battle().attack('V', 'V', true);
    expect(byAndrea.me.power('BC')).toBe(8000);

    const t = scenario({ me: board, opp: { FL: G2, hand: 1 } });
    t.act('V').pick('BL', 'BR').battle().yes().pick('BL');
    expect([t.me.rested('BL'), t.me.power('BL'), t.me.power('FR')]).toEqual([false, 13_000, 18_000]);
    t.attack('V', 'V', true);
    // Five open circles.
    expect(t.me.power('BC')).toBe(18_000);
    t.until('option').yes();
    expect([t.me.at('BC'), t.me.faceUpDamage]).toEqual([null, 1]);
  });
});

test('Clifton recovers damage without Eugene too, and does not even have to leave for it', () => {
  const t = scenario({ me: { V: G3, BC: 'D-BT12/019', spent: 2 }, opp: { hand: 0 } });
  t.battle().attack('V', 'V', true).until('ride', 'main');
  expect([t.me.at('BC'), t.me.faceUpDamage]).toEqual(['D-BT12/019', 1]);
});

test('Clifton can wait until the units Eugene calls have opened more circles', () => {
  const [CLIFTON, THRUSTON] = ['D-BT12/019', 'DZ-BT10/019'];
  const t = scenario({
    me: {
      V: INFERNO,
      BC: CLIFTON,
      FL: G2,
      FR: G2,
      deck: [THRUSTON],
      soul: 1,
      damage: 1,
      energy: 3,
    },
    opp: { FL: G2, FR: G2, hand: 1 },
  });
  t.act('V').pick('FL', 'FR').to('FL').battle().attack('V', 'V', true);
  t.first(INFERNO).yes().pick(THRUSTON).to('FL').first(THRUSTON).yes();
  // Five open circles instead of the four there were when the attack began.
  expect(t.me.power('BC')).toBe(18_000);
});

test('Oswald stands the vanguard for one more small attack', () => {
  const t = scenario({
    me: { V: HEAVY_ARTILLERY, BC: 'D-BT07/017', hand: 1, damage: 1 },
    opp: { hand: 0 },
  });
  t.battle().attack('V', 'V', true).until('option').yes().pick(G1);
  expect([t.me.rested('V'), t.me.critical('V'), t.me.drive()]).toEqual([false, 1, 1]);
  const guarded = scenario({
    me: { V: HEAVY_ARTILLERY, BC: 'D-BT07/017', hand: 1, damage: 1 },
    opp: { BL: G1 },
  });
  guarded.battle().attack('V', 'V', true).until('option', 'main', 'ride');
  expect(guarded.active).toBe('opp');
});

test('Ambush Killsmoke helps to guard and retires a unit that boosted', () => {
  const t = scenario({
    active: 'opp',
    turn: 5,
    phase: 'battle',
    me: { V: INFERNO, hand: ['D-BT03/068'], damage: 1 },
    opp: { BC: G1 },
  });
  t.attack('V', 'V', true).blitz('D-BT03/068');
  expect(t.opp.at('BC')).toBeNull();
  expect(t.me.count('damage')).toBe(1);
});

describe('Dirgham and Stormband', () => {
  test('retire a unit, or make up for it when there is none', () => {
    const hit = scenario({
      me: { V: INFERNO, hand: [DIRGHAM], soul: 1, energy: 3 },
      opp: { FL: G2 },
    });
    hit.call(DIRGHAM, 'FL').yes();
    expect([hit.opp.at('FL'), hit.me.count('hand')]).toEqual([null, 0]);

    const t = scenario({ me: { V: INFERNO, hand: [DIRGHAM], soul: 1, energy: 3 } });
    t.call(DIRGHAM, 'FL').yes();
    expect(t.me.count('hand')).toBe(1);
    t.battle().attack('FL', 'V').until('battle').attack('V', 'V').until('option').yes();
    expect(t.me.rested('FL')).toBe(false);
  });

  test('Dirgham boosts once a normal order was played', () => {
    const t = scenario({ me: { V: INFERNO, BC: DIRGHAM, hand: ['DZ-BT02/076'] } });
    expect(t.me.has('BC', 'boost')).toBe(false);
    t.play('DZ-BT02/076');
    expect(t.me.has('BC', 'boost')).toBe(true);
  });
});

test('Nawfal returns cards from the drop zone on top of the deck', () => {
  const t = scenario({
    me: { V: HEAVY_ARTILLERY, FL: 'D-PR/160', FR: 'D-BT07/031', drop: [G2, 'DZ-BT13/078'] },
    opp: { FL: G2 },
  });
  // The sentinel cannot be chosen; Andrea has just been retired and can return as well.
  t.act('FR').act('FL').pick(G2, 'D-BT07/031').choose(1);
  const [first, second] = t.expect('arrange').cards;
  t.answer({ kind: 'arrange', cards: [second!, first!] });
  expect(t.me.zone('deck').slice(0, 2)).toEqual(['D-BT07/031', G2]);
  expect(t.me.zone('bind')).toEqual(['D-PR/160']);
});

describe('the rest of the line', () => {
  test('Lugnit, Gibrabrachio and Stormband stand up for the battle', () => {
    const t = scenario({
      me: { V: INFERNO, FL: 'DZ-BT05/045', FR: 'D-BT02/026', BL: 'DZ-SS08/Re04', soul: 2, rested: ['BL'] },
      opp: { FL: G2, FR: G2 },
    });
    t.act('FL').pick(G1).pick('FL').act('FR').battle();
    // Three different abilities wait at the beginning of the battle phase.
    t.until('battle');
    expect([t.me.rested('FL'), t.me.rested('FR'), t.me.rested('BL')]).toEqual([false, false, false]);
    expect([t.me.power('FL'), t.me.power('FR'), t.me.power('BL')]).toEqual([15_000, 15_000, 8000]);
  });

  test('Dustin only aims at bigger units, and hits harder against an open field', () => {
    const t = scenario({
      me: { V: HEAVY_ARTILLERY, hand: ['D-BT03/002', G1] },
      opp: { FL: G1, FR: G2, hand: 1 },
    });
    t.call('D-BT03/002', 'FL').yes();
    expect([t.opp.at('FL'), t.opp.at('FR'), t.me.count('hand')]).toEqual([G1, null, 1]);
    t.battle().attack('FL', 'V').yes();
    expect(t.me.power('FL')).toBe(18_000);
  });

  test('Jodi puts a unit back on top of the deck', () => {
    const t = scenario({
      me: { V: INFERNO, BL: 'D-BT07/055', soul: 1, drop: [G3, G2, 'DZ-BT13/078'] },
    });
    t.act('BL');
    // Paid with a blank grade 1, which can now return as well. Neither the grade 3 nor the sentinel can.
    expect(t.expect('cards').from).toHaveLength(2);
    t.pick(G2).choose(0);
    expect(t.me.zone('deck')[0]).toBe(G2);
  });

  test('Thruston binds a unit when Eugene calls it, and Stormband draws when nothing is left', () => {
    const t = scenario({
      me: { V: INFERNO, soul: 1, damage: 1, energy: 3, deck: ['DZ-BT10/019'] },
      opp: { FL: G2, hand: 1 },
    });
    t.battle().attack('V', 'V').yes().pick('DZ-BT10/019').to('FL').yes();
    expect([t.opp.at('FL'), t.opp.zone('bind')]).toEqual([null, [G2]]);
    const storm = scenario({ me: { V: INFERNO, hand: ['DZ-SS08/Re04'], energy: 3 } });
    storm.call('DZ-SS08/Re04', 'BL').yes();
    expect([storm.me.count('hand'), storm.me.power('BL')]).toEqual([1, 13_000]);
  });
});

test('Randor turns damage into soul and power while he is the vanguard', () => {
  const t = scenario({
    me: { V: 'D-BT01/027', damage: 1, deck: [G1] },
    opp: { V: G2, hand: 1 },
    turn: 4,
  });
  t.battle().attack('V', 'V').yes();
  expect(t.attacking).toBe(15_000);
  expect([t.me.zone('soul'), t.me.faceUpDamage]).toEqual([[G1], 0]);
});

test('Glynis guards Eugene with 10,000', () => {
  const t = scenario({
    active: 'opp',
    turn: 5,
    phase: 'battle',
    me: { V: INFERNO, hand: ['DZ-BT01/030', G1] },
  });
  t.attack('V', 'V').guard('DZ-BT01/030');
  expect(t.defending).toBe(23_000);
});

test('Firas finds a grade 3 normal order', () => {
  const ORDER = 'D-BT09/040';
  const t = scenario({
    // The others are of grade 2, or not a normal order.
    me: {
      V: INFERNO,
      hand: ['D-BT09/017', G1],
      damage: 1,
      deck: ['D-SD01/015', 'D-BT06/069', ORDER],
    },
  });
  t.call('D-BT09/017', 'FL').yes();
  expect(t.expect('cards').from).toHaveLength(1);
  t.pick(ORDER);
  expect([t.me.zone('hand'), t.me.zone('drop')]).toEqual([[ORDER], [G1]]);
});

test('Jodi, Clifton and Nawfal move cards between drop, soul and deck', () => {
  const jodi = scenario({ me: { V: INFERNO, BL: 'D-BT07/055', soul: 1, drop: [G2] } });
  jodi.act('BL').pick(G2).choose(1);
  expect(jodi.me.zone('deck').at(-1)).toBe(G2);

  const clifton = scenario({
    me: { V: INFERNO, BC: 'D-BT12/019', soul: [G2, G3, G1], spent: 1 },
    opp: { hand: 0 },
  });
  clifton.battle().attack('V', 'V', true).until('option').yes();
  const before = clifton.me.count('deck');
  clifton.pick(G2, G3);
  expect(clifton.me.count('deck')).toBe(before + 2);
  expect([clifton.me.at('BC'), clifton.me.zone('soul'), clifton.me.faceUpDamage]).toEqual([null, [G1], 1]);

  // Without a retired unit there is no choice: the cards go into the soul.
  const nawfal = scenario({ me: { V: INFERNO, FL: 'D-PR/160', drop: [G2, G1] } });
  nawfal.act('FL').pick(G2, G1);
  expect([nawfal.me.zone('soul'), nawfal.me.zone('bind')]).toEqual([[G2, G1], ['D-PR/160']]);
});
