/** The swords of the kinds Tantou, Wakizashi, and Tsurugi, as rear-guards. */
import { describe, expect, test } from 'vitest';
import type { Circle } from '#engine';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const IMANOTSURUGI = 'D-TTD01/009';
const FUDOU = 'D-TTD01/011';
const MONOYOSHI = 'D-TB01/016';
const TAIKOGANE = 'D-TB01/017';
const HORIKAWA = 'D-TB01/020';
const KENSHIN = 'D-TB01/026';
const HYUUGA = 'D-TB01/038';
const HAKUSAN = 'D-TB01/040';
const HIZEN = 'D-TB01/042';
const NAMAZUO = 'D-TB01/050';
const HONEBAMI = 'D-TB01/051';
const SHINANO = 'D-TB01/054';
const HOUCHOU = 'D-TB01/058';
const AIZEN = 'D-TB01/060';
const SAYO = 'D-TB01/065';
const URASHIMA = 'D-TB01/075';
const KOTEGIRIGOU = 'D-TB01/079';
const CHATANNAKIRI = 'D-TB01/086';
const CHIGANEMARU = 'D-TB01/089';
const TAIKOU = 'D-TB01/091';
/** Their Kiwame forms. */
const HORIKAWA_KIWAME = 'D-TB04/014';
const KENSHIN_KIWAME = 'D-TB04/015';
const IMANOTSURUGI_KIWAME = 'D-TB04/032';
const MONOYOSHI_KIWAME = 'D-TB04/033';
const TAIKOGANE_KIWAME = 'D-TB04/034';
const SHICHISEIKEN = 'D-TB04/036';
const NIKKARI_KIWAME = 'D-TB04/046';
const NAMAZUO_KIWAME = 'D-TB04/047';
const ATSUSHI_KIWAME = 'D-TB04/048';
const MIDARE_KIWAME = 'D-TB04/049';
const GOKOTAI_KIWAME = 'D-TB04/050';
const AIZEN_KIWAME = 'D-TB04/051';
const SAYO_KIWAME = 'D-TB04/052';
const URASHIMA_KIWAME = 'D-TB04/053';
const HYUUGA_KIWAME = 'D-TB04/054';
const HONEBAMI_KIWAME = 'D-TB04/072';
const HIRANO_KIWAME = 'D-TB04/073';
const GOTOU_KIWAME = 'D-TB04/074';
const SHINANO_KIWAME = 'D-TB04/075';
const MAEDA_KIWAME = 'D-TB04/076';
const AKITA_KIWAME = 'D-TB04/077';
const HAKATA_KIWAME = 'D-TB04/078';
const YAGEN_KIWAME = 'D-TB04/079';
const FUDOU_KIWAME = 'D-TB04/080';
const HANJIN = 'D-TB04/081';
const HOUCHOU_KIWAME = 'D-TB04/082';
const MOURI_KIWAME = 'D-TB04/083';
/** In Ceremonial Attire. */
const HORIKAWA_ATTIRE = 'DZ-TB02/028';
const SHICHISEIKEN_ATTIRE = 'DZ-TB02/037';
const KENSHIN_ATTIRE = 'DZ-TB02/052';
const HANJIN_ATTIRE = 'DZ-TB02/058';
const HONEBAMI_ATTIRE = 'DZ-TB02/076';
const SHINANO_ATTIRE = 'DZ-TB02/080';
const AKITA_ATTIRE = 'DZ-TB02/082';
const MIDARE_ATTIRE = 'DZ-TB02/083';
const AIZEN_ATTIRE = 'DZ-TB02/087';
const FUDOU_ATTIRE = 'DZ-TB02/098';
const CHIGANEMARU_ATTIRE = 'DZ-TB02/113';
const TAIKOU_ATTIRE = 'DZ-TB02/114';
/** Trigger units. */
const [DRAW, CRITICAL] = ['D-TB01/052', 'D-TB01/053'];
/** An Uchigatana, a Tachi, and an Ootachi to be boosted. */
const [IZUMINOKAMI, CHIYOGANEMARU, ISHIKIRIMARU] = ['D-TB01/019', 'D-TB01/083', 'D-TTD01/005'];

/** Vanguards with the crest of the Tantou, of the Wakizashi, and of the Tachi. The last one is Ichigo Hitofuri. */
const WITH_TANTOU: SideSetup = { V: 'D-TB04/073/changed', crest: ['D-TB04/093'] };
const WITH_WAKIZASHI: SideSetup = { V: 'D-TB04/072/changed', crest: ['D-TB04/094'] };
const WITH_ICHIGO: SideSetup = { V: 'D-TB04/008/changed', crest: ['D-TB04/095'] };

const attackWith = (me: SideSetup, opp: SideSetup = { hand: 1 }, boost = true): Scenario =>
  scenario({ me, opp }).battle().attack('FL', 'V', boost);
const powers = (t: Scenario, ...circles: Circle[]): number[] => circles.map((c) => t.me.power(c));

describe('Monoyoshi Sadamune', () => {
  const check = (circle: 'FL' | 'BL', top: string): Scenario =>
    scenario({ me: { [circle]: MONOYOSHI, FR: G2, deck: [top, G1, G1] } })
      .battle()
      .attack('V', 'V')
      .noGuard();

  test('gets twice the power of your triggers in the back row', () => {
    expect(check('BL', DRAW).trigger('BL').me.power('BL')).toBe(27_000);
    expect(check('FL', DRAW).trigger('FL').me.power('FL')).toBe(17_000);
    // An [Over] trigger is one as well.
    expect(check('BL', 'D-TTD01/016').trigger('BL').me.power('BL')).toBe(200_007_000);
  });

  test('gets no more of anything else', () => {
    const t = scenario({ me: { BL: MONOYOSHI, FL: 'D-TB01/084' } })
      .act('FL')
      .pick('BL');
    expect(t.me.power('BL')).toBe(12_000);
  });
});

