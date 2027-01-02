import { describe, expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const DREAM = 'D-LBT03/007';
const GLISTENING = 'DZ-LBT01/004';
const SUMMER = 'D-LBT03/062';
const SHOPPING = 'D-LBT03/085';
const SET_UP = 'D-LBT03/108';
const FLOWER = 'D-LBT03/050';
const SNEEZE = 'DZ-SS08/Re37';
const SHY = 'D-LBT03/015';
const STARSONG = 'DZ-LBT01/012';
const RFERICA = 'DZ-LBT01/056';
const MILAGROS = 'D-LBT04/021';
const ENTHOUZ = 'D-PR/1277';
const HIZUMI = 'D-LBT04/052';
const SAKURA = 'D-BT10/EX01';
const ELITE = 'D-BT10/EX02';
const IDOL = 'D-BT10/EX03';
const SUISEI = 'D-BT10/EX04';
const MICOMET = 'D-BT10/EX05';

describe('First to Head Towards a Dream! Michu', () => {
  test('draws a card and calls or discards one, but only with "All Set Up!"', () => {
    const t = scenario({ me: { V: DREAM, order: [SET_UP], hand: [G2], damage: 2 } });
    t.act('V').pick(G2).choose(0).to('FL');
    expect(t.me.at('FL')).toBe(G2);
    expect(t.canAct('V')).toBe(false);
    const discards = scenario({ me: { V: DREAM, order: [SET_UP], hand: [FLOWER], damage: 1 } });
    discards.act('V').pick(FLOWER);
    expect(discards.me.zone('drop')).toEqual([FLOWER]);
    // Riefa may go into the soul when she is discarded.
    const riefa = scenario({ me: { V: DREAM, order: [SET_UP], hand: ['DZ-LBT02/040'], damage: 1 } });
    riefa.act('V').pick('DZ-LBT02/040').choose(1).yes();
    expect(riefa.me.zone('soul')).toEqual(['DZ-LBT02/040']);
    expect(scenario({ me: { V: DREAM, damage: 1 } }).canAct('V')).toBe(false);
  });

  test('fires her Cannonball at a rear-guard when she attacks the vanguard', () => {
    const board = { me: { V: DREAM, soul: 2 }, opp: { FL: G1, hand: 1 } };
    const t = scenario(board);
    t.battle().attack('V', 'V').yes();
    expect(t.opp.at('FL')).toBeNull();
    expect(t.me.power('V')).toBe(18_000);
    scenario(board).battle().attack('V', 'FL').expect('guard');
  });
});

describe('Flower Cannonball', () => {
  test('changes the Cannonball ability for the turn, whatever Michu attacks', () => {
    const t = scenario({
      me: { V: DREAM, FL: G2, FR: G2, order: [FLOWER, FLOWER], soul: 2 },
      opp: { FL: G1, hand: 1 },
    });
    // The second one cannot add another ability.
    t.act(FLOWER).act(FLOWER).battle().attack('V', 'FL').yes();
    expect([t.me.power('V'), t.me.power('FL'), t.me.power('FR')]).toEqual([23_000, 20_000, 20_000]);
    t.expect('guard');
    expect(t.me.count('soul')).toBe(0);
    expect(t.me.zone('drop').filter((id) => id === FLOWER)).toHaveLength(2);
  });

  test.each([DREAM, GLISTENING, SAKURA])('leaves nothing of the printed one (%s)', (V) => {
    const t = scenario({ me: { V, FL: G2, order: [FLOWER], soul: 2 }, opp: { FL: G1, hand: 1 } });
    t.act(FLOWER).battle().attack('V', 'V').yes().expect('guard');
    expect([t.me.count('soul'), t.me.power('FL'), t.opp.at('FL')]).toEqual([0, 20_000, G1]);
  });

  test('is free when Glistening Mood has made her Cannonball cheaper', () => {
    const t = scenario({
      me: { V: GLISTENING, FL: G2, FR: G2, order: [FLOWER], soul: [DREAM] },
      opp: { hand: 1 },
    });
    t.act(FLOWER).act('V').battle().attack('V', 'V').yes();
    expect(t.me.power('FL')).toBe(20_000);
  });

  test('draws a card whether it is played or loaded', () => {
    const t = scenario({ me: { V: DREAM, hand: [FLOWER, FLOWER], order: [SET_UP], damage: 1 } });
    t.play(FLOWER);
    expect(t.me.zone('hand')).toEqual([FLOWER, G1]);
    t.act(SET_UP).pick(FLOWER);
    expect(t.me.zone('order')).toEqual([SET_UP, FLOWER, FLOWER]);
    expect(t.me.zone('hand')).toEqual([G1, G1]);
    expect(t.me.count('soul')).toBe(1);
    expect(t.canAct(SET_UP)).toBe(false);
  });
});

test('Beware The Sneeze of Fireworks keeps a rear-guard from intercepting and from standing up', () => {
  const t = scenario({
    me: { V: DREAM, FL: G2, order: [SNEEZE] },
    opp: { FL: G2, FR: G2, hand: 1, rested: ['FL', 'FR'] },
  });
  t.act(SNEEZE).pick('FL').pick('FL');
  expect(t.me.power('FL')).toBe(20_000);
  t.battle().attack('V', 'V');
  expect(t.expect('guard').intercept).toEqual([t.opp.uid('FR')]);
  t.until('main').expect('main', 'opp');
  expect([t.opp.rested('FL'), t.opp.rested('FR')]).toEqual([true, false]);
  // It only lasts through that turn.
  t.endTurn().until('main').expect('main', 'me');
  t.endTurn().until('main').expect('main', 'opp');
  expect(t.opp.rested('FL')).toBe(false);
});

describe('The ride line', () => {
  test('puts "All Set Up!" in place, which brings Noqno out of the drop zone', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: 'D-LBT03/094', ride: [SHOPPING], hand: [SHY], deck: [G1, G1, SET_UP] },
    });
    t.ride(SHOPPING, SHY).first(SHOPPING).pick(SET_UP).first(SHY).yes();
    expect(t.me.zone('order')).toEqual([SET_UP]);
    expect(t.me.at('BC')).toBe(SHY);
    expect(t.me.count('soul')).toBe(0);
  });

  test('looks through the whole deck even if "All Set Up!" is not there', () => {
    const t = scenario({ phase: 'ride', me: { V: 'D-LBT03/094', ride: [SHOPPING], hand: 1 } });
    t.ride(SHOPPING).first(SHOPPING);
    const { from, among } = t.expect('cards');
    expect([from.length, among.length]).toEqual([0, 20]);
    t.pick().expect('main');
    expect(t.me.count('order')).toBe(0);
  });

  test('finds a Noqno or Cannonball card, and Enthouz passes for a Noqno in the deck', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: SHOPPING, ride: [SUMMER], hand: 1, deck: [G1, ENTHOUZ, SNEEZE, MILAGROS, DREAM] },
    });
    t.ride(SUMMER);
    const offered = t.ids(t.expect('cards').from);
    expect(offered).toEqual([ENTHOUZ, SNEEZE]);
  });
});

