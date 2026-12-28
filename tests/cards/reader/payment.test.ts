/** Effects that depend on the cards with which the cost was paid. */
import { describe, expect, test } from 'vitest';
import { auto, when } from '#engine/abilities.ts';
import { card } from '../../support/card.ts';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const FATAECA = 'DZ-BT11/065';

describe('an effect on whatever goes with the card that pays', () => {
  test('Mikani retires a unit with the grade of the card from the soul', () => {
    const MIKANI = 'D-BT05/016';
    const me = { V: G3, hand: [MIKANI], soul: [G1, G3], damage: 1 };
    const t = scenario({ me, opp: { FL: G1, FR: G2 } });
    t.call(MIKANI, 'FL').yes().pick(G1);
    expect([t.opp.at('FL'), t.opp.at('FR')]).toEqual([null, G2]);
    // No card in the soul has the grade of that unit.
    expect(
      scenario({ me, opp: { FR: G2 } })
        .call(MIKANI, 'FL')
        .expect('option').idle,
    ).toBe(true);
  });
  test('Haulish strengthens one of them', () => {
    const t = scenario({ me: { V: G3, FL: G2, BL: 'DZ-LBT02/086', soul: [G2] }, opp: { V: G3 } });
    t.battle().attack('FL', 'V', true).yes();
    expect(t.me.power('FL')).toBe(10000 + 5000);
  });
  test('Fataeca strengthens a unit with the name of the card revealed, not of the one from the soul', () => {
    const me = { V: G3, FL: G1, FR: G2, hand: [FATAECA, G2], soul: [G1] };
    const t = scenario({ me }).call(FATAECA, 'BC').yes();
    expect([t.me.power('FL'), t.me.power('FR')]).toEqual([8000, 10000 + 5000]);
    expect(t.asking.kind).toBe('main');
    expect(
      scenario({ me: { ...me, FR: G3 } })
        .call(FATAECA, 'BC')
        .expect('option').idle,
    ).toBe(true);
  });
  test('Prehensile Minister takes a card with the grade of both together', () => {
    const MINISTER = 'DZ-BT13/082';
    const me = { V: G3, hand: [MINISTER], soul: [G1, G1], drop: [G2, G3] };
    const t = scenario({ me }).call(MINISTER, 'FL').yes();
    expect([t.me.zone('soul'), t.me.zone('drop')]).toEqual([[G2], [G3, G1, G1]]);
  });
});

describe('an offer says when nothing would come of it', () => {
  const [SHIRER, PRISON] = ['D-BT03/089', 'D-SD05/015'];
  const [PANTHERO, KARMA, ORDER] = ['D-BT04/028', 'DZ-BT02/014', 'D-BT01/067'];
  test.each<[string, string, SideSetup, ...idle: SideSetup[]]>([
    ['a Prison to put somebody in', SHIRER, { damage: 1, order: [PRISON] }, { order: [] }],
    ['an open circle', PANTHERO, { soul: 1, drop: [PANTHERO] }, { FR: G1, BL: G1, BC: G1, BR: G1 }],
    // Nothing is bound yet, but the cost will change that.
    ['orders to count', KARMA, { energy: 4, drop: [ORDER] }],
  ])('%s', (_, id, me, ...idle) => {
    const told = [{}, ...idle].map((less) => {
      const t = scenario({ me: { V: G3, hand: [id], ...me, ...less }, opp: { FL: G2 } });
      return t.call(id, 'FL').expect('option').idle;
    });
    expect(told).toEqual([undefined, ...idle.map(() => true)]);
  });
  test('Gojo gives his life for damage that is turned over', () => {
    const told = [{ spent: 1 }, { damage: 1 }].map((me) => {
      const t = scenario({ me: { V: G3, BC: 'D-BT02/060', ...me }, opp: { V: G3, hand: 0 } });
      return t.battle().attack('V', 'V', true).until('option').expect('option').idle;
    });
    expect(told).toEqual([undefined, true]);
  });
  test('Yyugmashad stands only if he rests', () => {
    const YYUGMASHAD = 'DZ-BT07/003';
    const told = [true, false].map((rests) => {
      const me: SideSetup = { V: 'D-SD06/001', FL: YYUGMASHAD, damage: 1, ...(rests && { rested: ['FL'] }) };
      const t = scenario({ me, opp: { V: G3, hand: 0 } });
      return t.battle().attack('V', 'V').until('option').expect('option').idle;
    });
    expect(told).toEqual([undefined, true]);
  });
  test('whoever wants to pay for nothing may do so', () => {
    const [LETTUCE, FAILTE] = ['DZ-BT10/108', 'DZ-BT10/062'];
    const [useful, idle] = [[FAILTE], []].map((drop) => scenario({ me: { V: G3, FL: LETTUCE, drop } }));
    expect(useful!.acts('FL')[0]!.idle).toBeUndefined();
    expect(idle!.acts('FL')[0]!.idle).toBe(true);
    expect(idle!.act('FL').me.zone('drop')).toEqual([LETTUCE]);
  });
  test('only that part of an effect is offered which would do something', () => {
    const me = { V: 'DZ-BT16/018', FL: 'DZ-BT16/019', soul: 1, energy: 3 };
    const [both, one] = [[G1, 'D-SD01/011'], [G1]].map(
      (drop) =>
        scenario({ me: { ...me, drop } })
          .act('FL')
          .expect('option').options,
    );
    expect(both).toEqual([expect.stringMatching(/^Choose/), expect.stringMatching(/^Energy-Blast 3/)]);
    expect(one).toEqual(['Use', 'Skip']);
  });
});

