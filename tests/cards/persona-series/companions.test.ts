import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';
import { arcana, markers, P3, P3P, P4, P5, personas, personasOf, TEAMS, token } from './support.ts';

const YUKARI = 'DZ-TBP02/006';
const JUNPEI = 'DZ-TBP02/007';
const AIGIS = 'DZ-TBP02/008';
const AKIHIKO = 'DZ-TBP02/029';
const MITSURU = 'DZ-TBP02/030';
const KOROMARU = 'DZ-TBP02/031';
const KEN = 'DZ-TBP02/032';
const SHINJIRO = 'DZ-TBP02/033';
const FUUKA = 'DZ-TBP02/060';

const YOSUKE = 'DZ-TBP02/012';
const CHIE = 'DZ-TBP02/013';
const YUKIKO = 'DZ-TBP02/014';
const KANJI = 'DZ-TBP02/039';
const TEDDIE = 'DZ-TBP02/040';
const NAOTO = 'DZ-TBP02/041';
const RISE = 'DZ-TBP02/067';

const RYUJI = 'DZ-TBP02/018';
const ANN = 'DZ-TBP02/019';
const AKECHI = 'DZ-TBP02/020';
const MORGANA = 'DZ-TBP02/048';
const YUSUKE = 'DZ-TBP02/049';
const MAKOTO = 'DZ-TBP02/050';
const HARU = 'DZ-TBP02/051';
const KASUMI = 'DZ-TBP02/052';
const FUTABA = 'DZ-TBP02/074';

const KINTOKI = 'DZ-TBP02/119';

/** The Arcana of these is theirs only beside the P3P Protagonist. */
const KNOWN_TO_P3P: string[] = [JUNPEI, AKIHIKO, KOROMARU, KEN, SHINJIRO];

/** Calls a card from hand, and answers whatever it asks with its defaults. */
const called = (id: string, me: SideSetup, opp: SideSetup = {}): Scenario =>
  scenario({ me: { hand: [id], ...me }, opp })
    .call(id, 'FL')
    .until('main');

describe.each(TEAMS)('the companions of $team', ({ V, team, members }) => {
  test('bring their persona and retire their namesakes', () => {
    for (const [id, , persona] of members) {
      const [friend] = members.find(([other]) => other !== id)!;
      const t = called(id, { V, FR: id, BR: friend });
      expect([persona, t.me.at('FR'), t.me.at('BR')]).toEqual([persona, null, friend]);
      expect([id, personasOf(t.me, 'FL'), personasOf(t.me, 'BR')]).toEqual([id, [persona], []]);
    }
  });

  test('bring nothing and retire nobody beside the protagonist of another game', () => {
    for (const [id] of members) {
      const t = called(id, { V: V === P4 ? P5 : P4, FR: id, hand: [id, G1], drop: [G1], damage: 1 });
      expect([t.me.at('FR'), personasOf(t.me, 'FL')]).toEqual([id, []]);
      // Their other abilities ask for the same protagonist.
      expect([id, t.me.count('hand'), t.me.faceUpDamage, t.me.energy]).toEqual([id, 1, 1, 0]);
    }
  });

  test('add the marker of their Arcana', () => {
    for (const [id, name] of members) {
      const beside = (vanguard: string): number =>
        arcana(called(id, { V: vanguard, order: [token(team)] }), name);
      expect([id, beside(V)]).toEqual([id, KNOWN_TO_P3P.includes(id) ? 0 : 1]);
      if (V === P3) expect([id, beside(P3P)]).toEqual([id, 1]);
    }
  });
});

test('Yukari, Junpei, Yosuke, and Ann draw for a Counter-Blast', () => {
  for (const [id, V] of [
    [YUKARI, P3],
    [JUNPEI, P3],
    [YOSUKE, P4],
    [ANN, P5],
  ] as const) {
    const t = scenario({ me: { V, hand: [id], damage: 2 } })
      .call(id, 'FL')
      .yes();
    expect([id, t.me.count('hand'), t.me.faceUpDamage]).toEqual([id, 1, 1]);
    const not = scenario({ me: { V, hand: [id], damage: 2 } })
      .call(id, 'FL')
      .no();
    expect([id, not.me.count('hand'), not.me.faceUpDamage]).toEqual([id, 0, 2]);
  }
});

test('Koromaru, Kanji, and Makoto retire a rear-guard for a Counter-Blast', () => {
  for (const [id, V] of [
    [KOROMARU, P3],
    [KANJI, P4],
    [MAKOTO, P5],
  ] as const) {
    const t = scenario({ me: { V, hand: [id], damage: 1 }, opp: { FL: G2, BR: G1 } });
    t.call(id, 'FL').yes().pick('BR');
    expect([t.opp.at('FL'), t.opp.at('BR'), t.me.faceUpDamage]).toEqual([G2, null, 0]);
  }
});

