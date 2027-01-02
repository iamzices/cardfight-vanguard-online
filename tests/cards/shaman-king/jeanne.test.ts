/** Iron Maiden Jeanne, and the X-LAWS with their angels. */
import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const JEANNE = 'D-TB03/104';
const TORTURE = 'D-TB03/103'; // Torture Princess, Iron Maiden Jeanne
const JUDGMENT = 'D-TB03/102'; // Judgment of Absolute Laws, Iron Maiden Jeanne
const OATH = 'D-TB03/015'; // Oath of Salvation, Iron Maiden Jeanne
const HOLY_GIRL = 'D-TB03/016';
const PAIN = 'D-TB03/020'; // Suffering the Pain of the Whole World
const ENFORCER = 'D-TB03/041'; // Divine Enforcer, Shamash
const JUSTICE = 'D-TB03/042'; // God of the Sun and Justice, Shamash
const TORMENT = 'D-TB03/149'; // Begin Torture, Shamash
const LYSERG = 'D-TB03/035'; // X-LAWS, Lyserg Diethel
const MARCO = 'D-TB03/037'; // X-LAWS, Marco
const MICHAEL = 'D-TB03/056';
const PENALTY = 'D-TB03/077'; // The Wicked Receive the Death Penalty!
const CHRIS = 'D-TB03/057'; // X-Laws, Chris Venstar
const METATRON = 'D-TB03/105';
const MEENE = 'D-TB03/058'; // X-Laws, Meene Montgomery
const YOH = 'D-TTD03/001';
/** He puts a rear-guard into the soul. */
const DERYCK = 'D-BT03/004';
/** The dragon cannot be retired by card effects next to Bastion. */
const [BASTION, DRAGON] = ['D-SD03/001', 'DZ-BT08/091'];

describe('the way to Jeanne', () => {
  test('looks for Shamash or an X-LAWS, whose name has small letters on some cards', () => {
    const me = { V: TORTURE, ride: [JUDGMENT], hand: [G1], deck: [PAIN, CHRIS, MARCO, TORMENT, G1, LYSERG] };
    const t = scenario({ phase: 'ride', me }).ride(JUDGMENT);
    expect(t.ids(t.expect('cards').from)).toEqual([CHRIS, MARCO, TORMENT]);
    expect(t.pick(CHRIS).me.zone('hand')).toContain(CHRIS);
  });
  test('trades the top card for one from the damage zone, even at five damage', () => {
    const me = { V: JUDGMENT, ride: [OATH], hand: [G1], deck: [G2, G3], damage: [METATRON, G1, G1, G1, G1] };
    const t = scenario({ phase: 'ride', me }).ride(OATH).pick(METATRON);
    expect([t.me.count('damage'), t.me.faceUpDamage, t.me.zone('damage').at(-1)]).toEqual([5, 4, G2]);
    expect(t.me.zone('hand')).toContain(METATRON);
  });
  test('draws a card for having gone second', () => {
    const t = scenario({ phase: 'ride', me: { V: JEANNE, ride: [TORTURE], hand: [G1] } }).ride(TORTURE);
    expect(t.me.count('hand')).toBe(1);
  });
});

describe('Oath of Salvation', () => {
  const me: SideSetup = { V: OATH, BL: JUSTICE, FL: G2, damage: 2 };
  test('finds an order of her own', () => {
    const t = scenario({ me: { ...me, deck: [PENALTY, PAIN] } });
    t.act('V', t.acts('V')[0]!.key);
    expect(t.ids(t.expect('cards').from)).toEqual([PAIN]);
  });
  test('calls Shamash to the front row when she attacks', () => {
    const t = scenario({ me, opp: { hand: 1 } });
    t.act('V', t.acts('V')[1]!.key).battle().attack('V', 'V').pick(JUSTICE);
    expect(t.expect('circle').circles).toEqual(['FL', 'FR']);
    t.to('FR');
    expect([t.me.at('FR'), t.me.power('FR'), t.me.critical('FR')]).toEqual([JUSTICE, 23_000, 1]);
  });
});

describe('Shamash', () => {
  test('calls a shaman from the drop when OverSoul takes him', () => {
    const me = { V: OATH, FL: ENFORCER, drop: [HOLY_GIRL, TORMENT, G1], damage: 1 };
    const t = scenario({ me });
    t.act('V', t.acts('V')[1]!.key);
    expect(t.ids(t.expect('cards').from)).toEqual([HOLY_GIRL]);
    t.pick(HOLY_GIRL).to('BL').until('main');
    expect(t.me.at('BL')).toBe(HOLY_GIRL);
  });
  test('calls nobody when another cost takes him', () => {
    const me = { V: OATH, FL: DERYCK, FR: ENFORCER, drop: [HOLY_GIRL], damage: 1 };
    const t = scenario({ me }).act('FL').pick('FR');
    expect([t.me.zone('soul'), t.asking.kind]).toEqual([[ENFORCER], 'main']);
  });
  const boost = (opp: SideSetup, V = OATH) =>
    scenario({ me: { V, BC: JUSTICE, hand: [G3] }, opp: { FL: G2, FR: G2, BL: G1, ...opp } })
      .battle()
      .attack('V', 'V', true);
  test('punishes the opponent who keeps the card', () => {
    const t = boost({ hand: [G1, G2] }).yes();
    expect([t.me.zone('soul'), t.expect('cards', 'opp').min]).toEqual([[G3], 0]);
    t.pick().pick('FL', 'FR');
    expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BL')]).toEqual([null, null, G1]);
    expect([t.me.power('BC'), t.opp.zone('hand')]).toEqual([18_000, [G1, G2]]);
  });
  test('lets the opponent discard it instead', () => {
    const t = boost({ hand: [G1, G2] })
      .yes()
      .pick(G2);
    expect([t.opp.at('FL'), t.opp.zone('drop'), t.me.power('BC')]).toEqual([G2, [G2], 8000]);
  });
  test('punishes an empty hand as well', () => {
    const t = boost({ hand: 0 }).yes();
    expect(t.expect('cards', 'me').from).toHaveLength(3);
  });
  test('does so for Jeanne only', () => {
    expect(boost({ hand: [G1] }, YOH).asking.kind).toBe('guard');
  });
});

