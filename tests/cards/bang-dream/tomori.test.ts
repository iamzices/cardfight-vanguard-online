/** MyGO!!!!! beside Tomori Takamatsu [Through the Back Alley]. */
import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const TOMORI = 'DZ-TBP01/036';
const ANON = 'DZ-TBP01/037';
const RANA = 'DZ-TBP01/038';
const SOYO = 'DZ-TBP01/039';
const TAKI = 'DZ-TBP01/040';
const LETS_SING = 'DZ-TBP01/064';
const EGAKUMIRAI = 'DZ-TBP01/065';
const PAGE = 'DZ-TBP01/066';
const TOMORI_2 = 'DZ-TBP01/088';
const TOMORI_1 = 'DZ-TBP01/089';
const TOMORI_0 = 'DZ-TBP01/090';
const LAYER = 'DZ-TBP01/031';

const BAND = { FL: ANON, FR: RANA, BL: TAKI, BR: SOYO };
const REAR = ['FL', 'FR', 'BL', 'BR'] as const;
const resting = (t: Scenario): string[] => REAR.filter((circle) => t.me.rested(circle));

describe('Tomori Takamatsu [Through the Back Alley]', () => {
  test('stands one of the band after each of her attacks, but each of them only once a turn', () => {
    const me: SideSetup = { V: TOMORI, ...BAND, BC: LETS_SING, soul: 2, energy: 3, rested: [...REAR] };
    const t = scenario({ me }).battle().attack('V', 'V').first(LETS_SING).yes().yes().pick(G1).pick('FL');
    expect([resting(t), t.me.power('FL')]).toEqual([['FR', 'BL', 'BR'], 15_000]);
    t.attack('V', 'V').yes();
    expect(t.ids(t.expect('cards').from)).toEqual([RANA, TAKI, SOYO]);
    expect(resting(t.pick('BR'))).toEqual(['FR', 'BL']);
  });
});

test('Anon Chihaya [The Usual, Please] strengthens the front row in the first battle of a turn', () => {
  const me: SideSetup = { V: TOMORI, FL: G2, FR: ANON, BR: SOYO, damage: 1 };
  const powers = (t: Scenario): number[] => (['FL', 'V', 'FR', 'BR'] as const).map((c) => t.me.power(c));
  const t = scenario({ me }).battle().attack('FR', 'V').yes();
  expect(powers(t)).toEqual([10_000, 18_000, 15_000, 8_000]);
  const late = scenario({ me }).battle().attack('FL', 'V').attack('FR', 'V');
  expect(powers(late)).toEqual([10_000, 13_000, 10_000, 8_000]);
  const early = scenario({ me: { ...me, V: TOMORI_2 } })
    .battle()
    .attack('FR', 'V');
  expect(powers(early)).toEqual([10_000, 10_000, 10_000, 8_000]);
});

describe('Rana Kaname [At Her Own Spontaneous Pace]', () => {
  const me: SideSetup = { hand: [RANA], damage: 1, energy: 3, drop: [RANA, TAKI, SOYO, G1] };
  test('calls two others of the band for energy beside the Tomori of the back alley', () => {
    const t = scenario({ me: { ...me, V: TOMORI } })
      .call(RANA, 'FL')
      .yes()
      .choose('Energy-Blast 3')
      .choose('call');
    const { from, max } = t.expect('cards');
    expect([t.ids(from), max]).toEqual([[TAKI, SOYO], 2]);
    t.pick(TAKI, SOYO).to('BL').to('BR');
    expect([t.me.at('BL'), t.me.at('BR'), t.me.energy, t.me.faceUpDamage]).toEqual([TAKI, SOYO, 0, 1]);
  });
  test('calls one for damage beside another vanguard, or draws a card', () => {
    const play = (): Scenario =>
      scenario({ me: { ...me, V: TOMORI_2 } })
        .call(RANA, 'FL')
        .yes();
    expect(play().choose('call').expect('cards').max).toBe(1);
    const t = play().choose('Draw');
    expect([t.me.count('hand'), t.me.faceUpDamage, t.me.energy]).toEqual([1, 0, 3]);
  });
  test('needs the front row left circle', () => {
    const t = scenario({ me: { ...me, V: TOMORI } }).call(RANA, 'FR');
    expect(t.expect('main')).toBeDefined();
  });
});

