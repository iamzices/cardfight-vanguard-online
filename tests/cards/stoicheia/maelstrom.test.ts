import { describe, expect, test } from 'vitest';
import { findCard } from '#cards';
import { extraCards, G1, G2, G3, type Scenario, scenario } from '../../support/scenario.ts';

const MAELSTROM = 'D-BT08/009';
const GLORY = 'DZ-BT06/018';
const TIDAL = 'D-BT08/010';
const WHEEL = 'D-BT08/031';
const JUDGMENT = 'D-BT08/053';
const ALGOS = 'D-BT08/089';
const THEO = 'D-BT08/091';
const GATLING = 'D-BT11/FR37';
const ONSLAUGHT = 'D-PR/1112';
const MARE_CLAUSUM = 'DZ-BT03/040';
const EILIKRINIS = 'DZ-BT06/039';
const FLOW_STRIKE = 'DZ-SS01/Re26';
const UNDULATE = 'DZ-SS15/Re31';
const ESTUARY = 'DZ-BT15/058';
const COUTIR = 'DZ-BT02/037';
const ERIKK = 'D-BT08/093';
const PERFECT_GUARD = 'D-BT01/052';
const ARMADOGUSH = 'DZ-BT15/018';
const STROPHI = 'DZ-BT15/098';

describe('Blue Storm Dragon, Maelstrom', () => {
  test('calls a ship from the soul for the turn, which stands after the first attack', () => {
    const t = scenario({ me: { V: MAELSTROM, soul: [ALGOS, G2], hand: 1, damage: 1 }, opp: { hand: 0 } });
    t.act('V').to('FL');
    // The blank grade 2 is neither Aqua Force nor a Tear Dragon.
    expect(t.me.at('FL')).toBe(ALGOS);
    t.battle().attack('FL', 'V').yes();
    expect(t.me.rested('FL')).toBe(false);
    t.attack('FL', 'V').endTurn();
    expect(t.me.at('FL')).toBeNull();
    expect(t.me.zone('soul')).toContain(ALGOS);
    // Not in the second battle, and not before the opponent is on grade 3.
    for (const [V, before] of [
      [G3, 1],
      [G2, 0],
    ] as const) {
      const late = scenario({ me: { V: MAELSTROM, soul: [ALGOS], hand: 1, damage: 1 }, opp: { V, hand: 0 } });
      late.act('V').to('FL').battle().afterAttacks(before).attack('FL', 'V');
      expect(late.asking.kind).toBe('battle');
    }
  });

  test('draws and retires in the fourth battle', () => {
    const attack = (battle: number): Scenario => {
      const t = scenario({ me: { V: MAELSTROM }, opp: { FL: G2, hand: 1 } }).battle();
      return t.afterAttacks(battle - 1).attack('V', 'V');
    };
    expect([attack(3).opp.at('FL'), attack(3).me.count('hand')]).toEqual([G2, 0]);
    expect([attack(4).opp.at('FL'), attack(4).me.count('hand')]).toEqual([null, 1]);
  });
});

test('the ride line finds an order, then a ship', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: THEO, ride: [ALGOS, MAELSTROM], hand: 2, deck: [G1, G2, TIDAL, JUDGMENT] },
  });
  t.ride(ALGOS).pick(JUDGMENT);
  expect(t.me.zone('hand')).toContain(JUDGMENT);
  t.endTurn().until('ride');
  t.match.game.stackDeck(0, [G1, TIDAL]);
  t.ride(MAELSTROM).pick(TIDAL).to('FL');
  expect(t.me.at('FL')).toBe(TIDAL);
});

test('Judgment Maelstrom calls from drop and strengthens for each other copy', () => {
  const t = scenario({
    me: { V: MAELSTROM, hand: [JUDGMENT], drop: [GATLING, G2], order: [JUDGMENT], FR: G2 },
  });
  t.play(JUDGMENT).pick(GATLING).to('FL').pick('FL');
  expect(t.me.power('FL')).toBe(18_000);
  expect(t.me.zone('order')).toEqual([JUDGMENT, JUDGMENT]);
  const other = scenario({ me: { hand: [JUDGMENT] } });
  expect(other.expect('main').order).toHaveLength(0);
});

