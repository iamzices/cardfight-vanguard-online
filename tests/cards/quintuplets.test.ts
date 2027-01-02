/** The Quintessential Quintuplets: five vanguards in five nations, and the memory that they share. */
import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type SideSetup, scenario } from '../support/scenario.ts';

const CREST = 'DZ-BT02/EX31';
const STARTER = 'D-PR/291';
const ICHIKA = 'DZ-BT02/EX01';
const INFATUATION = 'DZ-BT02/EX02';
const NINO = 'DZ-BT02/EX03';
const FULL_SPEED = 'DZ-BT02/EX04';
const MIKU = 'DZ-BT02/EX05';
const IDEAL_IMAGE = 'DZ-BT02/EX06';
const YOTSUBA = 'DZ-BT02/EX07';
const SHINING_SMILE = 'DZ-BT02/EX08';
const ITSUKI = 'DZ-BT02/EX09';
const LOVE_AFFAIR = 'DZ-BT02/EX10';
const ACTRESS = 'DZ-BT02/EX11';
const FESTIVAL = 'DZ-BT02/EX12';
const STEALTH = 'DZ-BT02/EX13';
const ICHIKAS_MEMORIES = 'DZ-BT02/EX14';
const HONEYMOON = 'DZ-BT02/EX15';
const NINOS_FESTIVAL = 'DZ-BT02/EX16';
const OPENING_ACT = 'DZ-BT02/EX17';
const NINOS_MEMORIES = 'DZ-BT02/EX18';
const DREAM = 'DZ-BT02/EX19';
const THOUGHTS = 'DZ-BT02/EX21';
const MIKUS_MEMORIES = 'DZ-BT02/EX22';
const LETTER = 'DZ-BT02/EX23';
const YOTSUBAS_FESTIVAL = 'DZ-BT02/EX24';
const YOTSUBAS_MEMORIES = 'DZ-BT02/EX26';
const APPETITE = 'DZ-BT02/EX27';
const INTONATIONS = 'DZ-BT02/EX29';
const ITSUKIS_MEMORIES = 'DZ-BT02/EX30';
const MOON_GATE = 'DZ-BT07/081';

/** Quintuplets with different card names, in the order in which the memory of a test fills up. */
const NAMES = [ACTRESS, FESTIVAL, STEALTH, HONEYMOON, NINOS_FESTIVAL, OPENING_ACT, DREAM];
const withMemory = (n: number, setup: SideSetup = {}): SideSetup => ({
  crest: [CREST],
  order: NAMES.slice(0, n),
  ...setup,
});

describe('memory', () => {
  const ride: SideSetup = { V: STARTER, ride: [FESTIVAL], hand: [G0] };

  test('begins with the sister of grade 1', () => {
    const t = scenario({ phase: 'ride', me: ride }).ride(FESTIVAL, G0).until('main');
    expect([t.me.zone('crest').at(-1), t.me.count('hand')]).toEqual([CREST, 1]);
  });
  test('gets a first card from the deck with Yotsuba', () => {
    const me = { ...ride, ride: [YOTSUBAS_FESTIVAL], deck: [G1, G1, ACTRESS] };
    const t = scenario({ phase: 'ride', me }).ride(YOTSUBAS_FESTIVAL, G0).until('cards');
    t.pick(ACTRESS);
    expect([t.me.zone('crest').at(-1), t.me.zone('order')]).toEqual([CREST, [ACTRESS]]);
  });
  test('needs a starter that says so', () => {
    const t = scenario({ phase: 'ride', me: { ...ride, V: G0 } })
      .ride(FESTIVAL, G0)
      .until('main');
    expect(t.me.zone('crest')).not.toContain(CREST);
  });
  test('lets nobody but Quintuplets ride', () => {
    const me = withMemory(0, { V: ACTRESS, hand: [G3, G2, ICHIKA] });
    const { hand } = scenario({ phase: 'ride', me }).expect('ride');
    const t = scenario({ phase: 'ride', me: { ...me, crest: [] } });
    expect([hand.length, t.expect('ride').hand.length]).toEqual([1, 3]);
  });
  test('turns away everything but Quintuplets', () => {
    const t = scenario({ me: withMemory(1, { V: MIKU, hand: [MOON_GATE] }) }).play(MOON_GATE);
    expect([t.me.zone('order'), t.me.zone('drop')]).toEqual([[ACTRESS], [MOON_GATE]]);
  });
  test('counts for nothing without the crest', () => {
    const me = { ...withMemory(6), V: NINO };
    expect(scenario({ me }).me.critical('V')).toBe(2);
    expect(scenario({ me: { ...me, crest: [] } }).me.critical('V')).toBe(1);
  });

  describe('grows once a turn for a card from soul', () => {
    const me = withMemory(1, { V: ICHIKA, soul: 2, deck: [HONEYMOON, G1, ACTRESS, STEALTH] });

    test('by as many cards to choose from as the grade of the vanguard', () => {
      const t = scenario({ me }).act(CREST).pick(G1);
      expect(t.ids(t.expect('cards').from)).toEqual([HONEYMOON, ACTRESS]);
      t.pick(HONEYMOON);
      expect([t.me.zone('order'), t.me.zone('deck')[0]]).toEqual([[ACTRESS, HONEYMOON], STEALTH]);
      expect([t.me.count('soul'), t.canAct(CREST)]).toEqual([1, false]);
    });
    test('and calls a unit whose name is there already', () => {
      const t = scenario({ me }).act(CREST).pick(G1).pick(ACTRESS).yes().to('FL').until('main');
      expect([t.me.at('FL'), t.me.zone('order')]).toEqual([ACTRESS, [ACTRESS]]);
    });
    test('but no unit with another name', () => {
      const t = scenario({ me }).act(CREST).pick(G1).pick(HONEYMOON).until('main');
      expect([t.me.at('FL'), t.me.count('order')]).toEqual([null, 2]);
    });
  });
});

