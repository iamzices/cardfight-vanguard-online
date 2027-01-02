/** Tao Ren, his family, and those who serve it. */
import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const REN = 'D-TB03/085';
const HATRED = 'D-TB03/084';
const DESTINED = 'D-TB03/049';
const UNWAVERING = 'D-TB03/006';
const SUPER_BUSHIN = 'D-TB03/005';
const BONDS = 'D-TB03/007';
const ETERNAL = 'D-TB03/022'; // Towards the Eternal World, Tao Ren
const BASON = 'D-TB03/026';
const KOKUTOH = 'D-TB03/086';
const CAPABILITIES = 'D-TB03/075'; // True Capabilities!
const TEAM = 'D-TB03/079'; // Team The Ren
const JOCO = 'D-TB03/014';
const HOROHORO = 'D-TB03/009';
const JUN = 'D-TB03/060';
const PYRON = 'D-TB03/108'; // Jiang Si, Lee Pyron
const SHA_MON = 'D-TB03/109';
const TALISMAN = 'D-TB03/160';
const ZHAN = 'D-TB03/161'; // Yu Zhou Zhan Luo Zia
const EN = 'D-TB03/061';
const ANCESTORS = 'D-TB03/110';
const DRAGON = 'D-TB03/162'; // Over Soul Great Tao Dragon

test('Ren finds his warrior, who stands behind the vanguard', () => {
  const me = { V: REN, ride: [HATRED], hand: [G1], deck: [BASON] };
  const t = scenario({ phase: 'ride', me }).ride(HATRED).first(HATRED).pick(BASON);
  expect(t.me.at('BC')).toBe(BASON);
});

describe('Bason', () => {
  const ride = (me: SideSetup) =>
    scenario({ phase: 'ride', me: { V: DESTINED, ride: [UNWAVERING], hand: [G1], ...me } }).ride(UNWAVERING);
  test('comes back from the drop with Ren, but only one of two', () => {
    const t = ride({ drop: [BASON, BASON] })
      .until('option')
      .yes()
      .to('BC')
      .until('main');
    expect([t.me.at('BC'), t.me.zone('drop')]).toEqual([BASON, [BASON, G1]]);
  });
  test('stays there while another Bason fights', () => {
    const t = ride({ drop: [BASON], FL: BASON }).until('main', 'option');
    expect([t.asking.kind, t.me.zone('drop')]).toEqual(['main', [BASON, G1]]);
  });
  test('lets Destined Fight draw when its attack hits', () => {
    const draws = (BC: string) => {
      const t = scenario({ me: { V: DESTINED, BC, FL: G2 } })
        .battle()
        .attack('V', 'V', true);
      // One card comes from the drive check.
      return t.until('battle').me.count('hand') - 1;
    };
    expect([draws(BASON), draws(G1)]).toEqual([1, 0]);
  });
});

describe('Unwavering Heart', () => {
  const act = (opp: SideSetup) =>
    scenario({ me: { V: UNWAVERING, FL: BASON, damage: 1 }, opp: { hand: [G1, G2], ...opp } }).act('V');
  test('retires the front row', () => {
    const t = act({ FL: G2, FR: G1, BL: G1 });
    expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BL')]).toEqual([null, null, G1]);
    expect([t.me.power('V'), t.me.zone('soul'), t.me.faceUpDamage]).toEqual([23_000, [BASON], 0]);
    expect(t.expect('main').side).toBe(0);
  });
  test('makes the opponent discard when that retired fewer than two', () => {
    for (const opp of [{ FL: G2 }, {}]) {
      const t = act(opp);
      t.expect('cards', 'opp');
      expect(t.pick(G2).opp.zone('drop')).toContain(G2);
    }
  });
  test('searches for another Ren of grade 3 when its attack hits', () => {
    const me = { V: UNWAVERING, FL: G2, deck: [G1, G1, DESTINED, SUPER_BUSHIN] };
    const t = scenario({ me }).battle().attack('V', 'V').until('cards');
    expect(t.ids(t.expect('cards').from)).toEqual([SUPER_BUSHIN]);
    expect(t.pick(SUPER_BUSHIN).me.zone('hand')).toContain(SUPER_BUSHIN);
  });
});