test('Soyo Nagasaki [Never-Ending Rain] goes into the soul after boosting to charge, if Music was played', () => {
  const me: SideSetup = { V: TOMORI, FL: RANA, FR: ANON, BL: SOYO, BR: SOYO, spent: 1, hand: [PAGE] };
  const t = scenario({ me }).play(PAGE).until('main').battle();
  t.attack('FL', 'V', true).attack('FR', 'V', true).yes();
  expect([t.me.at('BL'), t.me.at('BR'), t.me.zone('soul'), t.me.faceUpDamage]).toEqual([
    SOYO,
    null,
    [SOYO],
    1,
  ]);
  expect(scenario({ me }).battle().attack('FR', 'V', true).me.at('BR')).toBe(SOYO);
});

test("Taki Shiina [Let's Make a Deal] stands along with Rana in front of her", () => {
  const me: SideSetup = { V: TOMORI, FL: RANA, FR: RANA, BL: TAKI, BR: TAKI, soul: 1, rested: [...REAR] };
  const after = (): Scenario => scenario({ me }).battle().attack('V', 'V').yes();
  expect(resting(after().pick('FL').yes())).toEqual(['FR', 'BR']);
  expect(resting(after().pick('FL').no())).toEqual(['FR', 'BL', 'BR']);
  expect(resting(after().pick('FR'))).toEqual(['FL', 'BL', 'BR']);
});

describe("Let's Sing, Let it Ring", () => {
  const me: SideSetup = { V: TOMORI, ...BAND, BC: LETS_SING, energy: 3, rested: ['FL', 'FR'] };
  const leading = (t: Scenario): unknown[] => [t.me.rested('V'), t.me.drive(), t.me.critical('V')];
  const attacked = (setup: SideSetup, opp: SideSetup = {}): Scenario =>
    scenario({ me: { ...me, ...setup }, opp })
      .battle()
      .attack('V', 'V');
  test('stands Tomori once the whole front row is resting, with critical for the whole band', () => {
    const t = attacked({}).yes();
    expect([...leading(t), t.me.energy]).toEqual([false, 1, 2, 0]);
    // It does that once a turn.
    expect(t.attack('V', 'V').active).toBe('opp');
    expect(leading(attacked({ BR: G1 }).yes())).toEqual([false, 1, 1]);
  });
  test('does not stand her before that, or against grade 2', () => {
    for (const t of [attacked({ rested: ['FL'] }), attacked({}, { V: G2 })])
      expect(t.yes().me.rested('V')).toBe(true);
  });
  test('does nothing for another Tomori', () => {
    expect(attacked({ V: TOMORI_2 }).active).toBe('opp');
  });
});

test('Egakumirai calls one of the band from the drop zone, and strengthens it at grade 3', () => {
  const played = (V: string): Scenario =>
    scenario({ me: { V, hand: [EGAKUMIRAI], drop: [LAYER, ANON, PAGE] } }).play(EGAKUMIRAI);
  const t = played(TOMORI);
  expect(t.ids(t.expect('cards').from)).toEqual([ANON, PAGE]);
  expect(t.pick(ANON).to('FL').me.power('FL')).toBe(15_000);
  expect(played(TOMORI_2).pick(ANON).to('FL').me.power('FL')).toBe(10_000);
  expect(played(G3).expect('main')).toBeDefined();
});

describe('Tomori Takamatsu', () => {
  test('finds Music as she becomes grade 1, and takes one of two cards of the band as she becomes grade 2', () => {
    const deck = [ANON, PAGE, LAYER, LETS_SING];
    const ride = (from: string, to: string): Scenario =>
      scenario({ phase: 'ride', turn: 3, me: { V: from, hand: [to], deck } }).ride(to);
    const t = ride(TOMORI_0, TOMORI_1);
    expect(t.ids(t.expect('cards').from)).toEqual([PAGE, LETS_SING]);
    const next = ride(TOMORI_1, TOMORI_2).pick(ANON, PAGE).pick(PAGE);
    expect([next.me.zone('hand'), next.me.zone('drop')]).toEqual([[PAGE], [ANON]]);
  });
  test('calls Taki from the deck by being bound from the soul, against grade 3', () => {
    const me: SideSetup = { V: TOMORI, soul: [TOMORI_1], deck: [TAKI] };
    const t = scenario({ me }).act(TOMORI_1).pick(TAKI).to('BL');
    expect([t.me.at('BL'), t.me.zone('bind'), t.me.count('soul')]).toEqual([TAKI, [TOMORI_1], 0]);
    expect(scenario({ me, opp: { V: G2 } }).canAct(TOMORI_1)).toBe(false);
    expect(scenario({ me: { ...me, V: TOMORI_2 } }).canAct(TOMORI_1)).toBe(false);
  });
});