describe('a sister that is placed on (VC)', () => {
  const me = withMemory(0, { V: ACTRESS, hand: [ICHIKA], deck: [HONEYMOON, G1, DREAM] });

  test('takes one of two cards home and keeps the other in memory', () => {
    const t = scenario({ phase: 'ride', me }).ride(ICHIKA).pick(HONEYMOON, DREAM).pick(DREAM);
    expect([t.me.zone('hand'), t.me.zone('order')]).toEqual([[DREAM], [HONEYMOON]]);
  });
  test('takes a single card home', () => {
    const t = scenario({ phase: 'ride', me }).ride(ICHIKA).pick(HONEYMOON).until('main');
    expect([t.me.zone('hand'), t.me.zone('order')]).toEqual([[HONEYMOON], []]);
  });
  test('leaves the other one in the deck if there is no memory', () => {
    const t = scenario({ phase: 'ride', me: { ...me, crest: [] } }).ride(ICHIKA);
    t.pick(HONEYMOON, DREAM).pick(DREAM);
    expect([t.me.zone('order'), t.me.zone('deck').includes(HONEYMOON)]).toEqual([[], true]);
  });
});

describe('Ichika', () => {
  test('adds the power of the unit that she retires to herself and a sister', () => {
    const me = withMemory(0, { V: ICHIKA, FL: STEALTH, FR: G2, damage: 1 });
    const t = scenario({ me, opp: { BL: G1 } })
      .battle()
      .attack('V', 'V')
      .yes()
      .until('battle');
    expect([t.opp.at('BL'), t.me.power('V'), t.me.power('FL')]).toEqual([null, 21_000, 16_000]);
    expect(t.me.power('FR')).toBe(10_000);
  });
  test('and 10000 if nobody is there to retire', () => {
    const me = withMemory(0, { V: ICHIKA, FL: STEALTH, damage: 1 });
    const t = scenario({ me }).battle().attack('V', 'V').yes().until('battle');
    expect([t.me.power('V'), t.me.power('FL')]).toEqual([23_000, 18_000]);
  });
  test('has to be guarded with two cards at once if her memory has six names', () => {
    for (const [names, atLeast] of [
      [5, 1],
      [6, 2],
    ] as const) {
      const t = scenario({ me: withMemory(names, { V: ICHIKA }), opp: { hand: 3 } }).battle();
      expect(t.attack('V', 'V').expect('guard').atLeast).toBe(atLeast);
    }
  });
});