describe('Aigis and Naoto', () => {
  const inDrop = (id: string, me: SideSetup): Scenario =>
    scenario({ me: { drop: [id], damage: 1, energy: 2, ...me } });

  test('come from the drop zone if no rear-guard has their name', () => {
    for (const [id, V] of [
      [AIGIS, P3],
      [NAOTO, P4],
    ] as const) {
      expect(inDrop(id, { V, FR: G2 }).canAct(id)).toBe(true);
      expect(inDrop(id, { V, FR: id }).canAct(id)).toBe(false);
      expect(inDrop(id, { V: V === P3 ? P4 : P3 }).canAct(id)).toBe(false);
      // The vanguards on grade 2 and on grade 1.
      const [grade2, grade1] = V === P3 ? ['085', '087'] : ['108', '109'];
      expect(inDrop(id, { V: `DZ-TBP02/${grade2}` }).canAct(id)).toBe(true);
      expect(inDrop(id, { V: `DZ-TBP02/${grade1}` }).canAct(id)).toBe(false);
    }
  });

  test('bring their persona from there as well', () => {
    const t = inDrop(AIGIS, { V: P3 }).act(AIGIS).to('FR');
    expect([t.me.energy, t.me.at('FR'), personasOf(t.me, 'FR')]).toEqual([0, AIGIS, ['Palladion']]);
  });

  test('let Naoto put the top card of the deck into the soul or leave it', () => {
    const t = inDrop(NAOTO, { V: P4, deck: [HARU] })
      .act(NAOTO)
      .to('FR');
    expect([t.me.at('FR'), t.me.faceUpDamage]).toEqual([NAOTO, 0]);
    t.pick(HARU);
    expect([t.me.zone('soul'), personasOf(t.me, 'FR')]).toEqual([[HARU], ['Sukuna-Hikona']]);
    const left = inDrop(NAOTO, { V: P4, deck: [HARU] })
      .act(NAOTO)
      .to('FR')
      .pick();
    expect([left.me.zone('soul'), left.me.zone('deck')[0]]).toEqual([[], HARU]);
  });
});

describe('Chie', () => {
  const found = (damage: number): Scenario => {
    const t = scenario({
      me: { V: P4, hand: [CHIE, G3], damage, deck: [G1, CHIE, YOSUKE, KANJI, HARU, G1, G1, YUKIKO] },
    });
    t.call(CHIE, 'FL');
    expect(t.ids(t.expect('cards').from)).toEqual([YOSUKE, KANJI]);
    return t;
  };

  test('finds another member of the team for a Counter-Blast, or for a card from hand', () => {
    const paid = found(1).pick(KANJI).yes();
    expect([paid.me.zone('hand'), paid.me.faceUpDamage, paid.me.count('soul')]).toEqual([[G3, KANJI], 0, 0]);
    const kept = found(1).pick(KANJI).no().pick(G3);
    expect([kept.me.zone('hand'), kept.me.faceUpDamage, kept.me.zone('soul')]).toEqual([[KANJI], 1, [G3]]);
    const unable = found(0).pick(KANJI).pick(G3);
    expect([unable.me.zone('hand'), unable.me.zone('soul')]).toEqual([[KANJI], [G3]]);
  });

  test('gives up nothing when nobody is revealed', () => {
    const t = found(1).pick();
    expect([t.asking.kind, t.me.zone('hand'), t.me.faceUpDamage]).toEqual(['main', [G3], 1]);
  });
});

test('Yukiko lets another member of the team retire at the end of the turn for a card', () => {
  const set = (): Scenario => {
    const t = scenario({ me: { V: P4, hand: [YUKIKO], FR: KANJI, BR: YUKIKO, BC: HARU, BL: RISE } });
    // Her namesake retires first.
    t.call(YUKIKO, 'FL');
    expect(t.me.at('BR')).toBeNull();
    expect(t.ids(t.expect('cards').from)).toEqual([KANJI, RISE]);
    return t.pick('FR').endTurn();
  };
  const t = set().yes();
  expect([t.me.at('FR'), t.me.count('hand')]).toEqual([null, 1]);
  const kept = set().no();
  expect([kept.me.at('FR'), kept.me.count('hand')]).toEqual([KANJI, 0]);
});

