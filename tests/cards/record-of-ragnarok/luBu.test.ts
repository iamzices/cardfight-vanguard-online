import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, scenario } from '../../support/scenario.ts';

const LU_BU = 'D-TB02/004';
const MANIACAL = 'D-TB02/014';
const RANDGRIZ = 'D-TB02/017';
const RED_HARE = 'D-TB02/030';
const POTENTIAL = 'D-TB02/044';
const CHEN_GONG = 'D-TB02/056';
const LIU_BEI = 'D-TB02/057';
const GUAN_YU = 'D-TB02/058';
const ZHANG_FEI = 'D-TB02/059';
const DEVOTED = 'D-TTD02/008';
const BRUNHILDE = 'D-TB02/001';
/** Geirröd Thor's Hammer, an order. */
const HAMMER = 'D-TB02/035';

describe('Most Powerful Chinese Hero, Lü Bu', () => {
  test('battles all of the opposing units this turn, once he is armed', () => {
    const t = scenario({
      me: { V: LU_BU, hand: [RANDGRIZ, G1, G1], soul: 2 },
      opp: { V: G3, FL: G1, BC: G1, hand: 1 },
    });
    expect(t.acts('V')).toHaveLength(0);
    t.play(RANDGRIZ).act('V').pick(G1);
    expect([t.me.count('hand'), t.me.count('soul')]).toEqual([1, 0]);
    t.battle().attack('V', 'FL');
    expect(t.expect('guard').targets).toHaveLength(3);
    t.until('battle', 'ride');
    expect([t.opp.at('FL'), t.opp.at('BC'), t.opp.count('damage')]).toEqual([null, null, 1]);
  });

  test('needs an opposing vanguard of grade 3 for it', () => {
    const t = scenario({
      me: { V: LU_BU, arms: [RANDGRIZ], hand: 1, soul: 2 },
      opp: { V: G2 },
    });
    expect(t.acts('V')).toHaveLength(0);
  });

  test('gets power and critical for two damage, once per turn', () => {
    const t = scenario({ me: { V: LU_BU, damage: 4 } });
    t.act('V');
    expect([t.me.power('V'), t.me.critical('V')]).toEqual([18_000, 2]);
    expect(t.canAct('V')).toBe(false);
  });
});

describe('Fourth Valkyrie Sister, Randgriz', () => {
  test('is a unit on (RC), and an Arms of Lü Bu who gets power in his own turn', () => {
    const t = scenario({ me: { V: LU_BU, hand: [RANDGRIZ, RANDGRIZ] } });
    t.call(RANDGRIZ, 'BL').play(RANDGRIZ);
    expect([t.me.power('BL'), t.me.power('V')]).toEqual([8000, 18_000]);
    expect(t.canAct('BL')).toBe(false);
    t.endTurn().until('ride');
    expect(t.me.power('V')).toBe(13_000);
  });

  test('lets his attacks weaken grade 0 guardians for a second copy from hand', () => {
    const t = scenario({
      me: { V: LU_BU, arms: [RANDGRIZ], hand: [RANDGRIZ], soul: 1 },
      opp: { hand: [G0, G1, G3] },
    });
    t.act(RANDGRIZ);
    expect([t.me.zone('bind'), t.me.count('hand')]).toEqual([[RANDGRIZ], 0]);
    expect(t.canAct(RANDGRIZ)).toBe(false);
    t.battle().attack('V', 'V').guard(G0, G1);
    // Only the grade 1 guardian still counts.
    expect(t.defending).toBe(13_000 + 5000);
  });

  test('cannot arm another vanguard, and does nothing for the grade 0 guardians there', () => {
    const t = scenario({ me: { V: MANIACAL, hand: [RANDGRIZ] } });
    expect(t.expect('main').order).toHaveLength(0);
    expect(t.expect('main').call).toHaveLength(1);
  });
});

