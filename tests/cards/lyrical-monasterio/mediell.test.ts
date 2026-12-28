import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, scenario } from '../../support/scenario.ts';

const FONDANT = 'D-LBT03/005';
const CONSTELLATE = 'DZ-LBT01/003';
const ALISE = 'D-LBT03/011';
const PHYLLIS = 'D-LBT03/022';
const NINON = 'D-LBT03/036';
const ASTRID = 'D-LBT03/043';
const LUELLA = 'D-LBT03/053';
const KRISJE = 'D-LBT03/056';
const SMILES = 'D-LBT03/070';
const SHELTERED = 'D-LBT03/079';
const NOELIA = 'D-LBT04/023';
const RUSIETY = 'D-PR/1114';
const JULIANA = 'D-SS05/029';
const LUKCLUNA = 'DZ-LBT01/020';
const LIVORA = 'DZ-SS01/Re33';
const TRIGGER = 'D-LBT01/103';
const SENTINEL = 'D-LBT01/047';

describe('Fondant Solace, Mediell', () => {
  test('takes a normal unit and calls a card from the drop zone with +1 critical', () => {
    const t = scenario({ me: { V: FONDANT, drop: [G2], damage: 2, deck: [G0] } });
    t.act('V').to('FL');
    expect(t.me.zone('hand')).toEqual([G0]);
    expect([t.me.at('FL'), t.me.critical('FL'), t.me.faceUpDamage]).toEqual([G2, 2, 0]);
  });

  test('recovers damage for a trigger unit, which stays on the deck', () => {
    const t = scenario({ me: { V: FONDANT, drop: [G2], damage: 2, deck: [TRIGGER] } });
    t.act('V').to('FL');
    expect([t.me.critical('FL'), t.me.faceUpDamage]).toEqual([1, 1]);
    expect(t.me.zone('deck')[0]).toBe(TRIGGER);
    expect(t.me.count('hand')).toBe(0);
  });

  test('does nothing more when the card is an order', () => {
    const t = scenario({ me: { V: FONDANT, drop: [G2], damage: 2, deck: ['D-LBT02/011'] } });
    t.act('V').expect('main');
    expect([t.me.count('drop'), t.me.count('hand')]).toEqual([1, 0]);
  });
});

test('Mediell may choose an order in the drop zone, which cannot be called', () => {
  const SWEET = 'D-LBT02/011';
  const t = scenario({
    me: { V: FONDANT, FL: G2, drop: [SWEET, G1], damage: 2, deck: [G0] },
  });
  t.act('V').pick(SWEET).expect('main');
  expect([t.me.zone('hand'), t.me.zone('drop')]).toEqual([[G0], [SWEET, G1]]);
});

describe('Constellate Solace, Mediell', () => {
  test('calls first, then draws a normal unit for more critical', () => {
    const t = scenario({
      me: { V: CONSTELLATE, FR: G2, drop: [G2], damage: 1, soul: 1, deck: [G0] },
    });
    // The card that paid for it could be called just as well.
    t.act('V').pick(G2).to('FL');
    expect([t.me.critical('FL'), t.me.zone('hand')]).toEqual([2, [G0]]);
    const trigger = scenario({
      me: { V: CONSTELLATE, drop: [G2], damage: 1, soul: 1, deck: [TRIGGER] },
    });
    trigger.act('V').pick(G2).to('FL');
    expect([trigger.me.critical('FL'), trigger.me.count('hand')]).toEqual([1, 0]);
  });

  test('strengthens the front row on your turn while a grade 3 Mediell is in the drop zone', () => {
    const me = { V: CONSTELLATE, FL: G2, BL: G1, drop: [FONDANT] };
    const t = scenario({ me });
    expect([t.me.power('V'), t.me.power('FL'), t.me.power('BL')]).toEqual([18_000, 15_000, 8000]);
    expect(scenario({ me, active: 'opp' }).me.power('V')).toBe(13_000);
    expect(scenario({ me: { ...me, drop: [SMILES] } }).me.power('V')).toBe(13_000);
  });

  test('persona rides with Fondant Solace in both directions', () => {
    for (const [V, card] of [
      [FONDANT, CONSTELLATE],
      [CONSTELLATE, FONDANT],
    ] as const) {
      const t = scenario({ phase: 'ride', me: { V, hand: [card] } });
      t.ride(card);
      expect(t.me.count('hand')).toBe(1);
      expect(t.me.power('V')).toBe(23_000);
    }
  });
});

