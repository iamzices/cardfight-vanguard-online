import { describe, expect, test } from 'vitest';
import { act } from '#engine/abilities.ts';
import { card } from '../../support/card.ts';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const AMARTINOA = 'D-BT01/022';
const CAIRBRE = 'D-BT07/012';
const TURNARR = 'D-BT08/028';
const TEITHFALLT = 'D-BT11/FFR12';
const AMBITION = 'D-PR/1131';
const SAJESS = 'D-SS05/008';
const BISCOTTI = 'DZ-BT01/011';
const GRAMGRACE = 'DZ-BT06/013';
const COCOA = 'DZ-BT06/015';
const DISSECTION = 'DZ-BT09/014';
const CERRGAON = 'DZ-BT12/Re06';
const MAJESTY = 'D-BT05/004';
const BLADE = 'D-BT05/005';
const DARK = 'D-BT02/046';
const CORDIELA = 'D-SS12/110';
const CRITICAL = 'D-BT01/102';

test('Amartinoa lets rear-guards perform drive checks, even ones called later in the turn', () => {
  const t = scenario({
    me: { V: MAJESTY, BC: CORDIELA, soul: [BLADE, DARK], damage: 1, deck: [AMARTINOA] },
    opp: { hand: 0 },
  });
  // Cordiela calls the two Blasters at the end of the battle, after the over trigger was revealed.
  t.battle().attack('V', 'V', true).until('battle');
  expect(t.me.at('FL')).toBe(BLADE);
  expect(t.me.zone('removed')).toEqual([AMARTINOA]);
  const hand = t.me.count('hand');
  t.attack('FL', 'V').until('battle', 'ride', 'main');
  expect(t.me.count('hand')).toBe(hand + 1);
});

test('Magic of Alteration, Turnarr recovers damage after a boosted attack, with three spent', () => {
  const attack = (spent: number) =>
    scenario({ me: { V: G3, FL: TURNARR, BL: G1, spent }, opp: { hand: 1 } })
      .battle()
      .attack('FL', 'V', true)
      .noGuard();
  const t = attack(3).yes();
  expect([t.me.faceUpDamage, t.me.at('FL')]).toEqual([1, null]);
  expect(attack(2).asking.kind).toBe('battle');
});

test('Blazing Lion, Platina Ezel has the abilities of Blond Ezel in the soul', () => {
  const [PLATINA, BLOND] = ['DZ-BT09/011', 'D-BT11/SEC02'];
  const me = { V: PLATINA, soul: [BLOND, G1], hand: [PLATINA, G3], deck: [G1, G1, G2] };
  const t = scenario({ phase: 'ride', fresh: true, me });
  // At the beginning of the ride phase it may call a unit, and only another Ezel can be ridden.
  t.yes().pick(G1).pick(G2).to('FL');
  expect([t.me.at('FL'), t.ids(t.until('ride').expect('ride').hand)]).toEqual([G2, [PLATINA]]);
});

test('Knight of Rendering Flash, Cairbre calls small units and takes anything else', () => {
  const board = { me: { V: G3, hand: [CAIRBRE], damage: 1, soul: 1, deck: [G1, G3] } };
  const called = scenario(board).call(CAIRBRE, 'FL').yes().pick(G1).to('BL');
  expect(called.me.at('BL')).toBe(G1);
  const taken = scenario(board).call(CAIRBRE, 'FL').yes().pick(G3);
  expect(taken.me.zone('hand')).toEqual([G3]);
});

test('Forefront Knight, Teithfallt needs a normal order this turn', () => {
  const hand = [TEITHFALLT, AMBITION, G1];
  const before = scenario({ me: { V: G3, hand, soul: 1 } }).call(TEITHFALLT, 'FL');
  expect(before.asking.kind).toBe('main');
  const t = scenario({ me: { V: G3, hand, soul: 1, deck: [G1, G2] } });
  t.play(AMBITION).pick(TEITHFALLT).to('FL');
  // Called by an order, not by a unit card's ability.
  t.yes().pick(G1);
  t.pick(G2).to('FR');
  expect([t.me.at('FL'), t.me.at('FR')]).toEqual([TEITHFALLT, G2]);
});

test("And Fulfill the Knight's Ambition of Yore! protects the unit it calls until your next turn", () => {
  const t = scenario({ me: { V: G3, hand: [AMBITION, G2] } });
  t.play(AMBITION).pick(G2).to('FL');
  expect(t.me.zone('soul')).toEqual([AMBITION]);
  expect(t.me.power('FL')).toBe(15_000);
  t.endTurn().until('main').expect('main', 'opp');
  expect(t.me.has('FL', 'resist')).toBe(true);
  expect(t.me.power('FL')).toBe(10_000);
});

