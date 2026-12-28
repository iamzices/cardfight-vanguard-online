import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, scenario } from '../../support/scenario.ts';

const DESTINED_ONE = 'DZ-BT04/010';
const HEAVEN_AND_EARTH = 'D-BT13/011';
const GRAND_SWORD = 'D-BT01/007';
const RAZIONEL = 'DZ-BT04/011';
const LINKASPEAR = 'DZ-BT05/056';
const DEILPRACIE = 'DZ-BT05/034';
const PERCEL = 'DZ-BT01/041';
const SUREAS = 'DZ-SS08/Re25';
const VENERATOR = 'DZ-BT13/044';
const AMREN = 'DZ-BT13/090';
const LIGHTLEADS = 'D-BT13/029';
const SOUDIOS = 'DZ-BT04/096';

describe('Destined One of Protection, Alden', () => {
  test('calls over a unit, returns it to hand, and protects the new one through the next turn', () => {
    const t = scenario({
      me: { V: DESTINED_ONE, FL: G1, hand: [G2], damage: 1 },
      opp: { hand: ['D-BT05/005', G1], damage: 1 },
    });
    t.battle().attack('V', 'V').yes().pick(G2).to('FL');
    expect(t.me.at('FL')).toBe(G2);
    expect(t.me.power('FL')).toBe(20_000);
    // The card drawn first and the unit that made way.
    expect(t.me.zone('hand')).toEqual([G1, G1]);
    expect(t.me.zone('drop')).toEqual([]);
    t.until('main').expect('main', 'opp');
    t.call('D-BT05/005', 'FL').yes();
    expect(t.me.at('FL')).toBe(G2);
    expect(t.me.power('FL')).toBe(20_000);
  });

  test('retires as usual when a card is called normally', () => {
    const t = scenario({ me: { V: DESTINED_ONE, FL: G1, hand: [G2] } });
    t.call(G2, 'FL');
    expect(t.me.zone('drop')).toEqual([G1]);
  });

  test('has one Divine Skill per fight', () => {
    const t = scenario({
      me: { V: DESTINED_ONE, soul: 2, deck: [G2, G1, G3, G0] },
    });
    t.act('V').pick(G1).pick(G2, G1).to('FL').to('BL');
    expect([t.me.at('FL'), t.me.at('BL')]).toEqual([G2, G1]);
    expect(t.canAct('V')).toBe(false);
  });
});

test('Heavenly Blade of Liaison, Razionel strengthens the unit called over it and stands another', () => {
  const t = scenario({
    me: { V: DESTINED_ONE, FL: RAZIONEL, FR: G2, hand: [G2], damage: 1, soul: 1 },
    opp: { hand: 1 },
  });
  t.battle().attack('FR', 'V').noGuard();
  t.attack('V', 'V').yes().pick(G2).to('FL').yes().pick('FR').expect('guard');
  // 10,000 from Alden and 10,000 from Razionel, which is back in hand for the next turn.
  expect(t.me.power('FL')).toBe(30_000);
  expect(t.me.rested('FR')).toBe(false);
  expect(t.me.zone('hand')).toContain(RAZIONEL);
});

test('Linkaspear Dragon and Deilpracie both react to a call onto their circle', () => {
  const t = scenario({
    me: { V: DESTINED_ONE, FL: LINKASPEAR, FR: G1, hand: [DEILPRACIE], damage: 1 },
    opp: { hand: 1 },
  });
  t.battle().attack('V', 'V').yes().pick(DEILPRACIE).to('FL');
  t.first(LINKASPEAR).pick('V').pick('V').expect('guard');
  // Linkaspear gives 10,000, and Deilpracie 10,000 because it replaced a unit.
  expect(t.me.power('V')).toBe(33_000);
});

test('Knight of Endowment, Amren only charges when it replaces a unit', () => {
  const attack = (setup: { FL?: string }) =>
    scenario({ me: { V: DESTINED_ONE, ...setup, hand: [AMREN], damage: 1 }, opp: { hand: 1 } })
      .battle()
      .attack('V', 'V')
      .yes()
      .pick(AMREN)
      .to('FL');
  expect(attack({ FL: G1 }).choose(1).me.energy).toBe(2);
  expect(attack({}).asking.kind).toBe('guard');
});

