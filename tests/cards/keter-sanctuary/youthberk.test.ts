import { describe, expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const SKYFALL = 'D-BT06/010';
const PROTOFALL = 'D-TD03/001';
const REBUILD = 'DZ-BT08/010';
const GUST = 'D-BT06/011';
const TEMPEST = 'D-BT07/011';
const ZEST = 'D-TD03/005';
const FULL_BLAST = 'D-BT13/012';
const EXIST = 'DZ-BT08/011';
const SEQUANA = 'D-BT07/027';
const DOLBRAIG = 'D-BT09/011';
const DOORINGEN = 'DZ-BT08/032';
const BESLUTEIN = 'DZ-BT11/032';
const EDNYFED = 'DZ-BT11/010';

describe('RevolDress', () => {
  test('changes into a RevolForm after the attack, and back at the end of the turn', () => {
    const t = scenario({ me: { V: SKYFALL, hand: [ZEST], deck: 8 }, opp: { hand: 0 } });
    t.battle().attack('V', 'V').until('cards').pick(ZEST).until('battle');
    expect([t.me.at('V'), t.me.rested('V')]).toEqual([ZEST, false]);
    // Zest gains 15,000 power when it arrives this way; two drives fewer leave none.
    expect([t.me.power('V'), t.me.drive()]).toEqual([28_000, 0]);
    const hand = t.me.count('hand');
    t.attack('V', 'V').until('ride', 'main');
    expect(t.me.count('hand')).toBe(hand);
    expect([t.me.at('V'), t.me.rested('V')]).toEqual([SKYFALL, true]);
    expect(t.me.zone('soul')).toEqual([ZEST]);
  });

  test('is up to you', () => {
    const t = scenario({ me: { V: SKYFALL, hand: [ZEST], deck: 8 }, opp: { hand: 0 } });
    t.battle().attack('V', 'V').until('cards').pick().until('ride', 'main');
    expect(t.me.at('V')).toBe(SKYFALL);
  });

  test('is something Protofall Arms can do too, who also likes a new vanguard in front of her', () => {
    const t = scenario({ me: { V: PROTOFALL, hand: [ZEST] }, opp: { hand: 0 } });
    t.battle().attack('V', 'V').until('cards').pick(ZEST).until('battle');
    expect(t.me.at('V')).toBe(ZEST);
    const rear = scenario({ phase: 'ride', me: { V: G2, FL: PROTOFALL, hand: 1, ride: [G3] } });
    expect(rear.ride(G3).me.power('FL')).toBe(18_000);
    rear.endTurn().until('battle').until('ride', 'main');
    expect(rear.me.power('FL')).toBe(13_000);
  });

  test('does not set off a RevolForm that is ridden normally', () => {
    const t = scenario({ phase: 'ride', me: { V: SKYFALL, hand: [ZEST] } });
    t.ride(ZEST).expect('main');
    expect(t.me.power('V')).toBe(13_000);
  });
});

test('Youthberk "Skyfall Arms" takes a RevolForm or calls a small unit from the top three', () => {
  const board = { me: { V: SKYFALL, hand: [G1], deck: [G2, GUST, G3] } };
  const took = scenario(board).act('V').pick(GUST);
  expect(took.me.zone('hand')).toEqual([GUST]);
  expect(took.me.zone('deck').slice(-2)).toEqual([G2, G3]);
  const called = scenario(board).act('V').pick(G2).to('BL');
  expect(called.me.at('BL')).toBe(G2);
});

test('RevolForm: Tempest reveals two cards, removes a unit of a matching grade and keeps both', () => {
  const t = scenario({
    me: { V: SKYFALL, FL: G1, hand: [TEMPEST], damage: 1, deck: [G1, G1, G2, G2] },
    opp: { FL: G2, FR: G1, hand: 0 },
  });
  t.battle().attack('V', 'V').until('cards').pick(TEMPEST).yes();
  expect([t.opp.at('FL'), t.opp.at('FR')]).toEqual([null, G1]);
  expect(t.me.zone('hand')).toEqual([G1, G1, G2, G2]);
  expect(t.me.power('FL')).toBe(13_000);
});

test('RevolForm: Full Blast gets everything with the three older forms in the soul', () => {
  const t = scenario({
    me: { V: SKYFALL, FL: G1, soul: [ZEST, GUST, TEMPEST], hand: [FULL_BLAST], damage: 1, deck: 8 },
    opp: { FL: G1, hand: 0 },
  });
  t.battle().attack('V', 'V').until('cards').pick(FULL_BLAST).yes().until('battle');
  expect([t.me.power('V'), t.me.critical('V'), t.me.drive()]).toEqual([28_000, 2, 1]);
  expect(t.me.power('FL')).toBe(23_000);
  expect(t.opp.at('FL')).toBeNull();
});

test('Witch of Accumulation, Sequana brings the new form back to one drive', () => {
  const t = scenario({ me: { V: SKYFALL, BL: SEQUANA, hand: [G1, ZEST], deck: 8 }, opp: { hand: 0 } });
  t.battle().attack('V', 'V').until('cards').pick(ZEST);
  // Zest and Sequana wait together; the order is yours.
  t.until('option').yes().until('battle');
  expect(t.me.drive()).toBe(1);
  expect(t.me.zone('soul')).toEqual([SKYFALL, SEQUANA]);
});

test('Knight of Plowing, Dolbraig supports the change from the front row and pays with a RevolForm', () => {
  const t = scenario({
    me: { V: SKYFALL, FL: DOLBRAIG, BR: DOLBRAIG, hand: [GUST], soul: [G1, ZEST], deck: 8 },
    opp: { hand: 0 },
  });
  // Gust would also like a card discarded, which is declined here.
  t.battle().attack('V', 'V').until('cards').pick(GUST).until('option').no().until('battle');
  // Only the one in the front row helps.
  expect(t.me.power('V')).toBe(18_000);
  t.attack('FL', 'V').yes();
  expect(t.me.zone('soul')).toEqual([G1, SKYFALL]);
});

describe('Youthberk "Skyfall Arms: Rebuild"', () => {
  test('also rides from the drop zone for a Counter-Blast, keeping one drive for a discard', () => {
    const t = scenario({
      me: { V: REBUILD, FL: G2, drop: [EXIST], hand: [G1], damage: 1, energy: 3, deck: 8 },
      opp: { hand: 0 },
    });
    t.battle().attack('FL', 'V').until('battle');
    t.attack('V', 'V').until('option').yes();
    expect(t.me.at('V')).toBe(EXIST);
    expect(t.me.faceUpDamage).toBe(0);
    t.first(REBUILD).yes().pick(G1);
    expect(t.me.drive()).toBe(1);
    // Exist: stand a rear-guard for three energy, then 10,000 power for the front row.
    t.yes();
    expect(t.me.rested('FL')).toBe(false);
    expect([t.me.power('V'), t.me.power('FL')]).toEqual([23_000, 20_000]);
  });

  test('binds the RevolForm it replaces, which makes the next change stronger', () => {
    const t = scenario({
      me: { V: REBUILD, FL: G1, BL: 'DZ-BT08/097', hand: [EXIST], deck: 12 },
      opp: { hand: 0 },
    });
    t.battle().attack('V', 'V').until('cards').pick(EXIST).until('battle').attack('V', 'V');
    t.until('ride', 'main');
    expect(t.me.at('V')).toBe(REBUILD);
    expect(t.me.zone('bind')).toEqual([EXIST]);
    expect(t.me.zone('soul')).toEqual([]);
    // Running Beast Fang, Svrind now guards from the back row.
    expect(t.me.power('BL')).toBe(10_000);
  });

  test('gives Exist 20000 power for the front row and a critical once a copy is bound', () => {
    const t = scenario({
      me: { V: REBUILD, FL: G1, bind: [EXIST], hand: [EXIST], deck: 8 },
      opp: { hand: 0 },
    });
    t.battle().attack('V', 'V').until('cards').pick(EXIST).until('battle');
    expect([t.me.power('V'), t.me.power('FL'), t.me.critical('V')]).toEqual([33_000, 28_000, 2]);
  });
});

test('Armor Breaking Knight, Dooringen forces guards in pairs after Exist has stood it', () => {
  const t = scenario({
    me: { V: REBUILD, FL: DOORINGEN, hand: [EXIST], damage: 1, energy: 3, deck: 8 },
    opp: { hand: 3 },
  });
  t.battle().attack('FL', 'V').noGuard();
  t.attack('V', 'V').noGuard().until('cards').pick(EXIST);
  t.first(EXIST).yes(); // three energy to stand Dooringen
  t.until('battle');
  expect(t.attack('FL', 'V').expect('guard').atLeast).toBe(2);
  expect(t.noGuard().attack('V', 'V').expect('guard').atLeast).toBe(1);
});

test('Knight of Fracture, Schneizal helps a vanguard ridden from grade 3, not one ridden from grade 2', () => {
  const later = scenario({
    me: { V: SKYFALL, FL: 'D-BT06/012', hand: [ZEST], deck: 8 },
    opp: { hand: 0 },
  });
  later.battle().attack('V', 'V').until('cards').pick(ZEST).until('battle');
  later.attack('FL', 'V').until('battle');
  expect(later.me.power('V')).toBe(33_000);
  const first = scenario({
    phase: 'ride',
    me: { V: 'D-TD03/002', FL: 'D-BT06/012', ride: [SKYFALL], hand: 1 },
    opp: { hand: 1 },
  });
  first.ride(SKYFALL).until('main').battle().attack('FL', 'V').expect('guard');
  expect(first.me.power('V')).toBe(13_000);
});

test('Knight of Breaking Roar, Beslutein returns from the drop zone when Youthberk is ridden', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: 'DZ-BT08/092', ride: [REBUILD], hand: 1, soul: 1, drop: [BESLUTEIN] },
  });
  t.ride(REBUILD).until('option').yes().until('circle').to('FL');
  expect(t.me.at('FL')).toBe(BESLUTEIN);
  expect(t.me.power('FL')).toBe(15_000);
});

test('Beslutein gains power for a bound Youthberk whoever the vanguard is, as that is a sentence of its own', () => {
  const power = (V: string, bind: string[]) => scenario({ me: { V, FL: BESLUTEIN, bind } }).me.power('FL');
  expect([power(REBUILD, []), power(REBUILD, [EXIST])]).toEqual([15_000, 20_000]);
  expect([power(G3, []), power(G3, [EXIST])]).toEqual([10_000, 15_000]);
});

test('Knight of Sworn Oath, Ednyfed calls only to an open circle', () => {
  const t = scenario({
    me: {
      V: SKYFALL,
      FL: G1,
      BL: G1,
      BC: G1,
      BR: G1,
      hand: [EDNYFED],
      damage: 1,
      deck: [G2],
    },
  });
  t.call(EDNYFED, 'FR').yes();
  // Every circle is taken, so only a Youthberk card could be chosen, and there is none.
  expect(t.expect('cards').from).toEqual([]);
});
