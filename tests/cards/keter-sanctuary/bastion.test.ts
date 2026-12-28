import { describe, expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const APEX_RULER = 'D-SD03/001';
const PRIME = 'D-BT04/010';
const ACCORD = 'D-BT12/010';
const ROOKS = 'D-SD03/002';
const GRANDEUR = 'D-BT12/028';
const AZLOUIS = 'D-BT12/085';
const FLIENT = 'D-BT04/050';
const GRANDIR = 'D-BT04/105';
const BALANCY = 'DZ-BT10/032';
const ARMINGAL = 'DZ-BT10/055';
const ILLTYYD = 'DZ-SS15/Re24';
const SPECTACULAR = 'DZ-BT08/091';
const HERMONA = 'D-BT07/043';

describe('Apex Ruler, Bastion', () => {
  test('strengthens every grade 3 unit, on your turn only', () => {
    const board = { V: APEX_RULER, FL: G3, FR: G1 };
    const mine = scenario({ me: board });
    expect([mine.me.power('V'), mine.me.power('FL'), mine.me.power('FR')]).toEqual([15_000, 15_000, 8000]);
    const theirs = scenario({ active: 'opp', me: board });
    expect(theirs.me.power('FL')).toBe(13_000);
  });

  test('stands a rear-guard when a drive check showed a grade 3', () => {
    const t = scenario({
      me: { V: APEX_RULER, FL: G3, hand: 1, deck: [G3, G1], rested: ['FL'] },
      opp: { hand: 0 },
    });
    t.battle().attack('V', 'V').until('option').yes().pick(G1);
    t.until('battle');
    expect(t.me.rested('FL')).toBe(false);
    expect(t.me.power('FL')).toBe(25_000);
  });

  test('does nothing when no drive check showed a grade 3', () => {
    const t = scenario({ me: { V: APEX_RULER, FL: G3, hand: 1, deck: 5 }, opp: { hand: 0 } });
    t.battle().attack('V', 'V').until('battle', 'option');
    expect(t.asking.kind).toBe('battle');
  });

  test('sees the raised grade of Heavenly Staff Conjurer, Balancy, in play and in a drive check', () => {
    const t = scenario({
      me: { V: APEX_RULER, FL: BALANCY, hand: 1, deck: [BALANCY, G1], rested: ['FL'] },
      opp: { hand: 0 },
    });
    expect(t.me.power('FL')).toBe(12_000);
    t.battle().attack('V', 'V').until('option').yes().pick(G1).until('battle');
    expect(t.me.rested('FL')).toBe(false);
  });
});

test('Bastion Prime stands every grade 3 rear-guard, but only once per turn', () => {
  const t = scenario({
    me: { V: PRIME, FL: FLIENT, FR: G3, BL: G1, soul: [APEX_RULER], deck: [G3] },
    opp: { hand: 0 },
  });
  t.battle().attack('FL', 'V').until('battle').attack('FR', 'V').until('battle');
  t.attack('V', 'V').until('option').yes().until('battle');
  expect(t.me.zone('soul')).toEqual([]);
  expect([t.me.rested('FL'), t.me.rested('FR')]).toEqual([false, false]);
  // Front row +2,000, Flient's own +5,000 for Prime, +10,000 from standing, and +5,000 for having stood.
  expect(t.me.power('FL')).toBe(35_000);
  expect(t.me.power('FR')).toBe(25_000);
});

test('Knight of Heavenly Omen, Grandir counts as grade 3 beside Bastion Prime, even in the trigger zone', () => {
  const t = scenario({
    me: { V: PRIME, FL: GRANDIR, soul: [APEX_RULER], deck: [GRANDIR], rested: ['FL'] },
    opp: { hand: 0 },
  });
  expect(t.me.power('FL')).toBe(14_000);
  t.battle().attack('V', 'V').until('option').yes().until('battle');
  expect(t.me.rested('FL')).toBe(false);
  expect(scenario({ me: { V: APEX_RULER, FL: GRANDIR } }).me.power('FL')).toBe(7000);
});

describe('Sword of the Nation, Bastion Accord', () => {
  test('stands a rear-guard that then performs its own twin drive', () => {
    const t = scenario({
      me: { V: ACCORD, FL: G3, hand: [APEX_RULER, G1], damage: 1 },
      opp: { hand: 1 },
    });
    t.battle().attack('FL', 'V').noGuard();
    // On its own it is a rear-guard like any other: no drive check.
    expect(t.me.count('hand')).toBe(2);
    t.attack('V', 'V').noGuard();
    expect(t.me.rested('FL')).toBe(false);
    t.attack('FL', 'V').yes().expect('guard');
    expect(t.me.drive('FL')).toBe(2);
    // The Bastion card has been paid, the vanguard's twin drive brought two.
    expect(t.me.count('hand')).toBe(3);
    t.noGuard();
    expect(t.me.count('hand')).toBeGreaterThanOrEqual(5);
  });

  test('protects and strengthens the front row on both turns', () => {
    const t = scenario({
      active: 'opp',
      me: { V: ACCORD, FL: G3, BL: G3 },
      opp: { V: 'D-BT05/004', hand: ['D-BT05/005'], damage: 1 },
    });
    expect([t.me.power('FL'), t.me.power('BL')]).toEqual([18_000, 13_000]);
    // Blaster Blade retires a grade 2 or greater rear-guard, but may not choose the protected one.
    t.call('D-BT05/005', 'FL').yes();
    expect(t.me.at('FL')).toBe(G3);
    expect(t.me.at('BL')).toBeNull();
  });

  test('is regarded as Apex Ruler, whatever order the cards were created in', () => {
    const t = scenario({
      active: 'opp',
      me: { V: ACCORD, hand: ['D-BT01/095', G1] },
      opp: { V: G3 },
    });
    t.battle().attack('V', 'V').guard('D-BT01/095');
    // The vanguard and Kokabiel itself are two grade 3 units: one pair.
    expect(t.me.shield).toBe(5000);
  });
});

describe('a cost that reveals grade 3 cards takes Grandeur Edge Dragon as two of them and Azlouis as one', () => {
  test('for Knight of Heavenly Spear, Rooks', () => {
    const setup = (hand: string[]) =>
      scenario({ phase: 'ride', me: { V: ROOKS, ride: [APEX_RULER], hand: [G1, ...hand] } });
    const paid = setup([GRANDEUR, AZLOUIS]);
    paid.ride(APEX_RULER, G1).yes();
    expect(paid.me.count('hand')).toBe(3);
    const short = setup([AZLOUIS, G3]).ride(APEX_RULER, G1);
    expect(short.asking.kind).toBe('main');
  });

  test('for Knight of Heavenly Sword, Fort', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: 'D-SD03/003', ride: [ROOKS], hand: [G1, GRANDEUR], deck: [G2, G1] },
    });
    t.ride(ROOKS, G1).yes().to('FL');
    expect(t.me.at('FL')).toBe(G2);
  });

  test('for Knight of Heavenly Stride, Salire', () => {
    const salire = 'D-BT03/103';
    const setup = (hand: string[]) => scenario({ me: { hand: [salire, ...hand], soul: 1, drop: [G3] } });
    const paid = setup([GRANDEUR, AZLOUIS]).call(salire, 'FL').yes();
    expect([paid.me.count('drop'), paid.me.count('soul')]).toEqual([1, 0]);
    expect(setup([G3, AZLOUIS]).call(salire, 'FL').asking.kind).toBe('main');
  });

  test('unless it also asks for another name', () => {
    const [gandeeva, masques, hydragrum] = ['D-BT10/001', 'DZ-BT06/002', 'D-BT10/036'];
    const setup = (hand: string[]) => scenario({ me: { V: gandeeva, drop: [hydragrum], hand } });
    expect(setup([GRANDEUR, AZLOUIS]).canAct(hydragrum)).toBe(false);
    expect(setup([masques]).canAct(hydragrum)).toBe(true);
  });
});

