/** Effects as the texts of the cards describe them. */
import { describe, expect, test } from 'vitest';
import type { RearCircle } from '#engine';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

describe('cards from the deck or another place', () => {
  const [HEALING, GROWTH, ENHANCE] = ['DZ-BT13/141', 'DZ-BT13/142', 'DZ-BT13/143'];
  /** With somebody who went first, as the unit below draws a card for the other. */
  const ridden = (id: string, on: string, me: SideSetup): Scenario =>
    scenario({ phase: 'ride', turn: 3, me: { V: on, ...me } })
      .ride(id)
      .yes();

  test.each([
    ['DZ-BT13/139', 'DZ-BT13/140'],
    ['DZ-BT14/112', 'DZ-BT14/113'],
  ])('%s takes some from both, and draws a card for those from hand', (id, before) => {
    const t = ridden(id, before, { hand: [id, HEALING], deck: [GROWTH, ENHANCE] });
    t.choose(1).pick(HEALING, GROWTH, ENHANCE);
    expect([t.me.count('order'), t.me.count('hand')]).toEqual([3, 1]);
  });
  test('Lianorn calls one from each', () => {
    const [MOON, VERTIENA, GRACIA] = ['DZ-BT13/055', 'DZ-BT16/061', 'DZ-BT16/101'];
    const me = { V: 'DZ-BT16/011', hand: [MOON], bind: [MOON], deck: [G1, VERTIENA], drop: [GRACIA] };
    const t = scenario({ me, opp: { V: G3 } })
      .act('V')
      .choose(1)
      .pick(VERTIENA, GRACIA);
    t.to('FL').to('FR');
    expect([t.me.at('FL'), t.me.at('FR')].toSorted()).toEqual([VERTIENA, GRACIA]);
  });
  test('the deck stays in order for those who leave it alone', () => {
    const deck = [G1, G2, G3, G1, G2, G3];
    const t = ridden('DZ-BT13/139', 'DZ-BT13/140', { hand: ['DZ-BT13/139', HEALING], deck });
    t.choose(0).pick(HEALING);
    expect([t.me.zone('order'), t.me.zone('hand')]).toEqual([[HEALING], [G1]]);
    expect(t.me.zone('deck').slice(0, 5)).toEqual(deck.slice(1));
  });
});

describe('another (RC) in the same column', () => {
  const [RADISH, PLANT] = ['DZ-BT17/065', 'DZ-BT06/T01'];

  test('is never the one of the unit itself: Splash Radish', () => {
    const lanes = (['FL', 'BL', 'BC'] as const).map((circle) => {
      const t = scenario({ me: { V: G3, hand: [RADISH], soul: 1 } })
        .call(RADISH, circle)
        .yes();
      return [t.asking.kind, t.me.at('FL'), t.me.at('BL'), t.me.at('BC')];
    });
    expect(lanes).toEqual([
      ['main', RADISH, PLANT, null],
      ['main', PLANT, RADISH, null],
      ['main', null, null, RADISH],
    ]);
  });
  test('and so Trapeziumbase Sorceress calls Ellipsewand Sorceress without a question', () => {
    const [BASE, WAND] = ['DZ-BT11/056', 'DZ-BT11/096'];
    const t = scenario({ me: { V: G3, hand: [BASE], damage: 1, drop: [WAND] } })
      .call(BASE, 'BR')
      .yes();
    expect([t.asking.kind, t.me.at('FR'), t.me.at('BR')]).toEqual(['main', WAND, BASE]);
  });
});

