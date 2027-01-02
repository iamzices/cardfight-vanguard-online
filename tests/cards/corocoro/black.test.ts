import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const DEMON_KING = 'DZ-SS05/009';
const JK_BLACK = 'DZ-SS05/010';
const EXPOSER = 'DZ-SS05/011';
const SPECIALIST = 'DZ-SS05/053';
const AKANE = 'DZ-SS05/054';
const PIPOPAPO = 'DZ-SS05/056';
const STREAMER = 'DZ-SS05/057';
const VOID_BLACK = 'DZ-SS05/058';
const YOOTUBER = 'DZ-SS05/059';
const SATOSHI = 'DZ-SS05/060';
const CAMERA = 'DZ-SS05/067';
const REVIVER = 'DZ-SS15/Re41';

/** The vanguard attacks, and nobody guards. What happens at the end of the battle comes next. */
const vanguardAttacks = (t: Scenario): Scenario => t.attack('V', 'V').noGuard();

describe('Deal', () => {
  test('needs Camera-chan, on (RC) or in the order zone', () => {
    const canDeal = (me: SideSetup): boolean =>
      scenario({ me: { V: EXPOSER, FR: G2, soul: 1, ...me } }).canAct('V');
    expect(canDeal({ order: [CAMERA] })).toBe(true);
    expect(canDeal({ hand: [CAMERA] })).toBe(false);
    const t = scenario({ me: { V: EXPOSER, FR: G2, soul: 2, order: [CAMERA] } });
    t.act(CAMERA).pick(G1).to('BC');
    expect(t.me.zone('order')).toEqual([]);
    expect(t.canAct('V')).toBe(true);
  });

  test('strengthens the units, one of which stands again whenever the vanguard has attacked', () => {
    const t = scenario({
      me: { V: EXPOSER, FL: G2, FR: G2, BL: G1, order: [CAMERA], soul: 1, damage: 1 },
      opp: { hand: 0 },
    });
    t.act('V').pick('FL', 'BL');
    expect([t.me.states('FL'), t.me.states('FR')]).toEqual([['Deal'], []]);
    expect([t.me.power('FL'), t.me.power('FR'), t.me.power('BL')]).toEqual([15_000, 10_000, 13_000]);
    t.battle().attack('FL', 'V').noGuard();
    vanguardAttacks(t).yes();
    expect(t.ids(t.expect('cards').from)).toEqual([G2, G1]);
    t.pick('FL');
    expect(t.me.rested('FL')).toBe(false);
    t.endTurn();
    expect([t.me.states('FL'), t.me.power('FL')]).toEqual([[], 10_000]);
  });

  test('the Specialist is stronger as a rear-guard while somebody is in that state', () => {
    const t = scenario({ me: { V: SPECIALIST, FL: SPECIALIST, FR: G2, order: [CAMERA], soul: 1 } });
    expect(t.me.power('FL')).toBe(13_000);
    t.act('V').pick('FR');
    expect([t.me.power('FL'), t.me.power('FR')]).toEqual([18_000, 15_000]);
  });
});

describe('Demon King Black', () => {
  const setup = (me: SideSetup = {}): Scenario =>
    scenario({
      me: { V: DEMON_KING, FL: G2, FR: AKANE, BL: G1, order: [CAMERA], soul: [SPECIALIST], damage: 1, ...me },
      opp: { hand: 0 },
    });
  test('stands all units in the Deal state, and retires those that it has stood', () => {
    const t = setup().act('V');
    expect([t.me.power('FL'), t.me.power('FR'), t.me.power('BL')]).toEqual([15_000, 15_000, 13_000]);
    t.battle().attack('FL', 'V').noGuard();
    vanguardAttacks(t).yes();
    expect([t.me.rested('FL'), t.me.power('FL'), t.me.power('FR')]).toEqual([false, 20_000, 20_000]);
    t.endTurn();
    // The others have not stood up, because they never rested.
    expect([t.me.at('FL'), t.me.at('FR'), t.me.at('BL')]).toEqual([null, AKANE, G1]);
  });

  test.each([DEMON_KING, AKANE])('Akane gets stronger for it, and is retired for a card', (first) => {
    const t = setup({ rested: ['FR'] })
      .act('V')
      .battle();
    vanguardAttacks(t).yes().yes();
    expect(t.me.power('FR')).toBe(25_000);
    const hand = t.me.count('hand');
    t.endTurn().first(first);
    expect([t.me.at('FR'), t.me.count('hand')]).toEqual([null, hand + 1]);
  });
});

test('JK Black draws a card for Counter-Blast 1, and another for a call from hand', () => {
  const t = scenario({ me: { V: EXPOSER, hand: [JK_BLACK, G2, G1], soul: 1, damage: 1 } });
  t.call(JK_BLACK, 'FL').yes();
  expect(t.me.count('hand')).toBe(3);
  t.yes().pick(G2).to('FR');
  expect([t.me.at('FR'), t.me.count('hand')]).toEqual([G2, 3]);
  // Another <CoroCoro> vanguard is enough for the first card, but not for the second.
  const other = scenario({ me: { V: 'DZ-SS05/001', hand: [JK_BLACK, G2], soul: 1, damage: 1 } });
  other.call(JK_BLACK, 'FL').yes();
  expect(other.asking.kind).toBe('main');
});

