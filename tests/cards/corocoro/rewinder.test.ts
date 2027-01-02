import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const CHRONO = 'DZ-SS05/005';
const SHIRAI = 'DZ-SS05/006';
const LEMON = 'DZ-SS05/008';
const UNYIELDING = 'DZ-SS05/038';
const IN_3_MINUTES = 'DZ-SS05/039';
const AKABA = 'DZ-SS05/040';
const YOUTH = 'DZ-SS05/041';
const NOVICE = 'DZ-SS05/042';
const SUMAHON = 'DZ-SS05/043';
const CHAINU = 'DZ-SS05/044';
const GORO = 'DZ-SS05/045';
const EYE = 'DZ-SS05/052';
const TIMELEAPER = 'DZ-SS15/Re40';
const GRANDPA = 'DZ-SS05/001';

/** In the battle phase, against somebody who has nothing to guard with. */
const battle = (me: SideSetup, opp: SideSetup = {}): Scenario =>
  scenario({ me: { V: UNYIELDING, order: [EYE], soul: 2, ...me }, opp }).battle();

describe('Retry', () => {
  test('stands the unit, which attacks again with a single drive check', () => {
    const t = battle({ V: CHRONO }).attack('V', 'V');
    expect(t.expect('option').cost).toBe('Soul-Blast 2, Rest this card');
    t.yes();
    expect([t.me.rested('V'), t.me.states('V')]).toEqual([false, ['Retried']]);
    expect([t.me.power('V'), t.me.drive(), t.me.critical('V')]).toEqual([18_000, 1, 1]);
    const hand = t.me.count('hand');
    t.attack('V', 'V');
    expect([t.active, t.me.count('hand')]).toEqual(['opp', hand + 1]);
  });

  test('takes back what the first attack gave, apart from [Power]', () => {
    const t = battle({ V: CHRONO, FL: G2, deck: ['DZ-SS05/047'] })
      .attack('V', 'V')
      .trigger('FL', 'V')
      .yes();
    expect([t.me.power('V'), t.me.critical('V')]).toEqual([18_000, 1]);
  });

  test('is for a unit with the ability, and only once a turn', () => {
    const t = battle({ FL: SHIRAI, FR: G2, order: [EYE, EYE], soul: 4 }).attack('FR', 'V');
    expect(t.asking.kind).toBe('battle');
    t.attack('FL', 'V').yes().pick(G1, G1);
    expect(t.me.rested('FL')).toBe(false);
    // The other one could not do anything for it.
    expect(t.expect('option').idle).toBe(true);
    t.no().attack('FL', 'V');
    expect(t.expect('option').idle).toBe(true);
    t.yes();
    expect(t.me.rested('FL')).toBe(true);
  });

  test('needs a vanguard with "Rewinder" in its card name', () => {
    const t = battle({ V: GRANDPA, FL: SHIRAI }).attack('FL', 'V');
    expect(t.asking.kind).toBe('battle');
    // Without such a vanguard, or a <CoroCoro>, the units do not even have the ability.
    expect([battle({ V: G3, FL: SHIRAI }).me.has('FL', 'canRetry'), t.me.has('FL', 'canRetry')]).toEqual([
      false,
      true,
    ]);
  });

  test('strengthens Unyielding Rewinder even more', () => {
    const t = battle({}, { hand: 1 }).attack('V', 'V');
    expect(t.attacking).toBe(18_000);
    t.noGuard().yes().attack('V', 'V');
    expect(t.attacking).toBe(28_000);
  });

  test('stands Goro in the same column', () => {
    const t = battle({ FL: UNYIELDING, BL: GORO, BR: GORO, soul: 3, damage: 4 });
    t.attack('FL', 'V', true).yes().pick(G1, G1).yes();
    expect([t.me.rested('FL'), t.me.rested('BL'), t.me.count('soul')]).toEqual([false, false, 0]);
  });
});