describe('a unit that is gone still has the circle and the column where it was last (11.13.1)', () => {
  test('Thegrea retires a unit, and then the rest of its column', () => {
    const [THEGREA, OTHER] = ['D-BT05/011', 'D-BT05/010'];
    const me = { V: THEGREA, FL: G1, FR: G1, soul: [OTHER] };
    const t = scenario({ me, opp: { V: G3, FL: G2, BL: G1, FR: G1 } })
      .act(THEGREA)
      .pick('FL');
    expect([t.opp.at('FL'), t.opp.at('BL'), t.opp.at('FR')]).toEqual([null, null, G1]);
  });
  test.each<[from: 'BC' | 'FL', drawn: number]>([
    ['BC', 1],
    ['FL', 0],
  ])('Pacifica goes into soul from %s, and draws %i', (from, drawn) => {
    const PACIFICA = 'D-LBT04/006';
    const t = scenario({ me: { V: PACIFICA, [from]: PACIFICA }, opp: { V: G3 } });
    t.battle().attack(from, 'V').until('option').yes().until('battle', 'main');
    expect([t.me.zone('soul'), t.me.count('hand')]).toEqual([[PACIFICA], drawn]);
  });
  test('Spinze leaves a Plant token where it was', () => {
    const [SPINZE, CLAUDINE] = ['DZ-BT15/037', 'D-SS12/079'];
    const t = scenario({ me: { V: CLAUDINE, FL: SPINZE, damage: 1 }, opp: { V: G3 } });
    t.battle().attack('FL', 'V').until('option').yes();
    expect([t.me.at('FL'), t.me.zone('drop')]).toEqual(['DZ-BT06/T01', [SPINZE]]);
  });
  test('Wienappro retires, and takes the unit in front back to hand', () => {
    const [WIENAPPRO, ASTURM] = ['DZ-SS08/024', 'DZ-TD03/001'];
    const t = scenario({ me: { V: ASTURM, FL: G3, BL: WIENAPPRO }, opp: { V: G3 } });
    t.battle().attack('FL', 'V', true).until('option').yes().pick(G3);
    expect([t.me.at('FL'), t.me.at('BL'), t.me.zone('hand')]).toEqual([null, null, [G3]]);
  });
  // For a moment both are there (6.2.3.3), which is not enough where the text says "another (RC)".
  test.each([
    ['Staticrack Dragon strengthens', 'D-BT08/018', G1, 13_000],
    ['Nebirona does not strengthen', 'D-LBT04/074', 'D-LBT04/035', 8000],
  ])('%s the unit that takes its circle', (_, id, successor, power) => {
    const place = (circle: RearCircle): number =>
      scenario({ me: { V: G3, FL: id, hand: [successor] } })
        .call(successor, circle)
        .me.power(circle);
    expect([place('FL'), place('BL'), place('FR')]).toEqual([power, 13_000, 8000]);
  });
});

test('Solrairon Masques puts each card that is left where one likes, in any order', () => {
  const me = { V: 'DZ-BT06/014', damage: 1, deck: [G1, G2, G3] };
  const deck = (...sunk: string[]): Scenario =>
    scenario({ me, opp: { V: G3, hand: [G0] } })
      .battle()
      .attack('V', 'V')
      .yes()
      .pick(...sunk);
  const two = deck(G1, G2).until('guard').me.zone('deck');
  expect([two[0], ...two.slice(-2)]).toEqual([G3, G1, G2]);

  const none = deck();
  none.answer({ kind: 'arrange', cards: none.expect('arrange').cards.toReversed() });
  expect(none.me.zone('deck').slice(0, 3)).toEqual([G3, G2, G1]);
});

test('only a card from hand or from the field is given up, so only there one is suggested', () => {
  const [ALSEADIRAN, PHILANDER, PATH_OF_CHAIN] = ['D-BT04/091', 'D-BT13/015', 'D-BT11/FR03'];
  const asked = (id: string, me: SideSetup = {}) => {
    const { intent, verb, suggest } = scenario({ me: { V: G3, hand: [id, G1, G2], ...me } })
      .call(id, 'FL')
      .expect('cards');
    return [intent, verb, suggest.length];
  };
  expect(asked(ALSEADIRAN)).toEqual(['lose', 'Discard', 1]);
  expect(asked(PHILANDER)).toEqual(['arrange', 'Discard', 0]);
  expect(asked(PATH_OF_CHAIN, { drop: [PATH_OF_CHAIN] })).toEqual(['arrange', 'To soul', 0]);
});

