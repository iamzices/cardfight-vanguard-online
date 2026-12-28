import { describe, expect, test } from 'vitest';
import { G1, G2, scenario } from '../../support/scenario.ts';

const OVERLORD = 'D-BT02/001';
const THE_END = 'D-BT05/001';

describe('Dragonic Overlord', () => {
  test('stands after its attack hits, once per turn, with one drive fewer', () => {
    const t = scenario({ me: { V: OVERLORD, hand: 3, damage: 2 }, opp: { FR: 'D-SD01/006' } });
    t.battle().attack('V', 'FR').until('option').yes().pick(t.me.zone('hand')[0]!);
    expect(t.opp.at('FR')).toBeNull();
    expect(t.me.rested('V')).toBe(false);
    expect(t.me.drive()).toBe(1);
    expect(t.me.faceUpDamage).toBe(1);
    t.attack('V', 'V').until('battle', 'main', 'ride');
    expect(t.active).toBe('opp');
  });

  test('stops guards from hand while it attacks a rear-guard, but not a vanguard', () => {
    const board = { me: { V: OVERLORD }, opp: { FR: 'D-SD01/006', FL: 'D-SD01/006', hand: 2 } };
    expect(scenario(board).battle().attack('V', 'FR').expect('guard').hand).toHaveLength(0);
    expect(scenario(board).battle().attack('V', 'V').expect('guard').hand).toHaveLength(2);
  });
});

test('Dragonic Overlord the End keeps its drive when Overlord is in the soul', () => {
  const t = scenario({ me: { V: THE_END, soul: [OVERLORD], hand: 4, damage: 1 }, opp: { hand: 0 } });
  expect(t.me.power('V')).toBe(18_000);
  t.battle().attack('V', 'V').until('option').yes();
  const hand = t.me.zone('hand');
  t.pick(hand[0]!, hand[1]!);
  expect(t.me.rested('V')).toBe(false);
  expect(t.me.drive()).toBe(2);
});

test('Dragritter, Halbe pays for two discards and is called to the back row', () => {
  const t = scenario({
    me: { V: THE_END, soul: [OVERLORD], hand: ['D-SS05/Re40', 'D-SD01/006'], damage: 1 },
    opp: { hand: 0 },
  });
  t.battle().attack('V', 'V').until('option').yes().pick('D-SS05/Re40');
  t.yes().to('BC');
  expect(t.me.at('BC')).toBe('D-SS05/Re40');
  expect(t.me.power('BC')).toBe(13_000);
});

test('Berserk Dragon gains power and may retire a unit', () => {
  const t = scenario({
    me: { V: OVERLORD, FL: 'D-BT02/028', damage: 1 },
    opp: { FL: 'D-SD01/006', FR: OVERLORD, hand: 1 },
  });
  t.battle().attack('FL', 'V').yes();
  expect(t.opp.at('FL')).toBeNull();
  expect(t.opp.at('FR')).toBe(OVERLORD);
  expect(t.me.power('FL')).toBe(15_000);
  // This one cannot be chosen.
  const shielded = scenario({
    me: { V: OVERLORD, FL: 'D-BT02/028', damage: 1 },
    opp: { FL: 'D-SD01/009', hand: 1 },
  });
  expect(shielded.battle().attack('FL', 'V').expect('option').idle).toBe(true);
});

test('Burning Horn Dragon finds an Overlord, or recovers damage when it does not', () => {
  const found = scenario({
    me: { V: OVERLORD, hand: ['D-BT05/002'], deck: ['D-SD01/006', THE_END], damage: 1 },
  });
  found.call('D-BT05/002', 'FL').yes().pick(THE_END);
  expect(found.me.zone('hand')).toEqual([THE_END]);
  expect(found.me.faceUpDamage).toBe(0);
  const missed = scenario({ me: { V: OVERLORD, hand: ['D-BT05/002'], damage: 1 } });
  missed.call('D-BT05/002', 'FL').yes().pick();
  expect(missed.me.faceUpDamage).toBe(1);
});

