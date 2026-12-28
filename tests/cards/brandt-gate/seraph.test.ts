import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type Scenario, scenario } from '../../support/scenario.ts';

const SNOW = 'D-SD05/001';
const CLEARLIGHT = 'DZ-BT11/007';
const PURELIGHT = 'D-BT04/007';
const UPGRADER = 'DZ-SS01/Re15';
const ETERNAL = 'DZ-BT11/093';
const CENTRAL = 'D-SD05/015';
const CITRUS = 'DZ-BT02/008';
const LILA = 'DZ-BT11/008';
/** Its ability always asks something when it is placed on (RC). */
const RAYOSIA = 'D-BT03/040';

/** Puts cards from your opponent's drop zone straight into your Prison. */
function jail(t: Scenario, n: number): Scenario {
  const { game } = t.match;
  game.move(game.s.players[1].drop.slice(0, n), 'order', { side: 0 });
  return t;
}

describe('Aurora Battle Princess, Seraph Snow', () => {
  test('imprisons two rear-guards and grows stronger with every prisoner', () => {
    const t = scenario({
      me: { V: SNOW, order: [ETERNAL], hand: [CITRUS], damage: 1 },
      opp: { FL: G1, BC: G2, FR: G3, drop: [G0] },
    });
    t.act('V').pick('FL', 'BC');
    expect(t.me.zone('order')).toEqual([ETERNAL, G1, G2]);
    expect([t.opp.at('FL'), t.opp.at('BC'), t.opp.at('FR')]).toEqual([null, null, G3]);
    expect([t.me.power('V'), t.me.drive()]).toEqual([23_000, 2]);
    t.call(CITRUS, 'FL');
    expect(t.me.drive()).toBe(3);
  });

  test('can do nothing without a Prison', () => {
    const t = scenario({ me: { V: SNOW, hand: [LILA], damage: 2 }, opp: { FL: G1, drop: 3 } });
    expect(t.acts('V')[0]!.idle).toBe(true);
    t.call(LILA, 'FL');
    expect(t.opp.count('drop')).toBe(3);
  });
});

describe('Galaxy Eternal Prison, Galactolus', () => {
  const caught = () =>
    scenario({
      me: { V: SNOW, order: [ETERNAL], damage: 1 },
      opp: { FL: G1, FR: G2, damage: 1, soul: 1 },
    }).act('V');

  test('lets the opponent pay to get cards back, which charges the soul of its owner once', () => {
    const t = caught();
    t.endTurn().until('main').act(ETERNAL, '1').pick(G2).to('FL');
    expect(t.opp.at('FL')).toBe(G2);
    expect(t.opp.count('soul')).toBe(0);
    expect(t.me.count('soul')).toBe(0);
    t.yes();
    expect(t.me.count('soul')).toBe(1);
    t.act(ETERNAL, '2').to('FR');
    expect(t.opp.at('FR')).toBe(G1);
    expect(t.opp.faceUpDamage).toBe(0);
    // Its owner already charged this turn.
    expect(t.expect('main', 'opp').act).toHaveLength(0);
  });

  test('is only of use to the opponent, on their own turn', () => {
    expect(caught().expect('main').act).toHaveLength(0);
  });
});

test('Galaxy Central Prison, Galactolus is played by resting a unit and charges the soul', () => {
  const t = scenario({ me: { V: SNOW, FL: G1, FR: G2, rested: ['FR'], hand: [CENTRAL] } });
  t.play(CENTRAL).pick('FL');
  expect(t.me.rested('FL')).toBe(true);
  expect(t.me.count('soul')).toBe(3);
});

describe('Aurora Battle Princess, Seraph Clearlight', () => {
  test('has the opponent give up a card from drop when there is nobody to arrest', () => {
    const t = scenario({
      me: { V: CLEARLIGHT, order: [ETERNAL], soul: 1 },
      opp: { drop: [G1, G2] },
    });
    t.act('V').expect('cards', 'opp');
    t.pick(G1);
    expect(t.me.zone('order')).toEqual([ETERNAL, G1]);
  });

  test('checks three drives as a vanguard, and trades itself for a card as a rear-guard', () => {
    const t = scenario({
      me: { V: CLEARLIGHT, FL: CLEARLIGHT, order: [ETERNAL], hand: 0 },
      opp: { drop: 3, hand: 1 },
    });
    jail(t, 3).battle().attack('FL', 'V').expect('guard');
    expect([t.me.power('FL'), t.me.drive('FL')]).toEqual([23_000, 0]);
    t.noGuard();
    expect(t.me.at('FL')).toBeNull();
    expect(t.me.zone('soul')).toEqual([CLEARLIGHT]);
    expect(t.me.count('hand')).toBe(1);
    t.attack('V', 'V').expect('guard');
    expect([t.me.power('V'), t.me.drive()]).toEqual([23_000, 3]);
  });

  test('silences released units after it was Soul-Blast for the vanguard', () => {
    const release = (soul: string[]) => {
      const t = scenario({
        me: { V: CLEARLIGHT, order: [ETERNAL], soul },
        opp: { FL: RAYOSIA, soul: 1 },
      });
      t.act('V').endTurn().until('main').act(ETERNAL).to('FL').until('main', 'cards');
      expect(t.opp.at('FL')).toBe(RAYOSIA);
      return t.asking.kind;
    };
    expect(release([G1])).toBe('cards');
    expect(release([CLEARLIGHT])).toBe('main');
  });
});