describe('Shy Vocal, Noqno', () => {
  test('takes the place of a Michu who has attacked, and gives it back at the end of the turn', () => {
    const t = scenario({
      me: { V: DREAM, BC: SHY, FL: HIZUMI, hand: 1, damage: 1, soul: 1 },
      opp: { hand: 0 },
    });
    t.battle().attack('V', 'V', true).yes().pick(G1);
    expect([t.me.at('V'), t.me.at('BC')]).toEqual([SHY, DREAM]);
    // Whoever enters or leaves the vanguard circle arrives standing.
    expect([t.me.rested('V'), t.me.rested('BC')]).toEqual([false, false]);
    // The soul stays where it is, and Noqno checks one card.
    expect(t.me.count('soul')).toBe(1);
    const hand = t.me.count('hand');
    t.attack('V', 'V').until('battle', 'main');
    expect(t.me.count('hand')).toBe(hand + 1);
    t.until('main').expect('main', 'opp');
    expect([t.me.at('V'), t.me.at('BC')]).toEqual([DREAM, SHY]);
    expect([t.me.rested('V'), t.me.rested('BC')]).toEqual([false, false]);
  });

  test('stays in the back row against a vanguard below grade 3 and for another vanguard', () => {
    const play = (V: string, opp: string) =>
      scenario({ me: { V, BC: SHY, FL: G2, hand: 1, damage: 1 }, opp: { V: opp } })
        .battle()
        .attack('V', 'V', true)
        .until('option', 'battle').asking.kind;
    expect(play(DREAM, G3)).toBe('option');
    expect(play(DREAM, G2)).toBe('battle');
    expect(play(G3, G3)).toBe('battle');
  });
});