describe('Version Up', () => {
  test('is active from four damage on, or after a persona ride', () => {
    const attack = (t: Scenario): number => t.battle().attack('FL', 'V').until('guard').attacking;
    const setup = (me: SideSetup): Scenario =>
      scenario({ me: { V: UNYIELDING, FL: AKABA, ...me }, opp: { hand: 1 } });
    expect([attack(setup({ damage: 3 })), attack(setup({ damage: 4 }))]).toEqual([15_000, 25_000]);
    const t = scenario({
      phase: 'ride',
      me: { V: UNYIELDING, FL: AKABA, hand: [UNYIELDING] },
      opp: { hand: 1 },
    });
    // 10000 more are from the persona ride itself.
    expect(attack(t.ride(UNYIELDING))).toBe(35_000);
  });

  test('calls "Me in 3 Minutes", who attacks from the back row and goes into the soul', () => {
    const t = battle({ V: CHRONO, order: [], hand: [G1], drop: [IN_3_MINUTES], damage: 4 }).attack('V', 'V');
    t.yes().pick(G1).choose('drop').pick(IN_3_MINUTES);
    expect([t.me.at('BC'), t.me.power('BC')]).toEqual([IN_3_MINUTES, 20_000]);
    t.attack('BC', 'V').yes();
    expect([t.me.at('BC'), t.me.zone('soul').at(-1)]).toEqual([null, IN_3_MINUTES]);
  });

  test('gives Shirai [Critical] for Energy-Blast 3', () => {
    const t = battle({ FL: SHIRAI, order: [], damage: 4, energy: 3 }, { hand: 1 }).attack('FL', 'V').yes();
    t.yes();
    expect([t.me.power('FL'), t.me.critical('FL'), t.me.energy]).toEqual([20_000, 2, 0]);
  });

  test('lets Chainu return to the hand after a boost', () => {
    const t = battle({ FL: G2, BL: CHAINU, order: [], damage: 4 }).attack('FL', 'V', true).yes();
    expect([t.me.at('BL'), t.me.zone('hand')]).toEqual([null, [CHAINU]]);
  });

  test('lets Lemon silence the [AUTO] abilities of the opponent', () => {
    const PERFECT_GUARD = 'DZ-SS05/099';
    const guards = (energy: number): Scenario => {
      const t = battle({ FL: LEMON, order: [], damage: 4, energy }, { V: G1, hand: [PERFECT_GUARD] });
      t.attack('FL', 'V');
      if (energy) t.yes();
      return t.guard(PERFECT_GUARD);
    };
    expect([guards(0).opp.count('damage'), guards(3).opp.count('damage')]).toEqual([0, 1]);
  });
});

describe('"Fate-Defying" Rewinder, Chrono', () => {
  test('calls a <CoroCoro>, or takes Retry Eye into hand', () => {
    const searches = (card: string): Scenario =>
      scenario({ me: { V: CHRONO, deck: [G1, card], soul: 1 } })
        .act('V')
        .pick(card);
    expect(searches(LEMON).to('FL').me.at('FL')).toBe(LEMON);
    expect(searches(EYE).me.zone('hand')).toEqual([EYE]);
  });
});

test('Shirai comes from drop if Retry Eye is there, and strengthens Chrono', () => {
  const t = scenario({ me: { V: CHRONO, drop: [SHIRAI], order: [EYE], damage: 1 } })
    .act(SHIRAI)
    .to('FL');
  expect([t.me.at('FL'), t.me.power('V')]).toEqual([SHIRAI, 18_000]);
  const unable = (me: SideSetup): boolean =>
    scenario({ me: { V: CHRONO, drop: [SHIRAI], order: [EYE], damage: 1, ...me } }).canAct(SHIRAI);
  expect([unable({ order: [] }), unable({ FR: SHIRAI })]).toEqual([false, false]);
});

test('Unyielding Rewinder calls a card from hand or discards it', () => {
  const t = scenario({ me: { V: UNYIELDING, hand: [LEMON], deck: [EYE], damage: 2 } })
    .act('V')
    .pick(LEMON);
  t.choose('Call').to('FL');
  expect([t.me.at('FL'), t.me.zone('hand')]).toEqual([LEMON, [EYE]]);
});

describe('the ride line', () => {
  test('finds Retry Eye and a card to go with it', () => {
    const t = scenario({
      phase: 'ride',
      me: {
        V: 'DZ-SS05/046',
        ride: [NOVICE, YOUTH, CHRONO],
        hand: [G1, G1, G1],
        deck: [...Array<string>(8).fill(G1), EYE, SHIRAI],
      },
    });
    t.ride(NOVICE).first(NOVICE).yes().pick(EYE);
    expect(t.me.zone('hand')).toContain(EYE);
    t.endTurn().until('ride').ride(YOUTH).endTurn().until('ride');
    t.match.game.stackDeck(0, [G1, SHIRAI]);
    t.ride(CHRONO).pick(SHIRAI);
    expect(t.me.zone('hand')).toContain(SHIRAI);
  });

  test('brings Sumahon back, who looks for Retry Eye', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: G2, ride: [CHRONO], hand: 1, drop: [SUMAHON], deck: [G1, G1, EYE] },
    });
    t.ride(CHRONO).yes().to('BL').act('BL').pick(EYE);
    expect([t.me.zone('hand'), t.me.zone('soul').at(-1)]).toEqual([[EYE], SUMAHON]);
  });
});

describe('"Midnight Timeleaper" Rewinder, Chrono', () => {
  test('plays Retry Eye from drop in the turn of its ride', () => {
    const t = scenario({ phase: 'ride', me: { V: YOUTH, ride: [TIMELEAPER], hand: 1, drop: [EYE] } });
    t.ride(TIMELEAPER).until('main').play(EYE);
    expect([t.me.zone('order'), t.me.count('drop')]).toEqual([[EYE], 1]);
    expect(scenario({ me: { V: TIMELEAPER, drop: [EYE] } }).expect('main').order).toEqual([]);
  });

  test('rides "Fate-Defying" Rewinder, under whose name it counts as well', () => {
    const t = scenario({ me: { V: TIMELEAPER, hand: [CHRONO, TIMELEAPER], soul: 1 } })
      .act('V')
      .choose('hand');
    t.pick(CHRONO);
    expect([t.me.at('V'), t.me.power('V'), t.me.rested('V')]).toEqual([CHRONO, 18_000, false]);
  });
});
