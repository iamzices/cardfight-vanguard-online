import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';
import { ALLIES, arcana, called, level, markers, P4, P5, personas, token } from './support.ts';

const YOSUKE = 'DZ-TBP02/012';
const NANAKO = 'DZ-TBP02/015';
const MARIE = 'DZ-TBP02/016';
const KANJI = 'DZ-TBP02/039';
const TEDDIE = 'DZ-TBP02/040';
const AI = 'DZ-TBP02/042';
const FOX = 'DZ-TBP02/043';
const RISE = 'DZ-TBP02/067';
const ADACHI = 'DZ-TBP02/068';
const SAYOKO = 'DZ-TBP02/069';
const HISANO = 'DZ-TBP02/070';
const DOJIMA = 'DZ-TBP02/071';
const MARGARET = 'DZ-TBP02/083';
const KOU = 'DZ-TBP02/111';
const YUMI = 'DZ-TBP02/112';
const NAOKI = 'DZ-TBP02/113';
const SHU = 'DZ-TBP02/114';
const DAISUKE = 'DZ-TBP02/115';
const AYANE = 'DZ-TBP02/116';
const ERI = 'DZ-TBP02/117';

describe('Nanako', () => {
  test('finds a protagonist, Yosuke, or Teddie', () => {
    const t = called(NANAKO, 2, { deck: [G1, YOSUKE, KANJI, TEDDIE, P5, P4, MARGARET, YOSUKE] });
    expect(t.ids(t.expect('cards').from)).toEqual([YOSUKE, TEDDIE, P4]);
    expect(t.pick(TEDDIE).me.zone('hand')).toEqual([TEDDIE]);
  });

  test('comes from the drop zone beside Teddie with three markers', () => {
    const inDrop = (n: number, me: SideSetup): Scenario =>
      scenario({ me: { ...level(NANAKO, n), drop: [NANAKO], soul: [G1], ...me } });
    expect(inDrop(2, { FR: TEDDIE }).canAct(NANAKO)).toBe(false);
    expect(inDrop(3, { FR: KANJI }).canAct(NANAKO)).toBe(false);
    expect(inDrop(3, { FR: TEDDIE, BR: NANAKO }).canAct(NANAKO)).toBe(false);
    const t = inDrop(3, { FR: TEDDIE }).act(NANAKO).to('FL');
    expect([t.me.at('FL'), t.me.count('soul'), t.me.count('drop')]).toEqual([NANAKO, 0, 1]);
  });
});

describe('Marie', () => {
  test('puts the marker of a rear-guard with a persona', () => {
    const t = called(MARIE, 2, { FR: KANJI, BR: YOSUKE, ...personas('FR', 'Take-Mikazuchi') });
    expect([arcana(t, 'The Emperor'), arcana(t, 'The Magician')]).toEqual([1, 0]);
    const none = called(MARIE, 2, { FR: KANJI });
    expect([none.asking.kind, none.me.count('order')]).toEqual(['main', 2]);
  });

  test('lets the vanguard persona ride with three markers and two personas', () => {
    const ready = (n: number, me: SideSetup = {}): Scenario => {
      const had = personas('V', 'Izanagi', 'Izanagi-no-Okami');
      return scenario({ me: { ...level(MARIE, n), FL: G2, BL: MARIE, deck: [G3], ...had, ...me } });
    };
    expect(ready(2).canAct('BL')).toBe(false);
    expect(ready(3, personas('V', 'Izanagi')).canAct('BL')).toBe(false);
    expect(ready(3, { bind: [MARIE] }).canAct('BL')).toBe(false);
    const t = ready(3).act('BL');
    // Izanagi-no-Okami adds 10000 as well.
    expect([t.me.zone('bind'), t.me.zone('hand'), t.me.power('V'), t.me.power('FL')]).toEqual([
      [MARIE],
      [G3],
      33_000,
      20_000,
    ]);
    expect(t.canAct('V')).toBe(true);
  });
});

