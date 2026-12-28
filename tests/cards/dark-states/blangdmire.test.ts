import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const FATED_ONE = 'DZ-BT02/004'; // Fated One of Zero, Blangdmire
const NEXUS = 'DZ-BT08/004'; // One Who Walks From Zero, Blangdmire Nexus
const SENTINEL = 'D-BT01/036';
const GRIVARDHY = 'DZ-BT14/007';

describe('Fated One of Zero, Blangdmire', () => {
  const setup = (soul: number, boundFaceDown: number, extra: SideSetup = {}) =>
    scenario({
      me: { V: FATED_ONE, soul, boundFaceDown, ...extra },
      opp: { V: NEXUS, FL: G2, FR: G3, BC: G1, hand: [SENTINEL, G1] },
    }).battle();

  test('binds up to four cards, and with four the opponent gives up two rear-guards', () => {
    const t = setup(5, 1).attack('V', 'V').yes().pick(G1, G1, G1, G1).yes();
    expect(t.expect('cards', 'opp').from).toHaveLength(3);
    t.pick('FL', 'BC');
    expect(t.opp.at('FR')).toBe(G3);
    expect(t.opp.zone('bind')).toEqual([G2, G1]);
    expect(t.opp.count('soul')).toBe(0);
    expect(t.me.boundFaceDown).toBe(5);
    // Two pairs among five cards.
    expect(t.me.power('V')).toBe(23_000);
    expect(t.me.count('hand')).toBe(1);
  });
  test('may bind fewer cards just to draw', () => {
    const t = setup(5, 1).attack('V', 'V').yes().pick(G1, G1).yes().expect('guard');
    expect(t.targets).toHaveLength(1);
  });

  const four = [G1, G1, G1, G1];
  const divine = () =>
    setup(4, 4)
      .attack('V', 'V')
      .yes()
      .pick(...four)
      .yes()
      .pick('FL', 'BC')
      .yes();
  test('uses the Divine Skill at the guard step, counting the cards it has just bound', () => {
    const t = divine();
    expect(t.me.critical('V')).toBe(2);
    // No sentinels, but other cards may still guard.
    expect(t.expect('guard').hand).toHaveLength(1);
  });
  test('silences the opposing vanguard until the end of its next turn, Twin Drive included', () => {
    const t = divine().noGuard().until('main');
    expect(t.active).toBe('opp');
    expect(t.opp.drive()).toBe(1);
    // Nexus could otherwise bind cards from its soul, and would also be called Fated One.
    expect(t.match.game.names(t.opp.uid('V'))).toHaveLength(1);
    t.endTurn().until('main');
    t.endTurn().until('main');
    expect(t.active).toBe('opp');
    expect(t.opp.drive()).toBe(2);
  });
  test('the silenced vanguard does not even answer to being ridden over (11.9.6.1.2)', () => {
    const [SPARTAN, BAROMAGNES] = ['D-BT01/033', 'D-BT01/003'] as const;
    const t = scenario({
      me: { V: FATED_ONE, soul: 4, boundFaceDown: 8 },
      opp: { V: SPARTAN, hand: [G1, G2, G1], ride: [BAROMAGNES] },
    });
    t.battle().attack('V', 'V').no().yes().noGuard().until('ride');
    t.ride(BAROMAGNES);
    // Spartan would offer to put a card into the soul.
    expect(t.asking.kind).toBe('main');
  });
  test('can only do so once per fight', () => {
    const t = setup(4, 8, { FL: G2 }).attack('V', 'V').no().yes().noGuard().until('battle');
    expect(t.match.game.s.players[0].fight.divine).toBe(1);
  });
  test('is not offered with fewer than eight cards', () => {
    const t = setup(4, 3).attack('V', 'V').yes();
    t.pick(...four)
      .yes()
      .pick('FL', 'BC')
      .expect('guard');
  });
});

describe('Blangdmire Nexus', () => {
  test('takes over the Divine Skill from a Fated One in soul', () => {
    const t = scenario({
      me: { V: NEXUS, FL: G2, BL: G1, soul: [FATED_ONE], boundFaceDown: 8 },
      opp: { hand: [SENTINEL] },
    });
    expect(t.me.power('FL')).toBe(15_000);
    expect(t.me.power('BL')).toBe(8000);
    t.battle().attack('V', 'V').yes();
    expect(t.me.critical('V')).toBe(2);
    const alone = scenario({ me: { V: NEXUS, FL: G2, boundFaceDown: 8 }, opp: { hand: 1 } });
    expect(alone.me.power('FL')).toBe(10_000);
    alone.battle().attack('V', 'V').expect('guard');
  });
  test('binds a single Blangdmire instead of four cards, and calls a face down card', () => {
    const t = scenario({
      me: { V: NEXUS, soul: [FATED_ONE], boundFaceDown: [G3, G0, G1] },
      opp: { FL: G2, FR: G2 },
    });
    t.act('V').pick(G3).to('FL');
    expect(t.me.at('FL')).toBe(G3);
    expect([t.opp.at('FL'), t.opp.at('FR')]).toEqual([null, null]);
    // Four cards were bound face down when the power was worked out.
    expect(t.me.power('V')).toBe(23_000);
    expect(t.canAct('V')).toBe(false);
  });
  test('draws instead when no card is revealed', () => {
    const t = scenario({ me: { V: NEXUS, soul: 4 } });
    t.act('V').pick().yes();
    expect(t.me.count('hand')).toBe(1);
    expect(t.me.boundFaceDown).toBe(4);
  });
});

