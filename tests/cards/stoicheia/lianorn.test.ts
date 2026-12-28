import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const GRAND_MARCH = 'D-BT06/013';
const BONDS = 'D-TD01/001';
const VIVACE = 'D-BT13/014';
const TRAUMEND = 'DZ-BT11/013';
const MASQUES = 'D-BT10/014';
const HOPEFUL = 'DZ-BT11/104';
const CROINE = 'DZ-BT13/049';
const EUMIL = 'DZ-BT11/037';
const LUSTER = 'DZ-SS01/FFR10';
const WOMBAT = 'DZ-BT13/096';
const RESONANCE = 'D-BT07/014';
const ELENTIS = 'D-BT13/034';
const ROSARIUM = 'D-BT12/015';
const MERCTICA = 'D-PR/1076';
const RACOON = 'D-BT06/099';
const FESTA = 'D-BT06/104';
const FESTOSO = 'D-BT07/029';
const AGOGIK = 'D-BT07/083';
const AMLIA = 'D-BT10/035';
const PROSPER = 'D-SS12/117';
const REKTINA = 'D-TD01/002';
const GRACIA = 'D-TD01/003';
const LAGRACE = 'DZ-BT04/015';
const RABBIT = 'DZ-BT04/106';
const LALIE = 'DZ-BT08/100';
const BUDDING = 'DZ-BT11/108';
const RACING_WIND = 'DZ-BT11/111';
const BLANGDMIRE = 'DZ-BT02/004';
const PLANT = 'DZ-BT06/T01';
const BACK = { BL: G1, BC: G1, BR: G1 };

const boosters = (t: Scenario): number => t.match.game.s.battle?.boosters.length ?? 0;

describe('Grand March of Full Bloom, Lianorn', () => {
  test('is boosted by the whole back row, checks three cards and stands two units up', () => {
    const t = scenario({ me: { V: GRAND_MARCH, ...BACK, soul: 1, hand: 1 }, opp: { hand: 1 } });
    t.battle().attack('V', 'V').yes();
    const guard = t.expect('guard').targets[0]!;
    expect(guard.attack).toBe(13_000 + 3 * 8000);
    t.noGuard().pick('BL', 'BR');
    expect(['BL', 'BC', 'BR'].map((c) => t.me.rested(c as 'BL'))).toEqual([false, true, false]);
    // One card paid, three drive checks.
    expect(t.me.count('hand')).toBe(3);
  });

  test('counts a unit that was already boosting', () => {
    const t = scenario({ me: { V: GRAND_MARCH, ...BACK, soul: 1, hand: 1 }, opp: { hand: 1 } });
    t.battle().attack('V', 'V', true).yes();
    expect([boosters(t), t.me.drive()]).toEqual([3, 3]);
  });

  test('trades a card once a turn: a unit is called or discarded, an order can only be discarded', () => {
    const act = (deck: string) =>
      scenario({ me: { V: GRAND_MARCH, hand: [G2], deck: [deck], damage: 1 } }).act('V');
    expect(act(G1).pick(G1).choose(0).to('BL').me.at('BL')).toBe(G1);
    expect(act(G1).pick(G2).choose(1).me.zone('drop')).toEqual([G2]);
    expect(act(FESTA).pick(FESTA).me.zone('drop')).toEqual([FESTA]);
  });

  test('does not stand anyone up with fewer than three boosters', () => {
    const t = scenario({ me: { V: GRAND_MARCH, BL: G1, BC: G1, soul: 1, hand: 1 }, opp: { hand: 0 } });
    t.battle().attack('V', 'V').yes().until('main', 'battle', 'ride');
    expect(t.me.count('hand')).toBe(2);
  });
});