describe('Scarlet Flamme', () => {
  const FLAMME = 'D-PR/904';

  test('calls or discards, retires, and later rides from the drop zone, once per turn', () => {
    const t = scenario({
      me: {
        V: OVERLORD,
        hand: [FLAMME, 'D-BT02/028'],
        drop: [FLAMME],
        deck: ['D-SD01/006', THE_END],
        energy: 6,
      },
      opp: { FL: 'D-SD01/006' },
    });
    t.play(FLAMME).pick('D-BT02/028').to('FL');
    expect(t.me.at('FL')).toBe('D-BT02/028');
    expect(t.opp.at('FL')).toBeNull();
    t.act(FLAMME).choose(0).pick(THE_END);
    expect(t.me.at('V')).toBe(THE_END);
    expect(t.me.zone('bind')).toEqual([FLAMME]);
    expect(t.me.energy).toBe(3);
    // The other copy has to wait, because one of that name was bound this turn.
    expect(t.expect('main').act).toEqual([]);
  });

  test('strengthens the called unit when there is nothing to retire', () => {
    const t = scenario({ me: { V: OVERLORD, hand: [FLAMME, G2] } });
    t.play(FLAMME).pick(G2).to('FR');
    expect(t.me.power('FR')).toBe(15_000);
  });

  test('discards what is too big, and an order whatever its grade (4.4.3)', () => {
    const big = scenario({ me: { V: G2, hand: [FLAMME, OVERLORD], deck: [G1] }, turn: 4 });
    big.play(FLAMME).pick(OVERLORD);
    expect([big.me.zone('hand'), big.me.zone('drop')]).toEqual([[G1], [OVERLORD, FLAMME]]);
    const order = scenario({ me: { V: OVERLORD, hand: [FLAMME, 'D-SD01/015'], deck: [G1] } });
    order.play(FLAMME).pick('D-SD01/015');
    expect([order.me.zone('hand'), order.me.zone('drop')]).toEqual([[G1], ['D-SD01/015', FLAMME]]);
  });

  test('activates persona ride for a discard, but not after a ride from grade 2', () => {
    const t = scenario({ me: { V: OVERLORD, hand: 1, drop: [FLAMME], energy: 3 } });
    t.act(FLAMME).choose(1).yes();
    expect([t.me.power('V'), t.me.count('hand')]).toEqual([23_000, 1]);
    const early = scenario({
      me: { V: G2, ride: [OVERLORD], hand: 2, drop: [FLAMME], energy: 3, deck: [THE_END] },
      phase: 'ride',
    });
    // Only the search is left, which is therefore not a question.
    early.ride(OVERLORD).act(FLAMME).pick(THE_END);
    expect(early.me.at('V')).toBe(THE_END);
  });
});

test('Ardor Hatchet Dragon moves an Overlord from drop to soul and shields better for it', () => {
  const t = scenario({ me: { V: OVERLORD, FL: 'D-SS12/085', drop: [THE_END] } });
  t.act('FL');
  expect(t.me.zone('soul')).toEqual([THE_END]);
  expect(t.me.at('FL')).toBeNull();
});

test('Bahr finds a grade 1 when Nehalem is ridden, and grows when the vanguard hits', () => {
  const t = scenario({
    me: { V: 'D-BT02/064', ride: ['D-BT02/027'], hand: 1, damage: 1, deck: [G2, G1] },
    phase: 'ride',
    turn: 4,
  });
  t.ride('D-BT02/027').yes().pick(G1);
  expect(t.me.zone('hand')).toEqual([G1]);
  const hit = scenario({ me: { V: OVERLORD, FR: 'D-BT02/064' }, opp: { hand: 0 } });
  hit.battle().attack('V', 'V').until('option').yes();
  expect(hit.me.power('FR')).toBe(13_000);
});

test('Wind of the Apocalypse protects Dragonic Overlord, and is not offered where it does nothing', () => {
  const WIND = 'D-BT04/072';
  const attacked = (vanguard: string) =>
    scenario({
      active: 'opp',
      turn: 5,
      phase: 'battle',
      me: { V: vanguard, hand: [WIND, G1] },
    }).attack('V', 'V');
  expect(attacked(OVERLORD).blitz(WIND).me.power('V')).toBe(33_000);
  expect(attacked(THE_END).expect('guard').blitz).toEqual([]);
});

test('Nehalem returns to the field under Overlord, and strengthens both for a Soul-Blast', () => {
  const t = scenario({ me: { V: 'D-BT02/027', ride: [OVERLORD], hand: 1, soul: 1 }, phase: 'ride' });
  t.ride(OVERLORD).to('BL').act('BL');
  expect([t.me.power('V'), t.me.power('BL'), t.me.count('soul')]).toEqual([18_000, 15_000, 0]);
});

test('Ardor Hatchet guards better with an Overlord in the soul', () => {
  const defence = (soul: string[]): number => {
    const t = scenario({
      active: 'opp',
      turn: 5,
      phase: 'battle',
      me: { V: THE_END, soul, hand: ['D-SS12/085', G1] },
    });
    return t.attack('V', 'V').guard('D-SS12/085').defending;
  };
  expect([defence([OVERLORD]), defence([])]).toEqual([23_000, 18_000]);
});