describe('Most Badass & Maniacal Warrior, Lü Bu', () => {
  test('has both players call the top card of their decks', () => {
    const t = scenario({
      me: { V: LU_BU, hand: [MANIACAL], damage: 1, deck: [G2] },
      opp: { V: G3, FL: G1, FR: G1, BL: G1, BC: G1, deck: [G1] },
    });
    t.call(MANIACAL, 'FL').yes().to('BL');
    // Only one circle of the opponent is open.
    expect([t.me.at('BL'), t.opp.at('BR')]).toEqual([G2, G1]);
  });

  test('leaves out a player without an open circle, and drops an order (4.4.3)', () => {
    const called = (opp: object) => {
      const t = scenario({
        me: { V: LU_BU, hand: [MANIACAL], damage: 1, deck: [G2] },
        opp: { V: G3, FL: G1, FR: G1, BL: G1, BC: G1, deck: [HAMMER], ...opp },
      });
      return t.call(MANIACAL, 'FL').yes().to('FR').opp;
    };
    const full = called({ BR: G1 });
    expect([full.zone('deck')[0], full.zone('drop')]).toEqual([HAMMER, []]);
    const open = called({});
    expect([open.at('BR'), open.zone('drop')]).toEqual([null, [HAMMER]]);
  });

  test('leaves the deck of an opponent in order who pays a [Call Cost] for the card', () => {
    const [GAO, ASMODAI, GAUGE_ZONE] = ['DZ-TB01/001', 'DZ-TB01/031', 'D-PR/1241'];
    const below = [G0, G1, G2, G3, G0, G1, G2, G3, G0, G1, G2, G3];
    const t = scenario({
      me: { V: LU_BU, hand: [MANIACAL], damage: 1, deck: [G2] },
      opp: {
        V: GAO,
        FL: G1,
        FR: G1,
        BL: G1,
        BC: G1,
        gauges: { gauge: 1 },
        crest: [GAUGE_ZONE],
        deck: [ASMODAI, ...below],
      },
    });
    t.call(MANIACAL, 'FL').yes().to('BL').yes();
    expect([t.opp.at('BR'), t.opp.count('gauge')]).toEqual([ASMODAI, 0]);
    expect(t.opp.zone('deck').slice(0, below.length)).toEqual(below);
  });

  test('silences what the opponent calls, and the cards of the opponent that see it', () => {
    const t = scenario({
      me: { V: LU_BU, hand: [MANIACAL], damage: 1, deck: [CHEN_GONG] },
      opp: { V: LU_BU, damage: 1, soul: 1, deck: [CHEN_GONG] },
    });
    t.call(MANIACAL, 'FL').yes().to('BL').until('circle').to('BL');
    expect([t.me.power('BL'), t.opp.power('BL')]).toEqual([10_000, 8000]);
  });

  test('is stronger while he attacks against grade 3', () => {
    const t = scenario({ me: { V: G3, FL: MANIACAL, FR: MANIACAL }, opp: { V: G3, hand: 1 } });
    t.battle().attack('FL', 'V');
    expect([t.attacking, t.me.power('FR')]).toEqual([15_000, 10_000]);
    t.noGuard().until('battle');
    expect(t.me.power('FL')).toBe(10_000);
  });
});

test('With its Master, Red Hare stands an armed Lü Bu again for the whole hand', () => {
  const fight = (me: object) => {
    const t = scenario({
      me: { V: LU_BU, BC: RED_HARE, arms: [RANDGRIZ], spent: 1, hand: 2, ...me },
    });
    t.battle().attack('V', 'V', true).until('battle', 'ride', 'option');
    return t;
  };
  const t = fight({});
  t.yes();
  expect([t.me.count('hand'), t.me.at('BC'), t.me.rested('V')]).toEqual([0, null, false]);
  expect(t.me.drive('V')).toBe(1);
  expect(t.me.zone('soul')).toContain(RED_HARE);
  // Face-up damage, or a vanguard without an Arms, and nothing happens.
  expect(fight({ damage: 1 }).asking.kind).not.toBe('option');
  expect(fight({ arms: [] }).asking.kind).not.toBe('option');
});

test('Potential to Exceed a God, Lü Bu draws and gives power when he is rode upon', () => {
  const t = scenario({ phase: 'ride', me: { V: POTENTIAL, ride: [LU_BU], hand: 1 } });
  t.ride(LU_BU);
  expect([t.me.count('hand'), t.me.power('V')]).toEqual([1, 18_000]);
});

describe('the companions of Lü Bu', () => {
  test('Chen Gong gets power for him, and counter-charges for his Arms', () => {
    const t = scenario({ me: { V: LU_BU, hand: [CHEN_GONG, CHEN_GONG, RANDGRIZ], spent: 2 } });
    t.call(CHEN_GONG, 'BL');
    expect([t.me.power('BL'), t.me.faceUpDamage]).toEqual([10_000, 0]);
    t.play(RANDGRIZ).call(CHEN_GONG, 'BR');
    expect([t.me.power('BR'), t.me.faceUpDamage]).toEqual([10_000, 1]);
  });

  test('Liu Bei calls Guan Yu or Zhang Fei, and gives two units power with an Arms', () => {
    const t = scenario({
      me: { V: LU_BU, BL: LIU_BEI, arms: [RANDGRIZ], drop: [GUAN_YU, ZHANG_FEI, G1], damage: 1 },
    });
    t.act('BL');
    expect(t.ids(t.expect('cards').from)).toEqual([GUAN_YU, ZHANG_FEI]);
    t.pick(GUAN_YU).to('FL').until('cards');
    t.pick('V', 'FL').until('main');
    // Guan Yu sees Liu Bei on (RC).
    expect(t.me.count('soul')).toBe(1);
    expect([t.me.power('V'), t.me.power('FL')]).toEqual([23_000, 13_000]);
  });

  test('Zhang Fei calls the top card of the deck to (GC), where no order can go', () => {
    const guarded = (top: string) => {
      const t = scenario({
        active: 'opp',
        phase: 'battle',
        me: { V: LU_BU, hand: [ZHANG_FEI, G3], soul: 2, deck: [top] },
      });
      return t.attack('V', 'V').guard(ZHANG_FEI).yes().pick();
    };
    expect(guarded(G0).defending).toBe(13_000 + 5000 + 5000);
    const order = guarded(HAMMER);
    expect(order.defending).toBe(13_000 + 5000);
    expect(order.me.zone('drop')).toContain(HAMMER);
  });

  test('Devoting Herself, Randgriz asks for two guardians at the same time', () => {
    for (const V of [LU_BU, BRUNHILDE]) {
      const t = scenario({
        me: { V, FL: MANIACAL, BL: DEVOTED, damage: 1 },
        opp: { V: G3, hand: [G1, G1, G3] },
      });
      t.battle().attack('FL', 'V', true).yes();
      expect(() => t.guard(G1)).toThrow();
      expect(t.guard(G1, G1).defending).toBe(13_000 + 10_000);
    }
  });
});