test('Taikogane Sadamune calls up to two cards, and draws for two', () => {
  const callWith = (hand: string[], V = G3): Scenario =>
    scenario({ me: { V, hand: [TAIKOGANE, ...hand], deck: [G3], damage: 1 } }).call(TAIKOGANE, 'BL');
  const two = callWith([G1, G2, G0]).yes().pick(G1, G2).to('FL').to('FR');
  expect([two.me.at('FL'), two.me.at('FR'), two.me.zone('hand')]).toEqual([G1, G2, [G0, G3]]);
  const one = callWith([G1, G2]).yes().pick(G1).to('FL');
  expect([one.me.at('FL'), one.me.zone('hand')]).toEqual([G1, [G2]]);
  callWith([G1, G2], G2).expect('main');
});

describe('Horikawa Kunihiro', () => {
  const me = { BL: HORIKAWA, soul: 1, hand: [G0], deck: [G2] };

  test('swaps a card in your hand as it boosts an Uchigatana, and helps Izuminokami Kanesada', () => {
    const t = attackWith({ ...me, FL: IZUMINOKAMI }).yes();
    expect([t.attacking, t.me.zone('hand'), t.me.power('BL')]).toEqual([23_000, [G2], 13_000]);
    const other = attackWith({ ...me, FL: 'D-TB01/076' }).yes();
    expect([other.attacking, other.me.zone('hand')]).toEqual([18_000, [G2]]);
  });

  test('does nothing for a Tachi', () => {
    attackWith({ ...me, FL: CHIYOGANEMARU }).expect('guard');
  });
});

test('Kenshin Kagemitsu goes into soul for a card and a little power', () => {
  const t = attackWith({ FL: G2, BL: KENSHIN, FR: G2, deck: [G0], damage: 1 }, {})
    .yes()
    .pick('FR');
  expect([t.me.zone('hand'), t.me.power('FR'), t.me.zone('soul')]).toEqual([[G0], 12_000, [KENSHIN]]);
});

test('Hyuuga Masamune looks at the top card next to a grade 3 vanguard', () => {
  const callWith = (V: string): Scenario =>
    scenario({ me: { V, hand: [HYUUGA], deck: [G0, G2] } }).call(HYUUGA, 'BL');
  expect(callWith(G3).pick(G0).me.zone('deck')[0]).toBe(G2);
  expect(callWith(G3).pick().me.zone('deck')[0]).toBe(G0);
  callWith(G2).expect('main');
});

test('Hakusanyoshimitsu protects a unit, and costs a card if two are left', () => {
  const guardWith = (hand: string[]): Scenario =>
    scenario({ active: 'opp', me: { hand: [HAKUSAN, ...hand] } })
      .battle()
      .attack('V', 'V')
      .guard(HAKUSAN);
  const two = guardWith([G0, G1]).pick(G0);
  expect(two.expect('guard').targets[0]).toMatchObject({ cannotBeHit: true });
  expect(two.me.zone('hand')).toEqual([G1]);
  two.noGuard().until('battle', 'main');
  expect(two.me.count('damage')).toBe(0);
  expect(guardWith([G1]).expect('guard').hand).toHaveLength(1);
});

test('Hizen Tadahiro retires a unit if one of the back row has been retired', () => {
  const MUTSUNOKAMI = 'D-TB01/007';
  const me = { V: MUTSUNOKAMI, FL: G3, BL: HIZEN, damage: 1 };
  const t = scenario({ me, opp: { BL: G1, FR: G2 } });
  t.battle().attack('V', 'V').yes().until('battle');
  t.attack('FL', 'V', true).noGuard();
  expect([t.opp.at('BL'), t.opp.at('FR')]).toEqual([null, null]);
  const nobody = attackWith({ FL: G3, BL: HIZEN }, { FR: G2 }).noGuard();
  expect(nobody.opp.at('FR')).toBe(G2);
});

test('Namazuo and Honebami Toushirou, and Chiganemaru, call their brothers from drop', () => {
  for (const [called, brother] of [
    [NAMAZUO, HONEBAMI],
    [HONEBAMI, NAMAZUO],
    [CHIGANEMARU, CHIYOGANEMARU],
  ] as const) {
    const t = scenario({ me: { hand: [called], drop: [G1, brother], damage: 2 } });
    t.call(called, 'FL').yes().to('FR').expect('main');
    expect([t.me.at('FR'), t.me.zone('drop'), t.me.faceUpDamage]).toEqual([brother, [G1], 1]);
  }
});

test('Shinano Toushirou goes into soul to retire a unit when the attack it boosted hits', () => {
  const me = { FL: G3, BL: SHINANO, damage: 1 };
  const t = attackWith(me, { BL: G1 }).yes();
  expect([t.opp.at('BL'), t.me.zone('soul'), t.me.faceUpDamage]).toEqual([null, [SHINANO], 0]);
  attackWith({ ...me, FL: G0 }, { BL: G1 }).expect('battle');
});

test('Houchou Toushirou is stronger in your turn with another Toushirou', () => {
  const power = (BR: string, active: 'me' | 'opp' = 'me'): number =>
    scenario({ active, me: { BL: HOUCHOU, BR } }).me.power('BL');
  expect([power(DRAW), power(G1), power(DRAW, 'opp')]).toEqual([10_000, 5000, 5000]);
});

describe('Aizen Kunitoshi', () => {
  const me = { BL: AIZEN, FR: CHIYOGANEMARU, BR: G1, damage: 1 };

  test('returns an Ootachi or a Tachi to your hand after it has boosted an Ootachi', () => {
    const t = attackWith({ ...me, FL: ISHIKIRIMARU }, {}).yes();
    expect(t.ids(t.expect('cards').from)).toEqual([ISHIKIRIMARU, CHIYOGANEMARU]);
    t.pick('FL');
    expect([t.me.zone('hand'), t.me.at('FL'), t.me.zone('soul')]).toEqual([[ISHIKIRIMARU], null, [AIZEN]]);
  });

  test('does nothing after it has boosted another unit', () => {
    attackWith({ ...me, FL: CHIYOGANEMARU }, {}).expect('battle');
  });
});

test('Sayo Samonji wants three other units to rest', () => {
  const attack = (rested: Circle[]): Scenario =>
    scenario({ me: { FL: SAYO, FR: G2, BL: G1, BC: G1, rested, soul: 1 }, opp: { hand: 1 } })
      .battle()
      .attack('FL', 'V');
  expect(attack(['FR', 'BL', 'BC']).yes().attacking).toBe(13_000);
  attack(['FR', 'BL']).expect('guard');
});

