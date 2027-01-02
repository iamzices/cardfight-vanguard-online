import { describe, expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const OVERLORD = 'D-BT02/001';
const NIRVANA = 'D-SD01/001';
const FALHART = 'DZ-BT01/003';

test('Dragveda stands the vanguard', () => {
  const t = scenario({ me: { V: NIRVANA, deck: ['D-BT01/013'] }, opp: { hand: 0 } });
  t.battle().attack('V', 'V').until('battle');
  expect(t.me.rested('V')).toBe(false);
  expect(t.me.zone('removed')).toEqual(['D-BT01/013']);
});

test('Tribash turns into a critical when the opponent is short of units', () => {
  const t = scenario({ me: { V: NIRVANA, FL: 'D-BT01/026' }, opp: { hand: 1 } });
  t.battle().attack('V', 'V').yes();
  expect([t.me.critical('V'), t.me.at('FL')]).toEqual([2, null]);
  expect(t.me.zone('soul')).toEqual(['D-BT01/026']);
});

test('Falhart draws while riding or guarding, and calls a grade 1 after a persona ride', () => {
  const t = scenario({
    me: { V: G2, ride: [NIRVANA], hand: [FALHART], energy: 3 },
    phase: 'ride',
  });
  t.ride(NIRVANA).yes();
  expect([t.me.count('hand'), t.me.energy]).toEqual([1, 0]);
  const persona = scenario({
    me: { V: NIRVANA, hand: [NIRVANA, FALHART], drop: [G1, 'DZ-BT13/078'], damage: 1 },
    phase: 'ride',
  });
  persona.ride(NIRVANA).call(FALHART, 'FL').yes().to('BL');
  expect(persona.me.at('BL')).toBe(G1);
  // Sentinels do not count, so here there is nobody to call.
  const alone = scenario({
    me: { V: NIRVANA, hand: [NIRVANA, FALHART], drop: ['DZ-BT13/078'], damage: 1 },
    phase: 'ride',
  });
  expect(alone.ride(NIRVANA).call(FALHART, 'FL').expect('option').idle).toBe(true);
});

test('Meteor Flare takes away continuous abilities and retires across the column', () => {
  const t = scenario({
    me: { V: NIRVANA, hand: ['D-BT07/002'], damage: 1 },
    opp: { FR: 'D-SD01/009', FL: G2, hand: 1 },
  });
  // Trickstar loses its protection first, so it can be chosen.
  t.call('D-BT07/002', 'FL').yes();
  expect([t.opp.at('FR'), t.opp.at('FL')]).toEqual([null, G2]);
  t.battle().attack('V', 'V');
  expect(t.expect('guard').intercept).toHaveLength(0);
});

test('Meteor Flare has nobody to retire when the only unit across cannot be chosen', () => {
  const t = scenario({
    me: { V: NIRVANA, hand: ['D-BT07/002'], damage: 1 },
    opp: { FR: G2 },
  });
  // Protected by an effect, not by a continuous ability of its own.
  t.match.game.modify({ on: [t.opp.uid('FR')], flags: ['resist'] }, 'turn', 1);
  expect(t.call('D-BT07/002', 'FL').expect('option').idle).toBe(true);
});

test('Dragresonance strengthens the front row when an ability stands the vanguard', () => {
  const t = scenario({
    me: { V: OVERLORD, FL: G2, BC: G1, hand: ['DZ-BT02/076', G1], damage: 1 },
    opp: { hand: 0 },
  });
  t.play('DZ-BT02/076').battle().attack('V', 'V').until('option').yes().pick(G1).yes();
  expect([t.me.power('V'), t.me.power('FL'), t.me.power('BC')]).toEqual([23_000, 20_000, 8000]);
});

test('Bellicosity Dragon only works for a vanguard with a clan', () => {
  const t = scenario({ me: { V: OVERLORD, hand: ['DZ-BT06/004', G1], energy: 3 } });
  t.call('DZ-BT06/004', 'FL').yes();
  expect([t.me.count('hand'), t.me.count('soul'), t.me.energy]).toEqual([2, 1, 0]);
  const nirvana = scenario({ me: { V: NIRVANA, hand: ['DZ-BT06/004', G1], energy: 3 } });
  nirvana.call('DZ-BT06/004', 'FL').expect('main');
});

test('Nirmihn finds a grade 3 or recovers, and grows when the opponent loses a unit', () => {
  const t = scenario({
    me: { V: 'D-BT08/001', hand: ['DZ-BT08/003'], damage: 1, soul: Array(2).fill('D-BT08/002') },
    opp: { FL: G2 },
  });
  t.call('DZ-BT08/003', 'BL').yes().pick();
  expect([t.me.faceUpDamage, t.me.power('BL')]).toEqual([1, 8000]);
  t.act('V').to('FL');
  expect(t.me.power('BL')).toBe(13_000);
});

test('Ryuutou boosts well, then finds another copy of the vanguard', () => {
  const t = scenario({
    me: { V: NIRVANA, BC: 'DZ-BT09/003', damage: 2, deck: [G1, G1, NIRVANA] },
    opp: { hand: 1 },
  });
  t.battle().attack('V', 'V', true).until('guard');
  expect(t.me.power('BC')).toBe(13_000);
  t.noGuard().until('option').no();
  t.until('option').yes().pick(NIRVANA);
  expect(t.me.zone('hand')).toContain(NIRVANA);
});

describe('Tsukuyodachi', () => {
  test('answers two rear-guards that go into the soul together, once', () => {
    const t = scenario({
      me: {
        V: 'D-BT08/001',
        FL: G2,
        BL: G1,
        FR: G2,
        bind: ['DZ-SS01/Re02'],
        damage: 2,
      },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').yes().pick('FL', 'BL');
    // Called by Shojodoji itself this time, so there is nothing left for its own ability.
    t.to('FL').expect('guard');
    const other = scenario({
      me: {
        V: 'D-BT08/001',
        FL: G2,
        BL: G1,
        FR: G2,
        bind: ['DZ-SS01/Re02', 'D-BT08/002'],
        damage: 2,
      },
      opp: { hand: 1 },
    });
    other.battle().attack('V', 'V').yes().pick('FL', 'BL').pick('D-BT08/002').to('FL');
    other.first('DZ-SS01/Re02').yes();
    expect(other.expect('circle').circles).toEqual(['BL', 'BC', 'BR']);
  });

  test('cycles through the soul', () => {
    const t = scenario({
      me: { V: 'D-BT08/001', FL: 'D-BT05/020', hand: ['D-BT05/020'], deck: ['DZ-SS01/Re02'] },
    });
    t.call('D-BT05/020', 'BL').yes().pick('DZ-SS01/Re02').yes();
    expect(t.me.zone('bind')).toEqual(['DZ-SS01/Re02']);
    expect(t.me.count('soul')).toBe(1);
  });
});

test('Shenryi boosts for more and can leave for a card', () => {
  const t = scenario({ me: { V: NIRVANA, BC: 'DZ-SS01/Re37' }, opp: { hand: 1 } });
  t.battle().attack('V', 'V', true).until('guard');
  expect(t.me.power('BC')).toBe(13_000);
  t.noGuard().until('option').yes();
  expect(t.me.zone('soul')).toEqual(['DZ-SS01/Re37']);
});

test('Tensha Stead searches for the vanguard, under any name it has (12.6.2.2)', () => {
  const [CLOUDWATER, PEAK] = ['DZ-BT03/001', 'D-BT08/001'];
  const found = (V: string, wanted: string): string[] => {
    const t = scenario({
      me: { V, FL: G2, BL: 'D-BT01/012', damage: 1, deck: [G1, wanted] },
      opp: { hand: 0 },
    });
    return t.battle().attack('FL', 'V', true).yes().pick(wanted).me.zone('hand');
  };
  expect(found(NIRVANA, NIRVANA)).toEqual([NIRVANA]);
  // As a vanguard, Cloudwater Shojodoji is also regarded as Peak Personage Shojodoji.
  expect(found(CLOUDWATER, PEAK)).toEqual([PEAK]);
});

test('Grhyaundra pays with the unit that attacked and another one, never with one unit for both', () => {
  const [GRHYAUNDRA, GRHY] = ['DZ-BT02/001', 'DZ-BT02/070'];
  const attacked = (other: string) => {
    const me = { V: GRHYAUNDRA, FL: GRHYAUNDRA, FR: other };
    const t = scenario({ me, opp: { V: G3, hand: 0 }, fresh: true })
      .yes()
      .until('main');
    return t.battle().until('battle').attack('FL', 'V').noGuard();
  };
  expect(attacked(G1).asking.kind).toBe('battle');
  const t = attacked(GRHY).yes();
  expect([t.me.at('FL'), t.me.at('FR'), t.me.rested('V')]).toEqual([null, null, false]);
});

describe('User of Triumph Dragon, Grandpa', () => {
  const [GRANDPA, TRIUMPH] = ['DZ-SS08/Re01', 'DZ-TD01/001'];
  test('lets your other grade 3 units intercept, and gives them a shield', () => {
    const me = { V: GRANDPA, FL: G3, FR: G2, hand: [G3, G2] };
    const shields = ['FL', 'FR', G3, G2].map((guardian) => {
      const t = scenario({ active: 'opp', phase: 'battle', me }).attack('V', 'V');
      return t.guard(guardian).me.shield;
    });
    expect(shields).toEqual([5000, 5000, 5000, 5000]);
  });
  test('gets Triple Drive for calling Triumph Dragon, who then stands for a few loud words', () => {
    const me = { V: GRANDPA, hand: [G1], drop: [TRIUMPH, G3, G2], damage: 1 };
    const called = (id: string) => {
      const t = scenario({ me, opp: { V: G3, hand: 0 } }).act('V');
      expect(t.ids(t.expect('cards').from)).toEqual([TRIUMPH, G3]);
      t.pick(id).to('FL');
      expect(t.me.drive()).toBe(id === TRIUMPH ? 3 : 2);
      t.battle().attack('FL', 'V').until('battle');
      return t.attack('V', 'V').until('battle', 'option', 'main');
    };
    const t = called(TRIUMPH).yes();
    expect(t.expect('option').cost).toBe('Say "I Said Stand Up!!!"');
    t.yes();
    expect([t.me.rested('FL'), t.me.power('FL')]).toEqual([false, 23_000]);
    // Nobody else is asked to stand up.
    expect(called(G3).active).toBe('opp');
  });
});

test('Flarestrike Dragon and Return Stroke Dragon pay for what they do when they arrive', () => {
  const [FLARESTRIKE, RETURN_STROKE] = ['BSF2022/VGD02', 'BSF2023/VGD01'];
  const me = { V: G3, hand: [FLARESTRIKE, RETURN_STROKE], damage: 2 };
  const t = scenario({ me, opp: { FL: G2, FR: G1, BL: G1 } });
  expect(t.call(FLARESTRIKE, 'FL').yes().me.power('V')).toBe(23_000);
  t.call(RETURN_STROKE, 'FR').yes();
  expect(t.expect('cards').from).toEqual([t.opp.uid('FL'), t.opp.uid('FR')]);
  t.pick('FL');
  expect([t.opp.at('FL'), t.me.power('FR'), t.me.faceUpDamage]).toEqual([null, 11_000, 0]);
});