describe('Ai', () => {
  const call = (n: number, me: SideSetup = {}): Scenario => {
    const t = called(AI, n, { hand: [G1], deck: [G1, P4, YOSUKE, P5, 'DZ-TBP02/110'], ...me });
    expect(t.ids(t.expect('cards').from)).toEqual([P4, 'DZ-TBP02/110']);
    return t;
  };

  test('finds a protagonist for a card from hand, and never comes to her third marker', () => {
    const t = call(2).pick(P4).pick(G1);
    expect([t.me.zone('hand'), t.me.zone('soul')]).toEqual([[P4], [G1]]);
    // The team puts no more markers of The Moon.
    const later = called(AI, 2, { hand: [G1, AI], deck: [P4], order: [token('Investigation Team')] });
    later.pick(P4).pick(G1).call(AI, 'FR');
    expect(arcana(later, 'The Moon')).toBe(1);
  });

  test('is free to get more markers without a revealed card', () => {
    const t = called(AI, 2, { hand: [G1, AI], deck: [P4], order: [token('Investigation Team')] });
    t.pick().call(AI, 'FR');
    expect([arcana(t, 'The Moon'), t.me.count('soul')]).toEqual([2, 0]);
  });

  test('takes a card from the drop zone instead with three markers', () => {
    const t = call(3, { drop: [G2] }).pick(P4);
    expect(t.ids(t.expect('cards').from)).toEqual([G1, P4, G2]);
    t.pick(G2);
    expect([t.me.zone('hand'), t.me.zone('soul'), t.me.count('drop')]).toEqual([[G1, P4], [G2], 0]);
  });
});

test('the fox charges energy for a Counter-Blast, and for nothing with three markers', () => {
  const t = called(FOX, 2, { damage: 1 }).yes();
  expect([t.me.energy, t.me.faceUpDamage]).toEqual([3, 0]);
  const free = called(FOX, 3, { damage: 1 });
  expect([free.asking.kind, free.me.energy, free.me.faceUpDamage]).toEqual(['main', 3, 1]);
});

describe('Adachi', () => {
  const beside = (n: number, me: SideSetup = {}): Scenario =>
    scenario({
      me: { ...level(ADACHI, n), hand: [DOJIMA], drop: [ADACHI], soul: [G1], ...me },
      opp: { hand: 2 },
    }).call(DOJIMA, 'FL');

  test('follows Dojima from the drop zone', () => {
    const t = beside(0).first(ADACHI).yes().to('FR');
    expect([t.me.at('FR'), t.me.zone('drop')]).toEqual([ADACHI, [G1]]);
    expect(t.until('main').canAct('FR')).toBe(false);
    expect(beside(0, { V: P5 }).asking.kind).toBe('main');
  });

  test('takes a card from the hand of the opponent once a fight with three markers', () => {
    const t = beside(3).first(ADACHI).yes().to('FR').until('main').act('FR');
    expect([t.opp.count('hand'), t.opp.count('drop'), t.canAct('FR')]).toEqual([1, 1, false]);
    // He has to have come by his own ability this turn.
    const t2 = scenario({ me: { ...level(ADACHI, 3), hand: [ADACHI], BR: ADACHI }, opp: { hand: 2 } });
    t2.call(ADACHI, 'FR');
    expect([t2.canAct('FR'), t2.canAct('BR')]).toEqual([false, false]);
    t.endTurn().until('main').endTurn().until('main');
    expect(t.canAct('FR')).toBe(false);
  });
});

describe('Sayoko', () => {
  test('puts a card from the drop zone into the soul', () => {
    const t = called(SAYOKO, 2, { drop: [G1, G3] }).pick(G3);
    expect([t.me.zone('drop'), t.me.zone('soul'), t.canAct('FL')]).toEqual([[G1], [G3], false]);
  });

  test('makes way for somebody from the drop zone with three markers', () => {
    const ready = (me: SideSetup = {}): Scenario =>
      scenario({ me: { ...level(SAYOKO, 3), BL: SAYOKO, drop: [RISE, G2, P5, KANJI, P4], ...me } });
    const t = ready().act('BL');
    expect(t.ids(t.expect('cards').from)).toEqual([KANJI, P4]);
    t.pick(KANJI).to('BL').until('main');
    expect([t.me.at('BL'), t.me.zone('bind')]).toEqual([KANJI, [SAYOKO]]);
    expect(ready({ bind: [SAYOKO] }).canAct('BL')).toBe(false);
  });
});

test('Hisano draws and discards, or is bound instead with three markers', () => {
  const play = (n: number, me: SideSetup = {}): Scenario =>
    called(HISANO, n, { hand: [G1], deck: [G3], ...me });
  const t = play(2).pick(G1);
  expect([t.me.zone('hand'), t.me.zone('drop'), t.me.at('FL')]).toEqual([[G3], [G1], HISANO]);
  const bound = play(3);
  expect([bound.asking.kind, bound.me.zone('hand'), bound.me.zone('bind'), bound.me.at('FL')]).toEqual([
    'main',
    [G1, G3],
    [HISANO],
    null,
  ]);
  const again = play(3, { bind: [HISANO] }).pick(G1);
  expect([again.me.zone('drop'), again.me.at('FL')]).toEqual([[G1], HISANO]);
});

