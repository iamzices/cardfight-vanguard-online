import { describe, expect, test } from 'vitest';
import { G0, G1, G2, type SideSetup, scenario } from '../../support/scenario.ts';

const DAIYUSHA = 'DZ-BT03/011';
const DAILADY = 'DZ-BT03/012';
const DAIMARINER = 'DZ-BT03/031';
const DAIDRAGON = 'DZ-BT03/069';
const DAIBASE = 'DZ-BT03/073';
const DAIBATTLES = 'DZ-BT03/107';
const DAILANDER = 'DZ-BT03/108';
const GOYUSHA = 'DZ-BT03/110';
const DAIWING = 'DZ-BT06/030';
const DAITRUCKER = 'DZ-BT06/057';
const SHADOWKAISER = 'DZ-BT09/007';
const DAIWRECKING = 'DZ-BT09/028';

describe('Super Dimensional Robo, Daiyusha', () => {
  test('strengthens a team of different robots, then stands for a card without another drive check', () => {
    const t = scenario({
      me: { V: DAIYUSHA, FL: DAIWRECKING, FR: DAIWRECKING, BC: DAILANDER, hand: 1, damage: 1 },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').yes();
    expect(() => t.pick('FL', 'FR')).toThrow();
    t.pick('V', 'FL', 'BC').expect('guard');
    expect(['V', 'FL', 'FR', 'BC'].map((c) => t.me.power(c as 'V'))).toEqual([
      18_000, 15_000, 10_000, 13_000,
    ]);
    t.noGuard().until('option').yes().pick(G1);
    expect(t.me.count('soul')).toBe(1);
    expect([t.me.rested('V'), t.me.drive()]).toEqual([false, 0]);
  });

  test('only draws while the opponent is below grade 3', () => {
    const t = scenario({ me: { V: DAIYUSHA, FL: DAIWRECKING, damage: 1 }, opp: { V: G2, hand: 1 } });
    t.battle().attack('V', 'V').yes().expect('guard');
    expect(t.me.count('hand')).toBe(1);
    expect(t.me.power('V')).toBe(13_000);
  });

  test('keeps a drive check by binding Goyusha after a persona ride', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: DAIYUSHA, hand: [DAIYUSHA, G1], soul: [GOYUSHA] },
      opp: { hand: 0 },
    });
    t.ride(DAIYUSHA).battle().attack('V', 'V').until('option').yes().pick(G1).yes();
    expect(t.me.zone('bind')).toEqual([GOYUSHA]);
    expect(t.me.drive()).toBe(1);
  });
});

describe('Super Dimensional Fortress, Daibase', () => {
  test('stores a robot from drop, or from the deck on the turn it was set', () => {
    const later = scenario({
      me: { V: DAIYUSHA, order: [DAIBASE], drop: [DAILANDER, DAIWING], deck: [DAIMARINER] },
    });
    later.act(DAIBASE);
    expect(later.expect('cards').from).toHaveLength(1);
    later.pick(DAILANDER);
    expect(later.me.zone('soul')).toEqual([DAILANDER]);
    expect(later.me.energy).toBe(1);

    const fresh = scenario({
      me: { V: DAIYUSHA, hand: [DAIBASE], drop: [DAILANDER], deck: [G1, DAIMARINER] },
    });
    fresh.play(DAIBASE).act(DAIBASE).choose(1).pick(DAIMARINER);
    expect(fresh.me.zone('soul')).toEqual([DAIMARINER]);
  });

  test('needs a Dimensional Robo as the vanguard', () => {
    const t = scenario({ me: { order: [DAIBASE], soul: [DAILANDER], energy: 2 } });
    expect(t.expect('main').act).toHaveLength(0);
  });
});

