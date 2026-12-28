import { describe, expect, test } from 'vitest';
import type { RearCircle } from '#engine';
import { G1, G2, G3, type Scenario, type Setup, type SideHandle, scenario } from '../../support/scenario.ts';

const DESTINED_ONE = 'DZ-BT04/013';
const EMPIREO = 'DZ-BT05/014';
const ANOTOGASTER = 'DZ-BT04/014';
const FOXIL = 'DZ-BT04/038';
const SEARCHING = 'DZ-BT04/062';
const MANTISCYTHE = 'DZ-BT04/105';
const MURKY = 'DZ-BT05/061';
const WOLTIS = 'DZ-BT11/059';
const DONOLA = 'DZ-BT11/062';
const DRACOKID = 'DZ-BT11/107';
const BOATPELAGIC = 'DZ-BT05/036';
const MARLAM = 'D-PR/1088';

/** A scenario with your Infinity Eyes markers already lying on circles of either side. */
function withEyes(setup: Setup, mine: RearCircle[], theirs: RearCircle[] = []): Scenario {
  const lay = (circles: RearCircle[]) =>
    Object.fromEntries(
      circles.map((at) => [at, circles.filter((c) => c === at).map(() => 'Infinity Eyes#0')]),
    );
  return scenario({
    ...setup,
    me: { ...setup.me, markers: lay(mine) },
    opp: { ...setup.opp, markers: lay(theirs) },
  });
}
/** The circles of a side with a marker, once for each. */
const eyes = (side: SideHandle): string[] =>
  Object.entries(side.markers).flatMap(([circle, names]) => names.map(() => circle));

describe('Destined One of Infinity, Levidras', () => {
  test('puts a marker on each side, and strengthens the unit that attacks from one', () => {
    const t = scenario({ me: { V: DESTINED_ONE, FL: G2, damage: 1 }, opp: { hand: 1 } });
    t.act('V').to('FL').to('FR');
    expect([eyes(t.me), eyes(t.opp)]).toEqual([['FL'], ['FR']]);
    t.battle().attack('FL', 'V').choose(0);
    expect(t.me.power('FL')).toBe(20_000);
    expect(eyes(t.me)).toEqual(['FL']);
  });

  test('weakens an attacker or booster on the other side, for a card and the marker', () => {
    const t = withEyes(
      { active: 'opp', me: { V: DESTINED_ONE, hand: 1 }, opp: { FL: G3, BL: G1 } },
      [],
      ['FL', 'BL'],
    );
    t.battle().attack('FL', 'V', true).choose(0).choose(0);
    // 13,000 and 8,000, each 10,000 less: the booster is at -2,000 (11.11.1.8).
    expect(t.attacking).toBe(1000);
    expect([eyes(t.opp), t.me.count('hand')]).toEqual([[], 3]);
  });

  test('may leave things as they are, or do the opposite', () => {
    const board: Setup = { active: 'opp', me: { V: DESTINED_ONE, hand: 1 }, opp: { FL: G2 } };
    const t = withEyes(board, [], ['FL']);
    t.battle().attack('FL', 'V').choose(2);
    expect([t.opp.power('FL'), eyes(t.opp)]).toEqual([10_000, ['FL']]);
    const raised = withEyes(board, [], ['FL']);
    raised.battle().attack('FL', 'V').choose(1);
    expect([raised.opp.power('FL'), eyes(raised.opp), raised.me.count('hand')]).toEqual([20_000, ['FL'], 1]);
  });

  test('ignores markers that belong to the opponent', () => {
    const t = scenario({
      me: { V: DESTINED_ONE, FL: G2, markers: { FL: ['Infinity Eyes#1'] } },
      opp: { V: DESTINED_ONE, hand: 1 },
    });
    t.battle().attack('FL', 'V');
    // The opponent's Levidras weakens it instead.
    expect(t.expect('option', 'opp').options[0]).toBe('[Power] -10000');
  });

  test('has a Divine Skill for one use per fight', () => {
    const t = scenario({ me: { V: DESTINED_ONE, soul: 2 } });
    t.act('V', '3').pick(G1).to('FL').to('FL');
    expect([t.me.power('V'), t.me.critical('V')]).toEqual([23_000, 2]);
    expect(t.canAct('V')).toBe(false);
    const early = scenario({ me: { V: DESTINED_ONE, soul: 2 }, opp: { V: G2 } });
    expect(early.canAct('V')).toBe(false);
  });
});