test('Security Upgrader promotes Seraph to Purelight, who empties hand, field and soul', () => {
  const t = scenario({
    me: { V: SNOW, FL: UPGRADER, FR: G2, order: [ETERNAL], deck: [G1, PURELIGHT] },
    opp: { FL: G1, FR: G1, BC: G2, hand: 3, soul: 2, drop: [G0] },
  });
  t.act('FL').pick(PURELIGHT);
  expect(t.me.at('V')).toBe(PURELIGHT);
  // The Upgrader pays for the Counter-Blast; the Seraph for the Soul-Blast is Snow herself.
  t.yes();
  t.expect('cards', 'opp');
  t.pick(G1, G1);
  t.expect('cards', 'opp');
  t.pick('FL', 'BC');
  expect(t.me.zone('drop')).toEqual([UPGRADER, SNOW]);
  expect(t.me.count('order')).toBe(1 + 7);
  expect([t.opp.count('hand'), t.opp.count('soul'), t.opp.at('FR')]).toEqual([1, 0, G1]);
  expect([t.me.power('V'), t.me.power('FR'), t.me.critical('V')]).toEqual([28_000, 25_000, 1]);
});

test('Purelight has no persona ride', () => {
  const t = scenario({ phase: 'ride', me: { V: PURELIGHT, hand: [PURELIGHT, G1] } });
  t.ride(PURELIGHT);
  expect(t.me.count('hand')).toBe(1);
  expect(t.me.power('V')).toBe(13_000);
});

test('Purelight makes the front row hit harder with ten prisoners', () => {
  const t = jail(scenario({ me: { V: PURELIGHT, FL: G2, BL: G1, order: [ETERNAL] }, opp: { drop: 11 } }), 11);
  expect([t.me.power('V'), t.me.power('FL'), t.me.power('BL')]).toEqual([38_000, 35_000, 8000]);
  expect([t.me.critical('V'), t.me.critical('FL')]).toEqual([2, 2]);
});

test("the ride line finds the Prison and takes a card from the opponent's hand", () => {
  const [cobalt, peach] = ['DZ-BT11/089', 'DZ-BT11/086'];
  const t = scenario({
    phase: 'ride',
    me: { V: G0, ride: [cobalt, peach, CLEARLIGHT], hand: [G1, ETERNAL] },
  });
  t.ride(cobalt, G1).yes().choose(0).pick(ETERNAL);
  expect(t.me.zone('order')).toEqual([ETERNAL]);
  // It came from hand, so a card is drawn for it.
  expect(t.me.count('hand')).toBe(1);

  const next = scenario({
    phase: 'ride',
    me: { V: cobalt, ride: [peach, CLEARLIGHT], hand: 1, order: [ETERNAL], soul: 1 },
    opp: { hand: [G1, G3] },
  });
  next.ride(peach).yes().pick(G1).expect('cards', 'opp');
  next.pick(G3);
  expect(next.me.zone('order')).toEqual([ETERNAL, G3]);
  expect(next.opp.zone('hand')).toEqual([G1]);
});

test("Aurora Battle Princess, Crumple Orchid stands after the vanguard's attack, at the price of a prisoner", () => {
  const orchid = 'D-BT06/028';
  const t = scenario({
    me: { V: SNOW, FL: orchid, order: [ETERNAL], damage: 2 },
    opp: { drop: [G0, G1, G2], hand: 0 },
  });
  jail(t, 3).battle().attack('FL', 'V').attack('V', 'V').until('option').yes();
  // The grade 0 prisoner cannot be chosen.
  expect(t.expect('cards', 'opp').from).toHaveLength(2);
  t.pick(G2);
  expect(t.opp.zone('hand')).toEqual([G2]);
  expect(t.me.rested('FL')).toBe(false);
});