describe('Glory Maelstrom', () => {
  test('borrows the [ACT] of every Blue Storm Dragon it can see', () => {
    const t = scenario({ me: { V: GLORY, soul: [MAELSTROM, MAELSTROM, ALGOS, TIDAL], hand: 3 } });
    // Both look the same from outside, so either may be named.
    const borrowed = { kind: 'main', do: 'act', uid: t.me.uid('V'), key: '1' } as const;
    t.answer(borrowed).pick(G1).pick(ALGOS).to('FL');
    t.answer(borrowed).pick(G1).pick(TIDAL).to('FR');
    expect([t.me.at('FL'), t.me.at('FR')]).toEqual([ALGOS, TIDAL]);
    expect(t.canAct('V')).toBe(false);
    expect(scenario({ me: { V: GLORY, soul: [ALGOS], hand: 1 } }).canAct('V')).toBe(false);
  });

  test('strengthens the front row for each Armada, and shuts out sentinels for two', () => {
    const t = scenario({
      me: { V: GLORY, soul: [MAELSTROM], FL: G2, BL: G1, order: [JUDGMENT, JUDGMENT] },
      opp: { hand: [PERFECT_GUARD, G1] },
    });
    expect([t.me.power('V'), t.me.power('FL'), t.me.power('BL')]).toEqual([23_000, 20_000, 8000]);
    t.battle().attack('V', 'V').yes();
    expect(t.ids(t.expect('guard').hand)).toEqual([G1]);
  });

  test('rewards attacks by a Blue Storm Dragon on (RC)', () => {
    const t = scenario({ me: { V: GLORY, FL: MAELSTROM }, opp: { FL: G2, hand: 1 } }).battle();
    t.afterAttacks(3).attack('FL', 'V');
    expect([t.opp.at('FL'), t.me.count('hand'), t.me.power('FL')]).toEqual([null, 1, 18_000]);
  });
});

describe('changing places', () => {
  test('Wheel Assault swaps two rear-guards, so that a fresh one is in front', () => {
    const t = scenario({ me: { V: MAELSTROM, FL: G2, BL: WHEEL, BR: ALGOS, soul: 1 }, opp: { hand: 0 } });
    t.battle().attack('FL', 'V', true).yes().pick('FL', 'BR');
    expect([t.me.at('FL'), t.me.at('BR')]).toEqual([ALGOS, G2]);
    expect([t.me.rested('FL'), t.me.rested('BR')]).toEqual([false, true]);
  });

  test('Eilikrinis and Flow Strike trade their own place', () => {
    const t = scenario({
      me: { V: MAELSTROM, FL: EILIKRINIS, BL: FLOW_STRIKE, damage: 2 },
      opp: { hand: 0 },
    });
    t.battle().attack('FL', 'V').first(FLOW_STRIKE).yes();
    expect([t.me.at('FL'), t.me.at('BL')]).toEqual([FLOW_STRIKE, EILIKRINIS]);
  });
});

test('Eilikrinis counts as Aqua Force under an Aqua Force vanguard, and finds a card', () => {
  const t = scenario({ me: { V: MAELSTROM, soul: [EILIKRINIS], hand: 1, deck: [JUDGMENT] } });
  t.act('V').to('FL').pick(JUDGMENT).choose(0);
  expect(t.me.at('FL')).toBe(EILIKRINIS);
  // The only card left in hand was the one just found.
  expect(t.me.zone('soul')).toEqual([JUDGMENT]);
});

test('Eilikrinis pays for a card found with one from hand, and with nothing if it finds none', () => {
  const call = (deck: string[]) =>
    scenario({ me: { V: MAELSTROM, hand: [EILIKRINIS, G2], deck } }).call(EILIKRINIS, 'FL');
  const found = call([JUDGMENT]).pick(JUDGMENT).pick(G2).choose(1);
  expect([found.me.zone('hand'), found.me.zone('drop')]).toEqual([[JUDGMENT], [G2]]);
  const nothing = call([G1]).pick();
  expect([nothing.asking.kind, nothing.me.zone('hand')]).toEqual(['main', [G2]]);
});

