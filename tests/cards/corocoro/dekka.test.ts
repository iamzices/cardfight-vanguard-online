import { describe, expect, test } from 'vitest';
import { CIRCLES } from '#engine';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const MC = 'DZ-SS05/013';
const MC_LOWER = 'DZ-SS05/073';
const ROBO = 'DZ-SS05/014';
const ROBO_LOWER = 'DZ-SS05/074';
const TENT = 'DZ-SS05/016';
const TENT_LOWER = 'DZ-SS05/076';
const HEARTED = 'DZ-SS05/068';
const HEARTED_LOWER = 'DZ-SS05/072';
const SCHOOLER = 'DZ-SS05/069';
const SCHOOLER_LOWER = 'DZ-SS05/071';
const CAMP = 'DZ-SS05/070';
const SKYSCRAPER = 'DZ-SS05/075';
const WALKER = 'DZ-SS15/Re42';

const setup = (me: SideSetup, opp: SideSetup = {}): Scenario =>
  scenario({ me: { V: MC, damage: 1, soul: 1, ...me }, opp });
/** The opponent's vanguard attacks mine, and I am asked for guardians. */
const attacked = (me: SideSetup): Scenario =>
  scenario({ active: 'opp', phase: 'battle', me: { V: MC, soul: 1, ...me } }).attack('V', 'V');

describe('Oversized!', () => {
  test('is for the two bodies of one Dekka-kun in the same column', () => {
    const t = setup({ FL: ROBO, BL: ROBO_LOWER, BC: MC_LOWER, FR: TENT, BR: ROBO_LOWER });
    const oversized = CIRCLES.filter((circle) => t.me.at(circle) && t.me.states(circle).length);
    expect(oversized.toSorted()).toEqual(['BC', 'BL', 'FL', 'V']);
    expect(t.me.states('V')).toEqual(['Oversized!']);
  });

  test('cannot be chosen by card effects of the opponent', () => {
    const t = setup({ FL: ROBO, BL: ROBO_LOWER, FR: TENT });
    expect([t.me.has('FL', 'resist'), t.me.has('BL', 'resist'), t.me.has('FR', 'resist')]).toEqual([
      true,
      true,
      false,
    ]);
  });

  test('sends both to the guardian circle when one of them intercepts', () => {
    const t = attacked({ FL: TENT, BL: TENT_LOWER, FR: TENT, BR: G1, hand: [G1] }).guard('FL');
    expect([t.me.at('FL'), t.me.at('BL'), t.defending]).toEqual([null, null, 23_000]);
    t.guard('FR');
    expect([t.me.at('FR'), t.me.at('BR'), t.defending]).toEqual([null, G1, 28_000]);
  });

  test('doubles the [Shield] of the Elementary Schooler', () => {
    const defending = (t: Scenario): number => t.guard('FL').until('guard').defending;
    const me = { FL: SCHOOLER, BL: SCHOOLER_LOWER, hand: [G1] };
    expect([defending(attacked(me)), defending(attacked({ ...me, soul: [] }))]).toEqual([33_000, 23_000]);
  });
});

describe('the vanguard', () => {
  test('gets [Power] and a drive check from the lower body that the MC calls', () => {
    const t = setup({ energy: 2, drop: [MC_LOWER] });
    expect([t.me.power('V'), t.me.drive()]).toEqual([13_000, 2]);
    t.act('V').choose('drop').pick(MC_LOWER);
    expect([t.me.at('BC'), t.me.power('V'), t.me.drive()]).toEqual([MC_LOWER, 18_000, 3]);
  });

  test('gets [Critical] in the turn of a persona ride', () => {
    const critical = (t: Scenario): number => {
      t.battle().attack('V', 'V');
      return t.me.critical('V');
    };
    const me = { V: MC, hand: [MC, G1] };
    expect(critical(scenario({ me, opp: { hand: 1 } }))).toBe(1);
    expect(critical(scenario({ phase: 'ride', me, opp: { hand: 1 } }).ride(MC))).toBe(2);
  });

  test('gets "Triple Drive" as the "Big" Hearted one, who calls from a front row (RC), too', () => {
    const t = setup({ V: HEARTED, FR: HEARTED, energy: 4, drop: [HEARTED_LOWER, HEARTED_LOWER] });
    t.act('FR').choose('drop').pick(HEARTED_LOWER);
    expect([t.me.at('BR'), t.me.power('BR'), t.me.power('FR')]).toEqual([HEARTED_LOWER, 10_000, 13_000]);
    t.act('V').choose('drop').pick(HEARTED_LOWER);
    expect([t.me.at('BC'), t.me.power('V'), t.me.drive()]).toEqual([HEARTED_LOWER, 18_000, 3]);
  });

  test('is ridden again through the lower body, which activates persona ride', () => {
    const t = setup({ BC: MC_LOWER, FL: G2, drop: [MC], hand: [] });
    t.act('BC').choose('drop').pick(MC);
    expect([t.me.power('FL'), t.me.count('hand'), t.me.count('soul')]).toEqual([20_000, 1, 2]);
    expect([t.me.rested('V'), t.me.power('V')]).toEqual([false, 28_000]);
    // Nobody rides twice in a turn with it.
    expect(t.canAct('BC')).toBe(false);
  });

  test('reveals a card of the ride deck for the top card of the deck', () => {
    const top = (id: string): Scenario =>
      setup({ V: CAMP, ride: [MC], deck: [id], hand: [] })
        .act('V')
        .until('main');
    expect(top(TENT).me.zone('hand')).toEqual([TENT]);
    expect(top('DZ-SS05/078').me.zone('hand')).toEqual([]);
    expect(setup({ V: CAMP, ride: [G3] }).canAct('V')).toBe(false);
  });

  test('rides from the ride deck for a <CoroCoro> of the soul instead of a card from hand', () => {
    const setup = (soul: string[]): Scenario =>
      scenario({ phase: 'ride', me: { V: SKYSCRAPER, ride: [CAMP], hand: [G1], soul } });
    const t = setup([TENT, G0]);
    t.answer({ kind: 'ride', uid: t.expect('ride').deck[0]! });
    expect([t.me.at('V'), t.me.zone('hand'), t.me.zone('drop')]).toEqual([CAMP, [G1], [TENT]]);
    expect(setup([G0]).expect('ride').instead).toBeUndefined();
  });
});

