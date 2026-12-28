import { describe, expect, test } from 'vitest';
import { G1, G2, scenario } from '../../support/scenario.ts';

const FURY = 'DZ-SS10/001';
const PERGOLA = 'DZ-BT16/014';
const DANCE = 'DZ-SS10/003';
const SKIES = 'DZ-SS10/002';
const SEED = 'DZ-SS10/004';
const TOKEN = 'DZ-SS10/T01';
const PLANT = 'DZ-BT06/T01';
const IGNACIO = 'DZ-SS10/007';
const VITAL = 'DZ-SS10/018';
const OMEGA = 'DZ-BT16/041';

describe('Legend of the Celestial Fury, Estacion', () => {
  test('calls a Plant token and takes one of the top three cards', () => {
    const t = scenario({ me: { V: FURY, damage: 1, deck: [G1, G2, G1, G2] } })
      .act(FURY)
      .yes()
      .to('BC');
    expect(t.me.at('BC')).toBe(PLANT);
    expect(t.expect('cards').from).toHaveLength(3);
    t.pick(G2);
    expect([t.me.zone('hand'), t.me.count('deck')]).toEqual([[G2], 19]);
    expect(t.expect('main').act).toEqual([]);
  });

  test('adds the Plant to the gauge of a Blast token, and looks at five cards from six gauges on', () => {
    const me = { V: FURY, BC: TOKEN, damage: 1, gauges: { plant: 5 }, gaugesOn: 'BC' } as const;
    const t = scenario({ me }).act(FURY).yes();
    expect([t.me.count('gauge'), t.expect('cards').from.length]).toEqual([6, 5]);
    expect(t.me.at('BL')).toBeNull();
  });

  test('pays two plant gauges for a Blast when she attacks', () => {
    const t = scenario({
      me: { V: FURY, BC: TOKEN, gauges: { plant: 2 }, gaugesOn: 'BC', drop: [IGNACIO] },
    });
    t.battle().attack('V', 'V').yes().choose('drop').pick(IGNACIO).to('FL');
    expect([t.me.at('FL'), t.me.count('gauge')]).toEqual([IGNACIO, 0]);
  });
});

describe('the Blast token', () => {
  const board = { V: FURY, BC: TOKEN, FL: G2, FR: G1, BL: G1 } as const;
  test('arrives with the second Estacion', () => {
    const t = scenario({ phase: 'ride', me: { V: DANCE, ride: [SKIES, FURY], soul: [SEED], hand: [G1] } });
    t.ride(SKIES).until('option').yes().until('main');
    expect(t.me.at('BC')).toBe(TOKEN);
  });
  test('turns two or three rear-guards into gauges, which strengthen the front row by three', () => {
    const t = scenario({ me: board }).act(TOKEN).pick('FL', 'FR', 'BL');
    expect([t.me.count('gauge'), t.me.count('hand')]).toEqual([3, 1]);
    expect(t.me.power('V')).toBe(18_000);
    expect(scenario({ me: { ...board, V: G2 } }).canAct(TOKEN)).toBe(false);
  });
  test('loses its gauges when it leaves, and Plant tokens among them are gone', () => {
    const t = scenario({ me: { ...board, gauges: { plant: [PLANT, G1] }, gaugesOn: 'BC' } });
    const { game } = t.match;
    game.move([t.me.uid('BC')], 'drop');
    expect([t.me.zone('gauge'), t.me.zone('drop')]).toEqual([[], [G1]]);
  });
  test('is out of reach for the cards of the opponent', () => {
    const t = scenario({ me: board });
    expect([t.me.has('BC', 'immune'), t.me.has('BC', 'cannotMove')]).toEqual([true, true]);
    expect(scenario({ me: { ...board, V: G2 } }).me.has('BC', 'immune')).toBe(false);
  });
});

test('Ignacio is stronger beside a Blast token', () => {
  const power = (BC?: string) => scenario({ me: { V: FURY, FL: IGNACIO, ...(BC && { BC }) } }).me.power('FL');
  expect([power(), power(TOKEN)]).toEqual([10_000, 15_000]);
});

describe('Legend of the Highest Peak, Estacion "Galloping Pergola"', () => {
  test('takes over the abilities of Celestial Fury and persona rides', () => {
    const t = scenario({ phase: 'ride', me: { V: FURY, hand: [PERGOLA], drop: [FURY], damage: 1 } });
    t.ride(PERGOLA).pick(FURY).until('main');
    expect(t.me.count('hand')).toBe(1);
    expect(t.me.power('V')).toBe(23_000);
    t.act(PERGOLA, '1').yes().to('BC');
    expect(t.me.at('BC')).toBe(PLANT);
  });
  test('plays a Blast order from the drop without its cost', () => {
    const me = { V: PERGOLA, soul: [FURY], drop: [VITAL], BC: TOKEN, deck: [G1] };
    const t = scenario({ me }).act(PERGOLA, '2').pick(VITAL).pick(G1).to('FL');
    expect([t.me.zone('gauge'), t.me.at('FL'), t.me.count('soul')]).toEqual([[VITAL], G1, 0]);
    // It was the order of this turn.
    expect(t.expect('main').order).toEqual([]);
  });
  test('strengthens the front row by day or by night', () => {
    const t = scenario({ phase: 'battle', fresh: true, me: { V: PERGOLA, FL: G2 } }).choose('Defense');
    expect(t.me.power('FL')).toBe(10_000);
    t.endTurn().until('main');
    expect([t.active, t.me.power('FL')]).toEqual(['opp', 15_000]);
  });
});

test('Great Blaze Omega Blast becomes a gauge and calls', () => {
  const t = scenario({ me: { V: FURY, BC: TOKEN, hand: [OMEGA], drop: [IGNACIO] } }).play(OMEGA);
  t.choose('gauge').choose('Blast').pick(IGNACIO).to('FR');
  expect([t.me.zone('gauge'), t.me.at('FR'), t.me.zone('drop')]).toEqual([[OMEGA], IGNACIO, []]);
});