describe('Lianorn Vivace', () => {
  test('enters the UnisonDress state on another Lianorn, and keeps it for the next Vivace', () => {
    const t = scenario({ phase: 'ride', me: { V: GRAND_MARCH, hand: [VIVACE, VIVACE] } });
    t.ride(VIVACE);
    // No persona ride, one card for the state.
    expect([t.me.count('hand'), t.me.power('V')]).toEqual([2, 13_000]);
    t.endTurn().until('ride');
    const before = t.me.count('hand');
    t.ride(VIVACE);
    // One card less, one for the persona ride, one for the state passed on.
    expect([t.me.count('hand'), t.me.power('V')]).toEqual([before + 1, 23_000]);
  });

  test('is not in the state after riding anything else', () => {
    const t = scenario({ phase: 'ride', me: { V: G3, hand: [VIVACE], ...BACK }, opp: { hand: 1 } });
    t.ride(VIVACE);
    expect(t.me.count('hand')).toBe(0);
    t.battle().attack('V', 'V').expect('guard');
    expect(boosters(t)).toBe(0);
  });

  test('is boosted by every rear-guard, then stands three units up', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: GRAND_MARCH, hand: [VIVACE], ...BACK, FL: G2, FR: G2, rested: ['FL'], damage: 1 },
      opp: { hand: 1 },
    });
    t.ride(VIVACE).battle().attack('V', 'V').yes();
    expect(boosters(t)).toBe(5);
    t.noGuard().yes().pick('V', 'FL', 'FR');
    expect([t.me.rested('V'), t.me.rested('FL'), t.me.rested('BL')]).toEqual([false, false, true]);
    expect([t.me.drive(), t.me.power('V'), t.me.power('FL')]).toEqual([1, 18_000, 15_000]);
  });
});

describe('Lianorn Traumend', () => {
  test('is in the UnisonDress state for everyone to see, and passes it on to another Vivace', () => {
    const t = scenario({ phase: 'ride', me: { V: TRAUMEND, hand: [VIVACE, VIVACE] } });
    expect(t.me.states('V')).toEqual(['UnisonDress']);
    t.ride(VIVACE);
    expect(t.me.states('V')).toEqual(['UnisonDress']);
  });

  const board = { V: TRAUMEND, ...BACK, FL: GRAND_MARCH, damage: 1, energy: 2 };

  test('attacks a second time together with a rear-guard, giving up a Lianorn for a drive check', () => {
    const t = scenario({ me: { ...board, hand: [GRAND_MARCH] }, opp: { hand: 0 } });
    t.battle().attack('V', 'V').yes().yes();
    expect([t.me.energy, t.me.faceUpDamage]).toEqual([0, 0]);
    t.choose(1).pick('FL').yes().pick(GRAND_MARCH);
    expect([t.me.rested('V'), t.me.power('V'), t.me.drive()]).toEqual([false, 23_000, 1]);
    expect(t.me.power('FL')).toBe(23_000);
    expect(t.me.zone('soul')).toContain(GRAND_MARCH);
  });

  test('or stands two units up at the back, the only way against a lower grade', () => {
    const { FL: _, ...plain } = board;
    const attack = (V?: string) =>
      scenario({ me: plain, opp: { hand: 1, ...(V && { V }) } })
        .battle()
        .attack('V', 'V')
        .yes()
        .yes();
    const t = attack();
    expect(t.me.drive()).toBe(3);
    t.noGuard().choose(0).pick('BL', 'BR');
    expect(['BL', 'BC', 'BR'].map((c) => t.me.rested(c as 'BL'))).toEqual([false, true, false]);
    expect(attack(G2).noGuard().expect('cards').from).toHaveLength(3);
  });

  test('is boosted by Hopeful Rektina, and by the other Gracia with more power', () => {
    const t = scenario({ me: { V: TRAUMEND, BL: HOPEFUL, BC: BUDDING, BR: G1 }, opp: { hand: 1 } });
    t.battle().attack('V', 'V').yes();
    expect(t.attacking).toBe(13_000 + 10_000 + 13_000 + 8000);
  });

  test('is in the UnisonDress state only as long as her abilities work', () => {
    const t = scenario({
      active: 'opp',
      me: { V: TRAUMEND, BL: ELENTIS, BC: HOPEFUL, hand: 1 },
      opp: { V: BLANGDMIRE, boundFaceDown: 8, FL: G2 },
    });
    t.battle().attack('FL', 'V');
    expect(t.expect('guard').intercept).toEqual([t.me.uid('BC')]);
    // Blangdmire nullifies them at the beginning of the guard step, until the end of your next turn.
    t.noGuard().attack('V', 'V').yes();
    expect(t.expect('guard').intercept).toEqual([]);
    t.noGuard().until('main');
    expect([t.active, t.me.power('BL'), t.me.has('BC', 'boost')]).toEqual(['me', 10_000, false]);
  });

  test('treats other Lianorns as grade 1 units with Boost', () => {
    const t = scenario({ me: { ...board, FL: LUSTER, BL: GRAND_MARCH, BR: G2 } });
    expect([t.match.game.grade(t.me.uid('BL')), t.me.has('BL', 'boost')]).toEqual([1, true]);
    // Luster Impact counts it among the grade 1 or less units.
    expect(t.me.power('FL')).toBe(15_000);
  });

  test('pays only energy after riding Hopeful Tune, Rektina, while [ACT] costs stay', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: HOPEFUL, ride: [TRAUMEND], hand: 1, ...BACK, energy: 2 },
      opp: { hand: 0 },
    });
    t.ride(TRAUMEND).battle().attack('V', 'V').yes().yes();
    expect(t.me.energy).toBe(0);
    const march = scenario({ phase: 'ride', me: { V: HOPEFUL, ride: [GRAND_MARCH], hand: 1 } });
    expect(march.ride(GRAND_MARCH).canAct('V')).toBe(false);
  });

  test('brings Eumil and Croine back from drop, one of each name', () => {
    const t = scenario({
      phase: 'ride',
      me: {
        V: G2,
        ride: [TRAUMEND],
        hand: 1,
        drop: [EUMIL, EUMIL, CROINE, CROINE],
        soul: [GRAND_MARCH, GRAND_MARCH],
      },
    });
    t.ride(TRAUMEND).first(EUMIL).yes().to('BL').yes().pick(GRAND_MARCH).to('BC');
    expect([t.me.at('BL'), t.me.at('BC')]).toEqual([EUMIL, CROINE]);
    expect(t.me.zone('drop').filter((id) => id === EUMIL)).toHaveLength(1);
    expect(t.expect('main')).toBeTruthy();
  });
});