test('Urashima Kotetsu is stronger with a unit in its column', () => {
  const power = (me: SideSetup): number => scenario({ active: 'opp', me }).me.power('BL');
  expect([power({ BL: URASHIMA, FL: G2 }), power({ BL: URASHIMA, FR: G2 })]).toEqual([10_000, 5000]);
});

test('Kotegirigou moves to (GC) when your vanguard is attacked', () => {
  const me = { BL: KOTEGIRIGOU, soul: 1, hand: 1 };
  const t = scenario({ active: 'opp', me }).battle().attack('V', 'V').yes();
  expect([t.defending, t.me.at('BL'), t.me.count('soul')]).toEqual([18_000, null, 0]);
  const rear = scenario({ active: 'opp', me: { ...me, FL: G2 } });
  rear.battle().attack('V', 'FL').expect('guard');
});

test('Chatannakiri helps another unit, and gets a damage card back for its family', () => {
  const callFor = (FL: string): Scenario =>
    scenario({ me: { FL, hand: [CHATANNAKIRI], soul: 2, spent: 1 } })
      .call(CHATANNAKIRI, 'BL')
      .yes()
      .pick('FL');
  const family = callFor(CHIYOGANEMARU);
  expect([family.me.power('FL'), family.me.faceUpDamage]).toEqual([15_000, 1]);
  const other = callFor(G2);
  expect([other.me.power('FL'), other.me.faceUpDamage]).toEqual([15_000, 0]);
});

test('Taikou Samonji is stronger in the turn in which your vanguard is placed', () => {
  const t = scenario({ phase: 'ride', me: { V: G2, hand: [G3], BL: TAIKOU } }).ride(G3);
  expect(t.me.power('BL')).toBe(10_000);
});

describe('the trigger units', () => {
  const check = (id: string, me: SideSetup = {}): Scenario =>
    scenario({ me: { FL: G2, deck: [id, G1, G1], ...me }, opp: { damage: 2, deck: 30 } })
      .battle()
      .attack('V', 'V')
      .noGuard();

  test.each(['D-TTD01/013', 'D-TB01/052', 'D-TB01/055'])('%s draws', (id) => {
    const t = check(id).trigger('FL').until('battle');
    expect([t.me.power('FL'), t.me.count('hand')]).toEqual([20_000, 3]);
  });

  test.each(['D-TTD01/012', 'D-TB01/053'])('%s gives critical', (id) => {
    const t = check(id).trigger('FL', 'V');
    expect([t.me.power('FL'), t.me.critical('V')]).toEqual([20_000, 2]);
  });

  test.each(['D-TTD01/014', 'D-TB01/056'])('%s strengthens the front row', (id) => {
    expect(powers(check(id, { BL: G1 }).until('battle'), 'V', 'FL', 'BL')).toEqual([23_000, 20_000, 8000]);
  });

  test.each(['D-TTD01/015', 'D-TB01/057', 'D-TB01/078'])('%s heals', (id) => {
    const t = check(id, { damage: 2 }).trigger('FL').until('battle');
    expect([t.me.power('FL'), t.me.count('damage')]).toEqual([20_000, 1]);
  });
});

test('Imanotsurugi discards a card to protect a unit', () => {
  const t = scenario({ active: 'opp', me: { hand: [IMANOTSURUGI, G0, G1] } });
  t.battle().attack('V', 'V').guard(IMANOTSURUGI).yes().pick(G0);
  expect(t.expect('guard').targets[0]).toMatchObject({ cannotBeHit: true });
  expect([t.me.zone('hand'), t.me.zone('drop')]).toEqual([[G1], [G0]]);
});

test('Fudou Yukimitsu is stronger if it puts the top card under the deck', () => {
  const look = (): Scenario => scenario({ me: { FL: FUDOU, deck: [G0, G2], damage: 2 } }).act('FL');
  const under = look().pick(G0);
  expect([under.me.power('FL'), under.me.zone('deck')[0]]).toEqual([10_000, G2]);
  expect(under.canAct('FL')).toBe(false);
  expect(look().pick().me.power('FL')).toBe(8000);
});

describe('Horikawa Kunihiro Kiwame', () => {
  const KASHUU = 'D-TTD01/001';

  test('calls an Izuminokami Kanesada from the deck, and strengthens it in its column', () => {
    const me = { V: KASHUU, hand: [HORIKAWA_KIWAME], deck: [G2, 'D-TB04/011', IZUMINOKAMI] };
    const t = scenario({ me: { ...me, damage: 1, spent: 2 } })
      .call(HORIKAWA_KIWAME, 'BL')
      .yes();
    expect(t.ids(t.expect('cards').from)).toEqual(['D-TB04/011', IZUMINOKAMI]);
    t.pick(IZUMINOKAMI).to('FL');
    expect(t.me.power('FL')).toBe(15_000);
    scenario({ me: { ...me, V: G2, damage: 1 } })
      .call(HORIKAWA_KIWAME, 'BL')
      .expect('main');
  });

  test('helps nobody who comes from hand or to another column, and wants three damage', () => {
    const me = { V: KASHUU, BL: HORIKAWA_KIWAME, drop: ['D-TB04/025'], hand: [G2] };
    const callTo = (circle: 'FL' | 'FR', more: SideSetup): number =>
      scenario({ me: { ...me, ...more } })
        .act('D-TB04/025')
        .to(circle)
        .until('main')
        .me.power(circle);
    // Yamabushi Kunihiro Kiwame gives itself 5000, because it comes from drop.
    expect(callTo('FL', { damage: 3 })).toBe(20_000);
    expect(callTo('FR', { damage: 3 })).toBe(15_000);
    expect(callTo('FL', { damage: 2 })).toBe(15_000);
    expect(callTo('FL', { V: G3, damage: 3 })).toBe(15_000);
    expect(
      scenario({ me: { ...me, damage: 3 } })
        .call(G2, 'FL')
        .me.power('FL'),
    ).toBe(10_000);
  });
});

