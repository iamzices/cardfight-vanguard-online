import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const RAN = 'DZ-TBP01/006';
const MOCA = 'DZ-TBP01/007';
const HIMARI = 'DZ-TBP01/008';
const TOMOE = 'DZ-TBP01/009';
const TSUGUMI = 'DZ-TBP01/010';
const LIVE_BEYOND = 'DZ-TBP01/043';
const ONE_OF_US = 'DZ-TBP01/046';
const SANSAN = 'DZ-TBP01/047';
const PART_OF_THE_LIFE = 'DZ-TBP01/048';
const RAN_2 = 'DZ-TBP01/070';
const RAN_1 = 'DZ-TBP01/071';
const RAN_0 = 'DZ-TBP01/072';

const BAND = { FL: MOCA, FR: HIMARI, BL: TOMOE, BR: TSUGUMI };
const REAR = ['FL', 'FR', 'BL', 'BR'] as const;
const resting = (t: Scenario): string[] => REAR.filter((circle) => t.me.rested(circle));

test('Ran Mitake [A Vow at the End] calls as many of the band from the drop zone as she pays energy', () => {
  const t = scenario({ me: { V: RAN, energy: 4, drop: [MOCA, G1, HIMARI, TSUGUMI] } }).act('V');
  expect(t.expect('option').options).toEqual([1, 2, 3, 4].map((n) => `Energy-Blast ${n}`));
  t.choose('Energy-Blast 2');
  const { from, min, max } = t.expect('cards');
  expect([t.ids(from), min, max]).toEqual([[MOCA, HIMARI, TSUGUMI], 2, 2]);
  t.pick(MOCA, TSUGUMI).to('FL').to('BR');
  expect([t.me.at('FL'), t.me.at('BR'), t.me.energy]).toEqual([MOCA, TSUGUMI, 2]);
  expect(t.canAct('V')).toBe(false);
});

describe('Moca Aoba [Bread from a Hero]', () => {
  const me = { V: RAN, FL: MOCA, FR: HIMARI, BL: TOMOE, BC: ONE_OF_US, BR: TSUGUMI, soul: 2 };
  test('draws a card when she is paid for a second time in a turn', () => {
    const t = scenario({ me }).battle().attack('FL', 'V').yes().pick(G1);
    expect([t.me.power('FL'), t.me.count('hand')]).toEqual([15_000, 0]);
    t.attack('V', 'V').yes().until('battle');
    expect(t.me.count('hand')).toBe(2);
    t.attack('FL', 'V').yes();
    expect([t.me.power('FL'), t.me.count('hand'), t.me.count('soul')]).toEqual([20_000, 3, 0]);
  });
  test('asks for nothing from another circle, or behind another vanguard', () => {
    for (const other of [
      { ...me, FR: MOCA },
      { ...me, V: RAN_2 },
    ]) {
      const t = scenario({ me: other }).battle();
      expect(t.attack(other.FR === MOCA ? 'FR' : 'FL', 'V').expect('battle')).toBeDefined();
    }
  });
});

describe('Himari Uehara [Shout]', () => {
  const calling = (circle: 'FL' | 'FR', vanguard = RAN): Scenario =>
    scenario({
      me: { V: vanguard, damage: 1, hand: [HIMARI], deck: [MOCA, HIMARI, LIVE_BEYOND, ONE_OF_US] },
    }).call(HIMARI, circle);
  const strength = (t: Scenario): number[] => [t.me.power('FR'), t.me.critical('FR')];

  test('finds one of the band, and is stronger beside Ran', () => {
    const t = calling('FR').yes();
    expect(t.ids(t.expect('cards').from)).toEqual([MOCA, HIMARI, ONE_OF_US]);
    expect(strength(t.pick(MOCA))).toEqual([15_000, 1]);
    expect([t.me.zone('hand'), t.me.faceUpDamage]).toEqual([[MOCA], 0]);
    expect(strength(calling('FR', RAN_2).yes().pick(HIMARI))).toEqual([10_000, 1]);
  });
  test('gets critical for another Himari', () => {
    expect(strength(calling('FR').yes().pick(HIMARI))).toEqual([15_000, 2]);
  });
  test('does nothing on the left, or unpaid', () => {
    expect(calling('FL').me.count('hand')).toBe(0);
    expect(strength(calling('FR').no())).toEqual([10_000, 1]);
  });
});

describe('Tomoe Udagawa [Clear and Vivid Orange]', () => {
  const me: SideSetup = { V: RAN, FR: HIMARI, BL: TOMOE, BR: TOMOE, hand: [TOMOE, G1] };
  test('leaves the back row left circle or the hand to protect an attacked unit until the end of that battle', () => {
    const t = scenario({ active: 'opp', opp: { V: G3, FL: G2 }, me })
      .battle()
      .attack('V', 'FR');
    t.yes();
    expect([t.me.at('BL'), t.me.at('BR'), t.me.power('FR')]).toEqual([null, TOMOE, 20_000]);
    t.yes();
    expect([t.me.zone('hand'), t.me.zone('drop'), t.me.power('FR')]).toEqual([[G1], [TOMOE, TOMOE], 30_000]);
    t.noGuard();
    expect(t.me.power('FR')).toBe(10_000);
  });
  test('is no help for a unit of another band', () => {
    const t = scenario({ active: 'opp', opp: { V: G3 }, me: { ...me, V: RAN, FR: G2 } });
    expect(t.battle().attack('V', 'FR').expect('guard')).toBeDefined();
  });
});