test('Theo is strong on your turn, Mare Clausum always and even from the back row, given an Armada', () => {
  const me = { V: MAELSTROM, BL: THEO, BR: MARE_CLAUSUM, order: [JUDGMENT], hand: 1 };
  const mine = scenario({ me });
  expect([mine.me.power('BL'), mine.me.power('BR')]).toEqual([13_000, 15_000]);
  const theirs = scenario({ active: 'opp', me, opp: { FL: G3 } });
  expect([theirs.me.power('BL'), theirs.me.power('BR')]).toEqual([8000, 15_000]);
  theirs.battle().attack('FL', 'V').guard('BR');
  expect(theirs.defending).toBe(23_000);
  const without = scenario({ active: 'opp', me: { ...me, order: [] }, opp: { FL: G3 } });
  expect(without.battle().attack('FL', 'V').expect('guard').intercept).toEqual([]);
});

test('Undulate Assault boosts the vanguard and lets two others trade places', () => {
  const t = scenario({
    me: { V: MAELSTROM, BC: UNDULATE, FL: G2, BR: TIDAL, rested: ['FL'], soul: 1 },
    opp: { hand: 1 },
  });
  t.battle().attack('V', 'V', true).yes();
  expect(t.attacking).toBe(23_000);
  expect([t.me.at('FL'), t.me.rested('FL'), t.me.at('BR')]).toEqual([TIDAL, false, G2]);
});

describe('Onslaught Surf Dragon', () => {
  test('takes one Armada and one unit, never two of a kind', () => {
    const t = scenario({
      me: { V: MAELSTROM, hand: [ONSLAUGHT], damage: 1, deck: [JUDGMENT, JUDGMENT, TIDAL, ONSLAUGHT] },
    });
    t.call(ONSLAUGHT, 'FL').yes();
    expect(() => t.pick(JUDGMENT, JUDGMENT)).toThrow();
    expect(() => t.pick(ONSLAUGHT)).toThrow();
    t.pick(JUDGMENT, TIDAL);
    expect(t.me.zone('hand').toSorted()).toEqual([TIDAL, JUDGMENT].toSorted());
  });

  test('checks a drive card once a turn from the fourth battle on', () => {
    const t = scenario({ me: { V: MAELSTROM, FL: ONSLAUGHT, FR: ONSLAUGHT, hand: 2 }, opp: { hand: 0 } });
    t.battle().afterAttacks(3).attack('FL', 'V').yes().pick(G1);
    expect(t.me.count('hand')).toBe(2);
    t.attack('FR', 'V').expect('battle');
    expect(t.me.count('hand')).toBe(2);
  });
});

test('Mare Clausum Dragon and Undulate Assault return for energy', () => {
  const ridden = scenario({
    phase: 'ride',
    me: { V: ALGOS, ride: [MAELSTROM], hand: [MARE_CLAUSUM], energy: 2 },
  });
  ridden.ride(MAELSTROM).first(MARE_CLAUSUM).yes().to('FL');
  expect(ridden.me.at('FL')).toBe(MARE_CLAUSUM);

  const played = scenario({ me: { V: MAELSTROM, hand: [JUDGMENT], drop: [UNDULATE], energy: 3 } });
  played.play(JUDGMENT).first(UNDULATE).yes().to('BC');
  expect(played.me.at('BC')).toBe(UNDULATE);
});

test('Gatling Wave Dragon spends itself on the fifth battle', () => {
  const t = scenario({ me: { V: MAELSTROM, FL: GATLING }, opp: { V: ERIKK, hand: 0 } }).battle();
  t.afterAttacks(4).attack('FL', 'V');
  expect([t.me.at('FL'), t.me.count('hand')]).toEqual([null, 1]);
  const early = scenario({ me: { V: MAELSTROM, FL: GATLING }, opp: { V: ERIKK, hand: 0 } }).battle();
  early.afterAttacks(3).attack('FL', 'V');
  expect([early.me.at('FL'), early.me.count('hand')]).toEqual([GATLING, 0]);
  // Changing places first does not save it: it is still the same unit.
  const moved = scenario({
    me: { V: MAELSTROM, FL: GATLING, BL: WHEEL, BR: ALGOS, soul: 1 },
    opp: { hand: 0 },
  });
  moved.battle().afterAttacks(4).attack('FL', 'V', true).first(WHEEL).yes().pick('FL', 'BR');
  expect([moved.me.at('FL'), moved.me.at('BR'), moved.me.count('hand')]).toEqual([ALGOS, null, 1]);
});

