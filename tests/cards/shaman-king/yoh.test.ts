/** Yoh Asakura, and those who stand by him. */
import { describe, expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const YOH = 'D-TTD03/004';
const SHAMAN = 'D-TTD03/003';
const FATED_BATTLE = 'D-TTD03/002';
const FIGHTING = 'D-TTD03/001';
const SWORD = 'D-TB03/001'; // Spirit of Sword, Yoh Asakura
const EASY = 'D-TB03/002'; // Let's Just Take It Easy, Yoh Asakura
const MANA = 'D-TB03/003'; // Supple and Flexible Mana, Yoh Asakura
const GODDESS = 'D-TB03/004'; // Goddess of Victory, Anna Kyoyama
const AMIDAMARU = 'D-TTD03/008';
const DELINQUENT = 'D-TTD03/006'; // Famous Delinquent, "Wooden Sword" Ryu
const RYU = 'D-TB03/008'; // Neverending Traveler, "Wooden Sword" Ryu
const TATHAGATA = 'D-TTD03/015';

test('Yoh finds his samurai, who stands behind the vanguard', () => {
  const t = scenario({ phase: 'ride', me: { V: YOH, ride: [SHAMAN], hand: [G1, G1], deck: [AMIDAMARU] } });
  t.ride(SHAMAN).first(SHAMAN).pick(AMIDAMARU).until('main');
  // Two cards for the ride, and the one drawn for having gone second
  expect([t.me.at('BC'), t.me.count('hand')]).toEqual([AMIDAMARU, 2]);
});

test('Fated Battle draws a card when a unit with Amidamaru boosts it', () => {
  const attack = (behind: string) =>
    scenario({ me: { V: FATED_BATTLE, BC: behind, damage: 1 }, opp: { hand: 1 } })
      .battle()
      .attack('V', 'V', true);
  const t = attack(AMIDAMARU).yes();
  expect([t.me.count('hand'), t.me.power('V'), t.me.faceUpDamage]).toEqual([1, 15_000, 0]);
  expect(attack(G1).asking.kind).toBe('guard');
});

describe('Fighting Together', () => {
  const overSouled = () =>
    scenario({ me: { V: FIGHTING, FL: AMIDAMARU, FR: G2, BL: G1, BC: AMIDAMARU, hand: [G3], damage: 4 } })
      .act('V')
      .pick('FL');
  test('strengthens the front row, with units that come later', () => {
    const t = overSouled().call(G3, 'FL');
    expect([t.me.count('soul'), t.me.count('hand')]).toEqual([1, 1]);
    expect((['V', 'FL', 'FR', 'BL'] as const).map((c) => t.me.power(c))).toEqual([
      18_000, 18_000, 15_000, 8000,
    ]);
    expect(t.me.states('V')).toContain('OverSoul');
  });
  test('makes the other Amidamaru critical for the turn', () => {
    const t = overSouled();
    expect([t.me.power('BC'), t.me.critical('BC')]).toEqual([13_000, 1]);
    t.endTurn().until('main');
    expect([t.me.power('BC'), t.me.critical('BC'), t.me.power('V')]).toEqual([8000, 0, 13_000]);
  });
  test('gets critical in a battle at four damage', () => {
    const attack = (damage: number) =>
      scenario({ me: { V: FIGHTING, damage }, opp: { hand: 1 } })
        .battle()
        .attack('V', 'V');
    expect(attack(4).yes().me.critical('V')).toBe(2);
    expect(attack(3).asking.kind).toBe('guard');
  });
});

describe('Spirit of Sword', () => {
  test('is ridden from a grade 3 of its name only', () => {
    const ride = (V: string) =>
      scenario({ phase: 'ride', me: { V, hand: [SWORD, G3] } }).expect('ride').hand.length;
    expect([ride(FIGHTING), ride(G3), ride(FATED_BATTLE)]).toEqual([2, 1, 1]);
  });
  test('is stronger on its first turn', () => {
    const t = scenario({ phase: 'ride', me: { V: FIGHTING, hand: [SWORD] } })
      .ride(SWORD)
      .until('main');
    expect([t.me.power('V'), t.me.critical('V')]).toEqual([23_000, 2]);
  });
  test('strengthens the front row of that moment, and battles a whole column', () => {
    const me = { V: SWORD, FL: G2, BL: AMIDAMARU, hand: [G3] };
    const t = scenario({ me, opp: { FL: G2, BL: G1, BC: G1, hand: 1 } })
      .act('V')
      .call(G3, 'FR');
    expect((['V', 'FL', 'FR'] as const).map((c) => t.me.power(c))).toEqual([23_000, 20_000, 13_000]);
    t.battle().attack('V', 'V');
    expect(t.expect('guard').targets.map(({ uid }) => uid)).toEqual([t.opp.uid('V'), t.opp.uid('BC')]);
  });
});

describe("Let's Just Take It Easy", () => {
  test('gets power for the damage', () => {
    const t = scenario({ me: { FL: EASY, damage: 2, spent: 1 }, opp: { hand: 1 } })
      .battle()
      .attack('FL', 'V');
    expect(t.me.power('FL')).toBe(16_000);
  });
  test('is not retired in the battle it was hit in', () => {
    const attacked = () =>
      scenario({ active: 'opp', turn: 5, me: { FL: EASY, soul: 2, hand: 1 }, opp: { FL: G3, FR: G3 } })
        .battle()
        .attack('FL', 'FL');
    const t = attacked().yes().pick(G1).noGuard();
    expect([t.me.at('FL'), t.me.count('soul')]).toEqual([EASY, 1]);
    // The next battle is another one.
    expect(t.attack('FR', 'FL').no().noGuard().me.at('FL')).toBeNull();
  });
});

describe('Supple and Flexible Mana', () => {
  const placed = (V: string, damage: number) =>
    scenario({ me: { V, hand: [MANA], damage } }).call(MANA, 'FL');
  test('gets power next to friends of Yoh', () => {
    expect(placed(RYU, 2).me.power('FL')).toBe(15_000);
    expect(placed(FIGHTING, 2).me.power('FL')).toBe(10_000);
  });
  test('draws a card at three damage, whoever the vanguard is', () => {
    const t = placed(FIGHTING, 3).yes();
    expect([t.me.count('hand'), t.me.faceUpDamage]).toEqual([1, 2]);
  });
});

describe('Goddess of Victory', () => {
  const me = { V: FIGHTING, FL: G2, BC: GODDESS, damage: 1 };
  test('stands the vanguard whose attack was guarded', () => {
    const t = scenario({ me, opp: { hand: [G1, G1, G1, G1, G1, G1, G1, G1] } })
      .battle()
      .attack('V', 'V');
    t.guard(G1, G1, G1, G1, G1, G1, G1).noGuard().until('option');
    expect(t.me.rested('V')).toBe(true);
    t.yes();
    expect([t.me.rested('V'), t.me.drive(), t.me.rested('BC'), t.me.faceUpDamage]).toEqual([
      false,
      1,
      true,
      0,
    ]);
  });
  test('does nothing for an attack that hits, or for that of a rear-guard', () => {
    expect(scenario({ me }).battle().attack('V', 'V').until('battle', 'option').asking.kind).toBe('battle');
    const t = scenario({ me, opp: { hand: [G1] } })
      .battle()
      .attack('FL', 'V')
      .guard(G1)
      .noGuard();
    expect(t.until('battle', 'option').asking.kind).toBe('battle');
  });
  test('needs to stand in the back row center', () => {
    const t = scenario({ me: { ...me, BC: G1, BL: GODDESS }, opp: { hand: [G1, G1, G1, G1, G1, G1, G1] } });
    t.battle().attack('V', 'V').guard(G1, G1, G1, G1, G1, G1, G1).noGuard();
    expect(t.until('battle', 'option').asking.kind).toBe('battle');
  });
});

describe('Famous Delinquent', () => {
  test('stands when the attack of Yoh hits', () => {
    const me = { V: FIGHTING, FL: DELINQUENT, damage: 2, rested: ['FL' as const] };
    const t = scenario({ me }).battle().attack('V', 'V').until('option').yes();
    expect([t.me.rested('FL'), t.me.faceUpDamage]).toEqual([false, 0]);
  });
});

describe('Tathagata', () => {
  test('strengthens Yoh next to his samurai', () => {
    const t = scenario({ me: { V: FIGHTING, FL: AMIDAMARU, hand: [TATHAGATA], drop: [AMIDAMARU] } });
    t.play(TATHAGATA);
    expect([t.me.power('V'), t.me.zone('drop')]).toEqual([23_000, [AMIDAMARU, TATHAGATA]]);
  });
  test('calls the samurai back otherwise', () => {
    const t = scenario({ me: { V: FIGHTING, FL: G2, hand: [TATHAGATA], drop: [AMIDAMARU] } });
    t.play(TATHAGATA).to('BC');
    expect([t.me.power('V'), t.me.at('BC')]).toEqual([13_000, AMIDAMARU]);
  });
  test('needs a unit with Yoh Asakura, and a rear-guard is enough', () => {
    const order = (V: string, FL: string) =>
      scenario({ me: { V, FL, hand: [TATHAGATA] } }).expect('main').order.length;
    expect([order(G3, EASY), order(G3, G2)]).toEqual([1, 0]);
  });
});
