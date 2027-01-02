import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const NEWBORN = 'DZ-SS05/017';
const ENERGETIC = 'DZ-SS05/019';
const TARO = 'DZ-SS05/020';
const NO_REGRETS = 'DZ-SS05/083';
const SERIOUS = 'DZ-SS05/084';
const UNCONVENTIONAL = 'DZ-SS05/085';
const NEW_MEMBER = 'DZ-SS05/086';
const ANII = 'DZ-SS05/087';
const FAMILY = 'DZ-SS05/088';
const BIG_BROTHER = 'DZ-SS05/089';
const YOUNGER_BROTHER = 'DZ-SS05/090';
const BABY = 'DZ-SS05/091';
const CANCER = 'DZ-SS05/092';
const INTO_SPACE = 'DZ-SS05/097';
const ULTIMATE = 'DZ-SS15/Re43';

const setup = (me: SideSetup, opp: SideSetup = {}): Scenario =>
  scenario({ me: { V: NEWBORN, damage: 1, ...me }, opp });

describe('Explosive Growth', () => {
  test('keeps a fitting unit beneath the one that is called onto it', () => {
    const t = setup({ FL: BABY, hand: [ENERGETIC] }).call(ENERGETIC, 'FL');
    expect([t.me.at('FL'), t.me.states('FL')]).toEqual([ENERGETIC, ['Explosive Growth']]);
    expect([t.me.zone('gauge'), t.me.zone('drop')]).toEqual([[BABY], []]);
  });

  test('retires any other unit', () => {
    for (const other of [G0, CANCER, UNCONVENTIONAL]) {
      const t = setup({ FL: other, hand: [ENERGETIC] }).call(ENERGETIC, 'FL');
      expect([t.me.states('FL'), t.me.zone('gauge'), t.me.zone('drop')]).toEqual([[], [], [other]]);
    }
  });

  test('is what Energetic Baby needs to draw a card', () => {
    const t = setup({ FL: BABY, hand: [ENERGETIC, ENERGETIC], energy: 6 }).call(ENERGETIC, 'FR');
    expect(t.asking.kind).toBe('main');
    t.call(ENERGETIC, 'FL').yes();
    expect([t.me.power('FL'), t.me.count('hand'), t.me.energy]).toEqual([25_000, 1, 3]);
  });

  test('ends with the battle: the unit returns to hand, and the other one rests on its circle', () => {
    const t = setup({ FL: BABY, hand: [NO_REGRETS] }, { hand: 1 });
    t.call(NO_REGRETS, 'FL').battle().attack('FL', 'V').yes().yes();
    expect([t.me.power('FL'), t.me.critical('FL')]).toEqual([33_000, 2]);
    t.noGuard();
    expect([t.me.at('FL'), t.me.rested('FL'), t.me.zone('hand')]).toEqual([BABY, true, [NO_REGRETS]]);
    expect([t.me.zone('gauge'), t.me.states('FL')]).toEqual([[], []]);
  });

  test('takes the growth factor along when the unit retires', () => {
    const t = setup({ FL: BABY, hand: [NO_REGRETS, G1] })
      .call(NO_REGRETS, 'FL')
      .call(G1, 'FL');
    expect([t.me.zone('gauge'), t.me.zone('drop').toSorted()]).toEqual([[], [NO_REGRETS, BABY].toSorted()]);
  });
});

