import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, scenario } from '../../support/scenario.ts';

const FATED_ONE = 'DZ-BT01/010';
const VITA = 'DZ-BT05/010';
const VERITAS = 'DZ-BT17/010';
const RIFISTOR = 'DZ-BT08/012';
const HRAESVELZ = 'DZ-BT17/011';
const SLEDDA = 'DZ-BT17/061';
const SOEL = 'DZ-BT11/012';
const TOKEN = 'TOKEN/moon-gate';
const SENTINEL = 'D-BT01/049';
const CRITICAL = 'D-BT01/102';
const HEAL = 'D-BT01/105';

describe('Fated One of Miracles, Rezael', () => {
  test('calls two units of different grades, adding up to at most the damage', () => {
    const t = scenario({ me: { V: FATED_ONE, drop: [G0, G1, G2, G3, G1], damage: 3 }, opp: { hand: 1 } });
    t.battle().attack('V', 'V').yes();
    const { from } = t.expect('cards');
    const refusal = (...picks: number[]) =>
      t.match.whyIllegal(0, { kind: 'cards', cards: picks.map((i) => from[i]!) });
    expect(refusal(1, 4)).not.toBeNull(); // the same grade twice
    expect(refusal(2, 3)).not.toBeNull(); // grades 2 and 3 are more than 3 damage
    t.pick(G1, G2).to('FL').to('FR');
    expect([t.me.at('FL'), t.me.at('FR')]).toEqual([G1, G2]);
  });

  test('its Divine Skill returns criticals, adds a drive, and only Rezaels can be ridden from then on', () => {
    const t = scenario({
      me: { V: FATED_ONE, soul: 1, drop: [CRITICAL, CRITICAL, HEAL], hand: [G3, VITA] },
    });
    t.act('V');
    expect(t.me.drive()).toBe(3);
    expect(t.me.zone('drop')).toEqual([HEAL, G1]);
    expect(t.canAct('V')).toBe(false);
    const { hand } = t.endTurn().until('ride').expect('ride', 'me');
    expect(t.ids(hand)).toEqual([VITA]);
  });

  test('its Divine Skill saves you once from a sixth damage that is a trigger other than a heal', () => {
    const t = scenario({
      me: { V: FATED_ONE, BL: G1, soul: 1, damage: 5, deck: [G1, CRITICAL, CRITICAL] },
      opp: { V: G3, FL: G3 },
    });
    t.act('V').endTurn().until('battle').expect('battle', 'opp');
    t.match.game.stackDeck(0, [CRITICAL, CRITICAL]);
    // The triggers strengthen a rear-guard, so that the next attack still hits.
    t.attack('FL', 'V').until('trigger').trigger('BL').until('battle');
    expect(t.match.winner).toBeNull();
    expect(t.me.count('damage')).toBe(5);
    t.attack('V', 'V').until('trigger').trigger('BL').until('battle');
    expect(t.match.winner).toBe(1);
  });
});

test("the saving ability is the player's, so it outlasts the Rezael that gave it", () => {
  const t = scenario({
    me: { V: FATED_ONE, soul: 1, damage: 5, hand: [VITA], deck: [CRITICAL, CRITICAL, CRITICAL] },
    opp: { V: G3, FL: G3 },
  });
  t.act('V').endTurn().until('ride').ride(VITA);
  t.endTurn().until('battle').expect('battle', 'opp');
  t.match.game.stackDeck(0, [CRITICAL]);
  expect(t.me.at('V')).toBe(VITA);
  t.attack('FL', 'V').until('battle');
  expect(t.match.winner).toBeNull();
  expect(t.me.count('damage')).toBe(5);
});