describe('hololive', () => {
  test('rides up as Michu, and finds what she finds', () => {
    const t = scenario({
      phase: 'ride',
      turn: 2,
      me: { V: MICOMET, ride: [IDOL], hand: [SUISEI], deck: [G1, SET_UP, G2] },
    });
    // The card for going second, "All Set Up!", and Suisei out of the drop zone for it
    t.ride(IDOL, SUISEI).first(IDOL).pick(SET_UP).until('main');
    expect([t.me.zone('order'), t.me.at('BC'), t.me.count('soul')]).toEqual([[SET_UP], SUISEI, 0]);
    expect(t.me.count('hand')).toBe(1);
    const u = scenario({
      phase: 'ride',
      me: { V: IDOL, hand: [ELITE], deck: [G1, SHY, SUISEI, SNEEZE, DREAM] },
    });
    expect(u.ride(ELITE).ids(u.expect('cards').from)).toEqual([SHY, SUISEI, SNEEZE]);
  });

  test('Sakura Miko does what Michu does, and riding one on the other is a persona ride', () => {
    const t = scenario({
      me: { V: SAKURA, order: [SET_UP], hand: [G2], damage: 1, soul: 2 },
      opp: { FL: G1, hand: 1 },
    });
    t.act('V').pick(G2).choose(0).to('FL').battle().attack('V', 'V').yes();
    expect([t.me.at('FL'), t.opp.at('FL'), t.me.power('V')]).toEqual([G2, null, 18_000]);
    for (const [V, next] of [
      [SAKURA, DREAM],
      [DREAM, SAKURA],
    ] as const)
      expect(
        scenario({ phase: 'ride', me: { V, hand: [next] } })
          .ride(next)
          .until('main')
          .me.power('V'),
      ).toBe(23_000);
  });

  test('Suisei trades places with the vanguard until the turn ends', () => {
    const t = scenario({ me: { V: SAKURA, BC: SUISEI, hand: 1, damage: 1 }, opp: { hand: 0 } });
    t.battle().attack('V', 'V', true).yes().pick(G1);
    expect([t.me.at('V'), t.me.at('BC'), t.me.rested('V')]).toEqual([SUISEI, SAKURA, false]);
    t.endTurn().until('main');
    expect([t.me.at('V'), t.me.at('BC')]).toEqual([SAKURA, SUISEI]);
    const other = scenario({ me: { V: G3, BC: SUISEI, hand: 1, damage: 1 }, opp: { hand: 0 } });
    expect(other.battle().attack('V', 'V', true).asking.kind).not.toBe('option');
  });
});

describe('Glistening Mood, Michu', () => {
  test('activates persona ride when ridden on First to Head Towards a Dream', () => {
    const t = scenario({ phase: 'ride', me: { V: DREAM, hand: [GLISTENING], drop: [SHY] } });
    t.ride(GLISTENING).choose(0).pick(SHY);
    expect(t.me.zone('hand')).toEqual([SHY, G1]);
    expect(t.me.power('V')).toBe(23_000);
  });

  test('turns back into her at the end of the turn, resting', () => {
    const t = scenario({
      me: { V: GLISTENING, soul: [DREAM, G1] },
      opp: { FL: G1, FR: G1, hand: 1 },
    });
    t.act('V').pick('FL').battle().attack('V', 'V').yes();
    // No Soul-Blast was needed.
    expect([t.opp.at('FL'), t.opp.at('FR')]).toEqual([null, null]);
    expect(t.me.power('V')).toBe(23_000);
    t.until('main').expect('main', 'opp');
    expect(t.me.at('V')).toBe(DREAM);
    expect(t.me.rested('V')).toBe(true);
    expect(t.me.zone('soul')).toEqual([G1, GLISTENING]);
  });

  test('still turns back when Noqno has taken her place in between', () => {
    const t = scenario({
      me: { V: GLISTENING, BC: SHY, soul: [DREAM], hand: 1, damage: 1 },
      opp: { hand: 0 },
    });
    // First her Cannonball, which is free, then Noqno.
    t.act('V').battle().attack('V', 'V').yes().yes().pick(G1);
    expect(t.me.at('V')).toBe(SHY);
    // Both changes wait for the end of the turn, and their player decides which comes first.
    t.endTurn();
    if (t.asking.kind === 'stack') t.first(SHY);
    t.until('main').expect('main', 'opp');
    expect([t.me.at('V'), t.me.at('BC')]).toEqual([DREAM, SHY]);
  });
});