test('Solitary Path Knight, Armingal attacks a whole column and is retired at the end of the turn', () => {
  const t = scenario({
    me: { V: APEX_RULER, FL: ARMINGAL, energy: 3 },
    opp: { FL: G1, BL: G1, FR: G1, hand: 0 },
  });
  t.act('FL').battle().attack('FL', 'FL').until('battle');
  expect([t.opp.at('FL'), t.opp.at('BL'), t.opp.at('FR')]).toEqual([null, null, G1]);
  t.endTurn().until('ride', 'main');
  expect(t.me.at('FL')).toBeNull();
});

test('Knight of True Shot, Illtyyd stands with a unit in its column and leaves for the soul', () => {
  const t = scenario({
    me: { V: ACCORD, FL: G3, BL: ILLTYYD, deck: 5 },
    opp: { hand: 0 },
  });
  t.battle().attack('FL', 'V', true).until('battle');
  expect(t.me.rested('BL')).toBe(true);
  t.attack('V', 'V').until('option').yes();
  expect([t.me.rested('FL'), t.me.rested('BL')]).toEqual([false, false]);
  t.until('battle').endTurn().until('ride', 'main');
  expect(t.me.at('BL')).toBeNull();
  expect(t.me.zone('soul')).toEqual([ILLTYYD]);
});