test('Dojima finds Nanako and leaves, or stays with three markers', () => {
  const deck = [G1, KANJI, NANAKO, G1, G1, NANAKO];
  const t = called(DOJIMA, 2, { deck });
  expect(t.expect('cards').from).toHaveLength(1);
  t.pick(NANAKO);
  expect([t.me.zone('hand'), t.me.at('FL'), t.me.zone('deck').at(-1)]).toEqual([[NANAKO], null, DOJIMA]);
  const none = called(DOJIMA, 2, { deck }).pick();
  expect(none.me.at('FL')).toBe(DOJIMA);
  const stays = called(DOJIMA, 3, { deck }).pick(NANAKO);
  expect([stays.me.zone('hand'), stays.me.at('FL')]).toEqual([[NANAKO], DOJIMA]);
});

test('Margaret draws for a card from hand, and strengthens the vanguard with three markers', () => {
  for (const [n, power] of [
    [2, 13_000],
    [3, 18_000],
  ] as const) {
    const t = called(MARGARET, n, { hand: [G1], deck: [G3] }).pick(G1);
    expect([t.me.zone('hand'), t.me.zone('soul'), t.me.power('V')]).toEqual([[G3], [G1], power]);
  }
});

describe('the members of the clubs', () => {
  const CLUBS = [
    [KOU, DAISUKE, 'Basketball Team'],
    [DAISUKE, KOU, 'Soccer Team'],
    [YUMI, AYANE, 'Drama Club'],
    [AYANE, YUMI, 'School Band'],
  ] as const;

  test('keep those of the other club from being called for the rest of the fight', () => {
    for (const [id, rival, club] of CLUBS) {
      const t = called(id, 0, { hand: [rival, id, G1] }).until('main');
      const callable = (): string[] => t.ids(t.expect('main').call);
      expect([club, callable()]).toEqual([club, [id, G1]]);
      expect(t.match.view(0).sides[0].states).toContain(club);
      t.endTurn().until('main').endTurn().until('main');
      expect([club, callable().includes(rival)]).toEqual([club, false]);
    }
  });

  test('do so without a protagonist as well', () => {
    const t = called(KOU, 0, { V: P5, hand: [DAISUKE] });
    expect([t.ids(t.expect('main').call), t.me.count('soul')]).toEqual([[], 0]);
  });

  test('fill the soul or charge energy, twice as much with three markers', () => {
    const charge = (id: string, n: number): number[] => {
      const t = called(id, n).until('main');
      return [t.me.count('soul'), t.me.energy];
    };
    for (const id of [KOU, DAISUKE]) expect([id, charge(id, 2), charge(id, 3)]).toEqual([id, [1, 0], [2, 0]]);
    for (const id of [YUMI, AYANE]) expect([id, charge(id, 2), charge(id, 3)]).toEqual([id, [0, 1], [0, 2]]);
  });
});

test('Naoki charges energy, and strengthens the vanguard with three markers', () => {
  for (const [n, power] of [
    [2, 13_000],
    [3, 18_000],
  ] as const) {
    const t = called(NAOKI, n);
    expect([t.me.energy, t.me.power('V')]).toEqual([1, power]);
  }
});

test('Shu lets the opponent reveal a card of their choice, or the whole hand with three markers', () => {
  const shown = (t: Scenario): string[] =>
    t.match.game.s.history.flatMap(({ event }) => (event.type === 'revealed' ? t.ids([event.uid]) : []));
  const opp = { hand: [G1, G2, G3] };
  const t = called(SHU, 2, {}, opp);
  t.expect('cards', 'opp');
  expect([shown(t.pick(G2)), t.opp.count('hand')]).toEqual([[G2], 3]);
  const all = called(SHU, 3, {}, opp);
  expect([all.asking.kind, shown(all), all.opp.count('hand')]).toEqual(['main', [G1, G2, G3], 3]);
});

test('Eri puts the top card of the deck into the soul, or two with three markers if her player likes', () => {
  expect(called(ERI, 2).me.count('soul')).toBe(1);
  expect(called(ERI, 3).choose('Soul-Charge 2').me.count('soul')).toBe(2);
  expect(called(ERI, 3).choose('Soul-Charge 1').me.count('soul')).toBe(1);
});

test('every ally of P4 asks for the protagonist of P4', () => {
  for (const [id] of [...ALLIES].filter(([, { V }]) => V === P4)) {
    const me = { V: P5, hand: [G1], damage: 1, spent: 1, energy: 5, soul: 2, drop: [G1], FR: KANJI };
    const t = called(id, 0, { ...me, order: markers(ALLIES.get(id)!.name), ...personas('FR', 'Jiraiya') });
    expect([id, t.asking.kind, t.me.count('hand'), t.me.count('soul'), t.me.energy]).toEqual([
      id,
      'main',
      1,
      2,
      5,
    ]);
  }
});
