import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const YUKINA = 'DZ-TBP01/016';
const SAYO = 'DZ-TBP01/017';
const LISA = 'DZ-TBP01/018';
const AKO = 'DZ-TBP01/019';
const RINKO = 'DZ-TBP01/020';
const SPRECHCHOR = 'DZ-TBP01/052';
const FLASHLIGHT = 'DZ-TBP01/053';
const VIOLET_FLAME = 'DZ-TBP01/054';
const YUKINA_2 = 'DZ-TBP01/076';
const YUKINA_1 = 'DZ-TBP01/077';
const DRIVE_YOUR_HEART = 'DZ-TBP01/045';
const STICKER = 'DZ-TBP01/042';

const BAND = { FL: SAYO, FR: LISA, BL: RINKO, BR: AKO };

describe('Yukina Minato [Unshakable Trust]', () => {
  const me: SideSetup = { V: YUKINA, hand: [VIOLET_FLAME, SAYO, G1] };
  test('attacks again for a card of the band after Music was played, with one drive check less', () => {
    const t = scenario({ me }).play(VIOLET_FLAME).until('main').battle().attack('V', 'V').yes();
    expect([t.me.zone('soul'), t.me.rested('V'), t.me.drive()]).toEqual([[SAYO], false, 1]);
    t.attack('V', 'V');
    expect([t.me.count('hand'), t.active]).toEqual([1 + 2 + 1, 'opp']);
  });
  test('keeps her drive after a persona ride', () => {
    const t = scenario({ phase: 'ride', me: { ...me, hand: [YUKINA, VIOLET_FLAME, SAYO] } }).ride(YUKINA);
    t.play(VIOLET_FLAME).until('main').battle().attack('V', 'V').yes();
    expect([t.me.rested('V'), t.me.drive()]).toEqual([false, 2]);
  });
  test('does not stand without Music', () => {
    const t = scenario({ me }).battle().attack('V', 'V').yes();
    expect([t.me.rested('V'), t.me.count('soul')]).toEqual([true, 0]);
  });
});

describe('Sayo Hikawa [One Note at a Time]', () => {
  const me: SideSetup = { V: YUKINA, hand: [VIOLET_FLAME, G1], drop: [SAYO], soul: 2 };
  const play = (setup: SideSetup, song = VIOLET_FLAME): Scenario => scenario({ me: setup }).play(song);
  test('comes from the drop zone to the front row right circle with Music, and is safe there until the next turn ends', () => {
    const t = play(me).first(SAYO).yes().until('main');
    expect([t.me.at('FR'), t.me.count('soul')]).toEqual([SAYO, 0]);
    t.endTurn().until('main');
    expect(t.me.has('FR', 'resist')).toBe(true);
    t.battle().attack('V', 'V').guard('FR');
    expect(t.defending).toBe(13_000 + 5_000 + 5_000);
  });
  test('stays there without a grade 3 Yukina, or with Music of another band', () => {
    for (const t of [
      play({ ...me, V: YUKINA_2 }),
      play({ ...me, hand: [DRIVE_YOUR_HEART], drop: [SAYO] }, DRIVE_YOUR_HEART),
    ])
      expect(t.until('main').me.zone('drop')).toEqual([SAYO]);
  });
});

test('Lisa Imai [This Is Destiny!] costs damage or a grade 3 Yukina from the soul', () => {
  const me = { V: YUKINA_2, FL: LISA, damage: 1, soul: [YUKINA_1, YUKINA, G3], deck: [SAYO, G1, SPRECHCHOR] };
  const t = scenario({ me }).act('FL');
  expect(t.expect('option').options).toEqual(['Soul-Blast 1', 'Counter-Blast 1']);
  t.choose('Soul-Blast');
  expect(t.me.zone('drop')).toEqual([YUKINA]);
  const { from, among } = t.expect('cards');
  expect([t.ids(from), among.length]).toEqual([[SAYO, SPRECHCHOR], 5]);
  expect(t.pick(SPRECHCHOR).me.zone('hand')).toEqual([SPRECHCHOR]);
  const poor = scenario({ me: { ...me, damage: 0, soul: [YUKINA_1, G3] } });
  expect(poor.canAct('FL')).toBe(false);
});