test('Spectacular Dragon asks for the ride deck only while the vanguard is not grade 3', () => {
  const early = scenario({
    active: 'opp',
    me: { V: ROOKS, ride: [APEX_RULER], hand: [SPECTACULAR, G1] },
    opp: { V: G3 },
  });
  early.battle().attack('V', 'V').guard(SPECTACULAR).yes();
  expect(early.me.shield).toBe(5000);
  const late = scenario({
    active: 'opp',
    me: { V: APEX_RULER, ride: [ACCORD], hand: [SPECTACULAR, G1] },
    opp: { V: G3 },
  });
  late.battle().attack('V', 'V').guard(SPECTACULAR);
  expect(late.asking.kind).toBe('guard');
});

describe('Graceful Heavenly Flash, Hermona', () => {
  test('steps in front of a Bastion from the centre of the back row', () => {
    const attack = (me: { BC?: string; BL?: string }, target: 'V' | 'FL') =>
      scenario({
        active: 'opp',
        me: { V: APEX_RULER, FL: G3, ...me, soul: 1, hand: 1 },
        opp: { V: G3 },
      })
        .battle()
        .attack('V', target);
    const t = attack({ BC: HERMONA }, 'V').yes();
    expect(t.me.zone('gc')).toEqual([HERMONA]);
    expect(t.defending).toBe(28_000);
    expect(attack({ BC: HERMONA }, 'FL').asking.kind).toBe('guard');
    expect(attack({ BL: HERMONA }, 'V').asking.kind).toBe('guard');
  });

  test('is too late once the attacker has retired her', () => {
    const t = scenario({
      active: 'opp',
      me: { V: APEX_RULER, BC: HERMONA, soul: 1, hand: 1 },
      opp: { V: 'D-BT05/004', FL: 'D-BT05/005' },
    });
    // Majesty Lord Blaster puts Blaster Blade into his soul to retire her, and the turn player goes first.
    t.battle().attack('V', 'V').yes();
    expect(t.me.zone('drop')).toEqual([HERMONA]);
    expect(t.expect('option').idle).toBe(true);
  });
});

test('Knight of Heavenly Signs, Wefliese brings grade 3 rear-guards along to guard, even rested ones', () => {
  const [WEFLIESE, ASCELAEL] = ['D-BT09/087', 'DZ-BT10/011'];
  const t = scenario({
    active: 'opp',
    me: { V: APEX_RULER, FL: G3, BR: ASCELAEL, FR: G2, hand: [WEFLIESE, G1], rested: ['FL'] },
    opp: { V: G3 },
  });
  t.battle().attack('V', 'V').guard(WEFLIESE);
  expect(t.expect('cards').from).toEqual([t.me.uid('FL'), t.me.uid('BR')]);
  t.pick('FL', 'BR');
  // Bastion 13,000, Wefliese 5,000, 5,000 for each unit moved and another 5,000 that Ascelael has of its own.
  expect(t.defending).toBe(33_000);
});