describe('Levidras Empireo', () => {
  test('grows with each Destined One in the soul, on your turn only, and borrows its Divine Skill', () => {
    const me = { V: EMPIREO, soul: [DESTINED_ONE, DESTINED_ONE, EMPIREO] };
    const t = scenario({ me });
    expect(t.me.power('V')).toBe(23_000);
    t.act('V', '3').pick(EMPIREO).to('BC').to('BC');
    expect([t.me.power('V'), t.me.critical('V')]).toEqual([33_000, 2]);
    expect(scenario({ active: 'opp', me }).me.power('V')).toBe(13_000);
  });

  test('places two markers anywhere, or three when a grade 3 Levidras goes into the soul', () => {
    const two = scenario({ me: { V: EMPIREO, damage: 1 } });
    two.act('V').choose(0).to('FL').to('FR');
    expect([eyes(two.me), eyes(two.opp)]).toEqual([['FL', 'FR'], []]);
    const three = scenario({ me: { V: EMPIREO, hand: [DESTINED_ONE] } });
    three.act('V').choose(2).to('BL').to('FL').to('FR');
    expect([eyes(three.me), eyes(three.opp)]).toEqual([['BL'], ['FL', 'FR']]);
  });
});

describe('columns', () => {
  test('a marker facing a unit is in its column: your left is their right', () => {
    const board: Setup = { me: { V: DESTINED_ONE, hand: [SEARCHING], drop: [G2], energy: 2 } };
    const power = (mine: RearCircle[], theirs: RearCircle[]): number => {
      const t = withEyes(board, mine, theirs).play(SEARCHING).to('FL');
      return t.me.power('FL');
    };
    expect(power(['FL', 'BL'], ['FR', 'BR'])).toBe(30_000);
    expect(power(['FR'], ['FL'])).toBe(10_000);
    // Two markers on one circle count twice.
    expect(power(['BL', 'BL'], [])).toBe(20_000);
  });

  test('Growing Dracokid gives itself up for the vanguard next to a marker', () => {
    const board: Setup = { active: 'opp', me: { V: DESTINED_ONE, BL: DRACOKID }, opp: { FL: G3 } };
    const saved = withEyes(board, [], ['BR']).battle().attack('FL', 'V').yes();
    expect([saved.me.at('BL'), saved.me.count('damage')]).toEqual([null, 0]);
    const lost = withEyes(board, [], ['BL']).battle().attack('FL', 'V');
    expect(lost.me.count('damage')).toBe(1);
  });
});

test('Onfall Anotogaster attacks from the back row with three markers out, if it is alone there', () => {
  const board: Setup = { me: { V: DESTINED_ONE, BL: ANOTOGASTER, energy: 0 } };
  const canAttack = (t: Scenario, from: RearCircle): boolean =>
    t
      .battle()
      .expect('battle')
      .attackers.some((a) => a.uid === t.me.uid(from));
  const three = withEyes(board, ['FL', 'FL'], ['FR']);
  expect(three.me.power('BL')).toBe(15_000);
  expect(canAttack(three, 'BL')).toBe(true);
  expect(canAttack(withEyes(board, ['FL'], ['FR']), 'BL')).toBe(false);
  const pair = withEyes({ me: { V: DESTINED_ONE, BL: ANOTOGASTER, BR: ANOTOGASTER } }, ['FL', 'FL'], ['FR']);
  expect(canAttack(pair, 'BL')).toBe(false);
});

test('Onfall Anotogaster picks one of two cards and decides about the other', () => {
  const t = withEyes({ me: { V: DESTINED_ONE, hand: [ANOTOGASTER], deck: [G1, G3], energy: 3 } }, ['BL']);
  t.call(ANOTOGASTER, 'FL').yes().pick(G3).pick(G1);
  expect(t.me.zone('hand')).toEqual([G3]);
  expect(t.me.zone('deck').at(-1)).toBe(G1);
  expect(t.me.power('FL')).toBe(15_000);
  const elsewhere = withEyes({ me: { V: DESTINED_ONE, hand: [ANOTOGASTER], energy: 3 } }, ['BR']);
  expect(elsewhere.call(ANOTOGASTER, 'FL').asking.kind).toBe('main');
});