describe('Super Bushin', () => {
  test('is ridden from a grade 3 Ren, and searches for the next', () => {
    const me = { V: UNWAVERING, hand: [SUPER_BUSHIN], deck: [G1, UNWAVERING] };
    const t = scenario({ phase: 'ride', me }).ride(SUPER_BUSHIN).pick(UNWAVERING).until('main');
    expect(t.me.zone('hand')).toEqual([UNWAVERING]);
    const on = (V: string) => scenario({ phase: 'ride', me: { V, hand: [SUPER_BUSHIN] } });
    expect(on(G3).asking.kind).not.toBe('ride');
  });
  test('retires three rear-guards and grows with the drop', () => {
    const me = { V: SUPER_BUSHIN, FL: BASON, drop: 11 };
    const t = scenario({ me, opp: { FL: G2, FR: G2, BL: G1, BR: G1 } }).act('V');
    t.pick('FL', 'FR', 'BL');
    expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BL'), t.opp.at('BR')]).toEqual([null, null, null, G1]);
    expect(t.me.power('V')).toBe(33_000);
  });
});

describe('Unyielding Bonds', () => {
  const attack = (V: string, opp: SideSetup = {}) =>
    scenario({ me: { V, FL: BONDS, damage: 1 }, opp: { hand: [G1, G1, G1, G1], ...opp } })
      .battle()
      .attack('FL', 'V');
  test('fights better with Horohoro or Joco', () => {
    expect(attack(JOCO).me.power('FL')).toBe(20_000);
    expect(attack(UNWAVERING).me.power('FL')).toBe(10_000);
    expect(attack(JOCO, { V: G2 }).me.power('FL')).toBe(10_000);
  });
  test('costs the opponent a card after an attack that hit', () => {
    const t = attack(JOCO).noGuard().yes();
    t.expect('cards', 'opp');
    expect(t.pick(G1).opp.count('hand')).toBe(3);
    expect(attack(JOCO).guard(G1, G1, G1).noGuard().asking.kind).toBe('battle');
  });
});

describe('Towards the Eternal World', () => {
  const attack = (boost: boolean) =>
    scenario({ me: { FL: ETERNAL, BL: G1, damage: 1, hand: [G2] }, opp: { hand: [G1, G1] } })
      .battle()
      .attack('FL', 'V', boost);
  test('fights better alone', () => {
    expect(attack(false).yes().me.power('FL')).toBe(20_000);
    expect(attack(true).asking.kind).toBe('guard');
  });
  test('trades a card for one of the opponent when it hits', () => {
    const t = attack(true).noGuard().yes();
    t.expect('cards', 'opp');
    t.pick(G1);
    expect([t.me.count('hand'), t.opp.count('hand')]).toEqual([0, 1]);
  });
});

test('Kokutoh strengthens Ren and Bason against an empty front row', () => {
  const boosted = (FL: string, opp: SideSetup) =>
    scenario({ me: { FL, BL: KOKUTOH }, opp: { hand: 1, ...opp } })
      .battle()
      .attack('FL', 'V', true)
      .me.power('FL');
  const alone = boosted(ETERNAL, { BC: G1 });
  expect(alone - boosted(ETERNAL, { FR: G1 })).toBe(10_000);
  expect(alone - boosted(G2, {})).toBe(10_000);
  expect(boosted(BASON, {})).toBe(18_000);
});

describe('True Capabilities!', () => {
  test('calls Bason from the soul, and retires a rear-guard after OverSoul', () => {
    const me = { V: SUPER_BUSHIN, FL: BASON, hand: [CAPABILITIES] };
    const t = scenario({ me, opp: { FL: G2 } }).act('V');
    expect(t.opp.at('FL')).toBeNull();
    const u = scenario({ me, opp: { FL: G2, FR: G2, BL: G1, BR: G1 } })
      .act('V')
      .pick('FL', 'FR', 'BL');
    u.play(CAPABILITIES).to('FL');
    expect([u.me.power('FL'), u.me.critical('FL'), u.opp.at('BR')]).toEqual([18_000, 1, null]);
  });
});