test('Rezael Vita grows with every Fated One in the soul and takes over its Divine Skill', () => {
  const t = scenario({
    me: {
      V: VITA,
      soul: [FATED_ONE, FATED_ONE, G1],
      hand: [FATED_ONE],
      damage: 1,
      drop: [G1, G2],
    },
    opp: { hand: 1 },
  });
  expect(t.me.power('V')).toBe(23_000);
  t.act('V').pick(G1);
  expect(t.me.drive()).toBe(3);
  // One damage allows a single grade 1; the second cost brings any unit up to grade 3 along.
  t.battle().attack('V', 'V').yes().pick(G1).to('FL');
  t.yes().pick(G2).to('FR');
  expect([t.me.power('FL'), t.me.power('FR')]).toEqual([13_000, 15_000]);
  expect(t.me.power('V')).toBe(28_000);
  expect(scenario({ me: { V: VITA, soul: 3 } }).canAct('V')).toBe(false);
});

describe('the Moon Gate token', () => {
  test('comes with the Fated One itself, not with a vanguard that is only regarded as it', () => {
    const ride = (card: string) =>
      scenario({ phase: 'ride', me: { V: 'DZ-BT17/102', ride: [card], hand: 1 } })
        .ride(card)
        .until('main');
    expect(ride(FATED_ONE).me.zone('order')).toEqual([TOKEN]);
    expect(ride(VITA).me.zone('order')).toEqual([]);
  });

  test('lets you ride only Rezael Veritas', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: FATED_ONE, order: [TOKEN], hand: [VITA, FATED_ONE, VERITAS] },
    });
    expect(t.ids(t.expect('ride').hand)).toEqual([VERITAS]);
    t.ride(VERITAS);
    expect([t.me.at('V'), t.me.drive()]).toEqual([VERITAS, 3]);
  });

  test('calls a stronger Mythisch once per turn, and Sledda pays its Soul-Blast alone', () => {
    const t = scenario({
      me: { V: FATED_ONE, order: [TOKEN], soul: [SLEDDA], deck: [RIFISTOR], FL: RIFISTOR },
    });
    t.act(TOKEN);
    expect(t.me.zone('drop')).toEqual([SLEDDA]);
    t.pick(RIFISTOR).to('FR').expect('main');
    // Only the unit that a card's ability called this turn is strengthened.
    expect([t.me.power('FR'), t.me.power('FL')]).toEqual([15_000, 10_000]);
    expect(t.canAct(TOKEN)).toBe(false);
  });
});