describe('Camera-chan', () => {
  test('fights as a unit until the end of the turn, and is stronger next to Black', () => {
    const called = (V: string): Scenario =>
      scenario({ me: { V, FL: G2, order: [CAMERA], soul: 1 }, opp: { hand: 1 } })
        .act(CAMERA)
        .to('BL');
    expect(called(G3).me.power('BL')).toBe(5000);
    const t = called(EXPOSER);
    expect([t.me.power('BL'), t.me.critical('BL'), t.me.has('BL', 'boost')]).toEqual([10_000, 1, true]);
    t.battle().attack('FL', 'V', true);
    expect(t.attacking).toBe(20_000);
    t.noGuard().endTurn();
    expect([t.me.at('BL'), t.me.zone('order')]).toEqual([null, [CAMERA]]);
  });
  test('comes to nothing without an open circle', () => {
    const full = { FL: G2, FR: G2, BL: G1, BC: G1, BR: G1 };
    const isIdle = (me: SideSetup): boolean | undefined =>
      scenario({ me: { order: [CAMERA], soul: 1, ...me } }).acts(CAMERA)[0]!.idle;
    expect([isIdle({}), isIdle(full)]).toEqual([undefined, true]);
  });
});

test('the ride line finds Camera-chan, and then Satoshi', () => {
  const t = scenario({
    phase: 'ride',
    me: {
      V: G0,
      ride: [YOOTUBER, STREAMER],
      hand: [CAMERA, G1, G1],
      deck: [...Array<string>(9).fill(G1), SATOSHI],
    },
  });
  t.ride(YOOTUBER, G1).choose('hand').pick(CAMERA);
  // The one from hand is made up for.
  expect([t.me.zone('order'), t.me.count('hand')]).toEqual([[CAMERA], 2]);
  t.endTurn().until('ride').ride(STREAMER).pick(SATOSHI).to('BC');
  expect(t.me.at('BC')).toBe(SATOSHI);
});

describe('Satoshi', () => {
  test('rides Demon King Black, once the opponent is on grade 3', () => {
    const t = scenario({ me: { V: EXPOSER, BC: SATOSHI, drop: [DEMON_KING], damage: 1 } });
    t.act('BC').choose('drop').pick(DEMON_KING);
    expect([t.me.at('V'), t.me.rested('V'), t.me.zone('soul')]).toEqual([DEMON_KING, false, [EXPOSER]]);
    const early = { me: { V: EXPOSER, BC: SATOSHI, drop: [DEMON_KING], damage: 1 }, opp: { V: G2 } };
    expect(scenario(early).canAct('BC')).toBe(false);
  });
  test('cannot be retired in the middle of the back row, and gives every Black more [Shield]', () => {
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      me: { V: EXPOSER, BC: SATOSHI, FL: G2, hand: [VOID_BLACK, PIPOPAPO] },
      opp: { V: G3 },
    });
    expect(t.me.has('BC', 'cannotBeRetired')).toBe(true);
    t.attack('V', 'V').guard(VOID_BLACK);
    expect(t.me.shield).toBe(10_000);
  });
});

describe('Pipopapo Purple', () => {
  const shieldNextTo = (V: string): number => {
    const t = scenario({ active: 'opp', phase: 'battle', me: { V, hand: [PIPOPAPO, G1] } });
    return t.attack('V', 'V').guard(PIPOPAPO).me.shield;
  };
  test('guards better the further Black has come', () => {
    expect([G3, EXPOSER, DEMON_KING].map(shieldNextTo)).toEqual([5000, 10_000, 15_000]);
  });
});

test('Void Black stays and is stronger as long as there is only one', () => {
  const t = scenario({ me: { V: EXPOSER, FL: VOID_BLACK, hand: [VOID_BLACK] } });
  expect([t.me.power('FL'), t.me.has('FL', 'cannotBeRetiredByYou')]).toEqual([15_000, true]);
  t.call(VOID_BLACK, 'FR');
  expect([t.me.power('FL'), t.me.has('FL', 'cannotBeRetiredByYou')]).toEqual([10_000, false]);
});

describe('Apocalypse Reviver, Black', () => {
  test('revives two units as Zombies, whose arrival sets off nothing', () => {
    const t = scenario({
      me: { V: REVIVER, hand: [G1], drop: [JK_BLACK, AKANE, AKANE, DEMON_KING], damage: 2 },
      opp: { hand: 0 },
    });
    t.act('V');
    // Grade 4 is too high.
    expect(t.ids(t.expect('cards').from)).toEqual([JK_BLACK, AKANE, AKANE, G1]);
    t.pick(JK_BLACK, AKANE).to('FL').to('FR');
    expect([t.asking.kind, t.me.states('FL'), t.me.states('FR')]).toEqual(['main', ['Zombie'], ['Zombie']]);
    vanguardAttacks(t.battle()).yes();
    expect(t.ids(t.expect('cards').from)).toEqual([JK_BLACK, AKANE]);
    t.pick('FL').endTurn();
    expect([t.me.at('FL'), t.me.at('FR')]).toEqual([null, null]);
  });
  test('waits until there are no Zombies left', () => {
    const t = scenario({ me: { V: REVIVER, FL: REVIVER, hand: [G1, G1], drop: [AKANE] } });
    expect(t.canAct('FL')).toBe(true);
    t.act('V').pick(G1).pick(AKANE).to('FR');
    expect(t.canAct('FL')).toBe(false);
  });
});