test('Urnanshe is bound face down when it would leave the guardian circle', () => {
  const t = scenario({
    active: 'opp',
    phase: 'battle',
    me: { V: FATED_ONE, hand: ['DZ-BT04/048', G2], soul: 1 },
    opp: { V: G3 },
  });
  t.attack('V', 'V').guard('DZ-BT04/048').yes();
  expect(t.defending).toBe(28_000);
  t.noGuard().until('battle', 'main', 'ride');
  expect(t.me.zone('bind')).toEqual(['DZ-BT04/048']);
  expect(t.me.boundFaceDown).toBe(1);
  expect(t.me.zone('drop')).toEqual([G1]);
});

test('Bombing Juggler works for free once four cards are bound, and may leave for the soul', () => {
  const paid = scenario({
    me: { V: FATED_ONE, FL: 'DZ-BT10/023', energy: 2 },
    opp: { hand: 1 },
  });
  paid.battle().attack('FL', 'V').yes();
  expect(paid.me.energy).toBe(0);
  const t = scenario({ me: { V: FATED_ONE, FL: 'DZ-BT10/023', FR: G2, boundFaceDown: 7 }, opp: { hand: 1 } });
  t.battle().attack('FL', 'V').yes();
  expect(t.me.power('FL')).toBe(23_000);
  // Into the soul, and from there face down into the bind zone as the eighth card.
  t.noGuard().until('option').yes().yes();
  expect(t.me.boundFaceDown).toBe(8);
  expect(t.me.power('FR')).toBe(20_000);
});

test('Noxious Hurler jumps out when it falls into the soul from the deck', () => {
  const t = scenario({
    me: { V: FATED_ONE, hand: ['DZ-BT04/005'], deck: ['DZ-BT10/050', G2], energy: 3 },
  });
  t.call('DZ-BT04/005', 'FL').yes().to('BL');
  expect(t.me.at('BL')).toBe('DZ-BT10/050');
  expect(t.me.zone('soul')).toEqual([G2]);
  // With a full back row it stays where it is, and its energy still buys the soul charge.
  const full = scenario({
    me: {
      V: FATED_ONE,
      BL: G1,
      BC: G1,
      BR: G1,
      hand: ['DZ-BT04/005'],
      deck: ['DZ-BT10/050', G2],
      energy: 3,
    },
  });
  full.call('DZ-BT04/005', 'FL').yes();
  expect([full.me.zone('soul'), full.me.energy]).toEqual([['DZ-BT10/050', G2], 0]);
});

describe('Veidrock Dragon', () => {
  test('calls a smaller unit from the soul and grows with every four bound cards', () => {
    const t = scenario({
      me: { V: FATED_ONE, hand: ['DZ-BT04/005'], deck: [G3], soul: [G2], boundFaceDown: 9, damage: 1 },
    });
    t.call('DZ-BT04/005', 'FL').yes().to('FR');
    expect(t.me.at('FR')).toBe(G2);
    expect(t.me.power('FL')).toBe(30_000);
    t.endTurn().until('main');
    expect(t.me.at('FR')).toBe(G2);
  });
  test('gives the unit back at the end of the turn under any other vanguard', () => {
    const t = scenario({ me: { V: G3, hand: ['DZ-BT04/005'], deck: [G3], soul: [G2], damage: 1 } });
    t.call('DZ-BT04/005', 'FL').yes().to('FR').endTurn();
    expect(t.me.at('FR')).toBeNull();
  });
});

test('Crying Crows, Vartak cannot be chosen by the opponent once four cards are bound', () => {
  const t = scenario({
    active: 'opp',
    phase: 'main',
    me: { V: FATED_ONE, FL: 'DZ-BT08/023', FR: G2, boundFaceDown: 4 },
    opp: { V: 'D-BT02/001', hand: ['D-BT02/028'], FL: 'D-BT02/028', damage: 1 },
  });
  expect(t.me.power('FL')).toBe(15_000);
  // Berserk Dragon retires a unit when it attacks; only the other one is left to choose.
  t.battle().attack('FL', 'V').yes();
  expect([t.me.at('FL'), t.me.at('FR')]).toEqual(['DZ-BT08/023', null]);
});

