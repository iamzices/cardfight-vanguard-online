/** Joco, his jokes, and the jaguar Mic. */
import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const JOCO = 'D-TB03/101'; // Jaguar, Joco
const JAGUAR_SOUL = 'D-TB03/100';
const SHAFT = 'D-TB03/099';
const LAUGHTER = 'D-TB03/014'; // Wind of Laughter that Blows Away Evil, Joco
const COMEDIAN = 'D-TB03/038';
const SAVIOR = 'D-TB03/039'; // Wind of Laughter that will Save the World, Joco
const KEEN_MIC = 'D-TB03/040'; // Moving at High Speeds with a Keen Sense of Smell, Mic
const MIC = 'D-TB03/055'; // Jaguar, Mic
const FAST_MIC = 'D-TB03/146';
const GAG_WIND = 'D-TB03/167';
const REN = 'D-TB03/006';
const HOROHORO = 'D-TB03/009';

test('Joco finds the quick Mic, who stands behind the vanguard', () => {
  const me = { V: JOCO, ride: [JAGUAR_SOUL], hand: [G1], deck: [MIC, KEEN_MIC] };
  const t = scenario({ phase: 'ride', me }).ride(JAGUAR_SOUL).first(JAGUAR_SOUL);
  expect(t.pick(KEEN_MIC).me.at('BC')).toBe(KEEN_MIC);
});

describe('SHAFT', () => {
  const attack = (me: SideSetup = {}) =>
    scenario({ me: { V: SHAFT, BC: FAST_MIC, hand: [G1, G2], ...me }, opp: { hand: [G2, G3] } })
      .battle()
      .attack('V', 'V', true);
  test('draws for a card of the same grade as the one the opponent has chosen', () => {
    const t = attack();
    t.expect('cards', 'opp');
    t.pick(G2);
    expect(t.ids(t.expect('cards', 'me').from)).toEqual([G2]);
    t.pick(G2);
    expect([t.me.count('hand'), t.me.power('V')]).toEqual([3, 5000]);
  });
  test('keeps its power if nothing is shown', () => {
    const t = attack().pick(G2).pick();
    expect([t.asking.kind, t.me.count('hand'), t.me.power('V')]).toEqual(['guard', 2, 10_000]);
    const u = attack().pick(G3);
    expect([u.asking.kind, u.me.count('hand'), u.me.power('V')]).toEqual(['guard', 2, 10_000]);
  });
  test('needs a boost by Mic', () => {
    expect(attack({ BC: G1 }).asking.kind).toBe('guard');
  });
});

describe('Wind of Laughter that Blows Away Evil', () => {
  const overSouled = (me: SideSetup = {}) =>
    scenario({
      me: { V: LAUGHTER, FL: KEEN_MIC, FR: G2, damage: 2, ...me },
      opp: { V: G3, FL: G2, FR: G3, hand: 1 },
    }).act('V');
  test('takes intercepts and power from the opponent', () => {
    const t = overSouled().no();
    expect([t.opp.power('V'), t.opp.power('FR'), t.opp.power('FL')]).toEqual([8000, 8000, 10_000]);
    expect(t.battle().attack('FR', 'V').expect('guard').intercept).toEqual([]);
  });
  test('stands again after a battle, as often as it is paid, but without drive checks', () => {
    const t = overSouled({ damage: 4 }).no().battle();
    for (const damage of [2, 0]) {
      t.attack('V', 'V').noGuard().until('option').yes().until('battle');
      expect([t.me.rested('V'), t.me.faceUpDamage]).toEqual([false, damage]);
    }
    expect(t.attack('V', 'V').noGuard().until('battle', 'option').asking.kind).toBe('battle');
    // Both cards are from the first battle.
    expect(t.me.count('hand')).toBe(2);
  });
  test('does not without OverSoul', () => {
    const t = scenario({ me: { V: LAUGHTER, FR: G2, damage: 2 } })
      .battle()
      .attack('V', 'V');
    expect(t.until('battle', 'option').asking.kind).toBe('battle');
  });
  test('the quick Mic charges a soul, and is glad of a trigger', () => {
    const power = (top: string) =>
      overSouled({ deck: [top] })
        .yes()
        .me.power('V');
    expect([power(FAST_MIC), power(G1)]).toEqual([18_000, 13_000]);
  });
});

test('Jaguar boosts Joco better, and looks at three cards', () => {
  const attack = (V: string) =>
    scenario({ me: { V, BC: MIC }, opp: { hand: [G1, G1, G2, G3] } })
      .battle()
      .attack('V', 'V', true);
  const t = attack(LAUGHTER);
  expect(t.expect('cards', 'opp').min).toBe(3);
  t.pick(G1, G2, G3);
  expect(t.attacking).toBe(13_000 + 13_000);
  expect(attack(REN).attacking).toBe(13_000 + 10_000);
});

test('Gag Wind blows at the whole front row', () => {
  const me = { V: LAUGHTER, hand: [GAG_WIND], damage: 1 };
  const t = scenario({ active: 'opp', turn: 5, me, opp: { FL: G2, BL: G1 } });
  t.battle().attack('V', 'V').blitz(GAG_WIND);
  expect([t.opp.power('V'), t.opp.power('FL'), t.opp.power('BL')]).toEqual([8000, 5000, 8000]);
});

describe('the other Jocos', () => {
  test('one stops intercepts, and may call a jaguar next to him', () => {
    const call = () =>
      scenario({
        me: { hand: [COMEDIAN], FR: G2, soul: 2, deck: [MIC] },
        opp: { FL: G2, hand: 1 },
      }).call(COMEDIAN, 'FL');
    const t = call().yes().pick(MIC).to('BL');
    expect([t.me.at('BL'), t.me.count('soul')]).toEqual([MIC, 0]);
    const u = call().no().battle().attack('FR', 'V');
    expect(u.expect('guard').intercept).toEqual([]);
  });
  test('one looks for friends', () => {
    const call = (V: string, deck: string[]) =>
      scenario({ me: { V, hand: [SAVIOR], deck, damage: 1, soul: 1 } }).call(SAVIOR, 'FL');
    const t = call(HOROHORO, [REN, G1, HOROHORO, G1, G1, REN]).yes();
    expect(t.ids(t.expect('cards').from)).toEqual([REN, HOROHORO]);
    t.pick(REN);
    expect([t.me.zone('hand'), t.me.faceUpDamage]).toEqual([[REN], 0]);
    expect(call(HOROHORO, [REN]).yes().pick().me.faceUpDamage).toBe(1);
    expect(call(HOROHORO, [REN]).no().asking.kind).toBe('main');
    expect(call(LAUGHTER, [REN]).asking.kind).toBe('main');
  });
});
