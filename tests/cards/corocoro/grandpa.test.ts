import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const GRANDPA = 'DZ-SS05/001';
const FAILURE = 'DZ-SS05/003';
const SOYAMA = 'DZ-SS05/004';
const STRONGEST = 'DZ-SS05/023';
const CONGRATS = 'DZ-SS05/024';
const V_GRANDPA = 'DZ-SS05/025';
const GEBE = 'DZ-SS05/026';
const PRINCIPAL = 'DZ-SS05/027';
const SONG = 'DZ-SS05/028';
const UFO = 'DZ-SS05/029';
const TWENTY_YEN = 'DZ-SS05/030';
const GRANDCHILD = 'DZ-SS05/031';
const BLACK = 'DZ-SS05/011';
const DOUBLE_IMPACT = 'DZ-SS15/Re39';

/** Grandpa binds this card with a [Dangerous Skill] from deck. */
const binds = (card: string, me: SideSetup = {}, opp: SideSetup = {}): Scenario =>
  scenario({ me: { V: CONGRATS, deck: [G1, card], damage: 1, ...me }, opp }).act('V');

describe('The Strongest Grandpa Ever, Dangerous Grandpa', () => {
  test('reveals cards until one has a [Dangerous Skill] that is not bound yet', () => {
    const t = scenario({
      me: { V: GRANDPA, deck: [G1, UFO, G2, GRANDCHILD, GEBE], bind: [UFO], damage: 1 },
    });
    t.act('V');
    expect(t.me.zone('bind')).toEqual([UFO, GRANDCHILD]);
    // One card is for the ability, and two are from Grandchild.
    expect(t.me.count('hand')).toBe(3);
  });

  test('draws even if nothing in the deck fits', () => {
    const t = scenario({ me: { V: GRANDPA, deck: [UFO, G1], bind: [UFO], damage: 1 } }).act('V');
    expect([t.me.count('bind'), t.me.count('deck'), t.me.count('hand')]).toEqual([1, 19, 1]);
  });

  test('stands up when it is bound, for two words and a drive', () => {
    const t = binds(GRANDPA, {}, { hand: 1 });
    expect(t.asking.kind).toBe('main');
    t.battle().attack('V', 'V').noGuard();
    expect(t.expect('option').cost).toBe('Say "Stand Up! Vanguard"');
    t.yes();
    expect([t.me.rested('V'), t.me.drive()]).toEqual([false, 1]);
    t.attack('V', 'V').noGuard();
    expect(t.active).toBe('opp');
  });
});

describe('[Dangerous Skill]', () => {
  test('of Mr. Strongest weakens the vanguard and deals damage, up to the fifth', () => {
    for (const [damage, dealt] of [
      [4, 5],
      [5, 5],
    ] as const) {
      const t = binds(STRONGEST, { FL: STRONGEST }, { damage }).until('main');
      expect([t.opp.power('V'), t.opp.count('damage'), t.me.power('FL')]).toEqual([8000, dealt, 23_000]);
    }
  });

  test('of Congrats G3 Grandpa stands a rear-guard in the first battle', () => {
    const t = binds(CONGRATS, { FL: G2, FR: G2 });
    t.pick('FL').battle();
    expect(t.me.power('FL')).toBe(15_000);
    t.attack('FL', 'V').noGuard();
    expect(t.me.rested('FL')).toBe(false);
    t.attack('FL', 'V').noGuard();
    expect(t.me.rested('FL')).toBe(true);
  });

  test('of V Grandpa wins the game from five damage on', () => {
    const t = binds(V_GRANDPA, { FL: SOYAMA, FR: G2, damage: 5 }, { hand: 1 });
    t.yes();
    expect(t.me.power('FL')).toBe(23_000);
    t.battle().attack('FL', 'V').noGuard();
    expect([t.match.winner, t.match.game.s.reason]).toEqual([0, 'effect']);
    expect(binds(V_GRANDPA, { FL: SOYAMA, damage: 4 }).asking.kind).toBe('main');
  });

  test('of Gebe is for the whole front row', () => {
    const powers = (V: string): number[] => {
      const t = binds(GEBE, { FL: G2, BL: G1 }, { V });
      return [t.me.power('V'), t.me.power('FL'), t.me.power('BL')];
    };
    expect(powers(G2)).toEqual([18_000, 15_000, 8000]);
    expect(powers(G3)).toEqual([28_000, 25_000, 8000]);
  });

  test('of Principal retires the front row, and one of the first guardians', () => {
    const t = binds(PRINCIPAL, {}, { FL: G2, FR: G1, BL: G1, hand: [G0, G2, G1, G1] });
    expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BL')]).toEqual([null, null, G1]);
    t.battle().attack('V', 'V').guard(G0, G2).yes().pick(G2);
    expect(t.opp.zone('gc')).toEqual([G0]);
    t.guard(G1);
    expect(t.opp.zone('gc')).toEqual([G0, G1]);
  });

  test('of UFO Grandpa gives the vanguard a drive', () => {
    const t = binds(UFO);
    expect([t.me.power('V'), t.me.drive()]).toEqual([18_000, 3]);
  });

  test('of Failure Grandpa does nothing', () => {
    const t = binds(FAILURE);
    expect([t.asking.kind, t.me.zone('bind')]).toEqual(['main', [FAILURE]]);
  });
});