describe('Divine Knight of Deeply-laid Strategems, Sajess', () => {
  test("adds a strong opposing vanguard's power to its own", () => {
    const t = scenario({
      me: { V: G3, FL: SAJESS, damage: 1, deck: [G1] },
      opp: { V: MAJESTY, soul: [BLADE, DARK], hand: 1 },
    });
    t.battle().attack('FL', 'V').yes().pick(G1).yes().expect('guard');
    expect(t.me.zone('soul')).toEqual([G1]);
    expect(t.me.power('FL')).toBe(28_000);
  });

  test('stands firm once the opponent has revealed a trigger', () => {
    const t = scenario({
      active: 'opp',
      me: { V: G3, FL: SAJESS },
      opp: { V: G3, FL: G2, deck: [CRITICAL], hand: 0 },
    });
    expect(t.me.power('FL')).toBe(13_000);
    t.battle().attack('V', 'V').until('battle');
    expect(t.me.power('FL')).toBe(23_000);
  });
});

describe('Divine Sister, Biscotti', () => {
  test('draws when she guards from hand or is discarded for a ride', () => {
    const guard = scenario({
      active: 'opp',
      me: { V: G3, hand: [BISCOTTI, G1], damage: 1 },
      opp: { V: G3 },
    });
    guard.battle().attack('V', 'V').guard(BISCOTTI).yes();
    expect(guard.me.count('hand')).toBe(2);
    const ride = scenario({
      phase: 'ride',
      me: { V: G1, ride: [BLADE], hand: [BISCOTTI], energy: 3 },
    });
    ride.ride(BLADE, BISCOTTI).yes();
    expect(ride.me.count('hand')).toBe(1);
  });

  test('keeps one of three cards after a persona ride, or calls it at once', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: MAJESTY, hand: [MAJESTY, BISCOTTI], damage: 1, deck: [G1, G1, G2, G1] },
    });
    t.ride(MAJESTY).call(BISCOTTI, 'FL').yes().pick(G2).choose(0).to('FR');
    expect(t.me.at('FR')).toBe(G2);
  });
});

test('Gramgrace Sieg sends the back row center to attack and shares its persona ride with the back row', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: GRAMGRACE, BC: G2, BL: G1, hand: [GRAMGRACE], energy: 3 },
    opp: { hand: 1 },
  });
  t.ride(GRAMGRACE);
  expect([t.me.power('BC'), t.me.power('BL')]).toEqual([20_000, 18_000]);
  t.act('V').yes();
  expect([t.me.power('BC'), t.me.critical('BC'), t.me.critical('V')]).toEqual([30_000, 2, 2]);
  t.battle().attack('BC', 'V').noGuard();
  expect(t.me.at('BC')).toBeNull();
  const hand = t.me.count('hand');
  t.endTurn().until('ride', 'main');
  expect(t.me.count('hand')).toBe(hand + 1);
});

test('Battle Sister, Cocoa works for a vanguard with a clan only', () => {
  const call = (V: string) => scenario({ me: { V, hand: [COCOA, G1], deck: [G2, G3] } }).call(COCOA, 'BL');
  expect(call('D-SD03/001').asking.kind).toBe('main');
  // Witch of Pandering, Brunner belongs with the Shadow Paladins, but no clan is printed on her.
  expect(call('D-BT02/047').asking.kind).toBe('main');
  const t = call(MAJESTY).yes().pick(G2).pick(G3);
  expect(t.me.zone('hand')).toEqual([G2]);
  expect(t.me.zone('soul')).toEqual([G1, G3]);
  expect(t.me.power('BL')).toBe(13_000);
});

test('Cerrgaon boosts better with more rear-guards and trades itself for the better of two cards', () => {
  const t = scenario({
    me: { V: G3, FL: G2, BL: CERRGAON, deck: [G1, G3] },
    opp: { FL: G1, hand: 1 },
  });
  t.battle().attack('FL', 'V', true).expect('guard');
  expect(t.me.power('BL')).toBe(13_000);
  t.noGuard().yes().pick(G3);
  expect(t.me.zone('hand')).toEqual([G3]);
  expect(t.me.zone('deck').at(-1)).toBe(G1);
  expect(t.me.at('BL')).toBeNull();
});

test('Dissection Angel recovers damage from a trigger once per turn, and becomes a card after boosting', () => {
  const t = scenario({
    me: { V: G3, BC: DISSECTION, soul: 3, spent: 1, deck: [CRITICAL, CRITICAL] },
    opp: { hand: 0 },
  });
  expect(t.me.power('BC')).toBe(10_000);
  t.battle().attack('V', 'V', true).trigger('V').yes().pick(G1, G1).trigger('V');
  expect(t.me.faceUpDamage).toBe(1);
  // The second trigger offers nothing more; the end of the battle does.
  t.yes();
  expect(t.me.at('BC')).toBeNull();
  expect(t.me.count('hand')).toBeGreaterThanOrEqual(3);
});