test('Aurora Battle Princess, Corner Citrus stands for a second attack with five prisoners', () => {
  const attackWith = (prisoners: number) => {
    const t = scenario({
      me: { V: SNOW, FL: CITRUS, order: [ETERNAL], damage: 1 },
      opp: { drop: 5, hand: 1 },
    });
    jail(t, prisoners).battle().attack('FL', 'V').noGuard().attack('V', 'V');
    return t;
  };
  const four = attackWith(4);
  expect(four.asking.kind).toBe('guard');
  expect([four.me.power('FL'), four.me.rested('FL')]).toEqual([20_000, true]);
  const five = attackWith(5).yes();
  expect(five.me.rested('FL')).toBe(false);
});

test('Aurora Battle Princess, Lifle Royar follows up on an arrest made this turn', () => {
  const royar = 'D-BT12/026';
  const t = scenario({
    me: { V: SNOW, BL: royar, order: [ETERNAL], damage: 2, deck: [G3, 'DZ-BT11/093', G2] },
    opp: { FL: G1, FR: G1, BC: G2 },
  });
  expect(t.canAct('BL')).toBe(false);
  t.act('V').pick('FL', 'FR').act('BL');
  expect(t.opp.at('BC')).toBeNull();
  t.pick(G2).to('FL');
  expect(t.me.at('FL')).toBe(G2);
  expect(t.me.power('BL')).toBe(13_000);
});

test('Aurora Battle Princess, Capture Cherrino deports a prisoner for a card', () => {
  const cherrino = 'DZ-BT05/030';
  const t = scenario({
    me: { V: SNOW, FL: cherrino, order: [ETERNAL], soul: 1 },
    opp: { drop: [G1, G2], hand: 0 },
  });
  t.battle().attack('FL', 'V').yes().pick(G2).yes();
  expect(t.me.at('FL')).toBeNull();
  expect(t.me.zone('order')).toEqual([ETERNAL]);
  expect(t.opp.zone('deck').at(-1)).toBe(G2);
  expect(t.me.count('hand')).toBe(1);
});

test('Aurora Battle Princess, Suppress Gleamer brings a colleague once three cards are imprisoned', () => {
  const gleamer = 'D-BT04/024';
  const call = (prisoners: number) => {
    const t = scenario({
      me: { V: SNOW, order: [ETERNAL], hand: [gleamer], deck: [G1, gleamer] },
      opp: { drop: 3 },
    });
    return jail(t, prisoners).call(gleamer, 'BL');
  };
  expect(call(2).asking.kind).toBe('main');
  const t = call(3).pick(gleamer).to('BR');
  expect([t.me.power('BL'), t.me.power('BR')]).toEqual([13_000, 13_000]);
});

test('Aurora Battle Princess, Truncheon Orlain digs for a Seraph and boosts better with two prisoners', () => {
  const orlain = 'DZ-BT11/030';
  const t = scenario({
    me: { V: SNOW, FL: G2, order: [ETERNAL], hand: [orlain, G1], deck: [G2, CLEARLIGHT, LILA] },
    opp: { drop: 2, hand: 1 },
  });
  t.call(orlain, 'BL').pick(CLEARLIGHT).pick(G1);
  expect(t.me.zone('hand')).toEqual([CLEARLIGHT]);
  jail(t, 2).battle().attack('FL', 'V', true);
  expect(t.attacking).toBe(23_000);
});

test('the boosters Picott Cadnim and Horn Apricot make another arrest', () => {
  const [picott, apricot] = ['DZ-BT13/085', 'D-SS02/024'];
  const t = scenario({
    me: { V: SNOW, BC: picott, order: [ETERNAL] },
    opp: { drop: [G1, G2, G2], hand: 1 },
  });
  jail(t, 2).battle().attack('V', 'V', true);
  // Snow with drive +1 from the third prisoner on, and Picott with her +2,000.
  expect(t.attacking).toBe(33_000);
  expect(t.me.drive()).toBe(3);

  const trigger = scenario({
    me: { V: SNOW, BC: apricot, order: [ETERNAL], damage: 1 },
    opp: { drop: [G1, 'D-BT06/083'], hand: 1 },
  });
  trigger.battle().attack('V', 'V', true).yes();
  expect(trigger.me.zone('order')).toEqual([ETERNAL, 'D-BT06/083']);

  // Discarded during your turn, here for Truncheon Orlain, Picott goes to the soul instead.
  const orlain = 'DZ-BT11/030';
  const discarded = scenario({
    me: { V: SNOW, order: [ETERNAL], hand: [orlain, picott], deck: [CLEARLIGHT] },
  });
  discarded.call(orlain, 'BL').pick(CLEARLIGHT).pick(picott).yes();
  expect(discarded.me.zone('soul')).toEqual([picott]);
});