describe('Kenshin Kagemitsu Kiwame', () => {
  test('strengthens the unit in front of it in your turn', () => {
    const me = { BL: KENSHIN_KIWAME, FL: G2, FR: G2 };
    expect(powers(scenario({ me }), 'FL', 'FR', 'V')).toEqual([12_000, 10_000, 13_000]);
    expect(powers(scenario({ me: { BC: KENSHIN_KIWAME } }), 'V')).toEqual([15_000]);
    expect(powers(scenario({ me, active: 'opp' }), 'FL')).toEqual([10_000]);
    expect(powers(scenario({ me: { FL: KENSHIN_KIWAME } }), 'FL')).toEqual([8000]);
  });

  test('finds another copy of your vanguard for a card from hand', () => {
    const me = { V: ISHIKIRIMARU, hand: [KENSHIN_KIWAME, G0], damage: 1, deck: [G3, ISHIKIRIMARU] };
    const t = scenario({ me }).call(KENSHIN_KIWAME, 'BL').yes().pick(ISHIKIRIMARU);
    expect([t.me.zone('hand'), t.me.zone('drop'), t.me.faceUpDamage]).toEqual([[ISHIKIRIMARU], [G0], 0]);
  });
});

describe('Imanotsurugi Kiwame', () => {
  const me = { FL: G2, BL: IMANOTSURUGI_KIWAME, soul: 1 };

  test('strengthens your vanguard, and boosts better if that is Iwatooshi', () => {
    const t = attackWith(me).yes();
    expect([t.attacking, t.me.power('V')]).toEqual([18_000, 18_000]);
    const iwatooshi = attackWith({ ...me, V: 'D-TB04/016' }).yes();
    expect([iwatooshi.attacking, iwatooshi.me.power('V')]).toEqual([23_000, 18_000]);
  });

  test('retires with three damage to turn a damage card up', () => {
    const t = attackWith({ ...me, soul: 0, spent: 3 }, {}).yes();
    expect([t.me.at('BL'), t.me.zone('drop'), t.me.faceUpDamage]).toEqual([null, [IMANOTSURUGI_KIWAME], 1]);
    attackWith({ ...me, soul: 0, spent: 2 }, {}).expect('battle');
  });
});

test('Monoyoshi Sadamune Kiwame intercepts from the back row with three damage', () => {
  const guardWith = (damage: number): Scenario =>
    scenario({ active: 'opp', me: { BL: MONOYOSHI_KIWAME, hand: 1, damage } })
      .battle()
      .attack('V', 'V');
  const t = guardWith(3).guard('BL');
  expect([t.me.shield, t.me.at('BL')]).toEqual([10_000, null]);
  expect(guardWith(2).expect('guard').intercept).toEqual([]);
});

describe('Taikogane Sadamune Kiwame', () => {
  const me = { FL: 'D-TB01/005', BL: TAIKOGANE_KIWAME, drop: [G3, G2] };

  test('puts a low card from drop into soul as it boosts next to Shokudaikiri Mitsutada', () => {
    const t = attackWith(me);
    expect([t.attacking, t.me.zone('soul'), t.me.zone('drop')]).toEqual([20_000, [G2], [G3]]);
    const other = attackWith({ ...me, FL: G2 });
    expect([other.attacking, other.me.count('soul')]).toEqual([18_000, 0]);
    // Without such a card it is still stronger itself (1.3.2).
    expect(attackWith({ ...me, drop: [G3] }).attacking).toBe(20_000);
  });

  test('strengthens Ookurikara that attacks alone', () => {
    const attack = (more: SideSetup, boost: boolean): number =>
      attackWith({ ...me, FL: 'D-TB01/023', ...more }, { hand: 1 }, boost).attacking;
    expect([attack({}, false), attack({}, true)]).toEqual([15_000, 18_000]);
    expect(attack({ BL: undefined, FR: TAIKOGANE_KIWAME }, false)).toBe(10_000);
  });
});

describe('Shichiseiken', () => {
  const reveal = (opp: SideSetup = {}): Scenario =>
    scenario({ me: { FL: G2, deck: [SHICHISEIKEN, G1, G1, G1, G1, G1] }, opp: { deck: 30, ...opp } })
      .battle()
      .attack('V', 'V')
      .noGuard();

  test('gives your vanguard critical and another drive check', () => {
    const t = reveal().trigger('FL').choose(0);
    t.until('battle');
    // Three checks: this card is removed, and it draws one.
    expect([t.me.count('hand'), t.me.zone('removed'), t.opp.count('damage')]).toEqual([3, [SHICHISEIKEN], 2]);
  });

  test('has a rear-guard check the deck as it attacks, with more critical', () => {
    const t = reveal().trigger('FL').choose(1).until('battle');
    const before = t.me.count('hand');
    expect([t.me.critical('FL'), t.opp.count('damage')]).toEqual([2, 1]);
    t.attack('FL', 'V').until('main');
    expect([t.me.count('hand'), t.opp.count('damage')]).toEqual([before + 1, 3]);
  });
});

describe('Nikkari Aoe Kiwame', () => {
  test('draws and goes onto the deck after it has boosted, with the crest', () => {
    const me = { ...WITH_WAKIZASHI, FL: G2, BL: NIKKARI_KIWAME, soul: 1, deck: [G0] };
    const t = attackWith(me, {}).yes();
    expect([t.me.zone('hand'), t.me.zone('deck')[0], t.me.at('BL')]).toEqual([[G0], NIKKARI_KIWAME, null]);
    attackWith({ FL: G2, BL: NIKKARI_KIWAME, soul: 1 }, {}).expect('battle');
  });

  test('guards well with five damage', () => {
    const guardWith = (damage: number): number =>
      scenario({ active: 'opp', me: { hand: [NIKKARI_KIWAME, G1], damage } })
        .battle()
        .attack('V', 'V')
        .guard(NIKKARI_KIWAME).me.shield;
    expect([guardWith(4), guardWith(5)]).toEqual([5000, 15_000]);
  });
});