describe('Mythisch of Zero, Grivardhy', () => {
  test('comes from soul or drop for a turn and then sinks into the deck', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: FATED_ONE, soul: [GRIVARDHY], drop: [GRIVARDHY] },
      opp: { hand: 0 },
    });
    // Both copies wake up, but only one of them may be on the field.
    t.until('option').yes().to('BC').expect('main');
    expect(t.me.at('BC')).toBe(GRIVARDHY);
    t.endTurn().until('main');
    expect(t.me.at('BC')).toBeNull();
    expect(t.me.zone('deck').at(-1)).toBe(GRIVARDHY);
  });
  test('comes from the drop zone too, but stays away without Blangdmire', () => {
    const wake = (V: string) =>
      scenario({ fresh: true, me: { V, drop: [GRIVARDHY] } }).until('option', 'main');
    expect(wake(FATED_ONE).yes().to('FL').me.at('FL')).toBe(GRIVARDHY);
    wake(G3).expect('main');
  });
  test('may spend energy on a standing column as well, for Forcalor to draw a card', () => {
    const t = scenario({
      me: { V: FATED_ONE, BL: GRIVARDHY, FR: G2, BR: 'DZ-BT03/008', boundFaceDown: 8, energy: 3 },
      opp: { hand: 0 },
    });
    t.battle().pick('BL').attack('V', 'V').yes().until('option').yes().until('battle');
    const before = t.me.count('hand');
    t.attack('FR', 'V', true).until('option').yes();
    expect([t.me.energy, t.me.count('hand')]).toEqual([0, before + 1]);
  });
  test('stands its column up after the vanguard used the Divine Skill', () => {
    const t = scenario({
      me: { V: FATED_ONE, FL: G2, BL: GRIVARDHY, boundFaceDown: 8, energy: 3 },
      opp: { hand: 0 },
    });
    t.battle().pick('BL');
    t.attack('FL', 'V', true).until('battle');
    expect([t.me.rested('FL'), t.me.rested('BL')]).toEqual([true, true]);
    t.attack('V', 'V').yes().until('option').yes();
    expect([t.me.rested('FL'), t.me.rested('BL')]).toEqual([false, false]);
  });
});

test('the ride line digs for the soul', () => {
  const t = scenario({
    phase: 'ride',
    turn: 4,
    me: {
      V: 'DZ-BT02/083',
      hand: 1,
      ride: ['DZ-BT02/079', FATED_ONE],
      deck: [G2, 'D-BT01/077', G1],
    },
  });
  t.ride('DZ-BT02/079');
  expect(t.me.zone('soul')).toEqual(['DZ-BT02/083', G2, G1]);
  expect(t.me.zone('deck').at(-1)).toBe('D-BT01/077');
  expect(t.me.count('hand')).toBe(1);
});

test('Daduusha sends the unit it boosted into the soul to draw', () => {
  const t = scenario({ me: { V: FATED_ONE, FL: G2, BL: 'DZ-BT14/054' }, opp: { hand: 0 } });
  t.battle().attack('FL', 'V', true).until('option').yes();
  expect([t.me.at('FL'), t.me.at('BL')]).toEqual([null, null]);
  expect(t.me.zone('soul')).toEqual([G2]);
  expect(t.me.count('hand')).toBe(1);
});