describe('Nino', () => {
  const opp = { hand: 9 };

  test('stands after a miss, as a weaker unit', () => {
    const t = scenario({ me: withMemory(6, { V: NINO, damage: 1 }), opp });
    expect([t.me.critical('V'), t.me.drive()]).toEqual([2, 2]);
    t.battle().attack('V', 'V').guard(G1, G1, G1).until('option').yes();
    expect([t.me.rested('V'), t.me.critical('V'), t.me.drive()]).toEqual([false, 1, 1]);
  });
  test('does not stand after a hit', () => {
    const t = scenario({ me: withMemory(0, { V: NINO, damage: 1 }) })
      .battle()
      .attack('V', 'V');
    expect(t.until('battle').me.rested('V')).toBe(true);
  });
  test('cheers up the sister on her honeymoon', () => {
    for (const [names, power] of [
      [4, 15_000],
      [5, 20_000],
    ] as const) {
      const me = withMemory(names, { V: NINO, FL: HONEYMOON });
      const t = scenario({ me, opp }).battle().attack('V', 'V').guard(G1, G1, G1).until('option').yes();
      expect(t.me.power('FL')).toBe(power);
    }
  });
});

describe('Miku', () => {
  test('swaps sisters in the middle of an attack', () => {
    const me = withMemory(4, { V: MIKU, FL: DREAM, damage: 1, hand: [OPENING_ACT, G2], rested: ['FL'] });
    const t = scenario({ me }).battle().attack('V', 'V').yes().pick('FL');
    expect(t.ids(t.expect('cards').from)).toEqual([OPENING_ACT, DREAM]);
    t.pick(DREAM).to('FR').until('battle');
    expect([t.me.at('FL'), t.me.at('FR'), t.me.rested('FR')]).toEqual([null, DREAM, false]);
    expect(t.me.power('FR')).toBe(15_000);
  });
  test('strengthens the sisters of the front row during her turn', () => {
    const me = withMemory(6, { V: MIKU, FL: LETTER, FR: G2, BL: LETTER });
    const powers = ({ me: side }: ReturnType<typeof scenario>): number[] =>
      (['V', 'FL', 'FR', 'BL'] as const).map((circle) => side.power(circle));
    expect(powers(scenario({ me }))).toEqual([23_000, 20_000, 10_000, 10_000]);
    expect(powers(scenario({ me, active: 'opp' }))).toEqual([13_000, 10_000, 10_000, 10_000]);
  });
});

describe('Yotsuba', () => {
  test('gets 5000 for every two cards in memory, and a card for six names', () => {
    for (const [names, power, hand] of [
      [5, 23_000, 2],
      [6, 28_000, 3],
    ] as const) {
      const me = withMemory(names, { V: YOTSUBA, FL: G2, damage: 1 });
      const t = scenario({ me }).battle().attack('V', 'V').yes().until('battle');
      expect([t.me.power('V'), t.me.count('hand')]).toEqual([power, hand]);
    }
  });
  test('remembers a card from drop when she hits', () => {
    const me = withMemory(4, { V: YOTSUBA, FL: LETTER, drop: [THOUGHTS, G1] });
    const t = scenario({ me }).battle().attack('V', 'V').until('battle');
    expect([t.me.zone('order').at(-1), t.me.zone('drop')]).toEqual([THOUGHTS, [G1]]);
    expect(t.me.power('FL')).toBe(20_000);
  });

  describe('wins at the beginning of her turn', () => {
    const begin = (order: string[], crest = [CREST]) =>
      scenario({ active: 'opp', phase: 'end', me: { V: YOTSUBA, crest, order } }).match.game.s.winner;
    const more = (n: number): string[] => Array<string>(n).fill(ACTRESS);

    test('with fourteen cards of seven names', () => {
      expect(begin([...NAMES, ...more(7)])).toBe(0);
    });
    test('but not with thirteen, with six names, or without memory', () => {
      expect(begin([...NAMES, ...more(6)])).toBeNull();
      expect(begin([...NAMES.slice(0, 6), ...more(8)])).toBeNull();
      expect(begin([...NAMES, ...more(7)], [])).toBeNull();
    });
  });
});

describe('Itsuki', () => {
  test('stands after her battle, without drive checks', () => {
    const me = withMemory(0, { V: ITSUKI, damage: 1 });
    const t = scenario({ me }).battle().attack('V', 'V').until('option').yes();
    expect([t.me.rested('V'), t.me.drive(), t.me.count('hand')]).toEqual([false, 0, 2]);
    expect(t.attack('V', 'V').until('battle').me.count('hand')).toBe(2);
  });
  test('strengthens the rear-guards of the front row for each card in drop', () => {
    const me = withMemory(6, { V: ITSUKI, FL: LETTER, FR: G2, BL: LETTER, drop: 4 });
    const t = scenario({ me });
    expect([t.me.power('V'), t.me.power('FL')]).toEqual([13_000, 18_000]);
    expect([t.me.power('FR'), t.me.power('BL')]).toEqual([10_000, 10_000]);
  });
  test('makes her younger self hungry when she attacks', () => {
    const t = scenario({ me: withMemory(5, { V: ITSUKI, FL: APPETITE }) })
      .battle()
      .attack('V', 'V');
    expect(t.yes().until('battle').me.power('FL')).toBe(20_000);
  });
});