test('Bel-Fiore, Meak takes the shield of the unit it sends away, if an ability of yours called it', () => {
  const [MEAK, MAIER, SEEKLER] = ['DZ-BT14/034', 'DZ-BT14/013', 'D-BT06/045'];
  const caller = card([act('RC', {}, (c) => c.callFrom(c.hand(), { to: ['FL'] }))]);
  const t = scenario({ me: { V: MAIER, BC: caller, hand: [MEAK] }, opp: { FL: G2, BR: G1 } });
  t.act('BC').until('main');
  // Maier gives the front row 5,000 as well.
  expect([t.opp.at('FL'), t.opp.zone('deck').at(-1), t.me.power('FL')]).toEqual([null, G2, 23_000]);
  // Out of a Prison it comes by the ability of your opponent's Detain Seekler.
  const slayer = card([act('RC', {}, (c) => void c.retire(c.oppRears({ at: 'FL' })))]);
  const freed = scenario({ me: { V: MAIER, BC: slayer, drop: [MEAK] }, opp: { FL: SEEKLER, FR: G2 } });
  const { game } = freed.match;
  game.move(game.s.players[0].drop.slice(), 'order', { side: 1 });
  freed.act('BC').choose('Call it').to('FL').expect('main');
  expect([freed.me.power('FL'), freed.opp.at('FR')]).toEqual([18_000, G2]);
});

describe('Even Sarevsael is Surprised! Oversized Dekka-kun', () => {
  const DEKKA_KUN = 'DZ-SS08/Re20';
  const me = { V: DEKKA_KUN, FL: DEKKA_KUN, soul: [G1, G1], energy: 3, damage: 1 };
  test('has to pay before he can attack, on either circle', () => {
    // The turn ends at once if nobody can attack.
    expect(scenario({ me }).battle().active).toBe('opp');
    const attackers = (circle: 'V' | 'FL') => {
      const t = scenario({ me: { ...me, soul: [G1] } }).act(circle);
      return t.battle().expect('battle').attackers;
    };
    expect([attackers('V').length, attackers('FL').length]).toEqual([1, 1]);
  });
  const freed = () =>
    scenario({ me, opp: { V: G3, hand: [G1] } })
      .act('V')
      .pick(G1);
  test('gives up "Twin Drive" for that as well, until the end of the turn (14.3.1)', () => {
    const t = freed();
    expect(t.me.drive()).toBe(1);
    t.endTurn().until('main');
    expect(t.me.drive()).toBe(2);
    t.endTurn().until('main');
    expect([t.active, t.battle().active]).toEqual(['me', 'opp']);
  });
  test('pays for a critical when he attacks, and only then for a drive check', () => {
    const t = freed().battle().attack('V', 'V').yes().yes();
    expect([t.me.critical('V'), t.me.drive()]).toEqual([2, 2]);
    t.noGuard().until('main');
    expect([t.me.critical('V'), t.me.faceUpDamage, t.me.energy]).toEqual([1, 0, 0]);
    const spared = freed().battle().attack('V', 'V').no();
    spared.expect('guard');
    expect([spared.me.critical('V'), spared.me.drive()]).toEqual([1, 1]);
  });
});

describe('Knight of Grief, Grania', () => {
  const [GRANIA, PHANTOM_BLASTER] = ['BCS2022/VGS01', 'D-BT02/008'];
  test('is stronger in her own battle beside a Blaster', () => {
    const attack = (V: string) => {
      const t = scenario({ me: { V, FL: GRANIA }, opp: { hand: [G1] } }).battle();
      const before = t.me.power('FL');
      return [before, t.attack('FL', 'V').attacking, t.noGuard().until('battle').me.power('FL')];
    };
    expect([attack(PHANTOM_BLASTER), attack(G3)]).toEqual([
      [9000, 14_000, 9000],
      [9000, 9000, 9000],
    ]);
  });
  test('comes back to hand if she was retired for the cost of your vanguard, and for no other cost', () => {
    const me = { V: PHANTOM_BLASTER, FL: GRANIA, FR: G1, BL: G1, damage: 2 };
    const t = scenario({ me, opp: { FL: G2 } })
      .act('V')
      .pick('FL')
      .yes();
    expect([t.me.zone('hand'), t.me.faceUpDamage]).toEqual([[GRANIA], 0]);
    const rear = scenario({
      me: { V: PHANTOM_BLASTER, FL: GRANIA, hand: [DARK], damage: 2 },
      opp: { FL: G2 },
    });
    rear.call(DARK, 'FR').yes().expect('main');
    expect([rear.me.zone('drop'), rear.me.faceUpDamage]).toEqual([[GRANIA], 1]);
  });
});