test('Tear Knight, Strophi shoots down the front row from the fourth battle on', () => {
  const attack = (battle: number): Scenario => {
    const t = scenario({ me: { V: MAELSTROM, FL: STROPHI, soul: 1 }, opp: { FL: G2, BL: G1, hand: 0 } });
    return t
      .battle()
      .afterAttacks(battle - 1)
      .attack('FL', 'V');
  };
  const fourth = attack(4).yes();
  expect([fourth.opp.at('FL'), fourth.opp.at('BL')]).toEqual([null, G1]);
  // Before that, the battle simply goes on: the opponent may intercept.
  expect(attack(3).asking.kind).toBe('guard');
});

test('Algos draws a card when its attack hits from the fourth battle on', () => {
  const attack = (battle: number): (number | null)[] => {
    const t = scenario({ me: { V: MAELSTROM, FL: ALGOS }, opp: { hand: 1 } });
    t.battle()
      .afterAttacks(battle - 1)
      .attack('FL', 'V');
    const power = t.attacking;
    return [power, t.noGuard().me.count('hand')];
  };
  expect([attack(3), attack(4)]).toEqual([
    [10_000, 0],
    [15_000, 1],
  ]);
});

test('Armadogush Dragon is a sturdy unit under any Maelstrom', () => {
  const t = scenario({ me: { V: MAELSTROM, hand: [ARMADOGUSH], energy: 3 } }).call(ARMADOGUSH, 'FL');
  expect([t.asking.kind, t.me.power('FL')]).toEqual(['main', 15_000]);
  expect(t.match.game.shield(t.me.uid('FL'))).toBe(10_000);
});

test('Armadogush Dragon brings a ship or an Armada back once Maelstrom "Яeverse" is shown', () => {
  // That vanguard is not in the game, so a blank card stands in for it.
  const [reverse, name] = ['TEST/reverse', 'Blue Storm Karma Dragon, Maelstrom "Яeverse"'];
  const def = { ...findCard(MAELSTROM)!, id: reverse, name };
  extraCards.set(reverse, { def, script: { abilities: [], grants: {} } });
  const call = () =>
    scenario({
      me: { V: G2, ride: [reverse], hand: [ARMADOGUSH], drop: [ALGOS, GATLING, G2, JUDGMENT], energy: 3 },
    })
      .call(ARMADOGUSH, 'FL')
      .yes();
  const ship = call().choose(0);
  // Neither the grade 3 nor the unit that is no ship.
  expect(ship.to('BL').me.at('BL')).toBe(ALGOS);
  expect(call().choose(1).me.zone('hand')).toEqual([JUDGMENT]);
});

test('Tidal Assault strengthens the vanguard, and stands up in the second battle', () => {
  const t = scenario({ me: { V: MAELSTROM, FL: TIDAL, soul: 1, damage: 1 }, opp: { hand: 0 } }).battle();
  t.afterAttacks(1).attack('FL', 'V').yes().yes();
  expect([t.me.power('V'), t.me.rested('FL'), t.me.faceUpDamage]).toEqual([18_000, false, 0]);
  for (const [rested, before] of [
    [['V'], 1],
    [[], 2],
  ] as const) {
    const me = { V: MAELSTROM, FL: TIDAL, soul: 1, damage: 1, rested: [...rested] };
    const other = scenario({ me, opp: { hand: 0 } })
      .battle()
      .afterAttacks(before);
    other.attack('FL', 'V').yes();
    expect(other.asking.kind).not.toBe('option');
  }
});

describe('Estuary Assault', () => {
  const me = { V: 'DZ-BT15/017', soul: 1, damage: 1 };
  test('comes back when you play a Blue Storm Armada from your hand', () => {
    const t = scenario({ me: { ...me, hand: [JUDGMENT], drop: [ESTUARY] } });
    t.play(JUDGMENT).first(ESTUARY).yes().to('BL');
    expect([t.me.at('BL'), t.me.power('BL')]).toEqual([ESTUARY, 15_000]);
  });
  test('stays where it is when you play one from the drop zone', () => {
    const t = scenario({ me: { ...me, hand: [COUTIR, G1], drop: [ESTUARY], deck: [JUDGMENT] } });
    t.call(COUTIR, 'FL').yes().pick(JUDGMENT).play(JUDGMENT);
    // Only the order itself has something to ask.
    expect(t.asking).toMatchObject({ kind: 'cards', source: { def: JUDGMENT } });
  });
});