describe('Sword That Connects Heaven and Earth, Alden', () => {
  test('returns a unit and calls others worth no more than its grade into one column', () => {
    const t = scenario({
      me: {
        V: HEAVEN_AND_EARTH,
        FL: G3,
        FR: G2,
        BR: G1,
        hand: [G2, G1, G2],
        soul: 1,
        rested: ['FL'],
      },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').yes().pick('FL');
    const { from } = t.expect('cards');
    const uid = (def: string, n = 0) => from.filter((u) => t.match.game.card(u).def === def)[n]!;
    const refusal = (cards: number[]) => t.match.whyIllegal(0, { kind: 'cards', cards });
    expect(refusal([uid(G2), uid(G2, 1)])).not.toBeNull();
    expect(refusal([uid(G2), uid(G1)])).toBeNull();
    t.pick(G2, G1).to('FL');
    expect([t.me.at('FL'), t.me.at('BL'), t.me.rested('FL')]).toEqual([G2, G1, false]);
  });

  test('needs three grades among the rear-guards', () => {
    const t = scenario({
      me: { V: HEAVEN_AND_EARTH, FL: G2, FR: G2, BL: G1, soul: 1 },
      opp: { hand: 1 },
    });
    expect(t.battle().attack('V', 'V').asking.kind).toBe('guard');
  });
});

test('Bringer of New Style, Sureas sees a unit that is called together with it', () => {
  const t = scenario({
    me: { V: DESTINED_ONE, FR: G2, soul: 1, damage: 1, deck: [SUREAS, G2], rested: ['FR'] },
  });
  t.act('V').pick(SUREAS, G2).to('BL').to('FL').yes().pick('FR');
  expect(t.me.rested('FR')).toBe(false);
});

test('Knight of Heavenly Pitch, Percel stands as many units as Alden called in battle', () => {
  const t = scenario({
    me: {
      V: DESTINED_ONE,
      BC: PERCEL,
      FL: G2,
      FR: G2,
      hand: [G1],
      damage: 2,
      rested: ['FL', 'FR'],
    },
    opp: { hand: 1 },
  });
  t.battle().attack('V', 'V', true).yes().pick(G1).to('BL').noGuard();
  t.yes().pick('FL').expect('battle');
  expect([t.me.rested('FL'), t.me.rested('FR')]).toEqual([false, true]);
  expect(t.me.zone('soul')).toEqual([PERCEL]);
});

test('Gigantech Venerator joins from the discard for a ride, when Alden waits in the ride deck', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: G1, ride: [SOUDIOS, DESTINED_ONE], hand: [VENERATOR] },
  });
  t.ride(SOUDIOS, VENERATOR).yes().to('FL');
  expect(t.me.at('FL')).toBe(VENERATOR);
  const g3 = scenario({ me: { V: DESTINED_ONE, hand: [VENERATOR] } }).call(VENERATOR, 'FL');
  expect(g3.me.power('FL')).toBe(15_000);
});

test('Everlasting Sky Knight, Soudios calls when Alden is ridden', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: SOUDIOS, ride: [DESTINED_ONE], hand: 1, deck: [G3] },
  });
  t.ride(DESTINED_ONE).yes().pick(G3).to('FR');
  expect(t.me.at('FR')).toBe(G3);
  expect(t.me.zone('soul')).toEqual([]);
});

test('Grand Heavenly Sword, Alden draws two cards for calling a grade 3', () => {
  const t = scenario({ me: { V: G3, hand: [GRAND_SWORD, G3], damage: 2, soul: 1 } });
  t.call(GRAND_SWORD, 'FL').yes().to('FR');
  expect(t.me.at('FR')).toBe(G3);
  expect(t.me.count('hand')).toBe(2);
});

test('Lightleads Dragon swallows its column mate after boosting', () => {
  const t = scenario({
    me: { V: DESTINED_ONE, FL: G2, BL: LIGHTLEADS },
    opp: { hand: 1 },
  });
  t.battle().attack('FL', 'V', true).noGuard().yes();
  expect(t.me.at('FL')).toBeNull();
  expect(t.me.zone('soul')).toEqual([G2]);
  expect(t.me.power('V')).toBe(23_000);
});
