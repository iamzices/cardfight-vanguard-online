import { describe, expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const BLESSFAVOR = 'D-BT01/025';
const ASHER = 'D-BT05/037';
const YOLANDA = 'D-BT12/034';
const PHILANDER = 'D-BT13/015';
const SEA_RUMBLE = 'DZ-BT01/014';
const COUTIR = 'DZ-BT02/037';
const ALVINA = 'DZ-BT03/018';
const CUTLASS = 'DZ-BT06/019';
const SINCERIETE = 'DZ-BT08/015';
const HARVEST = 'DZ-BT09/017';
const TIDE_LINE = 'D-BT09/FR34';
const PLANAR_PREVENT = 'D-BT01/052';
const BIST = 'D-BT09/015';
const IWELETH = 'D-BT10/032';
const HYDRAGRUM = 'D-BT10/036';
const MAGNOLIA = 'D-SD04/001';
const MAELSTROM = 'D-BT08/009';
const TIDAL = 'D-BT08/010';
const GRIEF = 'D-BT01/054';
const PLANT = 'DZ-BT06/T01';

test('Blessfavor heals only with more damage than the opponent', () => {
  const check = (mine: number) =>
    scenario({ me: { damage: mine, deck: [BLESSFAVOR], FL: G2 }, opp: { damage: 2, hand: 0 } })
      .battle()
      .attack('V', 'V')
      .trigger('V')
      .pick('FL');
  const healed = check(3);
  expect([healed.me.count('damage'), healed.me.critical('FL'), healed.me.power('FL')]).toEqual([
    2, 2, 20_000,
  ]);
  expect(check(2).me.count('damage')).toBe(2);
});

test('Sea Rumble Brave Shooter draws when it guards or pays for a ride', () => {
  const guard = scenario({ active: 'opp', me: { hand: [SEA_RUMBLE], damage: 1 }, opp: { FL: G2 } });
  guard.battle().attack('FL', 'V').guard(SEA_RUMBLE).yes();
  expect(guard.me.count('hand')).toBe(1);
  const ride = scenario({ phase: 'ride', me: { V: G2, ride: [G3], hand: [SEA_RUMBLE], energy: 3 } });
  ride.ride(G3).yes();
  expect([ride.me.count('hand'), ride.me.energy]).toEqual([1, 0]);
});

test('Sea Rumble Brave Shooter trades for a card in the drop on a persona ride', () => {
  // Not the grade 3, the trigger, the sentinel or another Sea Rumble.
  const board = { V: MAGNOLIA, energy: 3, drop: [G2, GRIEF, G3, ASHER, PLANAR_PREVENT, SEA_RUMBLE] };
  const t = scenario({ phase: 'ride', me: { ...board, hand: [MAGNOLIA, SEA_RUMBLE] } });
  t.ride(MAGNOLIA).call(SEA_RUMBLE, 'FL').yes();
  expect(t.expect('cards').from).toHaveLength(2);
  t.pick(GRIEF).pick(G1);
  expect(t.me.zone('hand')).toEqual([GRIEF]);
  const plain = scenario({ me: { ...board, hand: [SEA_RUMBLE] } }).call(SEA_RUMBLE, 'FL');
  expect(plain.asking.kind).toBe('main');
});

test('Harvest Elf calls a Plant, and trades its column for a card', () => {
  const t = scenario({ me: { hand: [HARVEST], FL: G2, soul: 1 }, opp: { hand: 0 } });
  t.call(HARVEST, 'BL').yes().to('BR');
  expect([t.me.at('BR'), t.me.power('BL')]).toEqual([PLANT, 10_000]);
  t.battle().attack('FL', 'V', true).yes();
  expect([t.me.at('FL'), t.me.at('BL'), t.me.count('hand')]).toEqual([null, null, 1]);
});

test('Thriving Dragon calls a Plant at [Rest] when its attack hits', () => {
  const attack = () =>
    scenario({ me: { FL: 'D-BT12/090' }, opp: { hand: [G1] } })
      .battle()
      .attack('FL', 'V');
  const hit = attack().noGuard().yes().to('BL');
  expect([hit.me.at('BL'), hit.me.rested('BL')]).toEqual([PLANT, true]);
  expect(attack().guard(G1).asking.kind).toBe('battle');
});

test('Yolanda retires two small units to boost harder, and Philander grows with ten cards in the drop', () => {
  const t = scenario({ me: { BC: YOLANDA, FL: G1, FR: G1, BL: G2 }, opp: { hand: 1 } });
  t.battle().attack('V', 'V', true).yes();
  expect([t.me.at('FL'), t.me.at('FR'), t.me.at('BL')]).toEqual([null, null, G2]);
  expect(t.attacking).toBe(31_000);
  const p = scenario({ me: { hand: [PHILANDER], drop: 9, deck: [G3] } });
  p.call(PHILANDER, 'BL').pick(G3);
  expect([p.me.count('drop'), p.me.power('BL')]).toEqual([10, 18_000]);
});

test('Tide Line Dragon needs a persona ride', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: MAGNOLIA, hand: [MAGNOLIA], FL: TIDE_LINE, BL: G1, soul: 1 },
  });
  t.ride(MAGNOLIA).act('FL').pick(MAGNOLIA).pick('BL');
  expect([t.me.power('FL'), t.me.power('BL')]).toEqual([30_000, 18_000]);
  expect(scenario({ me: { FL: TIDE_LINE, soul: 1 } }).canAct('FL')).toBe(false);
});