describe('Rferica', () => {
  test('rides Glistening Mood from the deck with a persona ride on a turn without another ride', () => {
    const t = scenario({ me: { V: DREAM, FL: RFERICA, deck: [GLISTENING] } });
    t.act('FL').pick(GLISTENING).until('main');
    expect([t.me.at('V'), t.me.power('V')]).toEqual([GLISTENING, 23_000]);
    expect(t.me.rested('V')).toBe(false);
  });

  test('gives no second persona ride after one in the ride phase', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: DREAM, FL: RFERICA, hand: [DREAM], deck: [G1, GLISTENING] },
    });
    t.ride(DREAM).act('FL').pick(GLISTENING).until('main');
    expect(t.me.at('V')).toBe(GLISTENING);
    // Only the first +10,000.
    expect(t.me.power('V')).toBe(23_000);
    expect(t.me.count('hand')).toBe(1);
  });

  test('looks for a Cannonball while "All Set Up!" is there', () => {
    const t = scenario({
      me: { V: SUMMER, order: [SET_UP], hand: [RFERICA], energy: 3, deck: [G1, SNEEZE] },
    });
    t.call(RFERICA, 'BL').yes().pick(SNEEZE);
    expect(t.me.zone('hand')).toEqual([SNEEZE]);
  });
});

describe('Starsong Prayer, Noqno', () => {
  test('performs a drive check, but only one rear-guard may per turn', () => {
    const t = scenario({
      me: { V: DREAM, FL: STARSONG, FR: STARSONG, order: [SNEEZE], damage: 2, soul: 2 },
      opp: { hand: 0 },
    });
    t.act(SNEEZE).pick('V').act('FL').pick(G1).act('FR');
    expect([t.me.power('FL'), t.me.power('FR')]).toEqual([20_000, 20_000]);
    t.battle().attack('FL', 'V').until('battle');
    expect(t.me.count('hand')).toBe(1);
    t.attack('FR', 'V').until('battle');
    expect(t.me.count('hand')).toBe(1);
  });

  test('needs a [Glitter] Michu as vanguard', () => {
    const board = { FL: STARSONG, damage: 1, soul: 1 };
    expect(scenario({ me: { ...board, V: DREAM } }).canAct('FL')).toBe(true);
    expect(scenario({ me: { ...board, V: SUMMER } }).canAct('FL')).toBe(false);
    expect(scenario({ me: { ...board, V: G3 } }).canAct('FL')).toBe(false);
  });
});