test('Wish for Tomorrow puts back the card revealed, not the one from the soul', () => {
  const [WISH, CRITICAL] = ['D-BT03/048', 'D-BT01/063'];
  const me = { V: G3, hand: [WISH, CRITICAL], soul: [G1], damage: 1, deck: [G2, G2] };
  const t = scenario({ me, opp: { V: G3 } }).play(WISH);
  expect([t.asking.kind, t.me.zone('deck')[0], t.me.zone('hand')]).toEqual(['main', CRITICAL, [G2]]);
  expect(t.me.zone('drop')).toContain(G1);
});

test('Souzan draws a card only if it was bound from hand', () => {
  const SOUZAN = 'DZ-SS15/033';
  const deck = [G1, G1, G1, G1];
  const drawn = [{ hand: [SOUZAN] }, { drop: [SOUZAN] }, { FL: SOUZAN }].map((where) => {
    const t = scenario({ me: { V: G3, spent: 2, deck, ...where }, opp: { V: G3 }, active: 'opp' });
    t.endTurn().until('option').yes().until('main');
    expect(t.me.zone('bind')).toEqual([SOUZAN]);
    return t.me.count('hand') - 1;
  });
  expect(drawn).toEqual([1, 0, 0]);
});

describe('once a card has been paid for, no other one of the same name can be that turn', () => {
  test('which goes for an Apprena that waits already', () => {
    const [APPRENA, ORDER] = ['DZ-BT14/062', 'D-SD02/015'];
    const order = [APPRENA, APPRENA, APPRENA];
    const t = scenario({ active: 'opp', me: { order }, opp: { hand: [ORDER] } });
    t.play(ORDER).yes().until('main');
    expect([t.me.count('hand'), t.me.count('order')]).toEqual([1, 2]);
  });
  test('but Razent can still call himself, which costs nothing', () => {
    const RAZENT = 'DZ-BT14/056';
    const [WELSTRA, ABHASAL] = ['D-BT07/007', 'D-BT07/074'];
    const me = { V: WELSTRA, drop: [RAZENT, RAZENT], order: [ABHASAL] };
    const t = scenario({ me, opp: { hand: 1 } });
    t.battle().attack('V', 'V').first(RAZENT).choose(1).yes().first(RAZENT).to('BC');
    expect([t.me.zone('bind'), t.me.energy, t.me.at('BC')]).toEqual([[RAZENT], 2, RAZENT]);
  });
});

describe('once Onfall Anotogaster has let itself stand', () => {
  const [LEVIDRAS, ONFALL] = ['DZ-BT17/012', 'DZ-BT17/014'];
  const LENS = 'Infinity Lens';

  test('another one cannot, even if it waits already', () => {
    const markers = { FL: [LENS], FR: [LENS] };
    const me: SideSetup = { V: LEVIDRAS, FL: ONFALL, FR: ONFALL, rested: ['FL', 'FR'], markers, energy: 6 };
    const t = scenario({ me, opp: { hand: 1 } });
    t.battle().attack('V', 'V').until('guard');
    expect([t.me.rested('FL'), t.me.rested('FR')]).toEqual([false, true]);
  });
  test('another one can still draw a card when it comes', () => {
    const caller = card([auto(when.attacks('RC'), (c) => c.callFrom(c.hand()))]);
    const markers = { FL: [LENS] };
    const me = { V: LEVIDRAS, FL: ONFALL, FR: caller, markers, energy: 3, damage: 1, hand: [ONFALL] };
    const t = scenario({ me, opp: { hand: 0 } });
    t.battle().attack('V', 'V').yes().until('battle').attack('FR', 'V').pick(ONFALL).to('BR');
    const hand = t.me.count('hand');
    t.yes();
    expect(t.me.count('hand')).toBe(hand + 1);
  });
});
