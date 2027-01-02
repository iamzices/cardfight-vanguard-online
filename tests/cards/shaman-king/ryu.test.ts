/** "Wooden Sword" Ryu, and his Happy Place. */
import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const RYU = 'D-TB03/088';
const DOING_THIS = 'D-TB03/087'; // Are We Doing This? "Wooden Sword" Ryu
const POWERED_UP = 'D-TB03/050';
const TRAVELER = 'D-TB03/008'; // Neverending Traveler, "Wooden Sword" Ryu
const YAMATA = 'D-TB03/023'; // Yamata no Orochi Gou, "Wooden Sword" Ryu
const POMPADOUR = 'D-TB03/024';
const KIND_MAN = 'D-TB03/025';
const TOKAGEROH = 'D-TB03/027'; // Leader of Bandits, Tokageroh
const STUBBORN = 'D-TTD03/010'; // Stubborn Bandit, Tokageroh
const BUDDIES = 'D-TB03/089';
const HAPPY_PLACE = 'D-TB03/083';
const YOH = 'D-TTD03/001';
const FAUST = 'D-TB03/011';
/** He retires the front row. */
const REN = 'D-TB03/006';
const BASON = 'D-TB03/026';

test('Ryu looks for his buddies or for his Happy Place', () => {
  const me = { V: RYU, ride: [DOING_THIS], hand: [G1], deck: [G2, HAPPY_PLACE, G1, G1, BUDDIES, BUDDIES] };
  const t = scenario({ phase: 'ride', me }).ride(DOING_THIS).first(DOING_THIS);
  const { from, max } = t.expect('cards');
  expect([t.ids(from), max]).toEqual([[HAPPY_PLACE, BUDDIES], 1]);
  expect(t.pick(BUDDIES).me.zone('hand')).toContain(BUDDIES);
});

test('Powered Up calls a buddy for a Ryu in the soul', () => {
  const t = scenario({ me: { V: POWERED_UP, soul: [G1, RYU], deck: [BUDDIES] } })
    .act('V')
    .pick(BUDDIES)
    .to('FL');
  expect([t.me.at('FL'), t.me.zone('soul'), t.me.zone('drop')]).toEqual([BUDDIES, [G1], [RYU]]);
  expect(t.canAct('V')).toBe(false);
});

describe('In Search of Happy Place', () => {
  test('protects his buddies from card effects', () => {
    const t = scenario({
      active: 'opp',
      turn: 5,
      me: { V: TRAVELER, FL: BUDDIES, FR: G2, order: [HAPPY_PLACE] },
      opp: { V: REN, FL: BASON, damage: 1 },
    }).act('V');
    expect([t.me.at('FL'), t.me.at('FR')]).toEqual([BUDDIES, null]);
    expect(t.me.has('FL', 'resist')).toBe(true);
  });
  test('gives way to another, and makes Ryu critical', () => {
    const me = { V: TRAVELER, order: [HAPPY_PLACE, HAPPY_PLACE], hand: [HAPPY_PLACE] };
    const t = scenario({ me }).play(HAPPY_PLACE);
    expect([t.me.zone('order'), t.me.zone('soul'), t.me.critical('V')]).toEqual([
      [HAPPY_PLACE],
      [HAPPY_PLACE, HAPPY_PLACE],
      3,
    ]);
  });
  test('is for units with the name of Ryu', () => {
    const order = (FL: string) =>
      scenario({ me: { V: YOH, FL, hand: [HAPPY_PLACE] } }).expect('main').order.length;
    expect([order(KIND_MAN), order(BUDDIES)]).toEqual([1, 0]);
  });
});

describe('Neverending Traveler', () => {
  test('brings his Happy Place', () => {
    const me = { V: POWERED_UP, ride: [TRAVELER], hand: [G1], deck: [HAPPY_PLACE] };
    const t = scenario({ phase: 'ride', me }).ride(TRAVELER).pick(HAPPY_PLACE).until('main');
    expect(t.me.zone('hand')).toContain(HAPPY_PLACE);
  });
  test('strengthens all units for each Happy Place in the order zone and the soul', () => {
    const me: SideSetup = { V: TRAVELER, FL: G2, BL: STUBBORN, order: [HAPPY_PLACE], damage: 1 };
    const t = scenario({ me: { ...me, soul: [HAPPY_PLACE, G1, HAPPY_PLACE] } }).act('V');
    expect([t.me.power('V'), t.me.power('FL')]).toEqual([28_000, 25_000]);
    expect([t.me.at('BL'), t.me.faceUpDamage]).toEqual([null, 0]);
  });
});

