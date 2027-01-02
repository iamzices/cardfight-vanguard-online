import { describe, expect, test } from 'vitest';
import { G1, type Scenario, scenario } from '../../support/scenario.ts';

const number = (n: number): string => `DZ-TBP01/${String(n).padStart(3, '0')}`;

/** The bands in the order of their numbers: five units, three Music cards, and grades 2 to 0 of the leader each. */
const BANDS = [
  "Poppin'Party",
  'Afterglow',
  'Pastel*Palettes',
  'Roselia',
  'Hello, Happy World!',
  'Morfonica',
  'RAISE A SUILEN',
  'MyGO!!!!!',
].map((name, i) => ({
  name,
  units: [1, 2, 3, 4, 5].map((n) => number(5 * i + n)),
  music: [43, 44, 45].map((n) => number(3 * i + n)),
  leader: [67, 68, 69].map((n) => number(3 * i + n)),
}));

describe.each(BANDS)('$name', ({ units, music, leader }) => {
  const [first = '', second = ''] = units;
  const [grade3 = '', , grade1 = ''] = music;

  test('gives a card for the leader of grade 0 to the player who went second', () => {
    const drawn = (turn: number): number =>
      scenario({ phase: 'ride', turn, me: { V: leader[2], hand: [G1] } })
        .ride(G1)
        .me.count('hand');
    expect([drawn(2), drawn(3)]).toEqual([1, 0]);
  });
  test('finds one of its cards among the top five with the Music of grade 1', () => {
    const deck = [second, grade3, number(41), G1, G1, first];
    const t = scenario({ me: { V: first, hand: [grade1], deck } }).play(grade1);
    const { from, among } = t.expect('cards');
    expect([t.ids(from), among.length]).toEqual([[second, grade3], 3]);
    expect(t.pick(second).me.zone('hand')).toEqual([second]);
  });
  test('keeps units from the circle on which its Music lies', () => {
    for (const song of music) {
      const t = scenario({ me: { V: first, BC: song, hand: [G1] } });
      expect(() => t.call(G1, 'BC')).toThrow();
    }
  });
});

const OTHERS = ['Hello, Happy World!', 'RAISE A SUILEN'];
test.each(BANDS.filter(({ name }) => !OTHERS.includes(name)))(
  'The leader of $name plays Music of the band for damage, before any other order',
  ({ units: [leader = '', mate = ''], music: [grade3 = '', grade2 = '', grade1 = ''] }) => {
    const me = { V: leader, damage: 1, hand: [grade2], drop: [grade1, mate], deck: [grade3, mate] };
    const t = scenario({ me }).act(leader).choose('drop');
    expect(t.ids(t.expect('cards').from)).toEqual([grade1]);
    t.pick(grade1);
    expect([t.me.at('BC'), t.me.faceUpDamage]).toEqual([grade1, 0]);
    const other = scenario({ me }).act(leader).choose('deck');
    expect(other.ids(other.expect('cards').from)).toEqual([grade3]);
    expect(scenario({ me }).play(grade2).until('main').canAct(leader)).toBe(false);
  },
);

const TOMORI = number(36);
const ANON = number(37);

describe('Michelle Sticker', () => {
  const STICKER = number(42);
  const LAYER = number(31);
  const PAGE = number(66);

  test('cannot be played, but is discarded for a card of any band, one in a turn', () => {
    const t = scenario({ me: { V: TOMORI, hand: [STICKER, STICKER], deck: [LAYER, PAGE, G1, ANON] } });
    expect(t.expect('main').order).toEqual([]);
    t.act(STICKER);
    const { from, among } = t.expect('cards');
    expect([t.ids(from), among.length]).toEqual([[LAYER, PAGE], 1]);
    t.pick(LAYER);
    expect([t.me.zone('hand'), t.canAct(STICKER)]).toEqual([[STICKER, LAYER], false]);
    expect(t.endTurn().until('main').endTurn().until('main').canAct(STICKER)).toBe(true);
  });
  test('draws a card for energy or soul if it is discarded to ride from the ride deck', () => {
    const [grade1, grade2] = [number(89), number(88)];
    const me = { V: grade1, ride: [grade2], hand: [STICKER], energy: 3 };
    const t = scenario({ phase: 'ride', me }).ride(grade2);
    expect(t.first(STICKER).yes().expect('option').options).toEqual(['Soul-Blast 1', 'Energy-Blast 3']);
    expect([t.choose('Energy').me.count('hand'), t.me.energy]).toEqual([1, 0]);
  });
  test('two of them in the drop zone call a unit of the race of the vanguard, or charge', () => {
    const me = { V: TOMORI, drop: [STICKER, STICKER], spent: 1, deck: [LAYER, PAGE, ANON] };
    const use = (): Scenario => scenario({ me }).act(STICKER);
    const t = use().choose('call');
    expect(t.ids(t.expect('cards').from)).toEqual([ANON]);
    expect([t.pick(ANON).to('FL').me.at('FL'), t.me.count('drop')]).toEqual([ANON, 0]);
    expect(use().choose('Counter-Charge').me.faceUpDamage).toBe(1);
    expect(scenario({ me: { ...me, drop: [STICKER] } }).canAct(STICKER)).toBe(false);
  });
});

test('The over trigger of the bands returns a card from the drop zone and gives critical', () => {
  const me = { V: TOMORI, FL: G1, deck: [number(41)], drop: [ANON, G1] };
  const t = scenario({ me }).battle().attack('V', 'V').trigger('V').pick(ANON).pick('FL');
  expect([t.me.zone('hand').includes(ANON), t.me.power('V'), t.me.critical('FL')]).toEqual([
    true,
    100_013_000,
    2,
  ]);
});
