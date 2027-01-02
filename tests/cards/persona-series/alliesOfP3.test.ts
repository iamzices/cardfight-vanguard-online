import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type Scenario, scenario } from '../../support/scenario.ts';
import { arcana, called, level, markers, P3, P3P, P4, personas, personasOf, token } from './support.ts';

const AKINARI = 'DZ-TBP02/009';
const PHAROS = 'DZ-TBP02/010';
const SHINJIRO = 'DZ-TBP02/033';
const TANAKA = 'DZ-TBP02/034';
const TOMOCHIKA = 'DZ-TBP02/061';
const HIRAGA = 'DZ-TBP02/062';
const FUSHIMI = 'DZ-TBP02/063';
const RYOJI = 'DZ-TBP02/064';
const IWASAKI = 'DZ-TBP02/091';
const MAIKO = 'DZ-TBP02/092';
const ODAGIRI = 'DZ-TBP02/093';
const KITAMURA = 'DZ-TBP02/094';
const SUEMITSU = 'DZ-TBP02/095';
const NISHIWAKI = 'DZ-TBP02/096';
const HASEGAWA = 'DZ-TBP02/097';
const HAYASE = 'DZ-TBP02/098';
const BEBE = 'DZ-TBP02/099';
const MIYAMOTO = 'DZ-TBP02/100';
const MUTATSU = 'DZ-TBP02/101';
const MAYA = 'DZ-TBP02/102';
const HERMES = 'DZ-TBP02/103';

test('Akinari has the opponent discard a card, for nothing with three markers', () => {
  const opp = { hand: [G1, G2] };
  const paid = called(AKINARI, 2, { damage: 1 }, opp).yes();
  paid.expect('cards', 'opp');
  paid.pick(G2);
  expect([paid.opp.zone('drop'), paid.me.faceUpDamage]).toEqual([[G2], 0]);
  const free = called(AKINARI, 3, {}, opp).pick(G2);
  expect(free.opp.zone('drop')).toEqual([G2]);
});

describe('Pharos', () => {
  const boosting = (attacker: string, n = 0): Scenario => {
    const me = { ...level(PHAROS, n), FL: attacker, BL: PHAROS };
    return scenario({ me, opp: { hand: 1 } })
      .battle()
      .attack('FL', 'V', true);
  };

  test('goes into the soul for a card after boosting a unit of P3', () => {
    const t = boosting(SHINJIRO).noGuard().yes();
    expect([t.me.at('BL'), t.me.zone('soul'), t.me.count('hand')]).toEqual([null, [PHAROS], 1]);
    expect(boosting(G2).noGuard().me.at('BL')).toBe(PHAROS);
  });

  test('boosts with 5000 more with three markers', () => {
    expect([boosting(G2, 2).attacking, boosting(G2, 3).attacking]).toEqual([18_000, 23_000]);
  });

  test('puts Thanatos for the vanguard with three markers', () => {
    const vanguard = (order: string[], V = P3, ...had: string[]): string[] => {
      const t = called(PHAROS, 0, { V, order, ...personas('V', ...had) });
      expect(t.asking.kind).toBe('main');
      return personasOf(t.me, 'V');
    };
    expect(vanguard(markers('Death', 2))).toEqual([]);
    // Its own marker is the third.
    expect(vanguard([token('SEES'), ...markers('Death', 2)], P3P)).toEqual(['Thanatos']);
    expect(vanguard(markers('Death'), P3, 'Orpheus (Male)')).toEqual(['Orpheus (Male)', 'Thanatos']);
    expect(vanguard(markers('Death'), P3, 'Thanatos')).toEqual(['Thanatos']);
    expect(vanguard(markers('Death'), P4)).toEqual([]);
  });
});

test('Tanaka retires a rear-guard for energy, and strengthens the vanguard with three markers', () => {
  const sell = (n: number): Scenario => called(TANAKA, n, { energy: 3 }, { FL: G2, BR: G1 }).yes().pick('BR');
  for (const [n, power] of [
    [2, 13_000],
    [3, 23_000],
  ] as const) {
    const t = sell(n);
    expect([t.opp.at('BR'), t.opp.at('FL'), t.me.energy, t.me.power('V')]).toEqual([null, G2, 0, power]);
  }
  const not = called(TANAKA, 3, { energy: 3 }, { FL: G2 }).no();
  expect(not.me.power('V')).toBe(13_000);
});