describe('Ryuji', () => {
  const fought = (target: 'V' | 'FR', me: SideSetup): Scenario => {
    const t = scenario({ me: { V: P5, FL: RYUJI, soul: 1, ...me }, opp: { FL: G2, FR: G2, hand: 0 } });
    return t.battle().attack('FL', target).noGuard();
  };

  test('stands after attacking a rear-guard, once a turn', () => {
    const t = fought('FR', {}).yes();
    expect([t.me.rested('FL'), t.me.count('soul')]).toEqual([false, 0]);
    const twice = fought('FR', { soul: [G1, G1] })
      .yes()
      .pick(G1)
      .attack('FL', 'FL')
      .noGuard();
    expect([twice.asking.kind, twice.me.rested('FL'), twice.me.count('soul')]).toEqual(['battle', true, 1]);
  });

  test('stays at rest after attacking a vanguard, and beside a vanguard on grade 2', () => {
    for (const t of [fought('V', {}), fought('FR', { V: 'DZ-TBP02/121' }), fought('FR', { V: P4 })])
      expect([t.asking.kind, t.me.count('soul')]).toEqual(['battle', 1]);
  });
});

test('Akechi retires after a turn in which he attacked, and leaves a card and energy', () => {
  const turn = (V: string, attacks: boolean): Scenario => {
    const t = scenario({ me: { V, FL: AKECHI }, opp: { hand: 0 } }).battle();
    return (attacks ? t.attack('FL', 'V').noGuard() : t).endTurn().until('main');
  };
  const t = turn(P5, true);
  expect([t.me.at('FL'), t.me.zone('drop'), t.me.count('hand'), t.me.energy]).toEqual([null, [AKECHI], 1, 1]);
  for (const other of [turn(P5, false), turn(P4, true)])
    expect([other.me.at('FL'), other.me.count('hand'), other.me.energy]).toEqual([AKECHI, 0, 0]);
});

test('Akihiko and Mitsuru go into the soul after a turn in which they attacked, for a card or for energy', () => {
  for (const id of [AKIHIKO, MITSURU]) {
    const turn = (V: string, attacks: boolean): Scenario => {
      const t = scenario({ me: { V, FL: id }, opp: { hand: 0 } }).battle();
      return (attacks ? t.attack('FL', 'V').noGuard() : t).endTurn();
    };
    const drawn = turn(P3, true).yes().choose('Draw');
    expect([id, drawn.me.zone('soul'), drawn.me.count('hand'), drawn.me.energy]).toEqual([id, [id], 1, 0]);
    const charged = turn(P3, true).yes().choose('Energy');
    expect([id, charged.me.zone('soul'), charged.me.count('hand'), charged.me.energy]).toEqual([
      id,
      [id],
      0,
      2,
    ]);
    expect(turn(P3, true).no().me.at('FL')).toBe(id);
    for (const other of [turn(P3, false), turn(P5, true)]) expect(other.active).toBe('opp');
  }
});

describe('Ken', () => {
  const calling = (drop: string[], me: SideSetup = {}): Scenario =>
    scenario({ me: { V: P3, hand: [KEN], damage: 1, drop, ...me } }).call(KEN, 'FL');

  test('calls Akihiko or Koromaru from the drop zone', () => {
    const t = calling([G1, AKIHIKO, KOROMARU, MITSURU]).yes();
    expect(t.ids(t.expect('cards').from)).toEqual([AKIHIKO, KOROMARU]);
    t.pick(KOROMARU).to('FR').until('main');
    expect([t.me.at('FR'), personasOf(t.me, 'FR')]).toEqual([KOROMARU, ['Cerberus']]);
  });

  test('does not call somebody whose name is on the field', () => {
    const t = calling([AKIHIKO], { FR: AKIHIKO }).yes();
    expect([t.asking.kind, t.me.zone('drop'), t.me.faceUpDamage]).toEqual(['main', [AKIHIKO], 0]);
  });

  test('does so only in the main phase', () => {
    // Recarm of Io calls Ken in a battle.
    const t = scenario({
      me: { V: P3, FL: YUKARI, damage: 1, energy: 2, drop: [KEN, AKIHIKO], ...personas('FL', 'Io') },
    });
    t.battle().attack('FL', 'V').choose('Recarm').pick(KEN).to('FR');
    expect([t.me.at('FR'), t.me.faceUpDamage, t.me.zone('drop')]).toEqual([KEN, 1, [AKIHIKO]]);
  });
});

test('Shinjiro guards with 5000 more, and with 5000 more again beside Ken', () => {
  const shield = (me: SideSetup): number => {
    const t = scenario({ active: 'opp', turn: 5, phase: 'battle', me: { hand: [SHINJIRO, G1], ...me } });
    return t.attack('V', 'V').guard(SHINJIRO).me.shield;
  };
  expect([shield({ V: P3 }), shield({ V: P3P, FL: KEN })]).toEqual([10_000, 15_000]);
  expect([shield({ V: P4 }), shield({ V: P4, FL: KEN })]).toEqual([5000, 10_000]);
});