describe('Miracles of the Moon, Rezael Veritas', () => {
  test('calls two units, and a third with a bonus for all if a Mythisch is discarded', () => {
    const t = scenario({
      me: { V: VERITAS, drop: [G2, G2, G3, G0], hand: [HRAESVELZ], damage: 1 },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').yes().pick(G2, G3).to('FL').to('FR');
    t.yes().pick(G0).to('BC');
    // Printed power, +5,000 for all your units, +5,000 for the units this called.
    expect([t.me.power('FL'), t.me.power('FR'), t.me.power('BC')]).toEqual([20_000, 23_000, 16_000]);
    expect(t.me.zone('drop')).toEqual([G2, HRAESVELZ]);
  });

  test('is stood by Hraesvelz for one more attack, stronger but without drive checks', () => {
    const t = scenario({
      me: { V: VERITAS, order: [TOKEN], drop: [HRAESVELZ, RIFISTOR, RIFISTOR], damage: 1 },
      opp: { hand: 2 },
    });
    t.battle().attack('V', 'V').yes().pick(HRAESVELZ).to('FL').noGuard();
    const strength = t.me.power('FL');
    expect(strength).toBe(23_000);
    t.yes().expect('battle');
    expect([t.me.rested('V'), t.me.rested('FL')]).toEqual([false, true]);
    expect([t.me.power('V'), t.me.drive()]).toEqual([18_000 + strength, 0]);
    expect(t.me.zone('deck').slice(-2)).toEqual([RIFISTOR, RIFISTOR]);
    const hand = t.me.count('hand');
    t.attack('V', 'V').noGuard();
    expect(t.me.count('hand')).toBe(hand);
    expect(t.me.rested('V')).toBe(true);
  });
});

test('Knight of Returning Spear, Ainos passes 10000 power to the unit called over it', () => {
  const t = scenario({
    me: { V: FATED_ONE, FL: 'DZ-BT05/096', drop: [G2], damage: 2 },
    opp: { hand: 1 },
  });
  t.battle().attack('V', 'V').yes().pick(G2).to('FL');
  expect(t.me.at('FL')).toBe(G2);
  expect(t.me.power('FL')).toBe(20_000);
});

test('Reflective Dragon stands when Rezael calls a unit in front of it', () => {
  const t = scenario({
    me: { V: FATED_ONE, FL: G2, BL: 'DZ-BT05/059', drop: [G2], damage: 2, soul: 1 },
    opp: { hand: 1 },
  });
  t.battle().attack('FL', 'V', true).noGuard();
  expect(t.me.rested('BL')).toBe(true);
  t.attack('V', 'V').yes().pick(G2).to('FL').yes();
  expect(t.me.rested('BL')).toBe(false);
});

describe('Mythisch of Miracles, Rifistor', () => {
  const board = {
    me: { V: FATED_ONE, drop: [RIFISTOR], damage: 4 },
    opp: { FL: G1, hand: [SENTINEL, G1] },
  };

  test('hits harder when Rezael revived it at four damage', () => {
    const t = scenario(board);
    t.battle().attack('V', 'V').yes().pick(RIFISTOR).to('FL').no().noGuard().until('battle');
    t.attack('FL', 'V').expect('guard');
    expect(t.me.power('FL')).toBe(20_000);
  });

  test('stops sentinels only in the fifth battle of the turn', () => {
    const t = scenario(board);
    t.battle().attack('V', 'V').yes().pick(RIFISTOR).to('FL').no().noGuard().until('battle');
    const { hand } = t.afterAttacks(3).attack('FL', 'V').expect('guard');
    expect(t.ids(hand)).toEqual([G1]);
  });
});

test('Knight of Premise, Sledda goes to the soul instead of the drop zone after guarding', () => {
  const t = scenario({
    active: 'opp',
    me: { V: FATED_ONE, hand: [SLEDDA, G1] },
    opp: { V: G3 },
  });
  t.battle().attack('V', 'V').guard(SLEDDA).expect('guard');
  expect(t.me.shield).toBe(10_000);
  t.noGuard().until('ride', 'main');
  expect(t.me.zone('soul')).toEqual([SLEDDA]);
});

test('Wings of Lifebrook, Soel protects from the soul, better once three have been used', () => {
  const t = scenario({
    active: 'opp',
    me: { V: FATED_ONE, soul: [SOEL], bind: [SOEL, SOEL], hand: 1 },
    opp: { V: G3 },
  });
  t.battle().attack('V', 'V').yes().expect('guard');
  expect(t.me.power('V')).toBe(23_000);
  expect(t.me.count('bind')).toBe(3);
});

test('Knight of Great Favor, Orcades fills the drop zone, attacks, then leaves for the soul and draws', () => {
  const t = scenario({
    me: { V: FATED_ONE, hand: ['DZ-BT14/014'], deck: [SENTINEL, RIFISTOR] },
    opp: { hand: 1 },
  });
  t.call('DZ-BT14/014', 'FL');
  const names = t.ids(t.expect('cards').from);
  expect(names).toContain(RIFISTOR);
  expect(names).not.toContain(SENTINEL);
  t.pick(RIFISTOR).battle().attack('FL', 'V').expect('guard');
  expect(t.me.power('FL')).toBe(15_000);
  t.noGuard();
  expect(t.me.at('FL')).toBeNull();
  expect(t.me.zone('soul')).toEqual(['DZ-BT14/014']);
  expect(t.me.count('hand')).toBe(1);
});