test('Tsugumi Hazawa [In My Own Words] goes into the soul after boosting, for a card to persona ride with', () => {
  const me = { V: RAN, FR: HIMARI, BR: TSUGUMI, energy: 3, deck: [RAN_2, MOCA, RAN] };
  const t = scenario({ me }).battle().attack('FR', 'V', true).noGuard().yes();
  expect([t.me.at('BR'), t.me.zone('soul'), t.me.energy]).toEqual([null, [TSUGUMI], 0]);
  expect(t.ids(t.expect('cards').from)).toEqual([RAN]);
  expect(t.pick(RAN).me.zone('hand')).toEqual([RAN]);
});

describe('ONE OF US', () => {
  const me = { V: RAN, ...BAND, BC: ONE_OF_US };
  const opp = { hand: 1 };
  test('lets the whole band boost Ran, those on the front row too, and stands it after that battle', () => {
    const t = scenario({ me, opp }).battle().attack('FR', 'V', true).noGuard().attack('V', 'V').yes();
    expect([t.attacking, resting(t)]).toEqual([13_000 + 10_000 + 10_000 + 8_000 + 8_000, [...REAR]]);
    t.noGuard();
    expect([resting(t), t.me.rested('V')]).toEqual([[], true]);
  });
  test('stands her as well after a persona ride, without drive, and only once a turn', () => {
    const t = scenario({ phase: 'ride', me: { ...me, hand: [RAN] }, opp })
      .ride(RAN)
      .battle();
    t.attack('V', 'V').yes();
    expect([t.attacking, t.me.drive()]).toEqual([79_000, 2]);
    t.noGuard();
    expect([resting(t), t.me.rested('V'), t.me.drive()]).toEqual([[], false, 0]);
    expect(t.attack('V', 'V').attacking).toBe(23_000);
  });
  test('needs the whole band, and a vanguard of grade 3 on the other side', () => {
    const plain = (own: SideSetup, V: string): number =>
      scenario({ me: own, opp: { ...opp, V } })
        .battle()
        .attack('V', 'V').attacking;
    expect(plain({ ...me, FR: MOCA }, G3)).toBe(13_000);
    expect(plain(me, G2)).toBe(13_000);
  });
});

describe('Sansan', () => {
  const me: SideSetup = {
    V: RAN,
    hand: [SANSAN],
    drop: [TOMOE, G1],
    deck: [MOCA, G1, G1, G1, G1, G1, G1, HIMARI],
  };
  const play = (): Scenario => scenario({ me }).play(SANSAN);
  test('calls one of the band from the top seven cards, or else from the drop zone', () => {
    const t = play().yes();
    expect(t.ids(t.expect('cards').from)).toEqual([MOCA]);
    expect(t.pick(MOCA).to('FL').expect('main')).toBeDefined();
    for (const other of [play().yes().pick(), play().no()]) {
      expect(other.ids(other.expect('cards').from)).toEqual([TOMOE]);
      expect(other.pick(TOMOE).to('BL').me.at('BL')).toBe(TOMOE);
    }
  });
  test('stands the band in a column as Ran attacks', () => {
    const t = scenario({ me: { V: RAN, ...BAND, BR: G1, BC: SANSAN, rested: [...REAR] } })
      .battle()
      .attack('V', 'V');
    expect(t.ids(t.expect('cards').from)).toEqual([MOCA, HIMARI, TOMOE]);
    expect(resting(t.pick('BL'))).toEqual(['FR', 'BR']);
    const other = scenario({ me: { V: RAN, ...BAND, BR: G1, BC: SANSAN, rested: [...REAR] } }).battle();
    expect(resting(other.attack('V', 'V').pick('FR'))).toEqual(['FL', 'BL', 'BR']);
  });
});

test('Ran Mitake finds Music of the band as she rides', () => {
  for (const [from, to] of [
    [RAN_0, RAN_1],
    [RAN_1, RAN_2],
  ] as const) {
    const deck = [MOCA, LIVE_BEYOND, ONE_OF_US, PART_OF_THE_LIFE];
    const t = scenario({ phase: 'ride', turn: 3, me: { V: from, hand: [to], deck } }).ride(to);
    expect(t.ids(t.expect('cards').from)).toEqual([ONE_OF_US, PART_OF_THE_LIFE]);
    expect(t.pick(ONE_OF_US).me.zone('hand')).toEqual([ONE_OF_US]);
  }
});