describe('Namazuo Toushirou Kiwame', () => {
  const me = { FL: 'D-TB01/076', BL: NAMAZUO_KIWAME, soul: 2, drop: [G0] };

  test('exchanges a damage card for one from drop as it boosts an Uchigatana', () => {
    const t = attackWith({ ...me, damage: [G3], spent: 1 })
      .yes()
      .pick(G0)
      .pick(G1);
    expect([t.attacking, t.me.zone('damage'), t.me.faceUpDamage]).toEqual([18_000, [G3, G0], 2]);
    attackWith({ ...me, FL: CHIYOGANEMARU, spent: 1 }).expect('guard');
  });

  test('may do so with five damage', () => {
    const t = attackWith({ ...me, spent: 5 })
      .yes()
      .pick(G0)
      .pick(G1);
    expect([t.match.game.over, t.me.count('damage'), t.me.faceUpDamage]).toEqual([false, 5, 1]);
  });
});

test('Atsushi Toushirou Kiwame stays stronger until the end of the next turn', () => {
  const t = attackWith({ FL: ATSUSHI_KIWAME, deck: 30 }, { hand: 1, deck: 30 }, false);
  expect(t.attacking).toBe(13_000);
  t.noGuard().endTurn().until('main');
  expect([t.active, t.me.power('FL')]).toEqual(['opp', 13_000]);
  t.endTurn().until('main');
  expect([t.active, t.me.power('FL')]).toEqual(['me', 8000]);
  expect(attackWith({ V: G2, FL: ATSUSHI_KIWAME }, { hand: 1 }, false).attacking).toBe(8000);
});

test('Midare Toushirou Kiwame helps another attacker once a turn', () => {
  const t = attackWith({ FL: G2, BL: MIDARE_KIWAME, FR: G2, soul: [G0, G1] }, { hand: 1 }, false)
    .yes()
    .pick(G0);
  expect(t.attacking).toBe(15_000);
  expect(t.noGuard().attack('FR', 'V').attacking).toBe(10_000);
  attackWith({ FL: MIDARE_KIWAME, soul: 1 }, { hand: 1 }, false).expect('guard');
});

test('Gokotai Kiwame puts the top two cards where you want them', () => {
  const me = { hand: [GOKOTAI_KIWAME], deck: [G0, G2, G3], damage: 1 };
  const call = (): Scenario => scenario({ me }).call(GOKOTAI_KIWAME, 'BL').yes();
  const one = call().pick(G2);
  expect([one.me.zone('deck')[0], one.me.zone('deck')[1], one.me.zone('deck').at(-1)]).toEqual([G2, G3, G0]);
  const none = call().pick().until('main');
  expect([none.me.zone('deck')[0], none.me.zone('deck').slice(-2).sort()]).toEqual([G3, [G0, G2]]);
  scenario({ me: { ...me, V: G2 } })
    .call(GOKOTAI_KIWAME, 'BL')
    .expect('main');
});

test('Aizen Kunitoshi, Honebami Toushirou, and Fudou Yukimitsu Kiwame boost better', () => {
  const boosted = (FL: string, BL: string): Scenario => attackWith({ FL, BL, soul: 1 }, { hand: 1 });
  expect([boosted(G2, AIZEN_KIWAME).attacking, boosted(G1, AIZEN_KIWAME).attacking]).toEqual([
    23_000, 16_000,
  ]);
  const UCHIGATANA = 'D-TB01/076';
  expect(boosted(UCHIGATANA, HONEBAMI_KIWAME).attacking).toBe(23_000);
  expect(boosted(CHIYOGANEMARU, HONEBAMI_KIWAME).attacking).toBe(18_000);
  expect(boosted(UCHIGATANA, FUDOU_KIWAME).yes().pick().attacking).toBe(23_000);
  expect(boosted(CHIYOGANEMARU, FUDOU_KIWAME).yes().pick().attacking).toBe(18_000);
  boosted(G1, FUDOU_KIWAME).expect('guard');
});

test('Sayo Samonji Kiwame retires a front row unit for a trigger unit in your drive check', () => {
  const check = (top: string): Scenario =>
    scenario({ me: { BL: SAYO_KIWAME, FR: G2, soul: 1, deck: [top, G1] }, opp: { FL: G2, BL: G1 } })
      .battle()
      .attack('V', 'V')
      .noGuard();
  const t = check(CRITICAL);
  t.until('option').yes();
  expect([t.opp.at('FL'), t.opp.at('BL'), t.me.count('soul')]).toEqual([null, G1, 0]);
  check(G2).expect('battle');
  // An [Over] trigger that is an order is no unit.
  const over = check('D-TTD01/016').trigger('FR').until('battle');
  expect(over.opp.at('FL')).toBe(G2);
});

describe('Urashima Kotetsu Kiwame', () => {
  const KOKINDENJU = 'D-TB01/046';
  const me = { FL: G2, BL: URASHIMA_KIWAME, FR: KOKINDENJU, damage: 1, soul: 1 };

  test('stands along with another rear-guard', () => {
    const t = scenario({ me: { ...me, rested: ['FL', 'BL'] } })
      .act('FR')
      .pick('FL')
      .yes();
    expect([t.me.rested('FL'), t.me.rested('BL'), t.me.count('soul')]).toEqual([false, false, 0]);
  });

  test('does not stand for itself, in the front row, or in the stand phase', () => {
    const resting: SideSetup = { ...me, rested: ['FL', 'BL'] };
    scenario({ me: resting }).act('FR').pick('BL').expect('main');
    const front = { ...resting, FL: URASHIMA_KIWAME, BL: G1 };
    scenario({ me: front }).act('FR').pick('BL').expect('main');
    const t = scenario({ active: 'opp', turn: 5, me: resting }).endTurn().until('ride');
    expect(t.me.count('soul')).toBe(1);
  });
});

test('Hyuuga Masamune Kiwame looks at the top card before your vanguard has attacked', () => {
  const me = { FL: G2, BL: HYUUGA_KIWAME, deck: [G0, G2] };
  const under = attackWith(me).pick(G0);
  expect([under.attacking, under.me.zone('deck')[0]]).toEqual([20_000, G2]);
  expect(attackWith(me).pick().attacking).toBe(18_000);
  const late = scenario({ me, opp: { hand: 1 } })
    .battle()
    .attack('V', 'V')
    .noGuard()
    .until('battle');
  late.attack('FL', 'V', true).expect('guard');
});

test('Hirano Toushirou Kiwame swaps a card if you like', () => {
  const call = (): Scenario =>
    scenario({ me: { hand: [HIRANO_KIWAME, G0], deck: [G2] } }).call(HIRANO_KIWAME, 'BL');
  const t = call().yes().pick(G0);
  expect([t.me.zone('hand'), t.me.zone('drop')]).toEqual([[G2], [G0]]);
  expect(call().no().me.zone('hand')).toEqual([G0]);
});