describe('Double Impact, Grandpa', () => {
  test('has two skills, one of which costs the fight at the end of the turn', () => {
    const t = binds(DOUBLE_IMPACT, { deck: [DOUBLE_IMPACT, UFO], hand: 2 }, { hand: 1 });
    t.first(DOUBLE_IMPACT).until('main');
    // The vanguard has its own ability, which has been used, and the one it got.
    t.act('V');
    expect([t.me.count('hand'), t.me.zone('bind')]).toEqual([0, [DOUBLE_IMPACT, UFO]]);
    t.battle().attack('V', 'V').noGuard().yes();
    expect(t.me.rested('V')).toBe(false);
    t.endTurn();
    expect([t.match.winner, t.match.game.s.reason]).toEqual([1, 'effect']);
  });

  test('can do without the second', () => {
    const t = binds(DOUBLE_IMPACT, { deck: [DOUBLE_IMPACT, UFO], hand: 2 })
      .first(DOUBLE_IMPACT)
      .no();
    expect(t.canAct('V')).toBe(false);
    t.endTurn();
    expect(t.active).toBe('opp');
  });
});

test('Failure Grandpa calls a <CoroCoro>, or puts it into hand for a Grandpa', () => {
  const placed = (V: string): Scenario =>
    scenario({ me: { V, hand: [FAILURE], deck: [G1, UFO], damage: 1 } })
      .call(FAILURE, 'FL')
      .yes()
      .pick(UFO);
  const t = placed(BLACK).to('FR');
  expect([t.me.at('FR'), t.me.count('hand')]).toEqual([UFO, 0]);
  expect(placed(GRANDPA).me.zone('hand')).toEqual([UFO]);
});

describe('Kazutoshi Soyama', () => {
  test('calls a card with a [Dangerous Skill] from drop for one that goes back to the deck', () => {
    const t = scenario({ me: { V: GRANDPA, hand: [SOYAMA], drop: [UFO, GEBE, SOYAMA], soul: 1 } });
    t.call(SOYAMA, 'BL').yes();
    expect(t.ids(t.expect('cards').from)).toEqual([UFO, GEBE]);
    t.pick(UFO, GEBE).pick(UFO).to('FL');
    expect([t.me.at('FL'), t.me.zone('deck').at(-1)]).toEqual([GEBE, UFO]);
    // A single card is the one that goes back.
    const one = scenario({ me: { V: GRANDPA, hand: [SOYAMA], drop: [UFO], soul: 1 } });
    one.call(SOYAMA, 'BL').yes().pick(UFO);
    expect([one.asking.kind, one.me.zone('deck').at(-1)]).toEqual(['main', UFO]);
  });

  test('stands the unit it has boosted as long as the vanguard has not attacked', () => {
    const setup = { me: { V: GRANDPA, FL: UFO, BL: SOYAMA }, opp: { hand: 0 } };
    const t = scenario(setup).battle().attack('FL', 'V', true).yes();
    expect([t.me.rested('FL'), t.me.power('FL'), t.me.zone('soul')]).toEqual([false, 15_000, [SOYAMA]]);
    const late = scenario(setup).battle().attack('V', 'V').attack('FL', 'V', true);
    expect(late.active).toBe('opp');
  });
});

test('Gebe gets the original [Power] of a unit that goes into soul', () => {
  const t = scenario({ me: { V: BLACK, FL: GEBE, FR: G2 } }).act('FL');
  expect([t.me.power('FL'), t.me.zone('soul')]).toEqual([20_000, [G2]]);
});

test('Principal retires a unit that has as much [Power] as it has originally', () => {
  const t = scenario({
    me: { hand: [PRINCIPAL], damage: 1 },
    opp: { FL: G2, FR: G1, BL: G1 },
  });
  t.call(PRINCIPAL, 'FL').yes();
  expect(t.opp.at('FL')).toBeNull();
});

describe('the ride line', () => {
  test('attacks even in the first turn, without a drive check', () => {
    const first = (): Scenario =>
      scenario({
        phase: 'ride',
        turn: 1,
        me: { V: G0, ride: [TWENTY_YEN], hand: [UFO, UFO] },
        opp: { V: G0 },
      }).ride(TWENTY_YEN);
    const t = first().act('V');
    expect([t.me.drive(), t.me.count('hand')]).toEqual([0, 1]);
    t.battle().attack('V', 'V').until('main');
    expect(t.opp.count('damage')).toBe(1);
    // Nobody else can do so.
    expect(first().battle().active).toBe('opp');
  });

  test('does not weaken the attack of whoever goes second', () => {
    const t = scenario({ turn: 2, me: { V: TWENTY_YEN, hand: [UFO] } }).act('V');
    expect(t.me.drive()).toBe(1);
  });

  test('binds a card from hand on grade 3, which brings two if that is a Grandpa', () => {
    const rides = (grade3: string): Scenario =>
      scenario({ phase: 'ride', me: { V: SONG, ride: [grade3], hand: [UFO, G1] } }).ride(grade3, G1);
    const t = rides(GRANDPA).choose('Grandpa').pick(UFO);
    expect([t.me.zone('bind'), t.me.count('hand')]).toEqual([[UFO], 2]);
    const other = rides(BLACK).pick(UFO);
    expect([other.me.zone('bind'), other.me.count('hand')]).toEqual([[UFO], 1]);
  });
});

test('Grandchild stands again if it has made a Grandpa stronger', () => {
  const chosen = (circle: 'V' | 'FL'): Scenario =>
    scenario({ me: { V: BLACK, FL: UFO, BL: GRANDCHILD, soul: 1 } })
      .act('BL')
      .pick(circle);
  expect([chosen('V').me.rested('BL'), chosen('FL').me.rested('BL')]).toEqual([true, false]);
  expect(chosen('FL').me.power('FL')).toBe(15_000);
});
