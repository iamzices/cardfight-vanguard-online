import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, scenario } from '../../support/scenario.ts';

const KOJIRO = 'D-TB02/006';
const UNRIVALLED = 'D-TB02/016';
const HRIST = 'D-TB02/019';
const COUNTERSTRIKE = 'D-TB02/027';
const DEVOTED = 'D-TB02/028';
const PREDICTION = 'D-TB02/046';
const MUSASHI = 'D-TB02/063';
const IORI = 'D-TB02/064';
const BRUNHILDE = 'D-TB02/001';
const LU_BU = 'D-TB02/004';
/** Wishing for Man's Victory, Göll, a sentinel. */
const SENTINEL = 'D-TTD02/010';

describe("History's Strongest Loser, Kojiro Sasaki", () => {
  test('binds the sentinels of the opponent instead of letting them be retired', () => {
    const t = scenario({ me: { V: KOJIRO }, opp: { hand: [SENTINEL, G1, G1, G3] } });
    t.battle().attack('V', 'V').guard(SENTINEL, G1).yes().pick(G1).until('guard').noGuard();
    t.until('ride');
    expect(t.opp.zone('bind')).toEqual([SENTINEL]);
    expect(t.opp.zone('drop')).toEqual([G1, G1]);
  });

  test('gets stronger with the cards in the bind zone of the opponent', () => {
    const sharpened = (bind: number) => {
      const t = scenario({
        me: { V: KOJIRO, FL: G2, FR: G1, damage: 1 },
        opp: { drop: [G0, G1], bind },
      });
      t.act('V').pick('FL');
      // The opponent chooses what is bound, and it counts.
      expect(t.ids(t.expect('cards', 'opp').from)).toEqual([G0, G1]);
      t.pick(G0);
      expect([t.opp.count('bind'), t.opp.zone('drop'), t.me.zone('soul')]).toEqual([bind + 1, [G1], [G2]]);
      expect(t.canAct('V')).toBe(false);
      return [t.me.power('V'), t.me.critical('V')];
    };
    expect(sharpened(1)).toEqual([18_000, 1]);
    expect(sharpened(2)).toEqual([23_000, 1]);
    expect(sharpened(6)).toEqual([23_000, 2]);
  });
});

describe('Second Valkyrie Sister, Hrist', () => {
  test('gives the front row rear-guards power as the Arms of Kojiro', () => {
    const t = scenario({ me: { V: KOJIRO, FL: G2, BL: G1, hand: [HRIST], soul: 2 } });
    t.play(HRIST).act(HRIST);
    expect([t.me.power('FL'), t.me.power('BL'), t.me.power('V')]).toEqual([15_000, 8000, 13_000]);
    expect(t.canAct(HRIST)).toBe(false);
  });

  test('stands the vanguard again when its attack does not hit', () => {
    const t = scenario({
      me: { V: KOJIRO, arms: [HRIST], hand: [HRIST], damage: 1, soul: 1, deck: [G2, G2] },
      opp: { V: G3, hand: [G0, G0, G0, G0, G0] },
    });
    t.battle().attack('V', 'V').guard(G0, G0, G0, G0).noGuard();
    t.yes();
    expect([t.me.rested('V'), t.me.drive('V'), t.me.zone('bind')]).toEqual([false, 1, [HRIST]]);
    expect([t.me.faceUpDamage, t.me.count('soul')]).toEqual([0, 0]);
  });

  test('has nothing to do when the attack hits', () => {
    const t = scenario({
      me: { V: KOJIRO, arms: [HRIST], hand: [HRIST], damage: 1, soul: 1, deck: [G2, G2] },
      opp: { V: G3 },
    });
    t.battle().attack('V', 'V').until('battle', 'ride', 'option');
    expect(t.asking.kind).not.toBe('option');
    expect(t.opp.count('damage')).toBe(1);
  });
});

test('Unrivalled, Kojiro Sasaki draws a card and has the opponent bind one from drop', () => {
  const t = scenario({
    me: { V: KOJIRO, FL: UNRIVALLED, soul: 3 },
    opp: { hand: 1, drop: [G0, G1] },
  });
  t.battle().attack('FL', 'V').yes();
  expect(t.ids(t.expect('cards', 'opp').from)).toEqual([G0, G1]);
  t.pick(G1);
  expect([t.me.count('hand'), t.me.count('soul'), t.opp.zone('bind')]).toEqual([1, 0, [G1]]);
});

describe('Singular Counterstrike, Kojiro Sasaki', () => {
  const attack = (V: string, target = G3) =>
    scenario({ me: { V, FL: COUNTERSTRIKE, soul: 1 }, opp: { V: target, FL: G2, hand: 1 } })
      .battle()
      .attack('FL', 'V');

  test('keeps the opponent from intercepting', () => {
    const t = attack(KOJIRO).yes();
    expect([t.attacking, t.expect('guard').intercept]).toEqual([15_000, []]);
    expect(attack(KOJIRO).no().expect('guard').intercept).toHaveLength(1);
  });

  test('needs a vanguard of grade 3 on both sides, his own being a Kojiro or a Valkyrie', () => {
    expect(attack(BRUNHILDE).asking.kind).toBe('option');
    expect(attack(LU_BU).asking.kind).toBe('guard');
    expect(attack(KOJIRO, G2).asking.kind).toBe('guard');
  });
});

test('Devoting Herself, Hrist has the opponent bind a card, and soul-charges from the third on', () => {
  const boosted = (bind: number) => {
    const t = scenario({
      me: { V: KOJIRO, FL: UNRIVALLED, BL: DEVOTED },
      opp: { drop: [G0, G1], hand: 1, bind },
    });
    t.battle().attack('FL', 'V', true).pick(G1);
    expect(t.opp.zone('drop')).toEqual([G0]);
    return t;
  };
  expect(boosted(1).asking.kind).toBe('guard');
  expect(boosted(2).yes().me.count('soul')).toBe(1);
});

test('Fastest Prediction, Kojiro Sasaki puts the top card into hand, and soul-charges for a Man', () => {
  const ridden = (top: string) =>
    scenario({
      phase: 'ride',
      me: { V: PREDICTION, ride: [KOJIRO], hand: 1, deck: [top] },
    }).ride(KOJIRO);
  const man = ridden(MUSASHI).yes();
  expect([man.me.zone('hand'), man.me.count('soul')]).toEqual([[MUSASHI], 2]);
  const valkyrie = ridden(HRIST);
  expect([valkyrie.me.zone('hand'), valkyrie.me.count('soul')]).toEqual([[HRIST], 1]);
});

test('Musashi Miyamoto goes into soul after he boosted a Kojiro', () => {
  const boost = (FL: string) => {
    const t = scenario({ me: { V: G3, FL, BL: MUSASHI } });
    return t.battle().attack('FL', 'V', true).until('battle', 'option');
  };
  const t = boost(UNRIVALLED).yes().pick('V');
  expect([t.me.power('V'), t.me.zone('soul')]).toEqual([18_000, [MUSASHI]]);
  expect(boost(G2).asking.kind).toBe('battle');
});

test('Iori Miyamoto counts the bind zone of the opponent in both turns', () => {
  const t = scenario({ me: { V: KOJIRO, BL: IORI }, opp: { bind: 3 } });
  expect(t.me.power('BL')).toBe(12_000);
  expect(t.endTurn().until('ride').me.power('BL')).toBe(12_000);
});
