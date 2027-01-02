import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type Scenario, scenario } from '../../support/scenario.ts';

const KYOYA = 'DZ-TB03/016';
const ARMOR = 'DZ-TB03/077';
const SOPHIA = 'DZ-TB03/018';
const BARON_SHIDO = 'DZ-TB03/024';
const SECURITY_CHIEF = 'DZ-TB03/138';
const ARM_OF_SOPHIA = 'DZ-TB03/139';
const DAVIDE = 'DZ-TB03/039';
const ROUGA = 'DZ-TB03/040';
/** Ten more <Disaster> with names of their own, one of which is an order. None is a <Buddyfighter>. */
const DISASTERS = ['017', '018', '023', '024', '041', '042', '043', '077', '138', '139'].map(
  (n) => `DZ-TB03/${n}`,
);

describe('Demon Lord of Demise, Kyoya', () => {
  test('finds a card that has <Disaster> as an additional race', () => {
    const t = scenario({ me: { V: KYOYA, deck: [BARON_SHIDO], gauges: { gauge: 1 } } });
    t.act('V');
    expect(t.ids(t.expect('cards').from)).toEqual([BARON_SHIDO]);
  });

  test('gives his front row [Power] +15000 when he is ridden over himself', () => {
    const t = scenario({ phase: 'ride', me: { V: KYOYA, hand: [KYOYA], FL: G1, BL: G1 } });
    t.ride(KYOYA);
    expect([t.me.power('V'), t.me.power('FL'), t.me.power('BL')]).toEqual([28_000, 23_000, 8000]);
  });

  test('stands a second <Disaster> of another name once there are twelve different ones', () => {
    const attack = (drop: string[]): Scenario =>
      scenario({
        me: { V: KYOYA, FL: DAVIDE, FR: ROUGA, BL: DAVIDE, rested: ['FL', 'FR', 'BL'], drop, damage: 1 },
      })
        .battle()
        .attack('V', 'V')
        .yes()
        .pick('FL');
    const few = attack(DISASTERS.slice(1)).until('battle');
    expect([few.me.rested('FL'), few.me.rested('FR')]).toEqual([false, true]);
    const many = attack([...DISASTERS, ...DISASTERS]);
    expect([many.me.rested('FL'), many.me.rested('FR'), many.me.rested('BL')]).toEqual([false, false, true]);
  });
});

test("Security Chief, Shido comes to (RC) under Kyoya, together with a Demon Lord's Arm, Sophia", () => {
  const ridden = (soul: string[]): Scenario =>
    scenario({ phase: 'ride', me: { V: SECURITY_CHIEF, hand: [KYOYA], soul } }).ride(KYOYA);
  const both = ridden([ARM_OF_SOPHIA, G1]).to('BL').to('FL');
  expect([both.me.at('BL'), both.me.at('FL')]).toEqual([ARM_OF_SOPHIA, SECURITY_CHIEF]);
  expect(both.me.zone('soul')).toEqual([G1]);
  const alone = ridden([G1]).to('FL');
  expect([alone.me.at('FL'), alone.me.zone('soul')]).toEqual([SECURITY_CHIEF, [G1]]);
});

test("Demon Lord's Arm, Sophia turns the two units of her column into a card after she boosted Shido", () => {
  const t = scenario({ me: { V: KYOYA, FL: SECURITY_CHIEF, BL: ARM_OF_SOPHIA } });
  t.battle().attack('FL', 'V', true).yes();
  expect([t.me.at('FL'), t.me.at('BL'), t.me.count('hand')]).toEqual([null, null, 1]);
});

test("Purgatory Demonic Swordsman's Armor counts different <Disaster> on the field and in drop together", () => {
  const armed = (drop: string[], opponent = G3): [number, number] => {
    const t = scenario({
      me: { V: KYOYA, FL: DAVIDE, arms: [ARMOR], drop },
      opp: { V: opponent, hand: 1 },
    });
    t.battle().attack('V', 'V').until('guard');
    return [t.attacking, t.me.critical('V')];
  };
  expect(armed(DISASTERS.slice(2))).toEqual([22_000, 1]);
  expect(armed([DAVIDE, ...DISASTERS.slice(1)])).toEqual([23_000, 2]);
  expect(armed(DISASTERS.slice(1), G2)).toEqual([23_000, 1]);
});

describe('Mysterious Fortune Teller, Sophia', () => {
  const FROZEN_STARS = 'DZ-TB03/061';
  const SCYTHE = 'DZ-TB03/072';
  const AQULTA_GWANEFF = 'DZ-TB03/038';
  const called = (deck: string[]): Scenario =>
    scenario({ me: { V: KYOYA, hand: [SOPHIA, G1], gauges: { gauge: 1 }, deck } })
      .call(SOPHIA, 'FL')
      .yes();

  test('finds a set order for hand or for the order zone', () => {
    const t = called([FROZEN_STARS, SCYTHE]).choose('set order').pick(FROZEN_STARS).choose('order zone');
    expect([t.me.zone('order'), t.me.zone('hand')]).toEqual([[FROZEN_STARS], []]);
  });

  test('finds an item for hand, or arms the vanguard with it if that can hold it', () => {
    const t = called([SCYTHE]).choose('item card').pick(SCYTHE).choose('Arm');
    expect([t.me.zone('beside'), t.me.zone('hand')]).toEqual([[SCYTHE], []]);
    const kept = called([AQULTA_GWANEFF]).choose('item card').pick(AQULTA_GWANEFF);
    expect([kept.me.zone('beside'), kept.me.zone('hand')]).toEqual([[], [AQULTA_GWANEFF]]);
  });
});
