/** Morfonica beside Mashiro Kurata [Fallin' → Wonder]. */
import { describe, expect, test } from 'vitest';
import { act } from '#engine/abilities.ts';
import { discard } from '#engine/costs.ts';
import { card } from '../../support/card.ts';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const MASHIRO = 'DZ-TBP01/026';
const TOKO = 'DZ-TBP01/027';
const NANAMI = 'DZ-TBP01/028';
const TSUKUSHI = 'DZ-TBP01/029';
const RUI = 'DZ-TBP01/030';
const BEAUTY_FOR = 'DZ-TBP01/058';
const BUTTERFLIES = 'DZ-TBP01/059';
const COLOR_OF_US = 'DZ-TBP01/060';
const MASHIRO_2 = 'DZ-TBP01/082';
const MASHIRO_1 = 'DZ-TBP01/083';

const DISCARDING = [act('RC', { cost: [discard(1)] }, () => {})];
/** Music whose ability costs a card from hand. */
const SONG = card(DISCARDING, { kind: 'order', order: 'normal', power: 0, shield: null, tags: ['music'] });

describe("Mashiro Kurata [Fallin' → Wonder]", () => {
  const me: SideSetup = { V: MASHIRO, FL: TOKO, FR: G2, BL: NANAMI, BR: G1, hand: [G1] };
  test('strengthens the band on the front row in both turns', () => {
    for (const active of ['me', 'opp'] as const) {
      const t = scenario({ active, me });
      expect((['FL', 'FR', 'BL', 'BR'] as const).map((c) => t.me.power(c))).toEqual([
        15_000, 10_000, 8_000, 8_000,
      ]);
    }
  });
  test('lets the band intercept from the back row as well, for more shield', () => {
    const t = scenario({ active: 'opp', me }).battle().attack('V', 'V');
    expect(t.ids(t.expect('guard').intercept)).toEqual([TOKO, G2, NANAMI]);
    expect(t.guard('BL').defending).toBe(13_000 + 5_000 + 5_000);
    expect(t.guard('FL').defending).toBe(23_000 + 5_000);
    const plain = scenario({ active: 'opp', me: { ...me, V: MASHIRO_2 } });
    expect(plain.battle().attack('V', 'V').expect('guard').intercept).toHaveLength(2);
  });
});

describe('Toko Kirigaya [Drawing the Future Closer]', () => {
  const me: SideSetup = { V: MASHIRO, FL: TOKO, FR: TOKO, soul: 1 };
  test('sets the original power of Mashiro to 18000 until the next turn ends, and strengthens a Toko', () => {
    const t = scenario({ me: { V: MASHIRO, FL: TOKO, hand: [TOKO], soul: 1 } })
      .call(TOKO, 'FR')
      .yes();
    expect(t.ids(t.expect('cards').from)).toEqual([TOKO, TOKO]);
    t.pick('FL');
    expect([t.me.power('V'), t.me.power('FL'), t.me.power('FR')]).toEqual([18_000, 20_000, 15_000]);
    expect(t.endTurn().until('main').me.power('V')).toBe(18_000);
    expect(t.endTurn().until('main').me.power('V')).toBe(13_000);
  });
  test('does it when she is discarded for the cost of Music, but not for that of a unit', () => {
    expect(
      scenario({ me: { ...me, BC: SONG, hand: [TOKO] } })
        .act(SONG)
        .me.power('V'),
    ).toBe(18_000);
    const unit = card(DISCARDING);
    expect(
      scenario({ me: { ...me, BC: unit, hand: [TOKO] } })
        .act(unit)
        .me.power('V'),
    ).toBe(13_000);
  });
  test('changes no other vanguard', () => {
    const t = scenario({ me: { V: MASHIRO_2, hand: [TOKO], soul: 1 } })
      .call(TOKO, 'FL')
      .yes();
    expect([t.me.power('V'), t.me.power('FL')]).toEqual([10_000, 15_000]);
  });
});

describe('Nanami Hiromachi [Call of the Secret!]', () => {
  const me: SideSetup = { V: MASHIRO, FL: TOKO, BL: NANAMI, FR: RUI, BR: RUI, BC: SONG, hand: [NANAMI] };
  const rested = ['FL', 'FR', 'BL', 'BR'] as const;
  const standing = (t: Scenario): string[] => rested.filter((circle) => !t.me.rested(circle));
  const attacked = (setup: SideSetup): Scenario =>
    scenario({ me: { ...me, rested: [...rested], ...setup } })
      .act(SONG)
      .pick('FL')
      .battle()
      .attack('V', 'V');
  test('stands one of the band after the attack of Mashiro, and for energy those of the band in its column', () => {
    const t = attacked({ energy: 3 });
    expect(standing(t)).toEqual(['FL']);
    expect([standing(t.yes()), t.me.energy]).toEqual([['FL', 'BL'], 0]);
    expect(standing(attacked({ energy: 3 }).no())).toEqual(['FL']);
  });
  test('asks for no energy if the unit is standing already', () => {
    expect(standing(attacked({ energy: 3, rested: ['BL'] }))).toEqual(['FL', 'FR', 'BR']);
  });
  test('does nothing after the attack of another vanguard', () => {
    expect(standing(attacked({ V: G3, FR: G2 }))).toEqual([]);
  });
  test('stands nobody once a rear-guard has stood in that battle phase', () => {
    const t = scenario({ me: { ...me, hand: [NANAMI, NANAMI], rested: [...rested] } });
    t.act(SONG).pick(NANAMI).pick('FL').act(SONG).pick('FR');
    expect(standing(t.battle().attack('V', 'V'))).toEqual(['FL']);
  });
});