test('Full Knowledge Foxil sends a back row unit to attack, given a marker on the other side', () => {
  const board: Setup = { me: { V: DESTINED_ONE, BC: FOXIL, BL: G2, damage: 1 }, opp: { hand: 1 } };
  const t = withEyes(board, [], ['FL']).battle().attack('V', 'V', true).yes().pick('BL');
  expect(t.attacking).toBe(28_000);
  t.noGuard().attack('BL', 'V');
  expect(t.me.power('BL')).toBe(20_000);
  const without = withEyes(board, ['FL']).battle().attack('V', 'V', true);
  expect(without.attacking).toBe(26_000);
});

test('Murky Barbellater pays with damage or a marker', () => {
  const t = withEyes(
    { me: { V: DESTINED_ONE, FR: MURKY, FL: G2, damage: 1 }, opp: { hand: 0 } },
    ['BL'],
    ['FL'],
  );
  t.battle().attack('FR', 'V').yes().choose(1).choose(1).pick('FL');
  expect([eyes(t.me), eyes(t.opp), t.me.faceUpDamage]).toEqual([['BL'], [], 1]);
  expect([t.me.count('hand'), t.me.power('FL')]).toEqual([1, 15_000]);
});

test('Counsel Woltis pins a rear-guard down until the end of the opponent’s turn', () => {
  const t = withEyes(
    { me: { V: DESTINED_ONE, FL: WOLTIS, soul: 2 }, opp: { FL: G2, FR: G2, rested: ['FL', 'FR'], hand: 1 } },
    ['FL'],
  );
  t.battle().attack('FL', 'V').first(WOLTIS).yes().pick('FL').choose(2);
  expect(t.expect('guard').intercept).toEqual([t.opp.uid('FR')]);
  t.noGuard().endTurn();
  expect([t.opp.rested('FL'), t.opp.rested('FR')]).toEqual([true, false]);
});

test('Donola pays you back when an ability puts it into the soul', () => {
  const t = scenario({ me: { V: EMPIREO, hand: [DONOLA], energy: 1 } });
  t.act('V').choose(0).to('FL').to('FR').choose(1);
  expect(t.me.energy).toBe(4);
  // From the deck it works just as well, but only under Levidras.
  const charge = (V: string) =>
    scenario({ me: { V, hand: [BOATPELAGIC], deck: [DONOLA] } })
      .call(BOATPELAGIC, 'FL')
      .yes();
  expect([charge(DESTINED_ONE).asking.kind, charge(G3).asking.kind]).toEqual(['option', 'main']);
});

test('Marlam can be paid with a Destined One from the soul under a grade 3 Levidras', () => {
  const me = { hand: [MARLAM], soul: [DESTINED_ONE, G1], drop: [G3, MARLAM], deck: [G2, G1] };
  const t = scenario({ me: { V: DESTINED_ONE, ...me } });
  t.call(MARLAM, 'BL').pick(G2).yes();
  // Not another Marlam, but anything else that lies there by now.
  const offered = t.ids(t.expect('cards').from);
  expect(offered.toSorted()).toEqual([G2, G3, DESTINED_ONE].toSorted());
  t.pick(G3).to('FL');
  expect([t.me.at('FL'), t.me.zone('soul')]).toEqual([G3, [G1]]);
  // Showing Levidras is not enough for that.
  const early = scenario({ me: { V: G2, ride: [DESTINED_ONE], ...me } });
  expect(early.call(MARLAM, 'BL').yes().pick(G2).asking.kind).toBe('main');
});

test('Counsel Woltis draws a card and discards the next one', () => {
  const t = scenario({
    me: { V: G2, ride: [DESTINED_ONE], hand: [WOLTIS], damage: 1, deck: [G1, G3] },
  });
  t.call(WOLTIS, 'FL').yes();
  expect([t.me.zone('hand'), t.me.zone('drop'), t.me.faceUpDamage]).toEqual([[G1], [G3], 0]);
});

test('the ride line: Marlam works before grade 3 by showing Levidras, Mantiscythe looks for cards', () => {
  const t = scenario({
    me: { V: G2, ride: [DESTINED_ONE], hand: [MARLAM], deck: [WOLTIS, G1], drop: [MARLAM], damage: 1 },
  });
  t.call(MARLAM, 'FL').yes().pick(WOLTIS).yes().to('FR');
  expect(t.me.at('FR')).toBe(WOLTIS);
  const next = scenario({
    phase: 'ride',
    me: { V: MANTISCYTHE, ride: [DESTINED_ONE], hand: 1, energy: 3, deck: [G2, EMPIREO] },
  });
  next.ride(DESTINED_ONE).yes().pick(EMPIREO);
  expect(next.me.zone('hand')).toEqual([EMPIREO]);
});