test('Alvina fetches an order or calls a small unit', () => {
  const board = { hand: [ALVINA], drop: [GRIEF, COUTIR, G2], energy: 3 };
  const order = scenario({ me: board }).call(ALVINA, 'BC').yes().choose(0);
  expect(order.me.zone('hand')).toEqual([GRIEF]);
  const unit = scenario({ me: board }).call(ALVINA, 'BC').yes().choose(1).to('BL');
  expect(unit.me.at('BL')).toBe(COUTIR);
});

test('Dancing Cutlass works only under a vanguard with a clan', () => {
  const t = scenario({ me: { V: MAELSTROM, drop: [CUTLASS, CUTLASS], spent: 1 } });
  t.act(CUTLASS);
  expect([t.me.count('removed'), t.me.faceUpDamage]).toEqual([2, 1]);
  expect(scenario({ me: { drop: [CUTLASS, CUTLASS], spent: 1 } }).expect('main').act).toHaveLength(0);

  // It is discarded before the ride, so the vanguard that is ridden over decides.
  const ride = (V: string, to: string) =>
    scenario({ phase: 'ride', me: { V, ride: [to], hand: [CUTLASS], energy: 3 } }).ride(to);
  const drawn = ride(TIDAL, MAGNOLIA).yes();
  expect([drawn.me.count('hand'), drawn.me.energy]).toEqual([1, 0]);
  expect(ride(G2, MAELSTROM).asking.kind).toBe('main');
});

describe('Honest Rendition, Sinceriete', () => {
  test('draws when it pays for riding a Magnolia', () => {
    const t = scenario({ phase: 'ride', me: { V: G2, ride: [MAGNOLIA], hand: [SINCERIETE], energy: 3 } });
    t.ride(MAGNOLIA).yes().choose(1);
    expect([t.me.count('hand'), t.me.energy]).toEqual([1, 0]);
  });

  test('replaces printed power, so a second one adds nothing', () => {
    const t = scenario({ me: { V: MAGNOLIA, FL: G1, drop: [SINCERIETE, SINCERIETE] } });
    t.act(SINCERIETE).act(SINCERIETE);
    expect(t.me.power('FL')).toBe(15_000);
    expect(t.me.count('drop')).toBe(0);
  });
});

test('Bist Aiyatvas takes an order back once the vanguard is grade 3', () => {
  const at = (V: string) => scenario({ me: { V, BL: BIST, drop: [GRIEF], damage: 1, soul: 1 } });
  const t = at(G3).act('BL');
  expect([t.me.zone('hand'), t.me.faceUpDamage, t.me.count('soul')]).toEqual([[GRIEF], 0, 0]);
  expect(at(G2).canAct('BL')).toBe(false);
});

test('Depth Iweleth lays a marker and finds Masque of Hydragrum', () => {
  const t = scenario({ me: { hand: [IWELETH], deck: [G1, HYDRAGRUM], damage: 1, soul: 1 } });
  t.call(IWELETH, 'FL').yes().to('FL').pick(HYDRAGRUM);
  expect(t.me.zone('hand')).toEqual([HYDRAGRUM]);
  expect(t.me.markers.FL).toEqual(['Dragontree']);
});