test('Lianorn Masques pays with another Lianorn and stands any two rear-guards', () => {
  const t = scenario({
    me: { V: MASQUES, soul: [GRAND_MARCH], drop: [G1], BL: G1, BC: G1, FL: G2, rested: ['FL'], damage: 1 },
    opp: { FL: G2, hand: 0 },
  });
  t.act('V').to('BR');
  expect([t.me.at('BR'), t.opp.at('FL')]).toEqual([G1, null]);
  t.battle().attack('V', 'V').pick('BL', 'BC', 'BR').yes().pick('FL', 'BL');
  expect([t.me.rested('FL'), t.me.rested('BL'), t.me.rested('BC')]).toEqual([false, false, true]);
});

describe('what counts boosts', () => {
  test('Luster Impact Dragon draws when it stands behind a vanguard of 33,000 or more', () => {
    const t = scenario({
      me: { V: TRAUMEND, BL: LUSTER, BC: G1, BR: G1, rested: ['BL'], soul: 1 },
      opp: { hand: 1 },
    });
    // 13,000 and three boosts, of which Luster Impact gives 15,000.
    t.battle().attack('V', 'V').yes().yes();
    expect(t.me.count('hand')).toBe(1);
    expect(t.me.power('BL')).toBe(20_000);

    const standsUp = (booster: string): Scenario =>
      scenario({
        me: {
          V: MASQUES,
          BL: booster,
          BC: booster,
          BR: booster,
          FL: LUSTER,
          rested: ['FL'],
          damage: 1,
          soul: 1,
        },
        opp: { hand: 1 },
      })
        .battle()
        .attack('V', 'V')
        .pick('BL', 'BC', 'BR')
        .noGuard()
        .yes()
        .pick('FL', 'BL');
    // 37,000 with grade 1 units, only 28,000 with Plant tokens.
    expect([standsUp(G1).asking.kind, standsUp(PLANT).asking.kind]).toEqual(['option', 'battle']);
  });

  test('Resonance Dragon leaves to stand another unit up after five boosts', () => {
    const t = scenario({
      me: { V: GRAND_MARCH, ...BACK, FL: G2, FR: RESONANCE, soul: 1, hand: 1, damage: 1 },
      opp: { hand: 0 },
    });
    t.battle().attack('V', 'V').yes().pick('BL', 'BR').attack('FL', 'V', true).attack('FR', 'V', true);
    t.yes().pick('FL');
    expect([t.me.at('FR'), t.me.rested('FL'), t.me.zone('soul').at(-1)]).toEqual([null, false, RESONANCE]);
  });

  test('Resonance Dragon and Elentis reward three boosts in a turn', () => {
    const t = scenario({
      me: { V: GRAND_MARCH, BL: ELENTIS, BC: G1, BR: G1, FL: RESONANCE, soul: 1, hand: 1, spent: 1 },
      opp: { hand: 0 },
    });
    expect(t.me.power('FL')).toBe(13_000);
    t.battle().attack('V', 'V').yes().pick('BC', 'BR');
    expect(t.me.power('FL')).toBe(18_000);
    t.endTurn().yes();
    expect(t.me.at('BL')).toBeNull();
    expect(t.me.faceUpDamage).toBe(1);
    // Without the boosts nobody asks: the next question is the opponent's.
    expect(scenario({ me: { V: GRAND_MARCH, BL: ELENTIS } }).endTurn().asking.side).toBe(1);
  });
});