test('The Holy Girl draws and charges for three cards of the soul', () => {
  const t = scenario({ me: { hand: [HOLY_GIRL], soul: 3, spent: 1 } })
    .call(HOLY_GIRL, 'FL')
    .yes();
  expect([t.me.count('soul'), t.me.count('hand'), t.me.faceUpDamage]).toEqual([0, 1, 1]);
});

describe('Suffering the Pain of the Whole World', () => {
  const play = (me: SideSetup) => scenario({ me: { V: OATH, soul: 1, hand: [PAIN], ...me } }).play(PAIN);
  test('calls a shaman, and lets two X-LAWS boost', () => {
    const t = play({ FL: CHRIS, drop: [MARCO, MICHAEL], damage: 0 })
      .pick(MARCO)
      .to('BL')
      .until('main');
    expect([t.me.power('V'), t.me.has('FL', 'boost'), t.me.has('BL', 'boost')]).toEqual([18_000, true, true]);
  });
  test('needs two of them', () => {
    const t = play({ FL: CHRIS, drop: [HOLY_GIRL] })
      .pick(HOLY_GIRL)
      .to('BL')
      .until('main');
    expect([t.me.power('V'), t.me.has('FL', 'boost')]).toEqual([13_000, false]);
  });
  test('does that even if nobody is called', () => {
    expect(
      play({ FL: CHRIS, BL: LYSERG, drop: [MARCO] })
        .pick()
        .me.power('V'),
    ).toBe(18_000);
  });
});

describe('Marco and Michael', () => {
  const fight = (opp: SideSetup = {}) =>
    scenario({
      me: { V: YOH, BL: G1, hand: [MARCO], deck: [MICHAEL], damage: 1 },
      opp: { FL: G2, hand: [G1, G2], ...opp },
    })
      .call(MARCO, 'FL')
      .yes()
      .pick(MICHAEL)
      .to('BL');
  test('the opponent gives up a card from hand', () => {
    const t = fight().yes();
    expect(t.expect('cards', 'opp').from).toHaveLength(3);
    t.pick(G2);
    expect([t.opp.count('hand'), t.opp.zone('drop'), t.opp.count('damage')]).toEqual([1, [G2], 0]);
    expect(t.me.rested('FL')).toBe(true);
  });
  test('or a rear-guard', () => {
    const t = fight().yes().pick('FL');
    expect([t.opp.at('FL'), t.opp.count('hand'), t.opp.count('damage')]).toEqual([null, 2, 0]);
  });
  test('or takes one damage', () => {
    const t = fight().yes().pick();
    expect([t.opp.at('FL'), t.opp.count('hand'), t.opp.count('damage')]).toEqual([G2, 2, 1]);
  });
  test('the damage comes as well if the rear-guard could not be retired', () => {
    const t = fight({ V: BASTION, FL: DRAGON }).yes().pick('FL');
    expect([t.opp.at('FL'), t.opp.count('damage')]).toEqual([DRAGON, 1]);
  });
  test('nothing of it happens before the opponent is at grade 3', () => {
    expect(fight({ V: G2 }).asking.kind).toBe('main');
  });
  test('Marco strengthens Michael in his column', () => {
    const t = scenario({ me: { FL: MARCO, BL: MICHAEL, FR: MICHAEL } });
    expect([t.me.power('BL'), t.me.critical('BL'), t.me.power('FR')]).toEqual([23_000, 1, 13_000]);
  });
});

test('The Wicked Receive the Death Penalty! lets an X-LAWS stand after a hit, once', () => {
  const t = scenario({ me: { FL: MARCO, FR: LYSERG, hand: [PENALTY] } })
    .play(PENALTY)
    .pick('FL');
  t.battle().attack('FL', 'V').until('battle');
  expect([t.me.power('FL'), t.me.rested('FL')]).toEqual([20_000, false]);
  expect(t.attack('FL', 'V').until('battle').me.rested('FL')).toBe(true);
});

describe('Chris Venstar', () => {
  test('calls a Metatron that deals damage', () => {
    const t = scenario({ me: { V: OATH, hand: [CHRIS], deck: [METATRON], soul: 2, damage: 1 } });
    t.call(CHRIS, 'BL').yes().pick(METATRON).to('FL').until('main');
    expect([t.me.critical('FL'), t.me.count('soul')]).toEqual([1, 0]);
    t.battle().attack('FL', 'V').yes();
    expect(t.opp.count('damage')).toBe(1);
  });
  test('only for Jeanne', () => {
    const t = scenario({ me: { V: YOH, hand: [CHRIS], deck: [METATRON], soul: 2 } }).call(CHRIS, 'BL');
    expect(t.asking.kind).toBe('main');
    expect(scenario({ me: { FL: METATRON } }).me.critical('FL')).toBe(0);
  });
});

test('Meene Montgomery intercepts from the back row for Jeanne', () => {
  const intercepting = (V: string) =>
    scenario({ active: 'opp', turn: 5, me: { V, BL: MEENE, BC: G2, hand: 1 } })
      .battle()
      .attack('V', 'V')
      .expect('guard').intercept.length;
  expect([intercepting(OATH), intercepting(YOH)]).toEqual([1, 0]);
});