test('Gotou Toushirou Kiwame can pay for power again and again', () => {
  const t = scenario({ me: { FL: GOTOU_KIWAME, soul: 4 } })
    .act('FL')
    .until('main')
    .act('FL')
    .until('main');
  expect([t.me.power('FL'), t.me.count('soul')]).toEqual([18_000, 0]);
});

test('Shinano Toushirou Kiwame goes into soul for a card and a unit of your opponent', () => {
  const t = attackWith({ FL: SHINANO_KIWAME, FR: 'D-TB01/084', damage: 1 }, { V: G1, BL: G0 }, false).yes();
  expect([t.me.count('hand'), t.opp.at('BL'), t.me.zone('soul')]).toEqual([1, null, [SHINANO_KIWAME]]);
});

test('Maeda Toushirou Kiwame draws when it is discarded in your turn', () => {
  const me = { hand: [MAEDA_KIWAME, 'D-TB01/028'], deck: [G0, G2], damage: 1, soul: 1 };
  const t = scenario({ me }).call('D-TB01/028', 'FL').yes().yes();
  expect([t.me.zone('hand'), t.me.faceUpDamage, t.me.count('soul')]).toEqual([[G0, G2], 0, 0]);
  const guard = scenario({ active: 'opp', me: { ...me, hand: [IMANOTSURUGI, MAEDA_KIWAME, G1] } });
  guard.battle().attack('V', 'V').guard(IMANOTSURUGI).yes().pick(MAEDA_KIWAME).expect('guard');
});

test('Akita Toushirou Kiwame discards a card to turn a damage card up', () => {
  const t = scenario({ me: { hand: [AKITA_KIWAME, G0], spent: 1 } })
    .call(AKITA_KIWAME, 'BL')
    .yes();
  expect([t.me.zone('drop'), t.me.faceUpDamage]).toEqual([[G0], 1]);
});

describe('Hakata Toushirou Kiwame', () => {
  test('leaves your opponent only grade 0 cards against the rear-guard it boosts', () => {
    const guarding = (me: SideSetup, boost = true): string[] => {
      const t = attackWith({ FL: G3, BL: HAKATA_KIWAME, ...me }, { hand: [G0, G1, G2] }, boost);
      return t.ids(t.expect('guard').hand);
    };
    expect(guarding(WITH_TANTOU)).toEqual([G0]);
    expect(guarding({})).toEqual([G0, G1, G2]);
    expect(guarding(WITH_TANTOU, false)).toEqual([G0, G1, G2]);
    const vanguard = scenario({ me: { ...WITH_TANTOU, BC: HAKATA_KIWAME }, opp: { hand: [G0, G1, G2] } });
    expect(vanguard.battle().attack('V', 'V', true).expect('guard').hand).toHaveLength(3);
  });

  test('draws when the attack it boosted hits a vanguard', () => {
    const t = attackWith({ FL: G3, BL: HAKATA_KIWAME, damage: 1, soul: 1 }, {}).yes();
    expect([t.me.count('hand'), t.me.faceUpDamage, t.me.count('soul')]).toEqual([1, 0, 0]);
  });
});

test('Yagen Toushirou Kiwame rests to put two of its brothers from drop into soul', () => {
  const drop = [DRAW, G1, 'D-TTD01/015', CRITICAL];
  const t = scenario({ me: { hand: [YAGEN_KIWAME], drop } })
    .call(YAGEN_KIWAME, 'BL')
    .yes();
  expect(t.ids(t.expect('cards').from)).toEqual([DRAW, 'D-TTD01/015', CRITICAL]);
  t.pick(DRAW, 'D-TTD01/015');
  expect([t.me.zone('soul'), t.me.rested('BL')]).toEqual([[DRAW, 'D-TTD01/015'], true]);
});

test('Hanjin goes into soul when a back row unit of your opponent is retired', () => {
  const me = { BL: HANJIN, FL: G2, FR: 'D-TB04/041', damage: 3 };
  const attack = (opp: SideSetup): Scenario =>
    scenario({ me, opp: { hand: 1, ...opp } })
      .battle()
      .attack('FR', 'V')
      .yes();
  const t = attack({ BR: G1 }).yes().pick('FL');
  expect([t.opp.at('BR'), t.me.power('FL'), t.me.zone('soul')]).toEqual([null, 20_000, [HANJIN]]);
  attack({ FR: G1 }).expect('guard');
});

test('Houchou Toushirou Kiwame counts its family', () => {
  const me = { BL: HOUCHOU_KIWAME, FL: 'D-TB01/012', FR: 'D-TTD01/015', BR: HOUCHOU_KIWAME, BC: G1 };
  expect(powers(scenario({ me, active: 'opp' }), 'BL', 'BR')).toEqual([13_000, 13_000]);
});

test('Mouri Toushirou Kiwame helps those who are behind', () => {
  const guardWith = (V: string): Scenario =>
    scenario({ active: 'opp', me: { V, hand: [MOURI_KIWAME, G1], spent: 1 } })
      .battle()
      .attack('V', 'V')
      .guard(MOURI_KIWAME);
  const behind = guardWith(G2);
  expect([behind.me.shield, behind.me.faceUpDamage]).toEqual([10_000, 1]);
  const even = guardWith(G3);
  expect([even.me.shield, even.me.faceUpDamage]).toEqual([5000, 0]);
});

describe('Heishishourinken', () => {
  const HEISHISHOURINKEN = 'DZ-TB02/020';
  const me = { FL: G2, damage: [G1, G2], deck: [HEISHISHOURINKEN] };

  test('heals a card, and gives your vanguard drive or a rear-guard critical', () => {
    const check = (gift: string): unknown[] => {
      const t = scenario({ me }).battle().attack('V', 'V').until('option').choose(gift).pick(G1);
      return [t.me.zone('damage'), t.me.count('hand'), t.me.critical('FL')];
    };
    // The trigger draws a card itself, and all other cards in hand come from a drive check.
    expect([check('drive'), check('Critical')]).toEqual([
      [[G2], 3, 1],
      [[G2], 2, 2],
    ]);
  });

  test('does neither in a damage check', () => {
    scenario({ active: 'opp', me }).battle().attack('V', 'V').until('option', 'battle').expect('battle');
  });
});

