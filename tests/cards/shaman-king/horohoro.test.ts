/** Horohoro, his Korpokkur, and the orders that carry his name. */
import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const HOROHORO = 'D-TB03/091';
const FRIENDS = 'D-TB03/090';
const VICTORIOUS = 'D-TB03/051';
const SERIOUS = 'D-TB03/009'; // Let's Get Serious! Horohoro
const RULER = 'D-TB03/028'; // Ruler of the World of Ice, Horohoro
const JUNGLE = 'D-TB03/010';
const DREAM = 'D-TB03/029'; // Making Your Huge Dream Come True, Horohoro
const KORORO = 'D-TB03/030'; // Korpokkur, Kororo
const CUTE_KORORO = 'D-TB03/139';
const PIRICA = 'D-TB03/092';
const KAUKAU = 'D-TB03/076'; // KauKau Priwenpe
const KRUPPE = 'D-TB03/156'; // Mososo Kruppe
const EMUS = 'D-TB03/157'; // Emus Nokipekonr
const STRIKE = 'D-TTD03/016'; // Over Soul Strike!
const REN = 'D-TB03/006';
/** A token that cannot be moved. */
const BLAST = 'DZ-SS10/T01';

test('Horohoro finds Kororo, who stands behind the vanguard', () => {
  const me = { V: HOROHORO, ride: [FRIENDS], hand: [G1], deck: [KORORO] };
  expect(scenario({ phase: 'ride', me }).ride(FRIENDS).first(FRIENDS).pick(KORORO).me.at('BC')).toBe(KORORO);
});

test('Victorious is He Who Strikes First! finds an order after a boost by Kororo', () => {
  const attack = (BC: string) =>
    scenario({ me: { V: VICTORIOUS, BC, FL: G2, hand: [G3], deck: [G1, EMUS, STRIKE] } })
      .battle()
      .attack('V', 'V', true)
      .until('option', 'battle');
  const t = attack(KORORO).yes().pick(G3);
  expect(t.ids(t.expect('cards').from)).toEqual([EMUS]);
  expect(t.pick(EMUS).me.zone('soul')).toEqual([G3]);
  expect(attack(G1).asking.kind).toBe('battle');
});

describe("Let's Get Serious!", () => {
  test('plays two orders, and gets drive for the second', () => {
    const me = { V: SERIOUS, hand: [EMUS, EMUS, EMUS], damage: 3 };
    const t = scenario({ me }).play(EMUS);
    expect(t.me.drive()).toBe(2);
    t.play(EMUS);
    expect([t.me.drive(), t.me.power('V'), t.expect('main').order.length]).toEqual([3, 33_000, 0]);
  });
  test('takes an order of his own back', () => {
    const me = { V: SERIOUS, FL: KORORO, drop: [STRIKE, KAUKAU, EMUS] };
    const t = scenario({ me }).act('V');
    expect(t.ids(t.expect('cards').from)).toEqual([KAUKAU, EMUS]);
    t.pick(EMUS);
    expect([t.me.zone('hand'), t.me.power('V'), t.me.zone('soul')]).toEqual([[EMUS], 18_000, [KORORO]]);
  });
});

describe('Ruler of the World of Ice', () => {
  const start = (drop: string[]) =>
    scenario({ fresh: true, me: { V: RULER, drop, hand: [EMUS, EMUS, EMUS], damage: 3 } });
  test('takes back a normal order, and plays two', () => {
    const t = start([G1, STRIKE, EMUS, KAUKAU]);
    expect(t.ids(t.expect('cards').from)).toEqual([EMUS, KAUKAU]);
    t.pick(KAUKAU).play(EMUS).play(EMUS);
    expect([t.me.zone('hand'), t.expect('main').order.length]).toEqual([[EMUS, KAUKAU, G1, G1], 0]);
  });
  test('plays two orders even if there was none to take back', () => {
    expect(start([G1]).play(EMUS).expect('main').order.length).toBe(2);
  });
  test('retires the small ones', () => {
    const t = scenario({ me: { V: RULER, FL: KORORO }, opp: { FL: G2, FR: G1, BL: 'BLANK/0' } }).act('V');
    expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BL')]).toEqual([G2, null, null]);
    expect([t.me.power('V'), t.me.critical('V')]).toEqual([23_000, 2]);
  });
  test('is ridden from a grade 3 Horohoro only', () => {
    const on = (V: string) => scenario({ phase: 'ride', me: { V, hand: [RULER] } }).asking.kind;
    expect([on(SERIOUS), on(G3), on(VICTORIOUS)]).toEqual(['ride', 'main', 'main']);
  });
});