describe('Tsukushi Futaba [In a Shining School]', () => {
  const me: SideSetup = { V: MASHIRO, hand: [TSUKUSHI, RUI, G1], drop: [BEAUTY_FOR, COLOR_OF_US, MASHIRO] };
  test('gives Mashiro Triple Drive for a card of the band, and then a card of the band for damage', () => {
    const t = scenario({ me: { ...me, damage: 1 } })
      .call(TSUKUSHI, 'BL')
      .yes();
    expect([t.me.drive(), t.me.zone('soul')]).toEqual([3, [RUI]]);
    // There is only one of grade 2 or less.
    expect(t.yes().me.zone('hand')).toEqual([G1, COLOR_OF_US]);
    expect(t.endTurn().until('main').me.drive()).toBe(2);
  });
  test('does nothing at all if the first price is not paid', () => {
    const t = scenario({ me: { ...me, damage: 1 } })
      .call(TSUKUSHI, 'BL')
      .no();
    expect([t.me.drive(), t.me.faceUpDamage, t.expect('main').kind]).toEqual([2, 1, 'main']);
  });
  test('can take back herself after she was discarded for Music', () => {
    const t = scenario({ me: { ...me, BC: SONG, damage: 1 } })
      .act(SONG)
      .pick(TSUKUSHI)
      .yes()
      .yes();
    expect(t.ids(t.expect('cards').from)).toEqual([COLOR_OF_US, TSUKUSHI]);
  });
});

test('Rui Yashio [This World is Full of Colors] finds Music, and another card of the band for damage', () => {
  const deck = [BEAUTY_FOR, TOKO, G1, COLOR_OF_US, NANAMI, G1, G1, TSUKUSHI];
  const t = scenario({ me: { V: G3, damage: 1, hand: [RUI], deck } }).call(RUI, 'FL');
  expect(t.ids(t.expect('cards').from)).toEqual([BEAUTY_FOR, COLOR_OF_US]);
  t.pick(BEAUTY_FOR).yes();
  expect(t.ids(t.expect('cards').from)).toEqual([TOKO, COLOR_OF_US, NANAMI]);
  expect(t.pick(NANAMI).me.zone('hand')).toEqual([BEAUTY_FOR, NANAMI]);
  const other = scenario({ me: { V: G3, BC: SONG, hand: [RUI], deck } })
    .act(SONG)
    .pick(COLOR_OF_US);
  expect([other.me.zone('hand'), other.expect('main').kind]).toEqual([[COLOR_OF_US], 'main']);
});

describe('beauty for', () => {
  const me: SideSetup = {
    V: MASHIRO,
    BR: TOKO,
    hand: [BEAUTY_FOR],
    drop: [TOKO, NANAMI, RUI, MASHIRO_2, G1],
  };
  test('calls two members who are not on the table, and strengthens them against grade 3', () => {
    const t = scenario({ me }).play(BEAUTY_FOR);
    const { from, max } = t.expect('cards');
    expect([t.ids(from), max]).toEqual([[NANAMI, RUI], 2]);
    t.pick(NANAMI, RUI).to('BL').to('FR').until('main');
    expect([t.me.power('BL'), t.me.power('FR'), t.me.power('BR')]).toEqual([13_000, 20_000, 10_000]);
    const early = scenario({ me, opp: { V: G2 } })
      .play(BEAUTY_FOR)
      .pick(RUI)
      .to('BL');
    expect(early.me.power('BL')).toBe(10_000);
  });
  test('does nothing for a vanguard of another band', () => {
    expect(
      scenario({ me: { ...me, V: G3 } })
        .play(BEAUTY_FOR)
        .expect('main'),
    ).toBeDefined();
  });
});

test('The Circle Of Butterflies draws a card, and another one for energy beside Rui', () => {
  const played = (setup: SideSetup): Scenario =>
    scenario({ me: { V: MASHIRO_2, hand: [BUTTERFLIES], energy: 3, ...setup } }).play(BUTTERFLIES);
  const t = played({ FL: RUI }).yes();
  expect([t.me.count('hand'), t.me.energy]).toEqual([2, 0]);
  expect(played({ FL: RUI }).no().me.count('hand')).toBe(1);
  expect(played({ FL: TOKO }).expect('main')).toBeDefined();
  expect(played({ V: G3, FL: RUI }).me.count('hand')).toBe(0);
});

describe('Mashiro Kurata as she rides', () => {
  const deck = [TOKO, MASHIRO, G1, COLOR_OF_US, BEAUTY_FOR];
  const ride = (from: string, to: string, soul: string[] = []): Scenario =>
    scenario({ phase: 'ride', me: { V: from, hand: [to], deck, soul } }).ride(to);
  test('finds a card of the band with at most grade 2 as she becomes grade 2', () => {
    const t = ride(MASHIRO_1, MASHIRO_2);
    expect(t.ids(t.expect('cards').from)).toEqual([TOKO, COLOR_OF_US]);
  });
  test('takes one of two cards of the band as she becomes grade 3, and discards the other', () => {
    const t = ride(MASHIRO_2, MASHIRO, [MASHIRO_1]).pick(TOKO, BEAUTY_FOR);
    expect(t.ids(t.expect('cards').from)).toEqual([TOKO, BEAUTY_FOR]);
    t.pick(BEAUTY_FOR);
    expect([t.me.zone('hand'), t.me.zone('drop')]).toEqual([[BEAUTY_FOR], [TOKO]]);
    expect(ride(MASHIRO_2, MASHIRO).expect('main')).toBeDefined();
  });
});