test('Drum-drum Wombat leaves its circle to guard the vanguard', () => {
  const t = scenario({
    active: 'opp',
    me: { V: GRAND_MARCH, BL: WOMBAT, BC: G1, BR: G1, soul: 1, hand: 0 },
    opp: { FL: G3 },
  });
  t.battle().attack('FL', 'V').yes();
  expect(t.me.at('BL')).toBeNull();
  // 13,000 against 13,000 and a 10,000 shield.
  expect(t.me.count('damage')).toBe(0);
  expect(t.me.zone('drop')).toContain(WOMBAT);
});

test('Drum-drum Wombat counts three units with Boost, those already on guard among them', () => {
  const attack = (me: SideSetup): Scenario =>
    scenario({
      active: 'opp',
      me: { V: GRAND_MARCH, BL: WOMBAT, soul: 2, hand: 1, ...me },
      opp: { FL: G3, BL: G1 },
    })
      .battle()
      .attack('FL', 'V', true);
  expect(attack({ BC: G1 }).asking.kind).toBe('guard');
  const both = attack({ BC: WOMBAT, BR: G1 }).yes().pick(G1).yes();
  // 21,000 against 13,000 and two shields of 10,000.
  expect(both.defending).toBe(33_000);
});

test('Rosarium Fairy trades a rear-guard for Plant tokens', () => {
  const t = scenario({ me: { V: GRAND_MARCH, hand: [ROSARIUM], FL: G2 } });
  t.call(ROSARIUM, 'FR').yes().choose(0).to('BL').to('BR');
  expect([t.me.at('FL'), t.me.at('BL'), t.me.at('BR')]).toEqual([null, PLANT, PLANT]);
});

test('Rosarium Fairy borrows the power of a unit at the back, against grade 3', () => {
  const attack = (V: string): number => {
    const t = scenario({ me: { V: GRAND_MARCH, FL: ROSARIUM, BR: G1 }, opp: { V, hand: 1 } });
    return t.battle().attack('FL', 'V').attacking;
  };
  expect([attack(G3), attack(G2)]).toEqual([16_000, 8000]);
});