describe('Helpers for the vanguard', () => {
  test('Noelia makes her call two cards, and Astrid follows only once', () => {
    const t = scenario({
      me: {
        V: FONDANT,
        BC: NOELIA,
        drop: [G2, G3, ASTRID],
        damage: 3,
        deck: [G0],
      },
    });
    t.act('BC').act('V').pick(G2, G3).to('FL').to('FR').yes().to('BL');
    expect([t.me.at('FL'), t.me.at('FR'), t.me.at('BL')]).toEqual([G2, G3, ASTRID]);
    expect([t.me.critical('FL'), t.me.critical('FR'), t.me.critical('BL')]).toEqual([2, 2, 1]);
    t.expect('main');
  });

  test('Astrid does not answer the call that takes her own circle', () => {
    const t = scenario({
      me: { V: FONDANT, FL: ASTRID, drop: [G2], damage: 3, deck: [G0] },
    });
    t.act('V').to('FL').expect('main');
    expect([t.me.at('FL'), t.me.zone('drop')]).toEqual([G2, [ASTRID]]);
  });

  test('Phyllis turns the cost of either Mediell into one Counter-Blast', () => {
    const fondant = scenario({
      me: { V: FONDANT, BL: PHYLLIS, BR: PHYLLIS, drop: [G2], damage: 1, soul: 4 },
    });
    expect(fondant.canAct('V')).toBe(false);
    fondant.act('BL').pick(G1, G1);
    expect(fondant.me.power('V')).toBe(18_000);
    fondant.act('BR').act('V').pick(G2).to('FL');
    // Used twice, it is still one Counter-Blast.
    expect(fondant.me.faceUpDamage).toBe(0);
    // Both of them watched a unit return from the drop zone.
    expect([fondant.me.power('BL'), fondant.me.power('BR')]).toEqual([13_000, 13_000]);
    const constellate = scenario({
      me: { V: CONSTELLATE, BL: PHYLLIS, drop: [G2], damage: 1, soul: 2 },
    });
    constellate.act('BL').act('V').pick(G2).to('FL');
    expect(constellate.me.at('FL')).toBe(G2);
  });

  test('Livora makes trigger units count as normal ones on the turn she is placed', () => {
    const t = scenario({
      me: { V: FONDANT, hand: [LIVORA], drop: [G2], damage: 4, deck: [TRIGGER, TRIGGER] },
      opp: { hand: 0 },
    });
    t.call(LIVORA, 'BL').act('V').to('FL');
    expect(t.me.zone('hand')).toEqual([TRIGGER]);
    expect([t.me.critical('FL'), t.me.power('FL')]).toEqual([2, 15_000]);
    // Drive checks still see a trigger.
    t.battle().attack('V', 'V').expect('trigger');
    const later = scenario({
      me: { V: FONDANT, BL: LIVORA, drop: [G2], damage: 2, deck: [TRIGGER] },
    });
    later.act('V').to('FL');
    expect(later.me.zone('hand')).toEqual([]);
  });
});

test('Alise attacks again after Mediell, but only on the turn Mediell brought her back', () => {
  const t = scenario({
    me: { V: FONDANT, drop: [ALISE], damage: 2, soul: 1, deck: [G0] },
    opp: { hand: 1 },
  });
  t.act('V').to('FL').battle().attack('FL', 'V');
  expect(t.me.power('FL')).toBe(15_000);
  t.noGuard().attack('V', 'V').noGuard().yes();
  expect(t.me.rested('FL')).toBe(false);
  const normal = scenario({ me: { V: FONDANT, hand: [ALISE], soul: 1 }, opp: { hand: 0 } });
  normal.call(ALISE, 'FL').battle().attack('FL', 'V').attack('V', 'V').until('main', 'option');
  expect(normal.asking.kind).toBe('main');
});

describe('The top card of the deck', () => {
  test('Ninon and Luella may put it into the soul, Cukkrovi may discard it, Juut may sink it', () => {
    const [CUKKROVI, JUUT] = ['DZ-LBT01/054', 'D-LBT03/092'];
    const t = scenario({
      me: {
        V: FONDANT,
        FR: LUELLA,
        BR: JUUT,
        hand: [NINON, CUKKROVI],
        damage: 1,
        deck: [G0, G1, G2, G3, TRIGGER],
      },
    });
    t.call(NINON, 'BL').pick(G0);
    expect(t.expect('cards').among).toHaveLength(1);
    t.pick();
    t.call(CUKKROVI, 'FL').pick(G1);
    expect(t.me.power('FL')).toBe(15_000);
    t.act('FR').pick(G2);
    expect(t.me.power('FR')).toBe(18_000);
    t.act('BR').pick(G3).pick('V');
    expect(t.me.power('V')).toBe(18_000);
    expect(t.me.zone('soul').toSorted()).toEqual([G0, G2, JUUT]);
    expect(t.me.zone('drop')).toEqual([G1]);
    expect([t.me.zone('deck')[0], t.me.zone('deck').at(-1)]).toEqual([TRIGGER, G3]);
  });

  test('leaving it there costs nothing and gives nothing', () => {
    const CUKKROVI = 'DZ-LBT01/054';
    const t = scenario({ me: { V: FONDANT, hand: [CUKKROVI], deck: [G0] } });
    t.call(CUKKROVI, 'FL').pick();
    expect([t.me.power('FL'), t.me.zone('deck')[0]]).toEqual([10_000, G0]);
  });

  test('Making Smiles Bloom keeps one of three', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: SMILES, ride: [FONDANT], hand: [G2], deck: [G0, G3, TRIGGER] },
    });
    t.ride(FONDANT).pick(G3);
    expect(t.me.zone('deck')[0]).toBe(G3);
    expect(t.me.zone('drop')).toEqual([G2, G0, TRIGGER]);
  });
});