describe('a question says what becomes of the card', () => {
  test('which is taken if it is revealed on its way to the hand', () => {
    const OSELARGEST = 'DZ-TD02/001';
    const t = scenario({ me: { V: OSELARGEST, damage: 1, deck: [OSELARGEST] } }).act('V');
    expect(t.expect('cards')).toMatchObject({ verb: 'Take', intent: 'gain' });
  });
  test('or only revealed', () => {
    const [BLIORVIS, G4] = ['D-BT13/002', 'DZ-SS02/017'];
    const t = scenario({ me: { V: G3, hand: [BLIORVIS, G4] } }).call(BLIORVIS, 'FL');
    expect(t.expect('cards')).toMatchObject({ verb: 'Reveal', intent: 'arrange' });
  });
});

describe.each([
  ['is still there', false],
  ['has left', true],
])('"at the end of that turn, …" comes true if the unit that the text spoke of before %s', (_, leaves) => {
  test('Feline Whim, Vuja is retired', () => {
    const VUJA = 'DZ-BT13/054';
    const t = scenario({ me: { V: 'DZ-BT04/016', BL: VUJA, FL: G1, hand: [G2] } })
      .act('BL')
      .pick('FL');
    if (leaves) t.call(G2, 'FL');
    t.endTurn();
    expect([t.me.at('FL'), t.me.at('BL')]).toEqual([leaves ? G2 : G1, null]);
  });
  test('Reception of the Famed Demonic Mansion comes back to hand', () => {
    const RECEPTION = 'D-BT11/FR16';
    const t = scenario({ me: { hand: [RECEPTION, G2, G1, G0], FL: G1 } })
      .play(RECEPTION)
      .no()
      .pick('FL');
    if (leaves) t.call(G2, 'FL');
    t.endTurn().yes().pick(G1);
    expect(t.me.zone('hand')).toContain(RECEPTION);
  });
  test('Sword Saint Knight Dragon Emperor, Gramgrace Sieg draws a card', () => {
    // Tanya, whose [Soul-Blast 1] takes the unit that Sieg has put into soul
    const TANYA = 'D-BT02/029';
    const me = { V: 'DZ-BT06/013', BC: G1, FL: TANYA, BL: G0, soul: 1, deck: [G2] };
    const t = scenario({ me, opp: { V: G3 } })
      .act('V')
      .battle()
      .attack('BC', 'V');
    expect(t.me.zone('soul')).toEqual([G1]);
    t.attack('FL', 'V');
    if (leaves) t.yes();
    else t.no();
    expect(t.me.count('soul')).toBe(leaves ? 0 : 1);
    expect(t.endTurn().me.zone('hand')).toEqual([G2]);
  });
});

describe("a unit of the opponent's moves to a circle that is open on the opponent's side", () => {
  const CONFLICT = 'DZ-BT15/069';
  test.each([
    ['although the same one is taken on yours', { FL: G1 }, { FR: G1 }, [G2, G1]],
    ['but does not trade places with another unit', {}, { FL: G1, FR: G1 }, [G1, G1]],
  ])('%s: Conflict Dragon', (_, mine, theirs, front) => {
    const me = { V: 'DZ-BT12/002', FR: CONFLICT, ...mine };
    const t = scenario({ me, opp: { BL: G2, ...theirs } })
      .act('FR')
      .until('main');
    expect([t.opp.at('FL'), t.opp.at('FR')]).toEqual(front);
  });
  test('which the player of the ability chooses: Wolvrica', () => {
    const WOLVRICA = 'DZ-LBT02/066';
    const me = { V: G3, hand: [WOLVRICA], damage: 1 };
    const t = scenario({ me, opp: { FL: G2, BL: G1, BR: G1 } })
      .call(WOLVRICA, 'FR')
      .yes();
    const { side, of, circles } = t.expect('circle');
    expect([side, of, circles]).toEqual([0, 1, ['FR', 'BC']]);
    expect(t.to('BC').opp.at('BC')).toBe(G2);
  });
});