describe('Other friends of Michu', () => {
  test('Milagros takes a Cannonball back and recovers damage once per turn', () => {
    const t = scenario({
      me: { V: DREAM, hand: [MILAGROS, MILAGROS, G1, G2], drop: [FLOWER, SNEEZE], spent: 3 },
    });
    t.call(MILAGROS, 'FL').yes().pick(G1).pick(FLOWER);
    expect(t.me.faceUpDamage).toBe(1);
    t.call(MILAGROS, 'FR').yes().pick(G2);
    expect(t.me.faceUpDamage).toBe(1);
    expect(t.me.zone('hand')).toEqual([FLOWER, SNEEZE]);
  });

  test('a fired Cannonball still counts after its card has gone back to the deck', () => {
    const VIINE = 'D-LBT03/055';
    const t = scenario({
      me: { V: DREAM, FL: VIINE, FR: MILAGROS, order: [FLOWER, SET_UP], soul: 0 },
      opp: { hand: 1 },
    });
    t.act(FLOWER).battle().attack('FL', 'V').yes();
    expect(t.me.power('FL')).toBe(23_000);
    expect(t.me.zone('deck')).toContain(FLOWER);
    t.match.game.shuffle(0);
    expect(t.me.power('FR')).toBe(20_000);
  });

  test('Hizumi boosts better once Michu has attacked, even while Michu herself attacks', () => {
    const before = scenario({ me: { V: DREAM, FL: G2, BL: HIZUMI }, opp: { hand: 1 } });
    before.battle().attack('FL', 'V', true);
    expect(before.me.power('BL')).toBe(8000);
    const during = scenario({ me: { V: DREAM, BC: HIZUMI }, opp: { hand: 1 } });
    during.battle().attack('V', 'V', true);
    expect([during.me.power('BC'), during.me.count('soul')]).toEqual([13_000, 1]);
  });

  test('Ilse and Remory reload while "All Set Up!" is there', () => {
    const [ILSE, REMORY] = ['D-LBT03/020', 'D-LBT03/035'];
    const t = scenario({
      me: {
        V: DREAM,
        FL: REMORY,
        BL: ILSE,
        order: [SET_UP],
        drop: [FLOWER],
        soul: 1,
        deck: [G1, STARSONG, ILSE, SNEEZE, GLISTENING],
      },
      opp: { hand: 0 },
    });
    t.battle().attack('FL', 'V', true);
    expect(t.me.power('FL')).toBe(15_000);
    t.first(REMORY).yes();
    expect(t.me.zone('order')).toEqual([SET_UP, FLOWER]);
    // [Glitter] units, Noqno among them, and set orders, but not another Ilse.
    t.first(ILSE);
    expect(t.ids(t.expect('cards').from)).toEqual([STARSONG, SNEEZE, GLISTENING]);
    t.pick(GLISTENING);
    expect(t.me.at('BL')).toBeNull();
    expect(t.me.zone('hand')).toContain(GLISTENING);
  });

  test('Remory can load the Cannonball that pays for her', () => {
    const t = scenario({
      me: { V: DREAM, FL: 'D-LBT03/035', order: [SET_UP], soul: [FLOWER] },
      opp: { hand: 0 },
    });
    t.battle().attack('FL', 'V').yes();
    expect([t.me.zone('order'), t.me.count('soul')]).toEqual([[SET_UP, FLOWER], 0]);
  });

  test('Enthouz fetches a Cannonball or a Michu, and guards better', () => {
    const t = scenario({
      me: { V: DREAM, hand: [ENTHOUZ], energy: 3, soul: [SUMMER], drop: [SNEEZE], order: [SET_UP] },
    });
    t.call(ENTHOUZ, 'FL').yes().choose(0).choose(0).pick(SNEEZE);
    expect(t.me.zone('hand')).toEqual([SNEEZE]);
    expect(t.me.power('FL')).toBe(15_000);
    // The last sentence only asks for a grade 3 vanguard, whoever it is.
    const elsewhere = scenario({ me: { V: G3, hand: [ENTHOUZ], energy: 3 } });
    elsewhere.call(ENTHOUZ, 'FL').expect('main');
    expect([elsewhere.me.power('FL'), elsewhere.me.energy]).toEqual([15_000, 3]);
  });

  test('Light that Shines on Solitude discards a Noqno or recovers damage', () => {
    const LIGHT = 'D-PR/166';
    const t = scenario({ me: { V: DREAM, BC: SHY, hand: [LIGHT], spent: 1, deck: [G1, STARSONG] } });
    t.play(LIGHT).choose(1);
    expect(t.me.faceUpDamage).toBe(1);
    const search = scenario({ me: { V: DREAM, hand: [LIGHT], deck: [G1, STARSONG] } });
    search.play(LIGHT).pick(STARSONG);
    expect(search.me.zone('drop')).toEqual([STARSONG, LIGHT]);
  });

  test('Cooray recovers damage when Michu calls her, and Ronovea grows with the stage set', () => {
    const [COORAY, RONOVEA] = ['D-SS05/017', 'D-LBT03/073'];
    const t = scenario({
      me: { V: DREAM, FR: RONOVEA, order: [SET_UP], hand: [COORAY], damage: 1, spent: 1, soul: 2 },
    });
    expect(t.me.power('FR')).toBe(13_000);
    t.act('V').pick(COORAY).choose(0).to('FL').yes();
    expect([t.me.power('FL'), t.me.faceUpDamage, t.me.count('soul')]).toEqual([18_000, 1, 0]);
  });
});