test('Horikawa Kunihiro Ceremonial Attire leaves soul to strengthen Izuminokami Kanesada', () => {
  const begin = (damage: number): Scenario =>
    scenario({ me: { FL: IZUMINOKAMI, FR: G2, soul: [HORIKAWA_ATTIRE], damage } });
  const t = begin(3).act(HORIKAWA_ATTIRE);
  expect([t.me.power('FL'), t.me.zone('drop')]).toEqual([15_000, [HORIKAWA_ATTIRE]]);
  expect(begin(2).canAct(HORIKAWA_ATTIRE)).toBe(false);
});

describe('Shichiseiken Ceremonial Attire', () => {
  const FORGE = 'D-TB04/091';
  const me = { hand: [SHICHISEIKEN_ATTIRE, G1], deck: [G2, FORGE] };

  test('discards a set order from the deck, which can be played from drop in that turn', () => {
    const call = (): Scenario => scenario({ me }).call(SHICHISEIKEN_ATTIRE, 'FL').yes().pick(FORGE);
    const t = call();
    expect(t.me.zone('drop')).toEqual([G1, FORGE]);
    expect(t.play(FORGE).me.zone('order')).toEqual([FORGE]);
    const later = call().endTurn().until('main').endTurn().until('main');
    expect([later.active, later.expect('main').order]).toEqual(['me', []]);
  });

  test('also does so when a Forge calls it, but not once an order has been played in the turn', () => {
    const forged = { order: [FORGE], drop: [G0], hand: [G1], deck: [SHICHISEIKEN_ATTIRE, FORGE] };
    const t = scenario({ me: forged }).act(FORGE).to('FL').yes().pick(FORGE);
    expect(t.me.zone('drop')).toEqual([G1, FORGE]);
    scenario({ me: { ...me, hand: [SHICHISEIKEN_ATTIRE, G1, FORGE] } })
      .play(FORGE)
      .call(SHICHISEIKEN_ATTIRE, 'FL')
      .expect('main');
  });
});

test('Kenshin Kagemitsu Ceremonial Attire prevents intercepting, and with the crest single guards', () => {
  const begin = (more: SideSetup): Scenario => {
    const me = { hand: [KENSHIN_ATTIRE], soul: 1, damage: 1, ...more };
    return scenario({ me, opp: { FL: G2, hand: [G0, G0] } })
      .call(KENSHIN_ATTIRE, 'FL')
      .yes();
  };
  const attack = (t: Scenario, from: Circle): unknown[] => {
    const { intercept, atLeast } = t.battle().attack(from, 'V').expect('guard');
    return [intercept, atLeast];
  };
  expect(attack(begin({}), 'V')).toEqual([[], 1]);
  expect(attack(begin(WITH_TANTOU).yes(), 'V')).toEqual([[], 2]);
  expect(attack(begin(WITH_TANTOU).yes(), 'FL')).toEqual([[], 1]);
});

describe('Hanjin Ceremonial Attire', () => {
  test('guards well with the crest', () => {
    const guard = (more: SideSetup): number =>
      scenario({ active: 'opp', me: { hand: [HANJIN_ATTIRE, G1], ...more } })
        .battle()
        .attack('V', 'V')
        .guard(HANJIN_ATTIRE).me.shield;
    expect([guard(WITH_WAKIZASHI), guard({})]).toEqual([15_000, 5000]);
  });

  test('turns a damage card up and goes onto the deck after it has boosted, once a turn', () => {
    const me = { FL: G2, BL: HANJIN_ATTIRE, FR: G2, BR: HANJIN_ATTIRE, spent: 2 };
    const t = attackWith({ ...me, ...WITH_WAKIZASHI }, {}).yes();
    expect([t.me.faceUpDamage, t.me.zone('deck')[0], t.me.at('BL')]).toEqual([1, HANJIN_ATTIRE, null]);
    t.attack('FR', 'V', true).expect('battle');
    attackWith(me, {}).expect('battle');
  });
});

describe('Honebami Toushirou Ceremonial Attire', () => {
  const me = { FL: HONEBAMI_ATTIRE, BL: NAMAZUO, damage: 3 };

  test('stands its column after Namazuo Toushirou has boosted it', () => {
    const attack = (more: SideSetup): Scenario => attackWith({ ...me, ...more }, {});
    for (const vanguard of [WITH_ICHIGO, WITH_WAKIZASHI]) {
      const t = attack(vanguard).yes();
      expect([t.me.rested('FL'), t.me.rested('BL'), t.me.faceUpDamage]).toEqual([false, false, 2]);
    }
    attack(WITH_TANTOU).expect('battle');
    attack({ ...WITH_ICHIGO, BL: G1 }).expect('battle');
  });

  test('does nothing once an ability has stood another unit in the turn', () => {
    const t = scenario({ me: { ...me, ...WITH_ICHIGO } })
      .battle()
      .attack('V', 'V')
      .until('option')
      .yes();
    expect(t.me.rested('V')).toBe(false);
    t.attack('FL', 'V', true).expect('battle');
  });
});

