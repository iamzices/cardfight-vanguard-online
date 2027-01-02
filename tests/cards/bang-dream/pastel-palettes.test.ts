import { describe, expect, test } from 'vitest';
import { G1, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const AYA = 'DZ-TBP01/011';
const HINA = 'DZ-TBP01/012';
const CHISATO = 'DZ-TBP01/013';
const MAYA = 'DZ-TBP01/014';
const EVE = 'DZ-TBP01/015';
const TITLE_IDOL = 'DZ-TBP01/049';
const LUMINOUS = 'DZ-TBP01/050';
const SUKI = 'DZ-TBP01/051';
const AYA_2 = 'DZ-TBP01/073';
const AYA_1 = 'DZ-TBP01/074';
const LIVE_BEYOND = 'DZ-TBP01/043';

const BAND = { FL: HINA, FR: CHISATO, BL: MAYA, BR: EVE };

describe('Aya Maruyama [A True Idol Fanatic]', () => {
  const me: SideSetup = { V: AYA, soul: 14, drop: [HINA, G1, EVE, LUMINOUS] };
  test('calls one of the two cards that she takes from the drop zone, and puts the other into the soul', () => {
    const t = scenario({ me }).battle();
    expect(t.ids(t.expect('cards').from)).toEqual([HINA, EVE, LUMINOUS]);
    t.pick(HINA, EVE);
    expect(t.ids(t.expect('cards').from)).toEqual([HINA, EVE]);
    t.pick(EVE).to('BL');
    expect([t.me.at('BL'), t.me.zone('drop')]).toEqual([EVE, [G1, LUMINOUS]]);
  });
  test('gets critical for fifteen cards in the soul, which are counted after that', () => {
    const t = scenario({ me }).battle().pick(HINA, LUMINOUS).pick();
    expect([t.me.count('soul'), t.me.critical('V')]).toEqual([16, 2]);
    expect(scenario({ me }).battle().pick().me.critical('V')).toBe(1);
  });
});

describe('Hina Hikawa [Athletics Master]', () => {
  const attacking = (me: SideSetup): Scenario => scenario({ me }).battle().attack('FL', 'V');
  test('goes into the soul after her attack for a card, and for one more with damage', () => {
    const t = attacking({ V: AYA, FL: HINA, damage: 1 }).yes();
    expect([t.me.at('FL'), t.me.zone('soul'), t.me.count('hand')]).toEqual([null, [HINA], 1]);
    t.yes();
    expect([t.me.count('hand'), t.me.faceUpDamage]).toEqual([2, 0]);
    expect(attacking({ V: AYA, FL: HINA, damage: 1 }).yes().no().me.count('hand')).toBe(1);
    expect(attacking({ V: AYA, FL: HINA }).yes().me.count('hand')).toBe(1);
  });
  test('stays if she is not paid for, and behind another vanguard', () => {
    const t = attacking({ V: AYA, FL: HINA, damage: 1 }).no();
    expect([t.me.at('FL'), t.me.count('hand')]).toEqual([HINA, 0]);
    expect(attacking({ V: G3, FL: HINA, damage: 1 }).expect('battle')).toBeDefined();
  });
});

describe('Chisato Shirasagi [Supporting Each Other]', () => {
  const me: SideSetup = { V: AYA, FR: CHISATO, energy: 3 };
  const strength = (t: Scenario): number[] => [t.me.power('FR'), t.me.critical('FR')];
  test('attacks twice before her vanguard does, with critical for ten cards in the soul', () => {
    const t = scenario({ me: { ...me, soul: 10 }, opp: { hand: 1 } })
      .battle()
      .attack('FR', 'V')
      .yes();
    expect(t.attacking).toBe(15_000);
    t.noGuard().yes();
    expect([t.me.rested('FR'), t.me.energy, ...strength(t)]).toEqual([false, 0, 20_000, 2]);
    expect(t.attack('FR', 'V').noGuard().expect('battle')).toBeDefined();
    const nine = scenario({ me: { ...me, soul: 9 } })
      .battle()
      .attack('FR', 'V')
      .yes()
      .yes();
    expect(strength(nine)).toEqual([20_000, 1]);
  });
  test('gets nothing once the vanguard is resting', () => {
    const t = scenario({ me }).battle().attack('V', 'V').attack('FR', 'V');
    expect(strength(t)).toEqual([10_000, 1]);
  });
});

test('Maya Yamato [What Lies Ahead] calls one of the band from the soul that is not on the table yet', () => {
  const soul = [HINA, CHISATO, MAYA, LUMINOUS, G1];
  const me = { V: AYA, FL: HINA, BL: MAYA, energy: 3, hand: [LIVE_BEYOND], soul };
  const t = scenario({ me }).act('BL');
  expect(t.expect('option').options).toEqual(['Energy-Blast 3', 'Put a card from hand into soul']);
  t.choose('soul');
  expect(t.me.zone('soul')).toEqual([...soul, LIVE_BEYOND]);
  expect(t.ids(t.expect('cards').from)).toEqual([CHISATO, LUMINOUS]);
  t.pick(CHISATO).to('FR');
  expect([t.me.at('FR'), t.canAct('BL')]).toEqual([CHISATO, false]);
  expect(scenario({ me: { ...me, V: AYA_2 } }).canAct('BL')).toBe(false);
});

describe("Eve Wakamiya [How's My Voice?]", () => {
  const calling = (top: string, V = AYA): Scenario =>
    scenario({ me: { V, hand: [EVE], deck: [top] } }).call(EVE, 'BL');
  test('puts the top card of the deck into the soul for power, and an Aya into hand if she wants', () => {
    const t = calling(HINA).yes();
    expect([t.me.zone('soul'), t.me.power('BL')]).toEqual([[HINA], 13_000]);
    const aya = calling(AYA_1).yes().yes();
    expect([aya.me.zone('hand'), aya.me.count('soul'), aya.me.power('BL')]).toEqual([[AYA_1], 0, 13_000]);
    expect(calling(AYA_1).yes().no().me.zone('soul')).toEqual([AYA_1]);
  });
  test('gets nothing if the card is not revealed, and asks for nothing behind another vanguard', () => {
    const t = calling(HINA).no();
    expect([t.me.count('soul'), t.me.power('BL')]).toEqual([0, 8_000]);
    expect(calling(HINA, G3).me.power('BL')).toBe(8_000);
  });
  test('gets shield as she guards', () => {
    const me = { V: AYA_2, hand: [EVE, G1], deck: [HINA] };
    const t = scenario({ active: 'opp', me }).battle().attack('V', 'V').guard(EVE).yes();
    expect([t.me.shield, t.me.zone('soul')]).toEqual([10_000, [HINA]]);
  });
});

describe('TITLE IDOL', () => {
  const me: SideSetup = { V: AYA_2, ...BAND, BC: TITLE_IDOL, soul: 9 };
  const powers = (t: Scenario): number[] =>
    (['V', 'FL', 'FR', 'BL', 'BR'] as const).map((c) => t.me.power(c));
  test('strengthens one of each member by the soul, and gives drive if there are five', () => {
    const t = scenario({ me }).battle();
    expect(powers(t)).toEqual([14_000, 14_000, 14_000, 12_000, 12_000]);
    expect(t.me.drive()).toBe(2);
  });
  test('strengthens only one of two cards with the same name', () => {
    const t = scenario({ me: { ...me, FR: HINA } }).battle();
    expect(t.ids(t.expect('cards').from)).toEqual([HINA, HINA]);
    expect(powers(t.pick('FR'))).toEqual([14_000, 10_000, 14_000, 12_000, 12_000]);
    expect(t.me.drive()).toBe(1);
  });
  test('goes into the soul at the end of the turn', () => {
    const t = scenario({ me }).endTurn().until('main');
    expect([t.me.at('BC'), t.me.zone('soul').includes(TITLE_IDOL), t.me.count('drop')]).toEqual([
      null,
      true,
      0,
    ]);
  });
});

describe('Luminous Once More', () => {
  const play = (): Scenario =>
    scenario({ me: { V: AYA, hand: [LUMINOUS, G1], deck: [HINA, LIVE_BEYOND, SUKI, EVE] } }).play(LUMINOUS);
  test('costs a card from hand if it finds two of the band', () => {
    const t = play();
    expect(t.ids(t.expect('cards').from)).toEqual([HINA, SUKI, EVE]);
    t.pick(HINA, SUKI);
    expect(t.ids(t.expect('cards').from)).toEqual([G1, HINA, SUKI]);
    expect(t.pick(G1).choose('soul').me.zone('soul')).toEqual([G1]);
    expect(play().pick(HINA, SUKI).pick(HINA).choose('Discard').me.zone('drop')).toEqual([HINA]);
  });
  test('costs nothing if it finds one, and goes into the soul at the end of the turn', () => {
    const t = play().pick(EVE);
    expect(t.me.zone('hand')).toEqual([G1, EVE]);
    expect(t.endTurn().until('main').me.zone('soul')).toEqual([LUMINOUS]);
  });
});

test('Aya Maruyama finds Music as she becomes grade 2, and Chisato from the soul as she becomes grade 3', () => {
  const deck = [LIVE_BEYOND, TITLE_IDOL, CHISATO];
  const t = scenario({ phase: 'ride', me: { V: AYA_1, hand: [AYA_2], deck } }).ride(AYA_2);
  expect(t.ids(t.expect('cards').from)).toEqual([TITLE_IDOL]);
  const ride = (soul: string[]): Scenario =>
    scenario({ phase: 'ride', me: { V: AYA_2, hand: [AYA], soul, deck, drop: [CHISATO] } }).ride(AYA);
  const next = ride([AYA_1]);
  expect(next.expect('option').options).toEqual(['Your drop', 'Your deck']);
  expect(next.choose('deck').pick(CHISATO).to('FR').me.at('FR')).toBe(CHISATO);
  // Two of them in the soul are no use.
  expect(ride([AYA_1, AYA_1]).expect('main')).toBeDefined();
});