describe('Newborn', () => {
  test('gives the front row [Power] while a unit is in that state', () => {
    const t = setup({ FL: TARO, FR: G2, BL: BABY, hand: [ENERGETIC] });
    expect([t.me.power('V'), t.me.power('FL')]).toEqual([13_000, 8000]);
    t.call(ENERGETIC, 'BL');
    expect([t.me.power('V'), t.me.power('FL'), t.me.power('FR'), t.me.power('BL')]).toEqual([
      23_000, 18_000, 10_000, 10_000,
    ]);
  });

  test('stands a rear-guard, and lets another unit grow from it', () => {
    const t = setup({ FL: BABY, FR: G2, hand: [NO_REGRETS, G1] }).battle();
    t.attack('FL', 'V').attack('V', 'V').yes().pick('FL');
    expect(t.ids(t.expect('cards').from)).toEqual([NO_REGRETS]);
    t.pick(NO_REGRETS);
    expect([t.me.at('FL'), t.me.rested('FL'), t.me.states('FL')]).toEqual([
      NO_REGRETS,
      false,
      ['Explosive Growth'],
    ]);
  });

  test('stands any other rear-guard without more questions', () => {
    const t = setup({ FL: G2, hand: [NO_REGRETS] })
      .battle()
      .attack('FL', 'V')
      .attack('V', 'V')
      .yes();
    expect([t.asking.kind, t.me.rested('FL')]).toEqual(['battle', false]);
    // One that stands already is not [Stand] by this.
    const other = setup({ FL: BABY, hand: [NO_REGRETS] })
      .battle()
      .attack('V', 'V')
      .yes();
    expect([other.asking.kind, other.me.at('FL')]).toEqual(['battle', BABY]);
  });

  test('looks at seven cards as the Ultimate Baby, and keeps only an Anii', () => {
    const taken = (id: string): string[][] => {
      const deck = [G1, G1, G1, G1, G1, G1, id];
      const t = scenario({ phase: 'ride', me: { V: UNCONVENTIONAL, hand: [ULTIMATE], deck } });
      t.ride(ULTIMATE).pick(id);
      return [t.me.zone('hand'), t.me.zone('drop')];
    };
    expect([taken(ANII), taken(BABY)]).toEqual([
      [[ANII], []],
      [[], [BABY]],
    ]);
  });

  test('calls from the drop as the Ultimate Baby, whether or not the unit has to stand', () => {
    const t = setup({ V: ULTIMATE, FL: BABY, hand: [], drop: [ENERGETIC] })
      .battle()
      .attack('V', 'V')
      .yes();
    expect([t.me.at('FL'), t.me.states('FL'), t.me.power('FL')]).toEqual([
      ENERGETIC,
      ['Explosive Growth'],
      20_000,
    ]);
    expect(t.match.game.names(t.me.uid('V'))).toContain('Unprecedented Newborn, Bebebebe (0 Years Old)');
  });
});

test('the ability of a vanguard is offered as useless if it has no unit to grow from', () => {
  const isIdle = (me: SideSetup, first?: 'FL'): boolean => {
    const t = setup({ hand: [], ...me }).battle();
    if (first) t.attack(first, 'V');
    return t.attack('V', 'V').expect('option').idle === true;
  };
  expect([isIdle({ FL: BABY, hand: [ENERGETIC] }), isIdle({ FL: BABY }, 'FL')]).toEqual([true, false]);
  const ultimate = { V: ULTIMATE, drop: [ENERGETIC] };
  expect([isIdle({ ...ultimate, FL: BABY, FR: G2 }), isIdle({ ...ultimate, FR: G2 })]).toEqual([false, true]);
  expect(isIdle({ ...ultimate, FL: BABY, drop: [BABY] })).toBe(true);
});

describe('the other vanguards', () => {
  test('Serious Mode strengthens itself, or the front row as the vanguard', () => {
    const powers = (V: string, hand: string[]): number[] => {
      const t = setup({ V, FL: SERIOUS, FR: TARO, BL: BABY, BR: G1, hand });
      if (hand.length) t.call(ENERGETIC, 'BL');
      return [t.me.power('V'), t.me.power('FL'), t.me.power('FR'), t.me.power('BL'), t.me.power('BR')];
    };
    expect(powers(G3, [])).toEqual([13_000, 13_000, 8000, 6000, 8000]);
    expect(powers(G3, [ENERGETIC])).toEqual([13_000, 18_000, 8000, 10_000, 8000]);
    expect(powers(SERIOUS, [ENERGETIC])).toEqual([18_000, 23_000, 13_000, 10_000, 8000]);
  });

  test('ride for a card of the deck', () => {
    const ride = (me: SideSetup, deck: string[]): Scenario =>
      scenario({ phase: 'ride', me: { hand: [G1], deck, ...me } }).ride(me.ride![0]!);
    const t = ride({ V: BABY, ride: [NEW_MEMBER] }, [INTO_SPACE, CANCER, ANII, UNCONVENTIONAL, FAMILY, G2]);
    t.first(NEW_MEMBER);
    expect(t.ids(t.expect('cards').from)).toEqual([INTO_SPACE, CANCER, ANII, UNCONVENTIONAL]);
    const other = ride({ V: NEW_MEMBER, ride: [UNCONVENTIONAL] }, [CANCER, BIG_BROTHER, TARO]);
    expect(other.ids(other.expect('cards').from)).toEqual([BIG_BROTHER]);
    other.pick(BIG_BROTHER).to('BC');
    expect(other.me.at('BC')).toBe(BIG_BROTHER);
  });
});