describe('"it also gets …" speaks of the unit that got something before, not of a card chosen in between', () => {
  test('Regrain Researcher, Hendrina discards a card and gets [Power] +2000 more', () => {
    const me = { V: 'D-BT01/009', BC: 'DZ-BT13/042', soul: 1, deck: [G0, G1, G2] };
    const t = scenario({ me, opp: { V: G3, hand: [G1] } }).battle();
    const before = t.me.power('BC');
    t.attack('V', 'V', true).yes().pick(G1);
    expect(t.me.power('BC') - before).toBe(7000);
  });
  test('Dancing Princess of Resonating Rock, Crushuna chooses two orders and gets [Power] +5000 more', () => {
    const order = ['D-BT01/043', 'D-BT01/043'];
    const me = { V: G3, FL: 'DZ-BT10/003', order };
    const t = scenario({ me, opp: { V: G3, hand: [G1] } })
      .battle()
      .attack('FL', 'V');
    expect(t.until('guard').me.power('FL')).toBe(15_000);
  });
});

test('"that token unit" is the one that took the place of the unit: Peti Cute, Suloine', () => {
  const me = { V: 'DZ-BT10/016', FL: 'DZ-BT11/040', soul: 1, energy: 3, deck: [G1] };
  const t = scenario({ me }).act('V').choose(1).to('FL').yes();
  expect([t.me.energy, t.me.zone('hand')]).toEqual([0, [G1]]);
  // 5000, +5000 by Tuarina, +10000 by Suloine
  expect(t.me.power('FL')).toBe(20_000);
});

test.each([
  ['Advent Stroke, Shedael', 'D-LBT01/041', G1, 2],
  ['Brainy Player, Bibbuel', 'D-LBT01/032', 'D-PR/802', 1],
])('%s gives grade +1 to a card in bind for the turn', (_, id, bound, grade) => {
  const t = scenario({ me: { V: G3, FL: id, bind: [bound], soul: 1, damage: 1 } })
    .act('FL')
    .pick(bound);
  const { game } = t.match;
  const [card] = game.s.players[0].bind;
  expect(game.grade(card!)).toBe(grade);
  t.endTurn();
  expect(game.grade(card!)).toBe(grade - 1);
});

describe('a card that has moved on is not the retired or discarded one any more', () => {
  test('Jewel Blaze Orb of Regeneration does not take a retired card out of soul', () => {
    // Lucca: "When this unit is retired from (RC) …, you may put this card into soul."
    const [ORB, LUCCA] = ['DZ-BT12/077', 'D-LBT04/040'];
    const taken = ['soul', 'hand'].map((into) => {
      const me = { V: 'D-LTD01/001', FL: LUCCA, energy: 3, order: [ORB] };
      const t = scenario({ active: 'opp', me, opp: { V: 'D-BT01/002', FL: G1, FR: G1 } }).act('V');
      t.first(into === 'soul' ? LUCCA : ORB).yes();
      if (t.asking.kind === 'option') t.yes();
      return [t.me.zone('soul'), t.me.zone('hand')];
    });
    expect(taken).toEqual([
      [[LUCCA], []],
      [[], [LUCCA]],
    ]);
  });
  test('Brilliant Dragon, Bradiark does not take a discarded card out of soul', () => {
    // Torino Scale Dragon: "When this card is discarded from hand …, you may put this card into soul."
    const TORINO = 'DZ-BT17/024';
    const me = { FL: 'DZ-BT03/065', FR: 'DZ-SS01/008', hand: [TORINO], soul: [G1], energy: 3 };
    const t = scenario({ me }).act('FL').first(TORINO).yes();
    if (t.asking.kind === 'option') t.yes();
    expect([t.me.zone('soul').includes(TORINO), t.me.zone('hand').includes(TORINO)]).toEqual([true, false]);
  });
});