test('Decisive Heavenly Axe, Delibere is retired for the card it finds only in the back row', () => {
  const [DELIBERE, RONDAHLIA] = ['D-BT09/029', 'D-BT09/010'];
  const deck = Array(20).fill(ACCORD);
  const t = scenario({
    me: { V: ACCORD, FL: DELIBERE, FR: G3, BR: DELIBERE, soul: [RONDAHLIA], deck },
    opp: { hand: 0 },
  });
  t.act(RONDAHLIA).pick('BR').battle().attack('FL', 'V').until('cards').pick(ACCORD);
  expect([t.me.at('FL'), t.me.count('hand')]).toEqual([DELIBERE, 1]);
  // Given "Boost", it answers the attack that it boosted as well.
  t.until('battle').attack('FR', 'V', true).until('cards').pick(ACCORD);
  expect([t.me.at('BR'), t.me.count('hand')]).toEqual([null, 2]);
});

test('Heavenly Command Dragon, Exalute calls Lutente into its own column', () => {
  const LUTENTE = 'D-SS02/029';
  const t = scenario({ me: { V: APEX_RULER, hand: ['D-SS02/008'], damage: 1, soul: 1, deck: [LUTENTE] } });
  t.call('D-SS02/008', 'FR').yes().pick(LUTENTE);
  expect(t.expect('circle').circles).toEqual(['FR', 'BR']);
  t.to('BR');
  expect(t.me.at('BR')).toBe(LUTENTE);
});

test('Patrol of Heavenly Eye, Touve sweeps the front row out of a drive check', () => {
  const t = scenario({
    me: { V: APEX_RULER, deck: ['D-BT04/106'] },
    opp: { FL: G2, FR: G2, BL: G2, hand: 0 },
  });
  t.battle().attack('V', 'V').until('option').yes();
  expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BL')]).toEqual([null, null, G2]);
  expect(t.opp.zone('deck').slice(-2)).toEqual([G2, G2]);
  expect(t.opp.zone('drop')).toEqual([]);
  expect(t.me.zone('drop')).toContain('D-BT04/106');
});

test('Sage of Improvement, Robron rides a grade 4 Bastion in the main phase', () => {
  const t = scenario({ me: { V: APEX_RULER, FL: 'DZ-SS01/Re21', hand: [PRIME], damage: 1 } });
  t.act('FL').pick(PRIME);
  expect(t.me.at('V')).toBe(PRIME);
  expect(t.me.rested('V')).toBe(false);
  expect(t.me.drive()).toBe(3);
});

test('Robron may also just go to the soul when there is no grade 4 to ride', () => {
  const t = scenario({ me: { V: APEX_RULER, FL: 'DZ-SS01/Re21', hand: [ACCORD], damage: 1 } });
  t.act('FL');
  expect(t.me.zone('soul')).toEqual(['DZ-SS01/Re21']);
  expect(t.me.at('V')).toBe(APEX_RULER);
  expect(t.me.zone('hand')).toEqual([ACCORD]);
});

test('Sapient Owl recovers one damage per turn, and only for a Bastion', () => {
  const t = scenario({
    me: {
      V: APEX_RULER,
      hand: ['DZ-SS01/FFR08', 'DZ-SS01/FFR08'],
      drop: [ACCORD, ACCORD, G3],
      spent: 2,
    },
  });
  t.call('DZ-SS01/FFR08', 'BL').yes().pick(ACCORD);
  expect(t.me.faceUpDamage).toBe(1);
  t.call('DZ-SS01/FFR08', 'BR').yes().pick(ACCORD);
  expect(t.me.faceUpDamage).toBe(1);
  expect(t.me.power('V')).toBe(25_000);
});