describe('Kenji', () => {
  /** Who can be chosen to be retired in the next turn of the opponent, and who is retired with all others. */
  const guarded = (n: number): Scenario => {
    const t = called(TOMOCHIKA, n, { FR: G2, BR: G1 }).pick('FR').endTurn().until('main');
    expect(t.active).toBe('opp');
    return t;
  };

  test('keeps a rear-guard from being chosen by the opponent', () => {
    const t = guarded(2);
    expect([t.me.has('FR', 'resist'), t.me.has('FR', 'immune'), t.me.has('BR', 'resist')]).toEqual([
      true,
      false,
      false,
    ]);
    t.endTurn().until('main');
    expect(t.me.has('FR', 'resist')).toBe(false);
  });

  test('makes it immune to the cards of the opponent with three markers', () => {
    const t = guarded(3);
    expect([t.me.has('FR', 'resist'), t.me.has('FR', 'immune')]).toEqual([true, true]);
    t.endTurn().until('main');
    expect([t.me.has('FR', 'resist'), t.me.has('FR', 'immune')]).toEqual([false, false]);
  });
});

test('Keisuke puts the top card of the deck into the soul, and charges energy with three markers', () => {
  const charge = (n: number): number[] => {
    const t = called(HIRAGA, n);
    return [t.me.count('soul'), t.me.energy];
  };
  expect([charge(2), charge(3)]).toEqual([
    [1, 0],
    [1, 2],
  ]);
});

test('Chihiro trades a card from hand for another, or for Triple Drive with three markers', () => {
  const trade = (n: number, V = P3): (number | string[])[] => {
    const t = called(FUSHIMI, n, { V, hand: [G3], deck: [G2] }).yes();
    return [t.me.zone('soul'), t.me.zone('hand'), t.me.drive()];
  };
  expect(trade(2)).toEqual([[G3], [G2], 2]);
  expect(trade(3)).toEqual([[G3], [], 3]);
  // The vanguard has to be on grade 3 for that.
  expect(trade(3, 'DZ-TBP02/085')).toEqual([[G3], [G2], 1]);
});

describe('Ryoji', () => {
  test('binds Pharos from the soul or from the drop zone for a marker of Death and energy', () => {
    for (const from of ['soul', 'drop'] as const) {
      const t = called(RYOJI, 0, { V: P3, [from]: [G1, PHAROS] }).yes();
      expect([t.me.zone(from), t.me.zone('bind'), arcana(t, 'Death'), t.me.energy]).toEqual([
        [G1],
        [PHAROS],
        1,
        1,
      ]);
    }
    expect(called(RYOJI, 0, { drop: [G1] }).asking.kind).toBe('main');
  });

  test('charges twice as much with three markers of his own Arcana', () => {
    expect(called(RYOJI, 3, { drop: [PHAROS] }).yes().me.energy).toBe(2);
    // They help him beside the P3P Protagonist only.
    expect(called(RYOJI, 3, { V: P3, drop: [PHAROS] }).yes().me.energy).toBe(1);
  });
});

test('Rio and Kazushi gain power for a Counter-Blast, and for nothing with three markers', () => {
  for (const id of [IWASAKI, MIYAMOTO]) {
    const t = called(id, 2, { damage: 1 }).yes();
    expect([id, t.me.power('FL'), t.me.faceUpDamage]).toEqual([id, 13_000, 0]);
    const free = called(id, 3, { damage: 1 });
    expect([id, free.asking.kind, free.me.power('FL'), free.me.faceUpDamage]).toEqual([
      id,
      'main',
      13_000,
      1,
    ]);
  }
});

test('Maiko goes home at the end of the turn, and makes the vanguard hit harder with three markers', () => {
  const play = (n: number): Scenario => called(MAIKO, n, { damage: 1 });
  for (const n of [2, 3]) {
    const t = play(n).yes();
    expect(t.me.critical('V')).toBe(n === 3 ? 2 : 1);
    t.endTurn();
    expect([t.me.at('FL'), t.me.zone('hand'), t.me.critical('V')]).toEqual([null, [MAIKO], 1]);
  }
  expect(play(3).no().endTurn().until('main').me.at('FL')).toBe(MAIKO);
});