describe('the rear-guards', () => {
  test('call their lower bodies when they come to the front row', () => {
    const t = setup({ hand: [ROBO, ROBO], energy: 4, drop: [ROBO_LOWER] });
    t.call(ROBO, 'FL').yes().choose('drop').pick(ROBO_LOWER);
    expect(t.me.at('BL')).toBe(ROBO_LOWER);
    t.call(ROBO, 'BR');
    expect(t.asking.kind).toBe('main');
  });

  test('stand as the "Big" Launch! when the vanguard attacks, but only in one column', () => {
    const t = setup({ FL: ROBO, BL: ROBO_LOWER, FR: ROBO, BR: ROBO_LOWER, damage: 2 }, { hand: 0 }).battle();
    t.attack('FL', 'V', true).attack('FR', 'V', true).attack('V', 'V').yes();
    const rested = (['FL', 'BL', 'FR', 'BR'] as const).filter((circle) => t.me.rested(circle));
    expect([rested.length, t.me.faceUpDamage]).toEqual([2, 1]);
  });

  test('strengthen each other in battle', () => {
    const attack = (me: SideSetup, opp: SideSetup = {}): Scenario =>
      setup({ soul: 1, ...me }, { hand: 1, ...opp })
        .battle()
        .attack('FL', 'V', true);
    // The lower body of the Robo boosts with 10000 more against grade 3.
    expect(attack({ FL: ROBO, BL: ROBO_LOWER }).attacking).toBe(28_000);
    expect(attack({ FL: ROBO, BL: ROBO_LOWER }, { V: G2 }).attacking).toBe(18_000);
    expect(attack({ FL: SCHOOLER, BL: SCHOOLER_LOWER }).yes().attacking).toBe(28_000);
    const t = attack({ FL: TENT, BL: TENT_LOWER, hand: [] }).until('guard');
    expect([t.attacking, t.me.count('hand'), t.me.energy]).toEqual([23_000, 1, 1]);
  });
});

describe('Galaxy Walker', () => {
  test('counts as the MC, for the lower body as well', () => {
    const t = setup({ V: WALKER, energy: 2, drop: [MC_LOWER] })
      .act('V')
      .choose('drop')
      .pick(MC_LOWER);
    expect([t.me.power('V'), t.me.drive(), t.me.critical('V')]).toEqual([18_000, 3, 1]);
  });

  test('takes over the state of the MC that it is ridden on, and what that does for others', () => {
    const me = { V: MC, BC: MC_LOWER, FL: ROBO, BL: ROBO_LOWER, hand: [WALKER], soul: 1 };
    const t = scenario({ phase: 'ride', me }).ride(WALKER);
    expect([t.me.states('V'), t.me.states('FL')]).toEqual([['Oversized!'], ['Oversized!']]);
    // It is a persona ride, which gives the front row 10000.
    expect([t.me.power('V'), t.me.drive(), t.me.critical('V')]).toEqual([28_000, 3, 2]);
    expect([t.me.power('FL'), t.me.has('FL', 'cannotBeRetired')]).toEqual([25_000, true]);
  });

  test('protects and strengthens the units of the front row in the state', () => {
    const t = setup({ V: WALKER, FL: ROBO, BL: ROBO_LOWER, FR: G2, BC: MC_LOWER });
    expect([t.me.power('FL'), t.me.power('BL'), t.me.power('FR')]).toEqual([15_000, 8000, 10_000]);
    expect([t.me.has('FL', 'cannotBeRetired'), t.me.has('BL', 'cannotBeRetired')]).toEqual([true, false]);
    expect(setup({ V: WALKER, FL: ROBO, BL: ROBO_LOWER }).me.power('FL')).toBe(10_000);
  });

  test('gives [Shield] to grade 3 guardians while it is in the state', () => {
    const defending = (me: SideSetup): number =>
      attacked({ V: WALKER, hand: [MC, TENT, G1], ...me }).guard(MC, TENT).defending;
    // The vanguard itself has 5000 more.
    expect([defending({ BC: MC_LOWER }), defending({})]).toEqual([43_000, 18_000]);
  });

  test('is found as the MC in the deck and the drop', () => {
    const found = (place: 'deck' | 'drop'): string[] => {
      const t = setup({ BC: MC_LOWER, deck: [WALKER], drop: [WALKER] })
        .act('BC')
        .choose(place);
      return t.ids(t.expect('cards').from);
    };
    expect([found('deck'), found('drop')]).toEqual([[WALKER], [WALKER]]);
  });
});