test('Teddie takes his call back from the drop zone', () => {
  const t = scenario({ me: { V: P4, hand: [TEDDIE], energy: 1, drop: [G1, KINTOKI] } });
  t.call(TEDDIE, 'FL').yes();
  expect([t.me.zone('hand'), t.me.zone('drop'), t.me.energy]).toEqual([[KINTOKI], [G1], 0]);
});

test('Morgana finds another thief, and a card from hand goes into the soul', () => {
  const call = (): Scenario => {
    const deck = [G1, MORGANA, RYUJI, FUTABA, KANJI, HARU];
    return scenario({ me: { V: P5, hand: [MORGANA, G3], deck } }).call(MORGANA, 'FL');
  };
  const t = call();
  expect(t.ids(t.expect('cards').from)).toEqual([RYUJI, FUTABA]);
  t.pick(RYUJI).pick(G3);
  expect([t.me.zone('hand'), t.me.zone('soul')]).toEqual([[RYUJI], [G3]]);
  const none = call().pick();
  expect([none.asking.kind, none.me.zone('hand'), none.me.count('soul')]).toEqual(['main', [G3], 0]);
});

test('Yusuke puts a card from the drop zone into the soul', () => {
  const t = scenario({ me: { V: P5, hand: [YUSUKE], drop: [G1, G3] } })
    .call(YUSUKE, 'FL')
    .pick(G3);
  expect([t.me.zone('drop'), t.me.zone('soul')]).toEqual([[G1], [G3]]);
});

test('Haru charges energy', () => {
  expect(called(HARU, { V: P5 }).me.energy).toBe(2);
});

describe('Kasumi', () => {
  const attacked = (me: SideSetup, target: 'V' | 'FL' = 'V'): Scenario =>
    scenario({
      active: 'opp',
      turn: 5,
      phase: 'battle',
      me: { V: P5, drop: [KASUMI, KASUMI], FL: G2, hand: 1, ...me },
      opp: { FL: G2 },
    }).attack('V', target);

  test('is bound from the drop zone for a grade 3 that is attacked, once a turn', () => {
    const t = attacked({}).yes();
    expect([t.me.zone('bind'), t.me.power('V'), t.asking.kind]).toEqual([[KASUMI], 23_000, 'guard']);
    t.noGuard().until('battle');
    expect(t.me.power('V')).toBe(13_000);
    expect(t.attack('FL', 'V').asking.kind).toBe('guard');
  });

  test('stays there for other units', () => {
    for (const t of [attacked({}, 'FL'), attacked({ V: 'DZ-TBP02/121' }), attacked({ V: P4 })])
      expect([t.asking.kind, t.me.count('drop')]).toEqual(['guard', 2]);
  });
});

describe('the sentinels', () => {
  const SENTINELS = [
    [FUUKA, P3, 'The High Priestess', 'SEES'],
    [RISE, P4, 'The Lovers', 'Investigation Team'],
    [FUTABA, P5, 'The Hermit', 'The Phantom Thieves of Hearts'],
  ] as const;
  const guarding = (id: string, V: string, order: string[]): Scenario => {
    const t = scenario({
      active: 'opp',
      turn: 5,
      phase: 'battle',
      me: { V, hand: [id, G1, G1], order },
    });
    return t.attack('V', 'V').guard(id);
  };

  test('stop an attack for a card from hand, which three markers of their Arcana save', () => {
    for (const [id, V, name] of SENTINELS) {
      const t = guarding(id, V, markers(name, 2)).pick(G1);
      expect([id, t.me.zone('drop')]).toEqual([id, [G1]]);
      expect(t.expect('guard').targets[0]!.cannotBeHit).toBe(true);
      const free = guarding(id, V, markers(name));
      expect([id, free.asking.kind, free.me.count('hand')]).toEqual([id, 'guard', 2]);
      expect(free.expect('guard').targets[0]!.cannotBeHit).toBe(true);
    }
  });

  test('add their marker, whose third comes in time if it is put first', () => {
    for (const [id, V, name, team] of SENTINELS) {
      const t = guarding(id, V, [token(team), ...markers(name, 2)]);
      expect([id, arcana(t, name), t.asking.kind, t.me.count('hand')]).toEqual([id, 3, 'guard', 2]);
    }
  });

  test('do nothing beside another vanguard', () => {
    for (const [id] of SENTINELS) {
      const t = guarding(id, G3, []);
      expect([t.asking.kind, t.expect('guard').targets[0]!.cannotBeHit]).toEqual(['guard', false]);
    }
  });
});
