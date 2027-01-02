import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const KOKORO = 'DZ-TBP01/021';
const KAORU = 'DZ-TBP01/022';
const HAGUMI = 'DZ-TBP01/023';
const KANON = 'DZ-TBP01/024';
const MISAKI = 'DZ-TBP01/025';
const SMILE_CONNECTION = 'DZ-TBP01/055';
const SMILEY_CAROL = 'DZ-TBP01/056';
const STARRING = 'DZ-TBP01/057';
const KOKORO_2 = 'DZ-TBP01/079';
const KOKORO_1 = 'DZ-TBP01/080';
const KOKORO_0 = 'DZ-TBP01/081';
const STICKER = 'DZ-TBP01/042';

const opp = { hand: 1 };

describe('Kokoro Tsurumaki [Smiles Connect Us All]', () => {
  test('finds Michelle as the main phase begins, and Misaki is regarded as her', () => {
    const me = { V: KOKORO, soul: 1, deck: [MISAKI], drop: [KANON, MISAKI, STICKER] };
    const t = scenario({ phase: 'ride', me }).yes().choose('drop');
    expect(t.ids(t.expect('cards').from)).toEqual([MISAKI, STICKER]);
    expect(t.pick(MISAKI).me.zone('hand')).toEqual([MISAKI]);
    const other = scenario({ phase: 'ride', me }).yes().choose('deck');
    expect(other.pick(MISAKI).me.zone('hand')).toEqual([MISAKI]);
    expect(other.expect('main')).toBeDefined();
  });
  test('strengthens one of the band, which attacks from the back row if Music of the band was played', () => {
    const me = { V: KOKORO, BL: HAGUMI, BR: G2, energy: 2, hand: [STARRING] };
    const canAttack = (t: Scenario, circle: 'BL' | 'BR'): boolean =>
      t
        .battle()
        .expect('battle')
        .attackers.some(({ uid }) => uid === t.me.uid(circle));
    const t = scenario({ me }).play(STARRING).until('main').act('V');
    expect([t.me.power('BL'), t.me.power('BR')]).toEqual([15_000, 10_000]);
    expect([canAttack(t, 'BL'), t.me.energy]).toEqual([true, 1]);
    expect(canAttack(scenario({ me }).act('V'), 'BL')).toBe(false);
  });
});

describe('Kaoru Seta [Runway Magic]', () => {
  const me: SideSetup = { V: KOKORO, FL: KAORU, damage: 1, energy: 1, soul: [G1, KOKORO_1] };
  test('draws a card for damage as she attacks', () => {
    const t = scenario({ me }).battle().attack('FL', 'V');
    expect(t.expect('option').cost).toBe('Counter-Blast 1');
    expect([t.yes().me.count('hand'), t.me.faceUpDamage]).toEqual([1, 0]);
  });
  test('can be paid for with a Kokoro from the soul once Kokoro has chosen her', () => {
    const t = scenario({ me: { ...me, damage: 0 } })
      .act('V')
      .battle()
      .attack('FL', 'V')
      .yes();
    expect([t.me.count('hand'), t.me.zone('drop')]).toEqual([1, [KOKORO_1]]);
    const other = scenario({ me: { ...me, damage: 0 } }).battle();
    expect(other.attack('FL', 'V').expect('battle')).toBeDefined();
  });
});

test('Hagumi Kitazawa [Smiles without Borders] lends Kokoro or Kaoru her power for a battle', () => {
  const me = { V: KOKORO, FL: KAORU, FR: HAGUMI, BL: KANON, damage: 1, energy: 1 };
  const t = scenario({ me, opp }).act('V').pick('FR').battle().attack('FR', 'V').yes();
  expect(t.ids(t.expect('cards').from)).toEqual([KOKORO, KAORU]);
  t.pick('V').noGuard();
  expect(t.me.power('V')).toBe(13_000);
  t.attack('V', 'V');
  expect(t.attacking).toBe(13_000 + 15_000);
  expect(t.noGuard().me.power('V')).toBe(13_000);
});