describe('a sister of grade 2 and her vanguard', () => {
  const paid: SideSetup = { damage: 2, drop: [THOUGHTS, G1] };

  test('Ichika retires a rear-guard, and draws for five names', () => {
    const me = withMemory(5, { V: ICHIKA, hand: [INFATUATION], ...paid });
    const t = scenario({ me, opp: { FL: G2 } })
      .call(INFATUATION, 'FL')
      .until('option')
      .yes()
      .until('option');
    expect([t.opp.at('FL'), t.me.zone('deck').at(-1), t.me.count('hand')]).toEqual([null, THOUGHTS, 0]);
    expect(t.yes().until('main').me.count('hand')).toBe(1);
  });
  test('Ichika draws nothing for four names', () => {
    const me = withMemory(4, { V: ICHIKA, hand: [INFATUATION], ...paid });
    const t = scenario({ me }).call(INFATUATION, 'FL').until('option').yes().until('main');
    expect(t.me.count('hand')).toBe(0);
  });
  test('Nino stands when her attack does not hit', () => {
    const me = withMemory(5, { V: NINO, FL: FULL_SPEED, ...paid });
    const t = scenario({ me }).battle().attack('FL', 'V').until('option').yes().until('battle');
    expect([t.me.rested('FL'), t.me.count('hand')]).toEqual([false, 1]);
  });
  test('Miku stands the unit behind her when an ability calls her', () => {
    const me = withMemory(5, { V: MIKU, FL: IDEAL_IMAGE, BL: G1, rested: ['BL'], ...paid });
    const t = scenario({ me }).battle().attack('V', 'V').yes().until('circle').to('FL');
    expect(t.until('option').yes().until('battle').me.rested('BL')).toBe(false);
  });
  test('but not when she is called in the usual way', () => {
    const me = withMemory(4, { V: MIKU, hand: [IDEAL_IMAGE], BL: G1, rested: ['BL'], ...paid });
    expect(scenario({ me }).call(IDEAL_IMAGE, 'FL').asking.kind).toBe('main');
  });
  test('Yotsuba remembers a card from the deck when she hits', () => {
    const me = withMemory(5, { V: YOTSUBA, FL: SHINING_SMILE, deck: [G1, INTONATIONS], ...paid });
    const t = scenario({ me, opp: { V: G2 } })
      .battle()
      .attack('FL', 'V')
      .until('option')
      .yes();
    expect(t.pick(INTONATIONS).me.zone('order').at(-1)).toBe(INTONATIONS);
  });
  test('Itsuki gets stronger when her vanguard stands', () => {
    const me = withMemory(5, { V: ITSUKI, FL: LOVE_AFFAIR, FR: G2, ...paid });
    const t = scenario({ me }).battle().attack('V', 'V').until('option').yes().until('option').yes();
    expect(t.ids(t.expect('cards').from)).toEqual([ITSUKI, LOVE_AFFAIR]);
    expect(t.pick('FL').me.power('FL')).toBe(20_000);
  });
});

describe('cards that count the names in memory', () => {
  test('guard better for three', () => {
    for (const [names, shield] of [
      [2, 5000],
      [3, 10_000],
    ] as const) {
      const me = withMemory(names, { V: ICHIKA, hand: [FESTIVAL, G1] });
      const t = scenario({ active: 'opp', phase: 'battle', me }).attack('V', 'V').guard(FESTIVAL);
      expect(t.me.shield).toBe(shield);
    }
  });
  test('count the card that they bring themselves', () => {
    const me = withMemory(2, { V: ICHIKA, hand: [STEALTH], deck: [G1, G1, INTONATIONS] });
    const t = scenario({ me }).call(STEALTH, 'FL');
    expect(t.me.power('FL')).toBe(8000);
    expect(t.pick(INTONATIONS).me.power('FL')).toBe(10_000);
  });
  test('count a name only once', () => {
    const me = { V: ICHIKA, FL: STEALTH, crest: [CREST], order: [ACTRESS, ACTRESS, FESTIVAL] };
    expect(scenario({ me }).me.power('FL')).toBe(8000);
  });
});