test('Ako Udagawa [To the Peak Beyond Heights] charges on the back row right circle, unless that was done already', () => {
  const me = { V: YUKINA_2, BR: AKO, energy: 3, spent: 2, drop: [STICKER, STICKER] };
  const t = scenario({ me }).act('BR');
  expect([t.me.faceUpDamage, t.me.energy, t.canAct('BR')]).toEqual([1, 0, false]);
  expect(scenario({ me }).act(STICKER).choose('Counter-Charge').canAct('BR')).toBe(false);
  expect(scenario({ me: { ...me, BL: AKO } }).canAct('BL')).toBe(false);
});

test('Rinko Shirokane [Conveying Tones] draws for Music of the band on the back row left circle', () => {
  const me = { V: YUKINA_2, BL: RINKO, BR: RINKO, damage: 2, hand: [VIOLET_FLAME] };
  const t = scenario({ me }).play(VIOLET_FLAME).first(RINKO).yes().until('main');
  expect([t.me.count('hand'), t.me.faceUpDamage]).toEqual([1, 1]);
  const other = scenario({ me: { ...me, hand: [DRIVE_YOUR_HEART] } })
    .play(DRIVE_YOUR_HEART)
    .until('main');
  expect(other.me.count('hand')).toBe(0);
});

describe('Sprechchor', () => {
  const me: SideSetup = { V: YUKINA, ...BAND, BC: SPRECHCHOR };
  const opp: SideSetup = { hand: 1, FL: G2 };
  test('gives power for each time the band has attacked that unit this turn', () => {
    const t = scenario({ me, opp }).battle().attack('FL', 'V').noGuard();
    t.attack('V', 'V').yes();
    expect(t.attacking).toBe(13_000 + 2 * 5_000);
    t.noGuard().no().attack('FR', 'FL');
    expect(t.attacking).toBe(10_000 + 5_000);
    t.noGuard();
    expect(t.me.power('FR')).toBe(10_000);
    const last = scenario({ me, opp }).battle().attack('FL', 'V').noGuard().attack('V', 'V').yes();
    expect(last.noGuard().no().attack('FR', 'V').attacking).toBe(10_000 + 3 * 5_000);
  });
  test('needs the whole band and a grade 3 Yukina', () => {
    const plain = (own: SideSetup): number => scenario({ me: own, opp }).battle().attack('V', 'V').attacking;
    expect(plain({ ...me, FR: SAYO })).toBe(13_000);
    expect(plain({ ...me, V: YUKINA_2 })).toBe(10_000);
  });
});

test('FLASHLIGHT calls one of the band from the drop zone and strengthens the front row for a turn', () => {
  const me: SideSetup = { V: YUKINA, FL: SAYO, FR: G2, hand: [FLASHLIGHT], drop: [LISA, G1] };
  const powers = (t: Scenario): number[] => (['FL', 'V', 'FR', 'BL'] as const).map((c) => t.me.power(c));
  const t = scenario({ me }).play(FLASHLIGHT);
  expect(t.ids(t.expect('cards').from)).toEqual([LISA]);
  t.pick(LISA).to('BL');
  expect(powers(t)).toEqual([15_000, 18_000, 10_000, 10_000]);
  expect(powers(t.endTurn().until('main'))).toEqual([10_000, 13_000, 10_000, 10_000]);
  const early = scenario({ me: { ...me, V: YUKINA_2 } })
    .play(FLASHLIGHT)
    .pick();
  expect([early.me.power('FL'), early.me.power('V')]).toEqual([10_000, 10_000]);
});

test('Yukina Minato finds Music and Lisa as she becomes grade 2', () => {
  const deck = [SAYO, LISA, DRIVE_YOUR_HEART, VIOLET_FLAME];
  const t = scenario({ phase: 'ride', me: { V: YUKINA_1, hand: [YUKINA_2], deck } }).ride(YUKINA_2);
  expect(t.first(YUKINA_1).ids(t.expect('cards').from)).toEqual([VIOLET_FLAME]);
  expect(t.pick(VIOLET_FLAME).ids(t.expect('cards').from)).toEqual([LISA]);
  expect(t.pick(LISA).me.zone('hand')).toEqual([VIOLET_FLAME, LISA]);
});