describe('Shinano Toushirou Ceremonial Attire', () => {
  test('swaps a card in your hand, and is stronger for one of its brothers', () => {
    const CHEST = 'DZ-TB02/165';
    const swap = (card: string, more: SideSetup): unknown[] => {
      const me = { hand: [SHINANO_ATTIRE, card], deck: [G0], ...more };
      const t = scenario({ me }).call(SHINANO_ATTIRE, 'FL').yes();
      return [...t.me.zone('hand'), ...t.me.zone('drop'), t.me.power('FL')];
    };
    expect([
      swap(HONEBAMI, {}),
      swap(HONEBAMI, { order: [CHEST] }),
      swap(G1, { order: [CHEST] }),
      swap(HONEBAMI, { V: G2, order: [CHEST] }),
    ]).toEqual([
      [G0, HONEBAMI, 13_000],
      [G0, HONEBAMI, 18_000],
      [G0, G1, 8000],
      [G0, HONEBAMI, 8000],
    ]);
  });

  test('retires instead of another Toushirou that is hit', () => {
    const attack = (FL: string): Scenario =>
      scenario({ active: 'opp', me: { FL, BL: SHINANO_ATTIRE } })
        .battle()
        .attack('V', 'FL');
    const saved = attack(HONEBAMI).yes();
    expect([saved.me.at('FL'), saved.me.at('BL')]).toEqual([HONEBAMI, null]);
    for (const t of [attack(HONEBAMI).no(), attack(SHINANO_ATTIRE), attack(G1)])
      expect([t.me.at('FL'), t.me.at('BL')]).toEqual([null, SHINANO_ATTIRE]);
  });

  test('also does so for a cost, which has been paid then', () => {
    const me = { V: 'D-BT05/011', FL: HONEBAMI, FR: G2, BL: SHINANO_ATTIRE };
    const t = scenario({ me, opp: { FL: G2 } })
      .act('V')
      .pick(HONEBAMI, G2)
      .yes();
    expect([t.me.at('FL'), t.me.zone('drop'), t.opp.at('FL')]).toEqual([
      HONEBAMI,
      [SHINANO_ATTIRE, G2],
      null,
    ]);
  });
});

test('Akita Toushirou Ceremonial Attire protects its column from the effects of your opponent', () => {
  const RETIRES_COLUMN = 'D-BT10/040';
  const begin = (more: SideSetup): Scenario => {
    const me = { FL: G2, BL: AKITA_ATTIRE, FR: G3, BR: G1, ...more };
    const opp = { hand: [RETIRES_COLUMN, KENSHIN_ATTIRE], damage: 1, soul: 1 };
    return scenario({ active: 'opp', me, opp });
  };
  const retire = (more: SideSetup): unknown[] => {
    const t = begin(more).play(RETIRES_COLUMN).until('main');
    return [t.me.at('FL'), t.me.at('BL')];
  };
  expect([retire(WITH_ICHIGO), retire(WITH_TANTOU), retire({})]).toEqual([
    [G2, AKITA_ATTIRE],
    [G2, AKITA_ATTIRE],
    [null, null],
  ]);
  const t = begin(WITH_ICHIGO).call(KENSHIN_ATTIRE, 'FL').yes();
  expect(t.ids(t.expect('cards').from)).toEqual([G3, G1]);
});

test('Midare Toushirou Ceremonial Attire strengthens five brothers with different names', () => {
  const family = { FL: HONEBAMI, FR: NAMAZUO, BL: MIDARE_ATTIRE, BC: DRAW, BR: 'D-TTD01/015' };
  const begin = (more: SideSetup, active: 'me' | 'opp' = 'me'): number[] =>
    powers(scenario({ active, me: { ...family, ...more } }), 'FL', 'BC', 'V');
  expect([begin({}), begin(WITH_TANTOU), begin(WITH_ICHIGO)]).toEqual([
    [13_000, 10_000, 13_000],
    [13_000, 10_000, 18_000],
    [13_000, 10_000, 18_000],
  ]);
  const none = [8000, 5000, 13_000];
  // Two with the same name, one that is no brother, and the turn of your opponent.
  expect([begin({ FR: HONEBAMI }), begin({ FR: G1 }), begin({}, 'opp')]).toEqual([none, none, none]);
  expect(begin({ V: G2 })).toEqual([8000, 5000, 10_000]);
});

test('Aizen Kunitoshi Ceremonial Attire changes places with Akashi or Hotarumaru, and stands', () => {
  const attack = (BL: string, target: Circle): Scenario =>
    scenario({ me: { FL: AIZEN_ATTIRE, BL, damage: 1 }, opp: { FR: G1 } })
      .battle()
      .attack('FL', target);
  for (const friend of ['D-TB01/059', 'D-TB01/015']) {
    const t = attack(friend, 'FR').pick(friend).yes();
    expect([t.me.at('FL'), t.me.at('BL'), t.me.rested('BL')]).toEqual([friend, AIZEN_ATTIRE, false]);
    attack(friend, 'V').expect('battle');
  }
  attack(G1, 'FR').expect('battle');
});

test('Fudou Yukimitsu Ceremonial Attire keeps a rear-guard on the field even if it is hit', () => {
  const guard = (): Scenario =>
    scenario({ active: 'opp', me: { FL: G1, hand: [FUDOU_ATTIRE], soul: 1 } })
      .battle()
      .attack('V', 'FL')
      .guard(FUDOU_ATTIRE);
  expect([guard().yes().me.at('FL'), guard().no().me.at('FL')]).toEqual([G1, null]);
});

describe('Chiganemaru Ceremonial Attire', () => {
  test('gets the power of Chiyoganemaru in the front row', () => {
    const attack = (more: SideSetup): Scenario =>
      attackWith({ FL: CHIGANEMARU_ATTIRE, soul: 2, ...more }, { hand: 1 }, false);
    expect(attack({ FR: CHIYOGANEMARU }).yes().attacking).toBe(10_000);
    expect(attack({ V: 'D-TB04/068/changed' }).yes().attacking).toBe(13_000);
    expect(attack({ BR: CHIYOGANEMARU }).expect('option').idle).toBe(true);
  });

  test('retires to strengthen Chiyoganemaru that is attacked', () => {
    const attack = (FL: string): Scenario =>
      scenario({ active: 'opp', me: { FL, BL: CHIGANEMARU_ATTIRE, hand: 1 } })
        .battle()
        .attack('V', 'FL');
    const t = attack(CHIYOGANEMARU).yes();
    expect([t.defending, t.me.at('BL')]).toEqual([15_000, null]);
    attack(G2).expect('guard');
  });
});

test('Taikou Samonji Ceremonial Attire stands and moves after it has boosted, once a turn', () => {
  const attack = (damage: number): Scenario =>
    attackWith({ FL: G2, BL: TAIKOU_ATTIRE, FR: G2, soul: 2, damage }, {});
  const t = attack(3).yes().pick(G1).to('BR');
  expect([t.me.at('BL'), t.me.at('BR'), t.me.rested('BR')]).toEqual([null, TAIKOU_ATTIRE, false]);
  t.attack('FR', 'V', true).expect('battle');
  attack(2).expect('battle');
});