describe('the memories of the school festival', () => {
  const pair: SideSetup = { drop: [THOUGHTS, THOUGHTS, G1], spent: 1 };
  /** Plays an order that puts one of two cards into memory and the other one under the deck. */
  const play = (V: string, order: string, names: number, setup: SideSetup = {}) => {
    const t = scenario({
      me: withMemory(names - 1, { V, hand: [order], ...pair, ...setup }),
      opp: { FL: G2 },
    });
    t.play(order).pick(THOUGHTS, THOUGHTS);
    expect([t.me.count('order'), t.me.zone('deck').at(-1)]).toEqual([names, THOUGHTS]);
    return t;
  };

  test('need two cards with the same card name', () => {
    const me = withMemory(2, { V: ICHIKA, hand: [ICHIKAS_MEMORIES], drop: [THOUGHTS, INTONATIONS] });
    const t = scenario({ me }).play(ICHIKAS_MEMORIES);
    expect(() => t.pick(THOUGHTS, INTONATIONS)).toThrow();
    // A single card goes under the deck, and nothing into memory.
    expect(t.pick(THOUGHTS).me.count('order')).toBe(2);
  });
  test('do nothing if no card was chosen', () => {
    const me = withMemory(7, { V: ITSUKI, hand: [ITSUKIS_MEMORIES], ...pair });
    const t = scenario({ me }).play(ITSUKIS_MEMORIES).pick();
    expect([t.me.count('hand'), t.me.drive(), t.me.faceUpDamage]).toEqual([0, 2, 0]);
  });
  test('of Ichika', () => {
    const t = play(ICHIKA, ICHIKAS_MEMORIES, 7);
    expect([t.opp.at('FL'), t.me.faceUpDamage, t.me.count('hand')]).toEqual([null, 1, 0]);
    expect(play(ICHIKA, ICHIKAS_MEMORIES, 4).me.faceUpDamage).toBe(0);
  });
  test('of Ichika keep sentinels at home during the battle', () => {
    const SENTINEL = 'DZ-BT13/EX20';
    const me = withMemory(6, { V: ICHIKA, hand: [ICHIKAS_MEMORIES], drop: [THOUGHTS, THOUGHTS] });
    const t = scenario({ me, opp: { hand: [SENTINEL, G1, G1] } });
    t.play(ICHIKAS_MEMORIES).pick(THOUGHTS, THOUGHTS).battle().attack('V', 'V');
    expect(t.ids(t.expect('guard').hand)).toEqual([G1, G1]);
  });
  test('of Nino', () => {
    const t = play(NINO, NINOS_MEMORIES, 7, { FL: ACTRESS, drop: [THOUGHTS, THOUGHTS, INTONATIONS] });
    t.pick(INTONATIONS).to('FR').until('main');
    expect([t.me.power('FR'), t.me.power('FL')]).toEqual([30_000, 25_000]);
  });
  test('of Miku', () => {
    const t = play(MIKU, MIKUS_MEMORIES, 7, { BL: ACTRESS, BR: G1 });
    expect([t.me.power('V'), t.me.power('BL'), t.me.power('BR')]).toEqual([43_000, 15_000, 8000]);
  });
  test('of Yotsuba give a rear-guard drive checks and a place in memory', () => {
    const t = play(YOTSUBA, YOTSUBAS_MEMORIES, 7, { FL: LETTER, FR: G2 });
    t.battle().attack('FL', 'V').until('battle');
    expect([t.me.count('hand'), t.me.at('FL'), t.me.zone('order').at(-1)]).toEqual([1, null, LETTER]);
  });
  test("of Yotsuba last until the end of the opponent's turn", () => {
    const t = play(YOTSUBA, YOTSUBAS_MEMORIES, 3).endTurn().until('main');
    expect([t.active, t.me.power('V')]).toEqual(['opp', 18_000]);
    expect(t.endTurn().until('ride').me.power('V')).toBe(13_000);
  });
  test('of Itsuki', () => {
    const t = play(ITSUKI, ITSUKIS_MEMORIES, 7);
    expect([t.me.count('hand'), t.me.drive()]).toEqual([1, 3]);
  });
});