test('Merctica guards better once a Lianorn is revealed from the ride deck', () => {
  const t = scenario({
    active: 'opp',
    me: { V: G2, ride: [GRAND_MARCH], hand: [MERCTICA] },
    opp: { FL: G3 },
  });
  t.battle().attack('FL', 'V').guard(MERCTICA).yes();
  // 10,000 and a shield of 5,000 raised to 10,000 hold off 13,000.
  expect(t.me.count('damage')).toBe(0);
});

test('Merctica leaves the drop for a Lianorn, or for an order at the price of a damage', () => {
  const me = { drop: [MERCTICA, GRAND_MARCH, FESTA, G1] };
  const called = scenario({ me: { V: TRAUMEND, ...me } })
    .act(MERCTICA)
    .choose(0)
    .to('BL');
  expect([called.me.at('BL'), called.me.zone('bind')]).toEqual([GRAND_MARCH, [MERCTICA]]);
  const taken = scenario({ me: { V: TRAUMEND, ...me, damage: 1 } })
    .act(MERCTICA)
    .choose(1)
    .yes();
  expect([taken.me.zone('hand'), taken.me.faceUpDamage]).toEqual([[FESTA], 0]);
  expect(scenario({ me: { V: GRAND_MARCH, ...me } }).expect('main').act).toHaveLength(0);
});

test('Blossoming Bonds is stronger on (RC) while it is boosted', () => {
  const attack = (boost: boolean): number =>
    scenario({ me: { V: GRAND_MARCH, FL: BONDS, BL: G1 }, opp: { hand: 1 } })
      .battle()
      .attack('FL', 'V', boost).attacking;
  expect([attack(true), attack(false)]).toEqual([26_000, 13_000]);
});

describe('the ride line', () => {
  test('Gracia stays behind Lianorn, and Rektina brings a small unit back', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: GRACIA, ride: [REKTINA, BONDS], hand: [G1, G1], soul: 1, drop: [ELENTIS, G2] },
      opp: { hand: 1 },
    });
    t.ride(REKTINA).yes().to('BC').endTurn().until('ride');
    t.ride(BONDS).yes().pick(G1).pick(ELENTIS).to('BL');
    expect([t.me.at('BC'), t.me.at('BL')]).toEqual([GRACIA, ELENTIS]);
    // An ordinary boost, without paying for the others.
    t.battle().attack('V', 'V', true).no();
    // 13,000, and 8,000 with 5,000 more for boosting a vanguard.
    expect(t.attacking).toBe(26_000);
  });

  test('the other Gracia shows Traumend for a Plant token', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: RACING_WIND, ride: [BUDDING, HOPEFUL, TRAUMEND], hand: 1 },
    });
    t.ride(BUDDING).first(BUDDING).yes().to('BC');
    // Racing Wind draws a card for going second.
    expect([t.me.at('BC'), t.me.count('hand')]).toEqual([PLANT, 1]);
    const other = scenario({
      phase: 'ride',
      me: { V: RACING_WIND, ride: [BUDDING, REKTINA, BONDS], hand: 1 },
    });
    expect(other.ride(BUDDING).asking.kind).toBe('main');
  });
});

