import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, scenario } from '../../support/scenario.ts';

const PEAK = 'D-BT08/001';
const CLOUDWATER = 'DZ-BT03/001';
const UNPRECEDEN = 'D-BT08/002';
const IZASAOU = 'D-BT11/FR02';
const KUNAI = 'D-PR/296';
const REIZAN = 'DZ-BT09/020';
const ADAGITSUNE = 'D-PR/1098';
const VAIRINA = 'D-SD01/006';
const TRICKSTAR = 'D-SD01/009';

describe('Peak Personage Stealth Rogue, Shojodoji', () => {
  test('makes two circles vanish until the end of the turn, whatever lies on them', () => {
    const t = scenario({
      me: { V: PEAK, soul: [UNPRECEDEN, IZASAOU] },
      opp: { FL: VAIRINA, FR: TRICKSTAR, BC: G1, under: { FL: [TRICKSTAR] } },
    });
    // Trickstar cannot be chosen, but its circle can.
    t.act('V').to('FL').to('FR');
    expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BC')]).toEqual([null, null, G1]);
    expect(t.opp.zone('bind')).toEqual([VAIRINA, TRICKSTAR, TRICKSTAR]);
    expect(t.me.zone('bind')).toEqual([UNPRECEDEN, IZASAOU]);
    t.endTurn().until('main', 'ride');
    expect(t.opp.zone('bind')).toEqual([]);
    expect(t.opp.zone('hand')).toEqual(expect.arrayContaining([VAIRINA, TRICKSTAR, TRICKSTAR]));
  });

  test('may leave units alone by choosing open circles', () => {
    const board = { me: { V: PEAK, soul: [UNPRECEDEN, IZASAOU] } };
    const t = scenario({ ...board, opp: { FL: G2, BL: G1 } });
    t.act('V').to('BC').to('FL');
    expect([t.opp.at('FL'), t.opp.at('BL'), t.opp.zone('bind')]).toEqual([null, G1, [G2]]);
    // Nothing is asked where the answer makes no difference.
    scenario(board).act('V').expect('main');
    scenario({ ...board, opp: { FL: G2 } })
      .act('V')
      .to('FL')
      .expect('main');
  });

  test('trades two rear-guards for a fresh attacker in the middle of the battle', () => {
    const t = scenario({
      me: {
        V: PEAK,
        FL: G2,
        BL: G1,
        rested: ['FL'],
        bind: [UNPRECEDEN, G3],
        soul: 1,
        damage: 1,
      },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').yes().to('FL');
    // Unpreceden: called by an ability, and two of your cards went into the soul this turn.
    t.yes().until('guard');
    expect([t.me.at('FL'), t.me.power('FL'), t.me.rested('FL')]).toEqual([UNPRECEDEN, 33_000, false]);
    expect([t.me.at('BL'), t.me.count('hand')]).toEqual([null, 1]);
  });
});

describe('Cloudwater Flitfoot Stealth Rogue, Shojodoji', () => {
  test('counts as Peak Personage and also takes a card from hand for the turn', () => {
    const t = scenario({
      me: { V: CLOUDWATER, soul: Array(3).fill(IZASAOU), energy: 3 },
      opp: { FL: G2, hand: [G3, G1] },
    });
    t.act('V').to('FL').expect('cards', 'opp');
    t.pick(G1);
    expect(t.opp.zone('bind')).toEqual([G2, G1]);
    t.endTurn().until('main', 'ride');
    expect(t.opp.count('bind')).toBe(0);
  });

  test('calls one unit to each row when it attacks', () => {
    const t = scenario({
      me: { V: CLOUDWATER, FL: G2, FR: G2, bind: [IZASAOU, REIZAN, IZASAOU] },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').yes().pick(REIZAN, IZASAOU).to('FL');
    expect(t.expect('circle').circles).toEqual(['BL', 'BC', 'BR']);
    t.to('BL').until('guard');
    expect([t.me.at('FL'), t.me.power('FL'), t.me.at('BL')]).toEqual([REIZAN, 15_000, IZASAOU]);
  });

  test('calls them to guard when it is attacked', () => {
    const t = scenario({
      active: 'opp',
      turn: 5,
      phase: 'battle',
      me: { V: CLOUDWATER, FL: G2, FR: G2, bind: [IZASAOU, REIZAN], hand: 1 },
    });
    t.attack('V', 'V').yes().pick(IZASAOU, REIZAN);
    expect(t.me.zone('gc')).toEqual([IZASAOU, REIZAN]);
    // 13,000 + 5,000, and Reizan with 5,000 + 5,000 + 5,000 because it came from the bind zone.
    expect(t.defending).toBe(33_000);
  });
});

test('each guardian from the bind zone picks the unit it protects, if several are attacked', () => {
  // Under Final Rush, Nate battles the whole front row.
  const NATE = 'D-BT03/069';
  const t = scenario({
    active: 'opp',
    turn: 5,
    phase: 'battle',
    me: { V: CLOUDWATER, FL: G2, BL: G1, BR: G1, bind: [IZASAOU, REIZAN], hand: 1 },
    opp: { FL: NATE },
  });
  t.match.game.modify({ on: [t.opp.uid('FL')], flags: ['attacksAllFront'] }, 'turn', 1);
  t.attack('FL', 'V').until('option').yes().pick('BL', 'BR').pick(IZASAOU, REIZAN).pick('V').pick('FL');
  const [vanguard, rear] = ['V', 'FL'].map(
    (at) => t.expect('guard').targets.find((x) => x.uid === t.me.uid(at as 'V' | 'FL'))!.defence,
  );
  expect([vanguard, rear]).toEqual([18_000, 25_000]);
});

test('the ride line fills soul, field and bind zone', () => {
  const t = scenario({
    me: {
      V: 'D-BT08/058',
      ride: ['D-BT08/055'],
      hand: 1,
      soul: 1,
      deck: [G1, UNPRECEDEN, IZASAOU],
    },
    phase: 'ride',
    turn: 4,
  });
  t.ride('D-BT08/055').pick(UNPRECEDEN, IZASAOU).pick(UNPRECEDEN).to('FL');
  expect(t.me.at('FL')).toBe(IZASAOU);
  expect(t.me.zone('soul')).toContain(UNPRECEDEN);
  const first = scenario({
    me: { V: G0, ride: ['D-BT08/058'], hand: 1, deck: [UNPRECEDEN, IZASAOU] },
    phase: 'ride',
    turn: 2,
  });
  first.ride('D-BT08/058').pick(UNPRECEDEN, IZASAOU).pick(UNPRECEDEN);
  expect(first.me.zone('bind')).toEqual([IZASAOU]);
});

test('Return to The Other Shore lets both players choose their own circle', () => {
  const t = scenario({
    me: { V: PEAK, FL: IZASAOU, hand: ['D-BT08/061'] },
    opp: { BL: G1 },
  });
  t.play('D-BT08/061').to('FL').expect('circle', 'opp');
  t.to('BL');
  expect([t.me.zone('bind'), t.opp.zone('bind')]).toEqual([[IZASAOU], [G1]]);
  expect(t.me.zone('soul')).toEqual(['D-BT08/061']);
  t.endTurn().until('ride', 'main');
  expect(t.me.zone('hand')).toEqual([IZASAOU]);
  // An empty circle loses nothing, and then the order does not go into the soul.
  const empty = scenario({ me: { V: PEAK, hand: ['D-BT08/061'] }, opp: { BL: G1 } });
  empty.play('D-BT08/061').to('FL').to('FL');
  expect(empty.me.zone('drop')).toEqual(['D-BT08/061']);
});

describe('units that pass through the soul and the bind zone', () => {
  test('Izasaou sends a bound card to the bottom of the deck, so it does not come back', () => {
    const t = scenario({
      me: { V: PEAK, FL: IZASAOU, BL: G1, soul: [UNPRECEDEN, UNPRECEDEN], damage: 1 },
      opp: { FL: G2, hand: 1 },
    });
    t.act('V').to('FL').battle().attack('V', 'V').yes().until('guard');
    expect(t.opp.zone('deck').at(-1)).toBe(G2);
    expect(t.me.power('V')).toBe(18_000);
    t.until('ride', 'main');
    expect(t.opp.count('bind')).toBe(0);
  });

  test('Raidon Kunai supports an arrival, and guards from the bind zone', () => {
    const t = scenario({
      me: { V: PEAK, BL: KUNAI, bind: ['D-BT08/055'], soul: 1, spent: 1 },
    });
    t.act('D-BT08/055').to('FL').yes();
    expect([t.me.power('FL'), t.me.faceUpDamage]).toEqual([15_000, 1]);
    expect(t.me.zone('bind')).toEqual([KUNAI]);
    t.endTurn().until('battle').attack('V', 'V').yes();
    expect(t.me.zone('gc')).toEqual([KUNAI]);
  });

  test('Adagitsune strengthens everyone who arrives from the bind zone that turn, once', () => {
    const t = scenario({
      me: {
        V: CLOUDWATER,
        FL: ADAGITSUNE,
        FR: ADAGITSUNE,
        BC: G1,
        bind: [REIZAN, 'D-BT08/055'],
        soul: 1,
        damage: 2,
      },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').yes().pick('FL', 'FR').pick(REIZAN).to('FL').until('option');
    // One payment covers the turn; the second copy cannot be paid for any more.
    t.yes().until('guard');
    // Reizan has 5,000 of its own as well.
    expect([t.me.power('FL'), t.me.power('BC'), t.me.faceUpDamage]).toEqual([20_000, 8000, 1]);
  });

  test('Kinran puts its whole column into the soul for a card from the drop zone', () => {
    const t = scenario({
      me: { V: PEAK, FL: IZASAOU, BL: 'DZ-BT03/061', drop: [UNPRECEDEN, G3] },
      opp: { hand: 0 },
    });
    t.battle().attack('FL', 'V', true).until('option').yes();
    expect(t.me.zone('soul')).toEqual(expect.arrayContaining([IZASAOU, 'DZ-BT03/061']));
    expect(t.me.zone('hand')).toEqual([UNPRECEDEN]);
  });

  test('Dualwielder takes a Stealth card back when the opponent has nothing bound', () => {
    const t = scenario({
      me: { V: PEAK, FL: 'D-BT11/FR05', BC: IZASAOU, damage: 1 },
      opp: { hand: 1 },
    });
    t.battle().attack('FL', 'V').yes().pick(IZASAOU);
    expect(t.me.zone('hand')).toEqual([IZASAOU]);
  });
});

test('Kagechika, Doujun and Rokurai work on soul and bind zones', () => {
  const kagechika = scenario({
    me: { V: PEAK, hand: ['D-BT11/FR03'], drop: [IZASAOU], bind: ['D-BT08/055'], soul: 1 },
  });
  kagechika.call('D-BT11/FR03', 'BL').pick(IZASAOU);
  expect(kagechika.me.zone('soul')).toEqual([G1, IZASAOU]);
  kagechika.act('D-BT08/055').pick(G1).to('FL').yes();
  expect([kagechika.me.at('BL'), kagechika.me.count('hand')]).toEqual([null, 1]);

  // Doujun hides a card from the soul, and later throws away what Shojodoji bound.
  const doujun = scenario({
    me: {
      V: PEAK,
      FL: G2,
      hand: ['DZ-SS08/Re06'],
      soul: [IZASAOU, IZASAOU, UNPRECEDEN],
      energy: 2,
      damage: 1,
    },
    opp: { FL: G2, hand: 1 },
  });
  doujun.call('DZ-SS08/Re06', 'BL').pick(UNPRECEDEN).act('V').to('FL').battle();
  doujun.attack('V', 'V').yes().pick(UNPRECEDEN).to('FL').first('DZ-SS08/Re06').yes();
  expect([doujun.opp.count('bind'), doujun.opp.zone('drop')]).toEqual([0, [G2]]);

  const rokurai = scenario({
    me: { V: PEAK, FL: G2, BL: 'DZ-BT03/090', hand: 1 },
    opp: { bind: [G2], hand: 1 },
  });
  rokurai.battle().attack('FL', 'V', true).yes();
  expect([rokurai.opp.zone('drop'), rokurai.me.count('soul')]).toEqual([[G2], 1]);
});

test('Izasaou finds a Stealth unit, and Adagitsune puts one into the soul', () => {
  const izasaou = scenario({
    me: { V: PEAK, hand: [IZASAOU], damage: 1, deck: [G1, UNPRECEDEN] },
  });
  izasaou.call(IZASAOU, 'FL').yes().pick(UNPRECEDEN);
  expect(izasaou.me.zone('hand')).toEqual([UNPRECEDEN]);
  const adagitsune = scenario({ me: { V: PEAK, hand: [ADAGITSUNE], drop: [G1, IZASAOU] } });
  adagitsune.call(ADAGITSUNE, 'BL').pick(IZASAOU);
  expect([adagitsune.me.zone('soul'), adagitsune.me.zone('drop')]).toEqual([[IZASAOU], [G1]]);
});

test('Adagitsune strengthens the guardians that arrive from the bind zone', () => {
  const t = scenario({
    active: 'opp',
    turn: 5,
    phase: 'battle',
    me: { V: CLOUDWATER, FL: ADAGITSUNE, BL: G1, bind: [IZASAOU], damage: 1, hand: 1 },
  });
  t.attack('V', 'V').yes().pick(IZASAOU).yes();
  // 13,000, and Izasaou with 5,000 + 5,000.
  expect(t.defending).toBe(23_000);
});