describe('Kororo', () => {
  const me: SideSetup = { V: SERIOUS, FL: KORORO, drop: [KORORO, CUTE_KORORO, G1, EMUS] };
  test('calls a trigger unit of the same name from the drop', () => {
    const t = scenario({ me }).act(KORORO).to('FR');
    expect([t.me.at('FR'), t.me.zone('bind'), t.me.zone('drop')]).toEqual([
      CUTE_KORORO,
      [KORORO],
      [G1, EMUS],
    ]);
  });
  test('does not after OverSoul, or for another vanguard', () => {
    expect(scenario({ me }).act('V').canAct(KORORO)).toBe(false);
    expect(scenario({ me: { ...me, V: REN } }).canAct(KORORO)).toBe(false);
  });
});

describe('KauKau Priwenpe', () => {
  const play = (opp: SideSetup, drop: string[] = []) =>
    scenario({ me: { V: SERIOUS, hand: [KAUKAU], drop }, opp }).play(KAUKAU);
  test('makes the opponent move a unit to the front', () => {
    const t = play({ BL: G1, BC: G2, BR: G1 }, [KAUKAU, EMUS]).pick('BL');
    expect(t.expect('circle', 'opp').circles).toEqual(['FL', 'FR']);
    t.to('FR');
    expect([t.opp.at('FR'), t.opp.at('BL')]).toEqual([G1, null]);
    t.pick(EMUS);
    expect([t.me.zone('hand'), t.me.zone('bind'), t.me.zone('drop')]).toEqual([[EMUS], [KAUKAU], [KAUKAU]]);
  });
  test('retires the unit if the front row is full', () => {
    const t = play({ BL: G1, FL: G2, FR: G3 }, [EMUS]);
    expect([t.opp.at('BL'), t.opp.zone('drop')]).toEqual([null, [G1]]);
    t.pick();
    expect([t.me.zone('bind'), t.me.zone('drop')]).toEqual([[], [EMUS, KAUKAU]]);
  });
  test('is not bound when no order came back, whatever became of the unit', () => {
    for (const opp of [{ BL: G1, FL: G2, FR: G3 }, { BL: BLAST }]) {
      const t = play(opp);
      expect([t.opp.at('BL'), t.me.zone('bind'), t.me.zone('drop')]).toEqual([null, [], [KAUKAU]]);
    }
  });
});

test('Mososo Kruppe keeps a front row rear-guard from standing', () => {
  const me = { V: SERIOUS, hand: [KRUPPE], soul: 1 };
  const t = scenario({ me, opp: { FL: G2, FR: G1, BL: G1, rested: ['FL', 'FR', 'BL'] } });
  t.play(KRUPPE).pick('FL').endTurn().until('main');
  expect([t.active, t.opp.rested('FL'), t.opp.rested('FR'), t.opp.rested('BL')]).toEqual([
    'opp',
    true,
    false,
    false,
  ]);
  t.endTurn().until('main').endTurn().until('main');
  expect(t.opp.rested('FL')).toBe(false);
});

describe('Making Your Huge Dream Come True', () => {
  test('keeps two units of the column from standing', () => {
    const me = { FL: DREAM, damage: 1 };
    const t = scenario({ me, opp: { FR: G2, BR: G1, FL: G1, rested: ['FR', 'BR', 'FL'] } }).act('FL');
    t.endTurn().until('main');
    expect([t.opp.rested('FR'), t.opp.rested('BR'), t.opp.rested('FL')]).toEqual([true, true, false]);
  });
  test('is stronger against a grade 3', () => {
    const power = (V: string) =>
      scenario({ me: { FL: DREAM }, opp: { V, hand: 1 } })
        .battle()
        .attack('FL', 'V')
        .me.power('FL');
    expect([power(G3), power(G2)]).toEqual([15_000, 10_000]);
  });
});

test('Pirica takes back an order for her brother from behind him', () => {
  const t = scenario({ me: { V: SERIOUS, BC: PIRICA, BL: PIRICA, damage: 2, drop: [EMUS, STRIKE] } });
  expect(t.canAct('BL')).toBe(false);
  t.act('BC');
  expect([t.me.zone('hand'), t.me.rested('BC'), t.me.faceUpDamage]).toEqual([[EMUS], true, 1]);
  expect(scenario({ me: { V: REN, BC: PIRICA, damage: 1, drop: [EMUS] } }).canAct('BC')).toBe(false);
});

test('Law of the Jungle fights and guards for Ren and Joco', () => {
  const attack = (V: string) =>
    scenario({ me: { V, FL: JUNGLE }, opp: { hand: 1 } })
      .battle()
      .attack('FL', 'V');
  expect([attack(REN).me.power('FL'), attack(SERIOUS).me.power('FL')]).toEqual([15_000, 10_000]);
  const shield = (target: 'V' | 'FL') =>
    scenario({ active: 'opp', turn: 5, me: { V: REN, FL: G2, hand: [JUNGLE, G1] } })
      .battle()
      .attack('V', target)
      .guard(JUNGLE).me.shield;
  expect([shield('V'), shield('FL')]).toEqual([15_000, 5000]);
});