describe('Team The Ren', () => {
  test('strengthens one of each, and charges for all three', () => {
    const t = scenario({
      me: { V: HOROHORO, FL: BONDS, BL: ETERNAL, FR: JOCO, spent: 1, hand: [TEAM] },
    });
    t.play(TEAM).pick('FL').pick('FR').pick('V');
    expect((['V', 'FL', 'BL', 'FR'] as const).map((c) => t.me.power(c))).toEqual([
      18_000, 15_000, 10_000, 18_000,
    ]);
    expect(t.me.faceUpDamage).toBe(1);
  });
  test('charges nothing for two', () => {
    const t = scenario({ me: { V: HOROHORO, FL: BONDS, spent: 1, hand: [TEAM] } });
    t.play(TEAM).pick('FL').pick('V');
    expect([t.me.power('FL'), t.me.faceUpDamage]).toEqual([15_000, 0]);
  });
});

describe('Tao Jun', () => {
  test('strengthens her brother in arms in the same column', () => {
    const t = scenario({ me: { BL: JUN, FL: PYRON, drop: [PYRON], damage: 1 } }).act('BL');
    expect([t.me.power('FL'), t.me.rested('BL'), t.me.count('drop')]).toEqual([23_000, true, 1]);
  });
  test('calls him from the drop when he is not there', () => {
    const t = scenario({ me: { BL: JUN, drop: [PYRON], damage: 1 } })
      .act('BL')
      .to('FL');
    expect([t.me.at('FL'), t.me.power('FL')]).toEqual([PYRON, 8000]);
    const u = scenario({ me: { BL: JUN, FR: PYRON, drop: [PYRON], damage: 1 } }).act('BL');
    expect([u.asking.kind, u.me.power('FR')]).toEqual(['main', 8000]);
  });
  test('plays two talismans against a grade 3, each of which Lee Pyron sees', () => {
    const play = (V: string) =>
      scenario({ me: { BL: JUN, FL: PYRON, hand: [TALISMAN, ZHAN] }, opp: { V } }).play(TALISMAN);
    const t = play(G3).play(ZHAN);
    expect(t.me.power('FL')).toBe(8000 + 10_000 + 5000 + 5000);
    // One damage by the attack, and one by the order
    t.battle().attack('FL', 'V').until('main');
    expect(t.opp.count('damage')).toBe(2);
    expect(play(G2).expect('main').order).toHaveLength(0);
  });
});

describe('Sha Mon', () => {
  const attackers = (FL: string, BL: string) => {
    const t = scenario({ me: { FL, BL } });
    expect(t.me.power(FL === SHA_MON ? 'FL' : 'BL')).toBe(13_000);
    return t.battle().expect('battle').attackers;
  };
  test('attacks only next to a shaman of the Tao family', () => {
    expect([JUN, BASON, G1].map((partner) => attackers(SHA_MON, partner).length)).toEqual([2, 1, 1]);
  });
  test('boosts only such a shaman', () => {
    expect([JUN, BASON, G2].map((partner) => attackers(partner, SHA_MON).at(-1)!.booster !== null)).toEqual([
      true,
      false,
      false,
    ]);
  });
});

describe('Tao En', () => {
  test('takes up to four ancestors into the soul', () => {
    const t = scenario({ me: { hand: [EN], deck: Array(5).fill(ANCESTORS), damage: 2 } });
    t.call(EN, 'FL').yes().pick(ANCESTORS, ANCESTORS, ANCESTORS, ANCESTORS);
    expect(t.me.zone('soul')).toEqual(Array(4).fill(ANCESTORS));
  });
  test('grows with every two cards of the family in the soul', () => {
    const t = scenario({
      me: { FL: EN, BL: ANCESTORS, soul: [ANCESTORS, BASON], drop: [REN], hand: [DRAGON] },
    });
    t.act('BL').play(DRAGON);
    expect([t.me.zone('soul'), t.me.power('FL')]).toEqual([[ANCESTORS, BASON, ANCESTORS, REN], 23_000]);
  });
});