describe('Kanon Matsubara [Overlapping Voices]', () => {
  const me: SideSetup = { V: KOKORO, FL: KAORU, BL: KANON, soul: 1 };
  test('stands to boost Kaoru in her column after the attack', () => {
    const t = scenario({ me: { ...me, rested: ['BL'] }, opp })
      .battle()
      .attack('FL', 'V')
      .yes();
    expect([t.attacking, t.me.rested('BL'), t.me.count('soul')]).toEqual([18_000, true, 0]);
  });
  test('does not if Kaoru is boosted already, or without a grade 3 Kokoro', () => {
    const boosted = scenario({ me, opp }).battle().attack('FL', 'V', true);
    expect(boosted.expect('guard')).toBeDefined();
    const early = scenario({ me: { ...me, V: KOKORO_2 }, opp })
      .battle()
      .attack('FL', 'V');
    expect(early.attacking).toBe(10_000);
  });
});

describe('Misaki Okusawa [Days Spent Spreading Smiles]', () => {
  const me: SideSetup = { V: KOKORO, BL: MISAKI, damage: 1, drop: [STARRING], deck: [SMILEY_CAROL] };
  test('plays Music that goes into the soul at the end of the turn', () => {
    const t = scenario({ me }).act('BL').choose('drop').pick(STARRING).until('main');
    expect([t.me.at('BC'), t.me.power('BL')]).toEqual([STARRING, 13_000]);
    t.endTurn().until('main');
    expect([t.me.zone('soul'), t.me.count('drop')]).toEqual([[STARRING], 0]);
    // Music that was played in another way is not changed by that.
    const other = scenario({ me: { ...me, hand: [STARRING], drop: [] } }).play(STARRING);
    expect(other.until('main').endTurn().until('main').me.zone('drop')).toEqual([STARRING]);
  });
  test('gets no power below grade 3', () => {
    const t = scenario({ me: { ...me, V: KOKORO_2 } })
      .act('BL')
      .choose('drop')
      .pick(STARRING);
    expect(t.until('main').me.power('BL')).toBe(8_000);
  });
  test('does it only alone, and only for Kokoro', () => {
    expect(scenario({ me: { ...me, FR: MISAKI } }).canAct('BL')).toBe(false);
    expect(scenario({ me: { ...me, V: G3 } }).canAct('BL')).toBe(false);
  });
});

test('Smile Connection! does something else for each grade of the opposing vanguard', () => {
  const play = (V: string): Scenario =>
    scenario({ me: { V: KOKORO, hand: [SMILE_CONNECTION], drop: [HAGUMI] }, opp: { V } }).play(
      SMILE_CONNECTION,
    );
  const lines = [
    'Draw a card',
    'Energy-Charge 3',
    'Choose a <Hello, Happy World!> from drop, and you may call it to (RC)',
  ];
  const t = play(G2);
  expect(t.expect('option').options).toEqual(lines);
  expect(t.choose('Energy').expect('option').options).toEqual([lines[0], lines[2]]);
  t.choose('call').pick(HAGUMI).to('FL');
  expect([t.me.energy, t.me.at('FL'), t.me.count('hand')]).toEqual([3, HAGUMI, 0]);
  expect(t.expect('main')).toBeDefined();
  // All three of them happen against grade 3.
  const all = play(G3).choose('Energy').choose('Draw').pick();
  expect([all.me.energy, all.me.count('hand')]).toEqual([3, 1]);
  expect(play(G1).choose('Draw').expect('main')).toBeDefined();
});

test('Smiley Carol calls one of the band from the deck', () => {
  const t = scenario({ me: { V: KOKORO, hand: [SMILEY_CAROL], deck: [KAORU, STICKER] } }).play(SMILEY_CAROL);
  expect(t.ids(t.expect('cards').from)).toEqual([KAORU]);
  expect(t.pick(KAORU).to('FL').me.at('FL')).toBe(KAORU);
});

test('Kokoro Tsurumaki finds a unit of the band with another name as she rides', () => {
  for (const [from, to] of [
    [KOKORO_0, KOKORO_1],
    [KOKORO_1, KOKORO_2],
  ] as const) {
    const deck = [KOKORO, KAORU, STARRING, MISAKI];
    const t = scenario({ phase: 'ride', turn: 3, me: { V: from, hand: [to], deck } }).ride(to);
    expect(t.ids(t.expect('cards').from)).toEqual([KAORU, MISAKI]);
    expect(t.pick(MISAKI).me.zone('hand')).toEqual([MISAKI]);
  }
});