describe('who can boost', () => {
  const canBoost = (t: Scenario, circle: 'FL' | 'BL' | 'BC' | 'BR'): boolean => t.me.has(circle, 'boost');

  test('Rektina behind a full back row, Lagrace with two small units, Agogik’s column', () => {
    const rektina = (BR?: string) =>
      canBoost(scenario({ me: { V: GRAND_MARCH, BL: REKTINA, BC: G2, ...(BR && { BR }) } }), 'BL');
    expect([rektina(G2), rektina()]).toEqual([true, false]);
    const lagrace = scenario({ me: { V: GRAND_MARCH, BL: LAGRACE, BC: G1, BR: G1 } });
    expect([canBoost(lagrace, 'BL'), lagrace.me.power('BL')]).toEqual([true, 15_000]);
    const agogik = scenario({ me: { V: GRAND_MARCH, FL: AGOGIK, BL: G2, BR: G2 } });
    expect([canBoost(agogik, 'BL'), canBoost(agogik, 'BR'), canBoost(agogik, 'FL')]).toEqual([
      true,
      false,
      false,
    ]);
  });

  test('a unit chosen by Clashing Rabbit, or called by Festoso Dragon', () => {
    const rabbit = scenario({ me: { V: GRAND_MARCH, BL: RABBIT, BC: G2 } })
      .battle()
      .pick('BC');
    expect(canBoost(rabbit, 'BC')).toBe(true);
    const festoso = scenario({
      me: { V: GRAND_MARCH, hand: [FESTOSO], damage: 1, deck: [G2, G1, G3] },
    });
    festoso.call(FESTOSO, 'FL').yes().pick(G2).to('BL');
    expect(canBoost(festoso, 'BL')).toBe(true);
    expect(festoso.me.zone('drop')).toEqual([G1, G3]);
  });
});

test('Happy Dreaming Festa! fills the back row, and Prosper profits from being called', () => {
  const t = scenario({
    me: { V: GRAND_MARCH, hand: [FESTA], damage: 1, FL: G2, deck: [G1, G2, ELENTIS, PROSPER] },
    opp: { hand: 1 },
  });
  t.play(FESTA).pick(ELENTIS, PROSPER).to('BC').to('BL').yes();
  expect([t.me.at('BC'), t.me.at('BL'), t.me.count('soul')]).toEqual([ELENTIS, PROSPER, 1]);
  t.battle().attack('FL', 'V', true);
  expect(t.expect('cards').from.toSorted()).toEqual([t.me.uid('FL'), t.me.uid('BL')].toSorted());
  t.pick('FL');
  expect(t.attacking).toBe(23_000);
  // From hand it is not a card's ability.
  const called = scenario({ me: { V: GRAND_MARCH, hand: [PROSPER] } }).call(PROSPER, 'BL');
  expect(called.asking.kind).toBe('main');
});

test('Recorder Racoon keeps the opponent from intercepting', () => {
  const t = scenario({ me: { V: GRAND_MARCH, BC: RACOON }, opp: { FL: G2, hand: 1 } });
  expect(t.battle().attack('V', 'V', true).expect('guard').intercept).toEqual([]);
});

test('Lagrace looks for a Lianorn, and draws a card if there is none', () => {
  const call = (deck: string[]) =>
    scenario({ me: { V: G2, ride: [GRAND_MARCH], hand: [LAGRACE], damage: 1, deck } })
      .call(LAGRACE, 'FL')
      .yes();
  expect(call([G1, VIVACE]).pick(VIVACE).me.zone('hand')).toEqual([VIVACE]);
  const drawn = call([G1, G2]).pick();
  expect([drawn.me.count('hand'), drawn.me.faceUpDamage]).toEqual([1, 0]);
});

test('Lalie guards better the more small units are out', () => {
  const guard = (me: SideSetup): number => {
    const t = scenario({
      active: 'opp',
      me: { V: GRAND_MARCH, hand: [LALIE, G1], ...me },
      opp: { FL: G3 },
    });
    return t.battle().attack('FL', 'V').guard(LALIE).defending;
  };
  expect([guard({}), guard({ BL: G1, BC: G2 }), guard(BACK)]).toEqual([18_000, 23_000, 28_000]);
});

test('Amlia gives itself up for a face-up damage after Lianorn Masques attacks', () => {
  const t = scenario({ me: { V: MASQUES, BL: AMLIA, soul: 1, spent: 1 }, opp: { hand: 0 } });
  expect(t.me.power('BL')).toBe(13_000);
  t.battle().attack('V', 'V').pick().yes();
  expect([t.me.at('BL'), t.me.faceUpDamage, t.me.count('soul')]).toEqual([null, 1, 0]);
});