describe('the supporting cast', () => {
  const call = (id: string, me: SideSetup = {}) =>
    scenario({ me: { V: FATED_ONE, hand: [id], damage: 2, energy: 3, ...me } }).call(id, 'FL');

  test('units that dig for the soul when called', () => {
    const zamuug = call('DZ-BT02/005', { deck: [G0, G2, G3, G1] })
      .yes()
      .pick(G2, G3)
      .yes();
    expect(zamuug.me.zone('soul')).toEqual([G2, G3]);
    expect(zamuug.me.count('hand')).toBe(1);
    const wizard = call('DZ-BT08/006', { deck: [G2, G3] }).pick(G3);
    expect([wizard.me.zone('soul'), wizard.me.zone('deck').at(-1)]).toEqual([[G3], G2]);
    const kept = call('DZ-BT08/075', { deck: [G2], boundFaceDown: 4 }).pick(G2);
    expect(kept.me.power('FL')).toBe(23_000);
    const left = call('DZ-BT08/075', { deck: [G2] }).pick();
    expect([left.me.power('FL'), left.me.zone('deck')[0]]).toEqual([13_000, G2]);
  });
  test('Zamuug buys a critical with energy, but only one', () => {
    const t = scenario({ me: { V: FATED_ONE, FL: 'DZ-BT02/005', energy: 6 }, opp: { hand: 1 } });
    t.battle().attack('FL', 'V').yes();
    expect([t.me.power('FL'), t.me.critical('FL'), t.me.energy]).toEqual([15_000, 2, 3]);
  });
  test('Evoke Alchemist stands a unit up as the void grows', () => {
    const boost = (boundFaceDown: number) => {
      const t = scenario({
        me: { V: FATED_ONE, BC: 'DZ-BT02/026', FL: G2, rested: ['FL'], boundFaceDown, damage: 1 },
        opp: { hand: 1 },
      });
      t.battle().attack('V', 'V', true);
      if (t.asking.kind === 'option') t.yes();
      return [t.me.power('BC'), t.me.rested('FL'), t.me.power('FL')];
    };
    expect(boost(3)).toEqual([15_000, true, 10_000]);
    expect(boost(4)).toEqual([15_000, false, 10_000]);
    expect(boost(8)).toEqual([15_000, false, 25_000]);
  });
  test('Shatter Colossus goes all the way into the void for a card', () => {
    const t = scenario({ me: { V: FATED_ONE, FL: 'DZ-BT02/047', boundFaceDown: 4 }, opp: { hand: 1 } });
    t.battle().attack('FL', 'V').yes();
    expect(t.me.power('FL')).toBe(23_000);
    t.noGuard().until('option').yes();
    expect([t.me.at('FL'), t.me.boundFaceDown, t.me.count('hand')]).toEqual([null, 5, 1]);
  });
  test('Elaborate Wizard swaps itself for a unit in the soul', () => {
    const t = scenario({
      me: { V: FATED_ONE, FL: G2, BL: 'DZ-BT08/006', soul: [G3], damage: 1 },
      opp: { hand: 0 },
    });
    t.battle().attack('FL', 'V', true).until('option').yes();
    expect([t.me.zone('hand'), t.me.at('BL'), t.me.boundFaceDown]).toEqual([[G3], null, 1]);
  });
  test('guardians that count the void', () => {
    const guard = (id: string, boundFaceDown: number) => {
      const t = scenario({
        active: 'opp',
        phase: 'battle',
        me: { V: FATED_ONE, hand: [id, G1], boundFaceDown },
        opp: { V: G3 },
      });
      t.attack('V', 'V').guard(id);
      return t.defending - 13_000;
    };
    expect([0, 4, 8].map((n) => guard('DZ-BT08/082', n))).toEqual([5000, 10_000, 15_000]);
    expect([0, 4].map((n) => guard('DZ-BT08/023', n))).toEqual([5000, 10_000]);
    expect(guard('DZ-BT02/084', 0)).toBe(10_000);
  });
  test('Netherworld Butcher rules out intercepts for the turn', () => {
    const t = scenario({
      me: { V: FATED_ONE, FL: G2, hand: ['DZ-SS08/Re10'], drop: [G3] },
      opp: { FL: G2, FR: G2, hand: 1 },
    });
    t.call('DZ-SS08/Re10', 'BL').battle().attack('FL', 'V', true).pick(G3);
    expect(t.expect('guard').intercept).toHaveLength(0);
    expect(t.me.zone('soul')).toEqual([G3]);
  });
  test('Vacant Fang fills the soul for Blangdmire', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: 'DZ-BT02/079', hand: 1, ride: [FATED_ONE], deck: [G0, G2, G3] },
    });
    t.ride(FATED_ONE);
    expect(t.me.zone('soul')).toEqual(['DZ-BT02/079', G2, G3]);
    expect(t.me.count('hand')).toBe(1);
  });
});

describe('Steam Artist, Arwyum', () => {
  const ARWYUM = 'DZ-BT02/050';
  const attack = (boundFaceDown: number) =>
    scenario({
      me: { V: FATED_ONE, BL: ARWYUM, soul: 4, boundFaceDown },
      opp: { V: G2, FL: G2, FR: G3, hand: [G1, G1], ride: [G3] },
    })
      .battle()
      .attack('V', 'V')
      .yes()
      .pick(G1, G1, G1, G1)
      .yes();
  test('is retired for a card at the end of a turn in which the Divine Skill was used', () => {
    const t = attack(4).yes().noGuard().until('option');
    const before = t.me.count('hand');
    t.yes();
    expect([t.me.at('BL'), t.me.count('hand')]).toEqual([null, before + 1]);
    const unused = attack(0).noGuard().until('ride');
    expect([unused.active, unused.me.at('BL')]).toEqual(['opp', ARWYUM]);
  });
  test('takes a card from the opponent for riding, even with their abilities nullified', () => {
    const next = () => {
      const t = attack(4).yes().noGuard().until('option').yes().until('cards');
      t.expect('cards', 'opp');
      return t;
    };
    expect(next().pick(G1).until('ride', 'main').asking.kind).toBe('ride');
    expect(next().pick().until('ride', 'main').asking.kind).toBe('main');
  });
});
