import { describe, expect, test } from 'vitest';
import { findCard } from '#cards';
import { withoutText } from '#engine/deck.ts';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const TRANSITORY = 'DZ-BT14/016';
const MIRAZH = 'DZ-BT17/015';
const IMAGE = 'TOKEN/zerith-fantome';
const LEYNDART = 'DZ-BT17/066';
const MOONLIGHT = 'DZ-BT13/055';
const EINNERUK = 'DZ-BT17/016';
const CAGE = 'DZ-BT17/T02';
const ALPHARD = 'DZ-BT13/001';
const CRITICAL = 'D-BT01/077';
const MARKED = { FL: ['Crimson Moon'] };

describe('Great Magick Caster of Transitory, Zerith "Fantôme"', () => {
  test('calls her image, which attacks from behind her and drives once', () => {
    const t = scenario({ me: { V: TRANSITORY, damage: 1 }, opp: { hand: 1 } }).act(TRANSITORY, '1');
    expect(t.me.at('BC')).toBe(IMAGE);
    t.battle().attack('BC', 'V').noGuard().until('battle');
    expect(t.me.count('hand')).toBe(1);
  });
  test('loses her image after the turn of the opponent, or before to protect another unit', () => {
    const me = { V: TRANSITORY, BC: IMAGE, hand: 1 };
    const t = scenario({ active: 'opp', phase: 'battle', me }).attack('V', 'V').until('option').yes();
    t.until('guard');
    expect([t.me.power('V'), t.me.at('BC')]).toEqual([23_000, null]);
    expect(scenario({ me }).endTurn().me.at('BC')).toBe(IMAGE);
    expect(scenario({ active: 'opp', me }).endTurn().me.at('BC')).toBeNull();
  });
  test('returns triggers to the deck, once per fight', () => {
    const me = { V: TRANSITORY, soul: [MOONLIGHT], drop: [MOONLIGHT, CRITICAL, CRITICAL, CRITICAL] };
    const t = scenario({ me }).act(TRANSITORY, '2').pick(CRITICAL, CRITICAL);
    expect([t.me.count('bind'), t.me.zone('drop'), t.me.count('deck')]).toEqual([2, [CRITICAL], 22]);
    expect(scenario({ me, opp: { V: G2 } }).canAct(TRANSITORY)).toBe(false);
  });
});

describe('Great Magick Caster of the Crimson Moon, Zerith "Mirazh"', () => {
  test('puts Crimson Moon cards on circles', () => {
    const me = { V: MIRAZH, energy: 3, bind: [LEYNDART] };
    const t = scenario({ me }).act(MIRAZH, '2').to('FR');
    expect([t.me.markers, t.me.zone('bind')]).toEqual([{ FR: ['Crimson Moon'] }, []]);
    expect([t.me.power('V'), t.me.drive('V')]).toEqual([18_000, 3]);
    // Crimson Moonlight can never leave the bind zone.
    expect(scenario({ me: { ...me, bind: [MOONLIGHT] } }).canAct(MIRAZH)).toBe(false);
  });
  test('stands the Fantômes on them after her attack', () => {
    const me = { V: MIRAZH, FL: ALPHARD, FR: ALPHARD, damage: 1, markers: MARKED, rested: ['FL', 'FR'] };
    const t = scenario({ me: { ...me, rested: ['FL', 'FR'] }, opp: { hand: 0 } }).battle();
    t.attack('V', 'V').until('option').yes().until('battle');
    expect([t.me.rested('FL'), t.me.rested('FR')]).toEqual([false, true]);
  });
  test('leads Fantômes that have lost their text and icons', () => {
    const [alphard, transitory] = [ALPHARD, TRANSITORY].map((id) => withoutText(findCard(id)!).id);
    const me = { V: MIRAZH, FL: alphard!, damage: 1, markers: MARKED, rested: ['FL' as const] };
    const t = scenario({ me, opp: { hand: 0 } }).battle();
    t.attack('V', 'V').until('option').yes().until('battle');
    expect(t.me.rested('FL')).toBe(false);
    // Ridden, they are vanguards that check a single drive, and riding the same one again draws nothing.
    const ridden = scenario({ phase: 'ride', me: { V: transitory!, hand: [transitory!] } }).ride(transitory!);
    expect([ridden.me.drive('V'), ridden.me.count('hand')]).toEqual([1, 0]);
    expect(ridden.canAct(transitory!)).toBe(false);
  });
  test('brings back a whole troupe once per fight', () => {
    const t = scenario({ me: { V: MIRAZH, soul: [MIRAZH], drop: [ALPHARD, TRANSITORY, G3] } });
    t.act(MIRAZH, '3').pick(ALPHARD, TRANSITORY).to('FL').to('FR');
    expect([t.me.at('FL'), t.me.at('FR'), t.me.zone('drop')]).toEqual([ALPHARD, TRANSITORY, [G3, MIRAZH]]);
  });
});

test('the Erosion Fantôme Cage protects what is on a marker', () => {
  const t = scenario({ me: { V: MIRAZH, order: [CAGE], FL: ALPHARD, BL: EINNERUK, markers: MARKED } });
  expect([t.me.has('FL', 'immune'), t.me.power('FL')]).toEqual([true, 18_000]);
  expect([t.me.has('BL', 'boost'), t.me.has('BL', 'interceptsFromBack')]).toEqual([true, true]);
});

test('Fairy of Recollection, Einneruk strengthens a marker for the turn', () => {
  const t = scenario({ me: { V: MIRAZH, FL: ALPHARD, drop: [EINNERUK, EINNERUK], markers: MARKED } });
  t.act(EINNERUK);
  expect([t.me.power('FL'), t.canAct(EINNERUK)]).toEqual([23_000, false]);
});

describe('Crimson Moonlight', () => {
  const deck = [G1, LEYNDART, G2];
  test('calls a unit or takes a Crimson Moon card', () => {
    const t = scenario({ me: { V: TRANSITORY, hand: [MOONLIGHT], deck } })
      .play(MOONLIGHT)
      .pick(LEYNDART);
    expect(t.me.zone('hand')).toEqual([LEYNDART]);
    const called = scenario({ me: { V: TRANSITORY, hand: [MOONLIGHT], deck } })
      .play(MOONLIGHT)
      .pick(G2);
    expect(called.to('FL').me.at('FL')).toBe(G2);
  });
  test('gives a card for nothing', () => {
    const t = scenario({ me: { V: TRANSITORY, hand: [MOONLIGHT], deck } })
      .play(MOONLIGHT)
      .pick();
    expect(t.me.count('hand')).toBe(1);
  });
  test('needs a Fantôme', () => {
    expect(scenario({ me: { hand: [MOONLIGHT] } }).expect('main').order).toEqual([]);
  });
});