describe('the family', () => {
  test('Taro takes a card from hand, and goes into the soul for damage or energy', () => {
    const t = setup({ FL: BABY, hand: [TARO, ENERGETIC], soul: 0, damage: 2 }, { hand: 2 });
    t.call(TARO, 'BL').yes().pick(G1);
    expect([t.opp.count('hand'), t.me.faceUpDamage]).toEqual([1, 1]);
    t.call(ENERGETIC, 'FL').battle().attack('FL', 'V', true).noGuard();
    t.first(TARO).yes().choose('Counter-Charge 1').until('battle');
    expect([t.me.at('BL'), t.me.zone('soul'), t.me.faceUpDamage]).toEqual([null, [TARO], 2]);
    expect([t.me.at('FL'), t.me.zone('hand')]).toEqual([BABY, [ENERGETIC]]);
  });

  test('Anii calls from the drop, and the Family takes a card with the ability into hand', () => {
    const t = setup({ BL: ANII, hand: [FAMILY], soul: 2, drop: [CANCER, BABY, ENERGETIC, UNCONVENTIONAL] });
    t.act('BL').to('FL');
    expect([t.me.at('FL'), t.me.rested('BL')]).toEqual([BABY, true]);
    t.call(FAMILY, 'BR').yes();
    expect([t.me.zone('hand'), t.me.count('soul')]).toEqual([[ENERGETIC], 0]);
  });

  test('the brothers are stronger with a blitz order in the drop', () => {
    const t = setup({ BL: BIG_BROTHER, FL: YOUNGER_BROTHER, drop: [INTO_SPACE] });
    expect([t.me.power('BL'), t.me.has('FL', 'intercept')]).toEqual([10_000, true]);
    const other = setup({ V: G3, BL: BIG_BROTHER, FL: YOUNGER_BROTHER, drop: [INTO_SPACE] });
    expect([other.me.power('BL'), other.me.has('FL', 'intercept')]).toEqual([6000, false]);
    expect(setup({ BL: BIG_BROTHER }).me.power('BL')).toBe(6000);
    const defending = (drop: string[]): number =>
      scenario({ active: 'opp', phase: 'battle', me: { V: NEWBORN, hand: [YOUNGER_BROTHER, G1], drop } })
        .attack('V', 'V')
        .guard(YOUNGER_BROTHER).defending;
    expect([defending([INTO_SPACE]), defending([])]).toEqual([23_000, 18_000]);
  });
});

describe('Advancing into Space!', () => {
  const attacked = (me: SideSetup): Scenario =>
    scenario({
      active: 'opp',
      phase: 'battle',
      me: { V: NEWBORN, hand: [INTO_SPACE], soul: 1, ...me },
      opp: { V: G3 },
    }).attack('V', 'V');

  test('guards with different units from the drop, trigger units included', () => {
    const t = attacked({ hand: [INTO_SPACE, G1], drop: [BABY, BABY, CANCER, BIG_BROTHER, ANII] });
    t.blitz(INTO_SPACE);
    expect(t.ids(t.expect('cards').from).toSorted()).toEqual([BABY, BABY, CANCER, BIG_BROTHER].toSorted());
    expect(t.pick(CANCER, BABY).defending).toBe(38_000);
  });

  test('finds only normal units with another <CoroCoro> vanguard', () => {
    const t = attacked({ V: 'DZ-SS05/001', drop: [CANCER, BABY, BIG_BROTHER] }).blitz(INTO_SPACE);
    expect(t.ids(t.expect('cards').from)).toEqual([BABY, BIG_BROTHER]);
    expect(attacked({ V: G3, drop: [BABY] }).expect('guard').blitz).toEqual([]);
  });
});