test('Sheltered Girl calls a unit from the drop zone, resting if a trigger lies on top', () => {
  const ride = (top: string) => {
    const t = scenario({
      phase: 'ride',
      me: { V: SHELTERED, ride: [SMILES], hand: [G2], deck: [top] },
    });
    return t.ride(SMILES).pick(G2).to('FL').me.rested('FL');
  };
  expect(ride(G1)).toBe(false);
  expect(ride(TRIGGER)).toBe(true);
});

describe('Other friends of Mediell', () => {
  test('Rusiety takes one of two cards and stands up when Mediell attacks', () => {
    const t = scenario({
      me: { V: FONDANT, hand: [RUSIETY], damage: 1, energy: 3, deck: [G0, G3] },
      opp: { hand: 1 },
    });
    t.call(RUSIETY, 'FL').yes().pick(G3).choose(1);
    expect([t.me.zone('hand'), t.me.zone('drop')]).toEqual([[G3], [G0]]);
    t.battle().attack('FL', 'V').noGuard().attack('V', 'V').yes();
    expect(t.me.rested('FL')).toBe(false);
  });

  test('Lukcluna shows two normal units, keeps one and discards the other', () => {
    const t = scenario({
      me: {
        V: FONDANT,
        hand: [LUKCLUNA],
        damage: 1,
        energy: 3,
        deck: [TRIGGER, SENTINEL, ALISE, KRISJE, TRIGGER, TRIGGER, TRIGGER, NINON],
      },
    });
    t.call(LUKCLUNA, 'BL').yes();
    expect(t.expect('cards').from).toHaveLength(2);
    t.pick(ALISE, KRISJE).pick(KRISJE);
    expect([t.me.zone('hand'), t.me.zone('drop')]).toEqual([[KRISJE], [ALISE]]);
  });

  test('Caperatt calls from the drop zone, where Krisje brings +5000', () => {
    const CAPERATT = 'D-LBT04/057';
    const t = scenario({ me: { V: FONDANT, hand: [CAPERATT], drop: [KRISJE], damage: 1, soul: 1 } });
    t.call(CAPERATT, 'BL').yes().pick(KRISJE).to('FL');
    expect([t.me.power('V'), t.me.power('FL')]).toEqual([18_000, 18_000]);
    // The card that pays for it is in the drop zone by then, and may be the only one there.
    const early = scenario({ me: { V: SMILES, hand: [CAPERATT], damage: 1, soul: [SHELTERED] } });
    early.call(CAPERATT, 'BL').yes().to('FL');
    expect(early.me.at('FL')).toBe(SHELTERED);
  });

  test('Juliana strengthens another Friend, wherever that column is', () => {
    const t = scenario({
      me: { V: FONDANT, FL: G2, BL: JULIANA, BC: JULIANA, FR: G2 },
      opp: { hand: 1 },
    });
    t.battle().attack('FL', 'V', true);
    const offered = t.expect('cards').from.map((u) => t.match.game.card(u).circle);
    expect(offered.toSorted()).toEqual(['BC', 'FL', 'V']);
    t.pick('V');
    expect(t.me.power('V')).toBe(18_000);
  });

  test('Ailu guards Mediell better than anyone else', () => {
    const AILU = 'D-LBT03/072';
    const guard = (target: 'V' | 'FL') => {
      const t = scenario({
        active: 'opp',
        phase: 'battle',
        me: { V: FONDANT, FL: G2, hand: [AILU, G1] },
        opp: { FL: G3 },
      });
      t.attack('FL', target).guard(AILU);
      return t.me.shield;
    };
    expect([guard('V'), guard('FL')]).toEqual([10_000, 5000]);
  });
});
