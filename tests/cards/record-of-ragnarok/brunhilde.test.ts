import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, scenario } from '../../support/scenario.ts';

const UNWAVERING = 'D-TB02/001';
const REVOLT = 'D-TB02/002';
const GOLL = 'D-TB02/003';
const LU_BU = 'D-TB02/004';
const MANIACAL = 'D-TB02/014';
const RANDGRIZ = 'D-TB02/017';
const SURVIVAL = 'D-TTD02/001';
const WATCHING = 'D-TTD02/002';
const CHOICE = 'D-TTD02/003';
const GRADE_0 = 'D-TTD02/004';
/** All-knowing All-powerful God, Zeus, and Geirröd Thor's Hammer, an order. */
const ZEUS = 'D-TB02/021';
const HAMMER = 'D-TB02/035';

describe('Unwavering Determination, Brunhilde', () => {
  test('strengthens every Man and Valkyrie for another grade 3 Brunhilde from hand', () => {
    const t = scenario({
      me: { V: UNWAVERING, FL: MANIACAL, FR: ZEUS, hand: [SURVIVAL, WATCHING, RANDGRIZ] },
    });
    t.act('V');
    expect(t.me.zone('drop')).toEqual([SURVIVAL]);
    // Those that come later are stronger as well.
    t.call(RANDGRIZ, 'BL');
    expect([t.me.power('V'), t.me.power('FL'), t.me.power('FR'), t.me.power('BL')]).toEqual([
      18_000, 15_000, 10_000, 13_000,
    ]);
    expect(t.canAct('V')).toBe(false);
  });

  test('calls a Man or a Valkyrie from drop when she attacks', () => {
    const t = scenario({
      me: { V: UNWAVERING, damage: 1, drop: [ZEUS, MANIACAL, RANDGRIZ, G1] },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').yes();
    expect(t.ids(t.expect('cards').from)).toEqual([MANIACAL, RANDGRIZ]);
    t.pick(MANIACAL).to('FL');
    expect(t.me.power('FL')).toBe(15_000);
  });
});

describe("Man's Survival at Stake, Brunhilde", () => {
  test('calls a Man and a Valkyrie from the top seven cards', () => {
    const t = scenario({
      phase: 'ride',
      me: {
        V: WATCHING,
        ride: [SURVIVAL],
        hand: 1,
        damage: 2,
        deck: [G1, MANIACAL, ZEUS, LU_BU, RANDGRIZ, GOLL, G2, G3],
      },
    });
    t.ride(SURVIVAL).yes();
    expect(t.me.count('soul')).toBe(0);
    expect(t.ids(t.expect('cards').from)).toEqual([MANIACAL, LU_BU]);
    t.pick(MANIACAL);
    expect(t.ids(t.expect('cards').from)).toEqual([RANDGRIZ, GOLL]);
    t.pick(RANDGRIZ).to('FL').to('BL');
    expect([t.me.at('FL'), t.me.at('BL'), t.me.zone('deck')[0]]).toEqual([MANIACAL, RANDGRIZ, G3]);
  });

  test('strengthens two of them against grade 3', () => {
    const fight = (V: string) =>
      scenario({ me: { V: SURVIVAL, FL: MANIACAL, FR: ZEUS, BL: RANDGRIZ, soul: 1 }, opp: { V } });
    expect(fight(G2).canAct('V')).toBe(false);
    const t = fight(G3).act('V');
    expect(t.expect('cards').from).toHaveLength(3);
    t.pick('FL', 'BL');
    expect([t.me.power('FL'), t.me.power('BL'), t.me.power('V')]).toEqual([15_000, 13_000, 13_000]);
  });
});

describe('the ride line of Brunhilde', () => {
  test('looks at the top card for a card from soul, and draws one', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: GRADE_0, ride: [CHOICE], hand: 1, deck: [G1, G2, G3] },
    });
    // The card goes to the bottom, and the next one is drawn.
    t.ride(CHOICE).until('option').yes().pick(G2);
    expect(t.me.zone('hand')).toEqual([G1, G3]);
    expect(t.me.zone('deck').at(-1)).toBe(G2);
    expect(t.me.count('soul')).toBe(0);
  });

  test('calls the top card if it is a Man or a Valkyrie of grade 2 or less', () => {
    const ridden = (top: string) =>
      scenario({
        phase: 'ride',
        me: { V: CHOICE, ride: [WATCHING], hand: 1, deck: [top, G1] },
      }).ride(WATCHING);
    const called = ridden(MANIACAL).to('FL');
    expect(called.me.at('FL')).toBe(MANIACAL);
    for (const top of [LU_BU, ZEUS, HAMMER]) {
      expect(new Set(ridden(top).pick(top).me.zone('soul'))).toEqual(new Set([CHOICE, top]));
      expect(ridden(top).pick().me.zone('deck')[0]).toBe(top);
    }
  });
});

describe('Revolt Against the Gods, Brunhilde', () => {
  const deck = [G1, GOLL, RANDGRIZ, MANIACAL, ZEUS];

  test('finds a Völundr Valkyrie or a Man, for a card from hand on (RC)', () => {
    const t = scenario({ me: { V: UNWAVERING, hand: [REVOLT, G0], soul: 1, deck } });
    t.call(REVOLT, 'BL').yes();
    expect(t.ids(t.expect('cards').from)).toEqual([RANDGRIZ, MANIACAL]);
    t.pick(RANDGRIZ).pick(G0);
    expect([t.me.zone('hand'), t.me.count('soul')]).toEqual([[RANDGRIZ], 0]);
  });

  test('keeps the whole hand if nothing was found', () => {
    const t = scenario({ me: { V: UNWAVERING, hand: [REVOLT, G0], soul: 1, deck } });
    t.call(REVOLT, 'BL').yes().pick();
    expect([t.asking.kind, t.me.zone('hand')]).toEqual(['main', [G0]]);
  });

  test('costs no card from hand on (VC)', () => {
    const t = scenario({ phase: 'ride', me: { V: G0, hand: [REVOLT, G0], ride: [], deck } });
    t.ride(REVOLT).yes().pick(MANIACAL);
    expect([t.asking.kind, t.me.zone('hand')]).toEqual(['main', [G0, MANIACAL]]);
  });
});

describe('Apprentice Valkyrie, Göll', () => {
  test('calls another Valkyrie from drop, up to the grade of the vanguard', () => {
    const t = scenario({
      me: { V: LU_BU, hand: [GOLL], damage: 1, drop: [GOLL, MANIACAL, RANDGRIZ, UNWAVERING] },
    });
    t.call(GOLL, 'BL').yes();
    expect(t.ids(t.expect('cards').from)).toEqual([RANDGRIZ, UNWAVERING]);
    t.pick(RANDGRIZ).to('FL');
    expect(t.me.at('FL')).toBe(RANDGRIZ);
    const low = scenario({ me: { V: WATCHING, hand: [GOLL], damage: 1, drop: [UNWAVERING] } });
    low.call(GOLL, 'BL').until('main');
    expect(low.me.zone('drop')).toEqual([UNWAVERING]);
  });

  test('boosts a Brunhilde with more power', () => {
    const boosted = (V: string) =>
      scenario({ me: { V, BC: GOLL }, opp: { hand: 1 } })
        .battle()
        .attack('V', 'V', true).attacking;
    expect([boosted(SURVIVAL), boosted(LU_BU)]).toEqual([13_000 + 13_000, 13_000 + 8000]);
  });
});