describe('Yamata no Orochi Gou', () => {
  test('takes back a Happy Place and a Tokageroh', () => {
    const me = { V: TRAVELER, hand: [YAMATA], soul: [HAPPY_PLACE, STUBBORN, TOKAGEROH, HAPPY_PLACE] };
    const t = scenario({ phase: 'ride', me }).ride(YAMATA).pick(HAPPY_PLACE).pick(TOKAGEROH).until('main');
    expect(t.me.zone('hand')).toEqual([HAPPY_PLACE, TOKAGEROH]);
    expect(t.me.zone('soul')).toEqual([STUBBORN, HAPPY_PLACE, TRAVELER]);
  });
  test('calls a unit, and strengthens all of them', () => {
    const t = scenario({ me: { V: YAMATA, FL: TOKAGEROH, hand: [G3] } })
      .act('V')
      .pick(G3)
      .to('FL');
    expect([t.me.power('V'), t.me.power('FL'), t.me.count('hand')]).toEqual([23_000, 23_000, 1]);
  });
  test('is ridden from a grade 3 Ryu only', () => {
    const on = (V: string) => scenario({ phase: 'ride', me: { V, hand: [YAMATA] } }).asking.kind;
    expect([on(TRAVELER), on(G3), on(POWERED_UP)]).toEqual(['ride', 'main', 'main']);
  });
});

describe('Tokageroh', () => {
  test('attacks the back row from the back row', () => {
    const t = scenario({ me: { BL: TOKAGEROH, damage: 1 }, opp: { FL: G2, BR: G1 } }).act('BL');
    const own = t
      .battle()
      .expect('battle')
      .attackers.find(({ uid }) => uid === t.me.uid('BL'));
    expect(own?.targets).toEqual([t.opp.uid('BR')]);
  });
  test('strengthens the Traveler, and is one of the buddies', () => {
    const me = { V: TRAVELER, BL: TOKAGEROH, FL: KIND_MAN, order: [HAPPY_PLACE] };
    const t = scenario({ me });
    expect([t.me.power('V'), t.me.power('FL')]).toEqual([18_000, 10_000]);
    expect(t.match.game.names(t.me.uid('BL'))).toContain("Ryu's Buddies");
    expect(t.me.has('BL', 'resist')).toBe(true);
    const away = scenario({ active: 'opp', me });
    expect([away.me.power('V'), away.me.has('BL', 'resist')]).toEqual([13_000, false]);
  });
  test('strengthens a Ryu in front of him', () => {
    const t = scenario({ me: { V: TRAVELER, FL: KIND_MAN, BL: STUBBORN, FR: KIND_MAN } });
    expect((['FL', 'BL', 'FR', 'V'] as const).map((c) => t.me.power(c))).toEqual([
      15_000, 9000, 10_000, 13_000,
    ]);
  });
});

describe("Ryu's Buddies", () => {
  const intercepting = (target: 'V' | 'FL' | 'FR', me: SideSetup) =>
    scenario({ active: 'opp', phase: 'battle', turn: 5, me: { hand: 1, ...me } })
      .attack('V', target)
      .expect('guard').intercept.length;
  test('intercept for Ryu and for each other', () => {
    const me = { V: TRAVELER, FL: BUDDIES, FR: BUDDIES };
    expect([intercepting('V', me), intercepting('FL', me), intercepting('FR', me)]).toEqual([2, 1, 1]);
  });
  test('do not intercept for others', () => {
    expect(intercepting('V', { V: YOH, FL: BUDDIES })).toBe(0);
    expect(intercepting('FL', { V: YOH, FL: BUDDIES, FR: G1 })).toBe(0);
  });
});

test('Enter the Ultra-Pompadour stands once a turn when Yoh or Faust hits a vanguard', () => {
  const rested = ['FL'] as const;
  const attack = (V: string, target: 'V' | 'FL') =>
    scenario({ me: { V, FL: POMPADOUR, FR: G2, soul: 2, rested: [...rested] }, opp: { FL: G2 } })
      .battle()
      .attack('V', target)
      .until('battle', 'option');
  for (const V of [YOH, FAUST]) expect(attack(V, 'V').yes().me.rested('FL')).toBe(false);
  expect(attack(TRAVELER, 'V').asking.kind).toBe('battle');
  expect(attack(FAUST, 'FL').asking.kind).toBe('battle');
});

test('Kind Man guards better for others, against a grade 3', () => {
  const shield = (mine: string, theirs: string) => {
    const t = scenario({ active: 'opp', turn: 5, me: { V: mine, hand: [KIND_MAN, G1] }, opp: { V: theirs } });
    return t.battle().attack('V', 'V').guard(KIND_MAN).me.shield;
  };
  expect([shield(YOH, G3), shield(TRAVELER, G3), shield(YOH, G2)]).toEqual([15_000, 5000, 5000]);
});
