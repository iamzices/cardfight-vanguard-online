import { describe, expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const ODIUM = 'DZ-BT05/005';
const AMORTA = 'DZ-BT02/010';
const ANIMUS = 'DZ-BT13/006';
const BANE = 'DZ-BT05/051';
const TIGLATT = 'DZ-BT05/082';
const TIMEPIECE = 'DZ-BT05/T02';
const URUT = 'DZ-BT13/007';
const IDIRAS = 'DZ-BT02/012';

describe('Destined One of Time, Liael=Odium', () => {
  const me = { V: ODIUM, FL: G2, hand: [G1, G1], soul: 0, gauges: { regress: [BANE, BANE, G1, G1, G1] } };
  test('strengthens the front row for every Distorted Bane', () => {
    expect(scenario({ me }).me.power('FL')).toBe(20_000);
  });

  test('takes another turn without a ride phase and a main phase, and with one drive less', () => {
    const t = scenario({ me, opp: { hand: 0 } })
      .battle()
      .attack('V', 'V')
      .until('option')
      .yes();
    t.until('battle').endTurn().until('battle');
    expect([t.active, t.match.game.s.turn, t.match.game.s.phase]).toEqual(['me', 7, 'battle']);
    expect(t.me.drive('V')).toBe(1);
    // After that it is the opponent's turn as usual, with all its phases.
    t.endTurn().until('main');
    expect([t.active, t.match.game.s.turn]).toEqual(['opp', 8]);
  });

  test('does not without five gauges', () => {
    const few = { ...me, gauges: { regress: 4 } };
    const t = scenario({ me: few, opp: { hand: 0 } })
      .battle()
      .attack('V', 'V')
      .until('battle', 'option');
    expect(t.asking.kind).toBe('battle');
  });
});

test('Fated One of Time, Liael=Amorta binds a unit and finds the same card again', () => {
  const t = scenario({ me: { V: AMORTA, FL: IDIRAS, damage: 1, soul: 1, deck: [G1, IDIRAS] } });
  t.battle().attack('V', 'V').yes().pick(IDIRAS).to('FL');
  expect([t.me.at('FL'), t.me.zone('bind')]).toEqual([IDIRAS, [IDIRAS]]);
});

describe('One Who Bears Resolve and Sin, Liael=Animus', () => {
  test('can only be ridden from Odium or Amorta, which counts as a persona ride', () => {
    const from = (V: string) => scenario({ phase: 'ride', me: { V, hand: [ANIMUS] } });
    expect(from(G3).asking.kind).toBe('main');
    expect(from(ODIUM).ride(ANIMUS).me.power('V')).toBe(23_000);
  });
  test('takes over the name and the abilities of the one it is chosen for', () => {
    const me = { V: ODIUM, hand: [ANIMUS], FL: G2, gauges: { regress: [BANE] }, deck: [G1, G2, G3] };
    const t = scenario({ phase: 'ride', me }).ride(ANIMUS);
    t.pick(G3).choose('gauge').pick(G3).until('main');
    expect([t.me.zone('gauge'), t.me.power('FL')]).toEqual([[BANE], 10_000 + 10_000 + 5000]);
  });
});

test('Steam Maiden, Tiglatt brings the Destined Timepiece, and only Liael can be ridden from then on', () => {
  const ride = [G2, ODIUM];
  const t = scenario({ phase: 'ride', me: { V: 'BLANK/0', ride: [TIGLATT, ...ride], hand: [G1] } });
  t.ride(TIGLATT).yes().until('main');
  expect(t.me.zone('order')).toEqual([TIMEPIECE]);
  const later = scenario({ phase: 'ride', me: { V: G2, order: [TIMEPIECE], hand: [G3, ODIUM] } });
  expect(later.ids(later.expect('ride').hand)).toEqual([ODIUM]);
});

test('Urut&Luael looks for a grade 3 once per turn when a Liael keeps or binds it', () => {
  const t = scenario({ me: { V: ODIUM, hand: [URUT, URUT], soul: 1, deck: [G1, G3] } });
  t.battle().attack('V', 'V').yes().pick(URUT).until('cards').pick(G3);
  expect(t.me.zone('hand').slice(0, 2)).toEqual([URUT, G3]);
});