/** Launches robots from the soul with as many Daibases. */
const launch = (robots: string[], more: SideSetup = {}, opp: SideSetup = {}) => {
  const t = scenario({
    me: { V: DAIYUSHA, order: robots.map(() => DAIBASE), soul: robots, energy: 2 * robots.length, ...more },
    opp: { hand: 1, ...opp },
  });
  for (const [i, robot] of robots.entries())
    t.act(DAIBASE, '2')
      .pick(robot)
      .to((['FL', 'FR', 'BL'] as const)[i]!);
  return t;
};

describe('launched from the soul', () => {
  test('Daibattles sets the original critical to 2, however often it is launched', () => {
    expect(launch([DAIBATTLES]).me.critical('V')).toBe(2);
    expect(launch([DAIBATTLES, DAIBATTLES]).me.critical('V')).toBe(2);
    expect(launch([DAIBATTLES], {}, { V: G2 }).me.critical('V')).toBe(1);
  });

  test('Daimariner stops intercepting and Dailander strengthens the vanguard', () => {
    const t = launch([DAIMARINER, DAILANDER], {}, { FL: G2 });
    expect([t.me.power('FL'), t.me.power('FR'), t.me.power('V')]).toEqual([10_000, 13_000, 18_000]);
    expect(t.battle().attack('FL', 'V').expect('guard').intercept).toHaveLength(0);
  });

  test("Daidragon gives itself up to protect the vanguard on the opponent's turn", () => {
    const t = launch([DAIDRAGON], { hand: 1 });
    expect(t.me.power('FL')).toBe(15_000);
    t.endTurn().until('main').battle().attack('V', 'V').yes();
    expect(t.me.at('FL')).toBeNull();
    expect(t.defending).toBe(28_000);
  });

  test('robots called from hand bring none of that', () => {
    const t = scenario({ me: { V: DAIYUSHA, hand: [DAIBATTLES, DAILANDER] } });
    t.call(DAIBATTLES, 'FL').call(DAILANDER, 'FR');
    expect([t.me.critical('V'), t.me.power('V')]).toEqual([1, 13_000]);
  });
});

test('Daibattles lets Daidragon ride Daiyusha early, once the team is together', () => {
  const team = [GOYUSHA, DAILANDER, DAIMARINER, DAIBATTLES];
  const board = (soul: string[]) =>
    scenario({ me: { V: DAIDRAGON, soul, ride: [DAIYUSHA], hand: [G1] }, opp: { V: G2 } });
  expect(board(team.slice(1)).expect('main').act).toHaveLength(0);
  const t = board(team);
  t.act(DAIBATTLES).pick(DAIYUSHA);
  expect(t.me.at('V')).toBe(DAIYUSHA);
  // Daidragon comes along as a rear-guard, called from the soul by a card's ability.
  t.to('FL');
  expect(t.me.at('FL')).toBe(DAIDRAGON);
  expect(t.me.power('FL')).toBe(15_000);
});

test('Super Dimensional Robo, Daiwing borrows a robot for one turn and is as strong as its Bases', () => {
  const t = scenario({
    me: { V: DAIYUSHA, hand: [DAIWING], soul: [DAILANDER], order: [DAIBASE, DAIBASE, DAIBASE], energy: 3 },
  });
  t.call(DAIWING, 'FL').yes().pick(DAILANDER).to('BL');
  expect([t.me.power('FL'), t.me.power('BL')]).toEqual([23_000, 13_000]);
  t.endTurn().until('ride', 'main');
  expect(t.me.at('BL')).toBeNull();
  expect(t.me.zone('soul')).toEqual([DAILANDER]);
});

test('Dimensional Robo, Daiwrecking digs for a robot or a set order and gives up a card', () => {
  const t = scenario({
    me: { V: DAIYUSHA, hand: [DAIWRECKING, G2], deck: [G1, DAIBASE, DAILADY, DAIWING] },
  });
  t.call(DAIWRECKING, 'FL');
  // Dailady is only grade 2.
  expect(t.expect('cards').from).toHaveLength(2);
  t.pick(DAIBASE).pick(G2).choose('soul');
  expect(t.me.zone('hand')).toEqual([DAIBASE]);
  expect(t.me.zone('soul')).toEqual([G2]);
  t.play(DAIBASE);
  expect(t.me.power('FL')).toBe(15_000);
});