describe('Hidetoshi and Bebe', () => {
  test('keep a rear-guard from intercepting and standing until the end of the next turn', () => {
    for (const id of [ODAGIRI, BEBE]) {
      const t = called(id, 2, { energy: 2 }, { FL: G2, FR: G2, BL: G1, hand: 1, rested: ['FL', 'FR'] });
      t.yes().pick('FL').battle().attack('V', 'V');
      expect(t.ids(t.expect('guard').intercept)).toHaveLength(1);
      t.noGuard().endTurn().until('main');
      expect([t.active, t.opp.rested('FL'), t.opp.rested('FR')]).toEqual(['opp', true, false]);
    }
  });

  test('let Hidetoshi charge more than he paid with three markers', () => {
    const t = called(ODAGIRI, 3, { energy: 1 }, { FL: G2 }).yes();
    expect(t.me.energy).toBe(2);
  });

  test('let Bebe return a critical trigger to the deck with three markers, for energy', () => {
    const call = (n: number): Scenario =>
      called(BEBE, n, { energy: 2, drop: [HERMES, G1], deck: 20 }, { FL: G2 }).yes();
    const t = call(3).yes();
    expect([t.me.energy, t.me.zone('drop'), t.me.zone('deck').includes(HERMES)]).toEqual([0, [G1], true]);
    const not = call(2);
    expect([not.asking.kind, not.me.energy]).toEqual(['main', 1]);
  });
});

test('Bunkichi and Mitsuko charge energy, twice as much with three markers', () => {
  expect([called(KITAMURA, 2).me.energy, called(KITAMURA, 3).me.energy]).toEqual([1, 2]);
});

test('Nozomi turns damage up for energy, and for nothing with three markers', () => {
  const t = called(SUEMITSU, 2, { energy: 2, spent: 2 }).yes();
  expect([t.me.energy, t.me.faceUpDamage]).toEqual([0, 1]);
  const free = called(SUEMITSU, 3, { spent: 2 });
  expect([free.asking.kind, free.me.faceUpDamage]).toEqual(['main', 1]);
});

test('Yuko goes into the soul after guarding, once a turn', () => {
  const t = scenario({
    active: 'opp',
    turn: 5,
    phase: 'battle',
    me: { V: P3, hand: [NISHIWAKI, NISHIWAKI, G1] },
  });
  t.attack('V', 'V').guard(NISHIWAKI, NISHIWAKI).until('main', 'ride');
  expect([t.me.zone('soul'), t.me.zone('drop')]).toEqual([[NISHIWAKI], [NISHIWAKI]]);
});

describe('Saori and Maya', () => {
  const marked = (id: string, n: number): Scenario =>
    called(id, n, { energy: 1 }, { FL: G2, FR: G2, BR: G1, hand: 1 }).yes();

  test('take the shield of a rear-guard, which retires at the end of its turn', () => {
    for (const id of [HASEGAWA, MAYA]) {
      const t = marked(id, 2).pick('FL');
      // It stays through this turn.
      t.battle().attack('V', 'V').guard('FL');
      expect([id, t.opp.shield]).toEqual([id, 0]);
      const later = marked(id, 2).pick('FL').endTurn().until('main');
      expect([id, later.active, later.opp.at('FL')]).toEqual([id, 'opp', G2]);
      later.endTurn().until('main');
      expect([id, later.opp.at('FL'), later.opp.at('FR')]).toEqual([id, null, G2]);
    }
  });

  test('do that to two of them with three markers', () => {
    for (const id of [HASEGAWA, MAYA]) {
      const t = marked(id, 3);
      expect(t.expect('cards')).toMatchObject({ min: 0, max: 2 });
      t.pick('FL', 'BR').endTurn().until('main').endTurn().until('main');
      expect([id, t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BR')]).toEqual([id, null, G2, null]);
    }
  });
});

describe('Mamoru', () => {
  test('keeps the vanguard from being chosen by the opponent', () => {
    const t = called(HAYASE, 2).endTurn().until('main');
    expect([t.active, t.me.has('V', 'resist')]).toEqual(['opp', true]);
    expect(t.endTurn().until('main').me.has('V', 'resist')).toBe(false);
  });

  test('lets its attack fill the soul and charge energy with three markers', () => {
    const attack = (n: number): number[] => {
      const t = called(HAYASE, n).battle().attack('V', 'V').until('battle');
      return [t.me.count('soul'), t.me.energy];
    };
    expect([attack(2), attack(3)]).toEqual([
      [0, 0],
      [1, 1],
    ]);
  });
});

test('Mutatsu puts the top card of the deck into the soul, and strengthens the vanguard with three markers', () => {
  for (const [n, power] of [
    [2, 13_000],
    [3, 18_000],
  ] as const) {
    const t = called(MUTATSU, n);
    expect([t.me.count('soul'), t.me.power('V')]).toEqual([1, power]);
  }
});