test('Dimensional Robo, Daitrucker lets robots in its column boost', () => {
  const t = scenario({ me: { V: DAIYUSHA, FL: DAIWRECKING, BL: DAITRUCKER, BR: DAIWRECKING, FR: G2 } });
  const attackers = t.battle().expect('battle').attackers;
  const boosted = (circle: 'FL' | 'FR') => attackers.find((a) => a.uid === t.me.uid(circle))?.booster;
  expect(boosted('FL')).toBe(t.me.uid('BL'));
  expect(boosted('FR')).toBeNull();
});

test('Super Dimensional Robo, Shadowkaiser defends from hand', () => {
  const t = scenario({ active: 'opp', me: { V: DAIYUSHA, hand: [SHADOWKAISER, G1] } });
  t.battle().attack('V', 'V').yes();
  expect(t.me.zone('drop')).toEqual([SHADOWKAISER]);
  expect(t.defending).toBe(23_000);
});

test('Super Dimensional Robo, Shadowkaiser counts as retired when it gives itself up on the field', () => {
  // Dragritter, Nirmihn gets [Power] +5,000 if a rear-guard of its opponent was retired this turn.
  const nirmihn = 'DZ-BT08/003';
  const t = scenario({
    active: 'opp',
    me: { V: DAIYUSHA, FL: SHADOWKAISER, hand: 1 },
    opp: { FR: nirmihn },
  });
  t.battle().attack('V', 'V');
  expect(t.opp.power('FR')).toBe(8000);
  t.yes();
  expect(t.me.at('FL')).toBeNull();
  expect(t.opp.power('FR')).toBe(13_000);
});

test('Dimensional Robo Operator, Sayaka brings a robot from the soul to guard', () => {
  const sayaka = 'DZ-BT09/085';
  const t = scenario({ active: 'opp', me: { V: DAIYUSHA, hand: [sayaka, G1], soul: [sayaka, DAILANDER] } });
  t.battle().attack('V', 'V').guard(sayaka);
  expect(t.expect('cards').from).toHaveLength(1);
  t.pick(DAILANDER);
  expect(t.defending).toBe(23_000);
});

test('Dimensional Robo Operator, Nonoka repairs a robot and strengthens another', () => {
  const nonoka = 'DZ-BT09/051';
  const t = scenario({ me: { V: DAIYUSHA, BL: nonoka, drop: [nonoka, DAIWING], soul: 1 } });
  // Her own name does not count, so Daiwing is the only choice.
  t.act('BL').pick('V');
  expect(t.me.zone('deck').at(-1)).toBe(DAIWING);
  expect(t.me.power('V')).toBe(18_000);
});

test('Dimensional Robo, Daispray pays part of its own launch back', () => {
  expect(launch(['DZ-BT09/052']).me.energy).toBe(1);
});

test('the grade 1 robots fetch a Base when ridden', () => {
  for (const robo of [DAILANDER, 'DZ-BT09/086']) {
    const t = scenario({
      phase: 'ride',
      me: { V: G0, ride: [robo], hand: [G1], deck: [G2, DAIBASE] },
    });
    t.ride(robo).pick(DAIBASE);
    expect(t.me.zone('hand')).toEqual([DAIBASE]);
  }
});

test('Super Dimensional Robo, Dailady fetches a Base and hits hard with two of them', () => {
  const t = scenario({
    me: { V: DAIYUSHA, hand: [DAILADY], order: [DAIBASE], deck: [G1, DAIBASE], damage: 1 },
    opp: { hand: 1 },
  });
  t.call(DAILADY, 'FL').yes().pick(DAIBASE);
  expect(t.me.zone('hand')).toEqual([DAIBASE]);
  t.play(DAIBASE).battle().attack('FL', 'V').expect('guard');
  expect(t.me.power('FL')).toBe(20_000);
});
