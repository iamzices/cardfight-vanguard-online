import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type Scenario, type SideSetup } from '../../support/scenario.ts';
import { ALLIES, called, markers, P3, P4, P5, personas } from './support.ts';

const KANJI = 'DZ-TBP02/039';
const AKECHI = 'DZ-TBP02/020';
const TAE = 'DZ-TBP02/021';
const HIFUMI = 'DZ-TBP02/022';
const YUSUKE = 'DZ-TBP02/049';
const HARU = 'DZ-TBP02/051';
const KAWAKAMI = 'DZ-TBP02/053';
const TWINS = 'DZ-TBP02/059';
const FUTABA = 'DZ-TBP02/074';
const SOJIRO = 'DZ-TBP02/075';
const SAE = 'DZ-TBP02/076';
const MARUKI = 'DZ-TBP02/077';
const MISHIMA = 'DZ-TBP02/078';
const CHIHAYA = 'DZ-TBP02/079';
const IWAI = 'DZ-TBP02/124';
const OHYA = 'DZ-TBP02/125';
const ODA = 'DZ-TBP02/126';
const YOSHIDA = 'DZ-TBP02/127';
const GRADE_2 = 'DZ-TBP02/121';

test('Tae calls a thief from the drop zone for a Soul-Blast, and for nothing with three markers', () => {
  const drop = [FUTABA, KANJI, HARU, P5];
  const t = called(TAE, 2, { drop, soul: [G1] }).yes();
  expect(t.ids(t.expect('cards').from)).toEqual([HARU, P5]);
  t.pick(HARU).to('FR').until('main');
  expect([t.me.at('FR'), t.me.count('soul')]).toEqual([HARU, 0]);
  // Nobody above the grade of the vanguard.
  const early = called(TAE, 2, { V: GRADE_2, drop, soul: [G1] }).yes();
  early.to('FR').until('main');
  expect(early.me.at('FR')).toBe(HARU);
  const free = called(TAE, 3, { drop, soul: [G1] })
    .pick(P5)
    .to('FR')
    .until('main');
  expect([free.me.at('FR'), free.me.zone('soul')]).toEqual([P5, [G1]]);
});

describe('Hifumi', () => {
  const swap = (n: number): Scenario => {
    const t = called(HIFUMI, n, { FR: YUSUKE, BR: KANJI, deck: [G1, YUSUKE, HARU, KANJI, P5, FUTABA] });
    t.yes();
    expect([t.me.at('FR'), t.me.zone('soul')]).toEqual([null, [YUSUKE]]);
    expect(t.ids(t.expect('cards').from)).toEqual([HARU]);
    return t.pick(HARU).to('FR').until('main');
  };

  test('trades a thief on grade 2 for another', () => {
    const t = swap(2);
    // Milady gives Haru 5000 in this turn.
    expect([t.me.at('FR'), t.me.power('FR')]).toEqual([HARU, 15_000]);
    expect(called(HIFUMI, 2, { FR: KANJI }).asking.kind).toBe('main');
  });

  test('gives the unit 5000 more in the same turn with three markers', () => {
    const t = swap(3);
    expect([t.me.power('FR'), t.me.power('BR')]).toEqual([20_000, 10_000]);
    t.endTurn().until('main');
    expect(t.me.power('FR')).toBe(10_000);
  });
});

test('Kawakami makes the next Counter-Blast of the vanguard cheaper', () => {
  const t = called(KAWAKAMI, 2, { soul: [G1] });
  expect(t.yes().me.count('soul')).toBe(0);
  // Joker pays nothing for his first ability then.
  t.act('V').pick();
  expect([t.asking.kind, t.canAct('V')]).toEqual(['main', false]);
  const free = called(KAWAKAMI, 3);
  expect([free.asking.kind, free.canAct('V')]).toEqual(['main', true]);
});

test('Justine and Caroline strengthen a unit with a persona, or two with three markers', () => {
  const call = (n: number): Scenario =>
    called(TWINS, n, { V: P5, energy: 1, FR: HARU, BR: HARU, ...personas('FR', 'Milady') }).yes();
  const t = call(2);
  expect([t.asking.kind, t.me.power('FR'), t.me.power('BR')]).toEqual(['main', 20_000, 10_000]);
  const three = call(3);
  expect(three.expect('cards')).toMatchObject({ min: 0, max: 1 });
});

test('Sojiro charges energy, and refills the soul from the drop zone with three markers', () => {
  const t = called(SOJIRO, 2, { drop: [G1, G3] });
  expect([t.asking.kind, t.me.energy, t.me.count('soul')]).toEqual(['main', 1, 0]);
  const more = called(SOJIRO, 3, { drop: [G1, G3] }).pick(G3);
  expect([more.me.energy, more.me.zone('soul'), more.me.zone('drop')]).toEqual([1, [G3], [G1]]);
});

test('Sae finds Akechi, or a protagonist of P5 with three markers', () => {
  const deck = [G1, HARU, AKECHI, P5, P4, GRADE_2];
  const t = called(SAE, 2, { damage: 1, deck }).yes();
  expect(t.ids(t.expect('cards').from)).toEqual([AKECHI]);
  expect(t.pick(AKECHI).me.zone('hand')).toEqual([AKECHI]);
  const more = called(SAE, 3, { damage: 1, deck }).yes();
  expect(more.ids(more.expect('cards').from)).toEqual([AKECHI, P5, GRADE_2]);
  expect(more.pick(P5).me.zone('hand')).toEqual([P5]);
});

test('Maruki keeps the vanguard from being chosen, for the whole fight with three markers', () => {
  for (const n of [2, 3]) {
    const t = called(MARUKI, n).endTurn().until('main');
    expect([t.active, t.me.has('V', 'resist')]).toEqual(['opp', true]);
    expect(t.endTurn().until('main').me.has('V', 'resist')).toBe(n === 3);
  }
});

describe('Mishima', () => {
  const call = (n: number): Scenario => {
    const t = called(MISHIMA, n, { hand: [G1], energy: 3, deck: [G2, P4, P5, GRADE_2] });
    expect(t.ids(t.expect('cards').from)).toEqual([P5]);
    return t;
  };

  test('finds Joker for a card from hand', () => {
    const t = call(2).pick(P5).pick(G1);
    expect([t.me.zone('hand'), t.me.zone('soul'), t.me.energy]).toEqual([[P5], [G1], 3]);
    const none = call(2).pick();
    expect([none.asking.kind, none.me.zone('hand')]).toEqual(['main', [G1]]);
  });

  test('can have energy pay for it instead with three markers', () => {
    const t = call(3).pick(P5).yes();
    expect([t.me.zone('hand'), t.me.count('soul'), t.me.energy]).toEqual([[G1, P5], 0, 0]);
    const kept = call(3).pick(P5).no().pick(G1);
    expect([kept.me.zone('hand'), kept.me.zone('soul'), kept.me.energy]).toEqual([[P5], [G1], 3]);
  });
});

describe('Chihaya', () => {
  test('puts the top card of the deck into the soul or leaves it', () => {
    const t = called(CHIHAYA, 2, { deck: [G3, G2] }).pick(G3);
    expect([t.me.zone('soul'), t.me.zone('deck')[0]]).toEqual([[G3], G2]);
    const left = called(CHIHAYA, 2, { deck: [G3, G2] }).pick();
    expect([left.me.zone('soul'), left.me.zone('deck')[0]]).toEqual([[], G3]);
  });

  test('does so with two cards with three markers', () => {
    const call = (): Scenario => called(CHIHAYA, 3, { deck: [G3, G2, G0] });
    const both = call().pick(G3, G2);
    expect([both.me.zone('soul'), both.me.zone('deck')[0]]).toEqual([[G3, G2], G0]);
    const one = call().pick(G3);
    expect([one.me.zone('soul'), one.me.zone('deck').slice(0, 2)]).toEqual([[G3], [G2, G0]]);
    const none = call().pick();
    const { cards } = none.expect('arrange');
    none.answer({ kind: 'arrange', cards: cards.toReversed() });
    expect([none.me.count('soul'), none.me.zone('deck').slice(0, 3)]).toEqual([0, [G2, G3, G0]]);
  });
});

test('Iwai strengthens a thief for a Soul-Blast, and for nothing with three markers', () => {
  const t = called(IWAI, 2, { soul: [G1], FR: YUSUKE, BR: KANJI }).yes();
  expect(t.ids(t.expect('cards').from).toSorted()).toEqual([P5, YUSUKE].toSorted());
  t.pick('V');
  expect([t.me.power('V'), t.me.count('soul')]).toEqual([23_000, 0]);
  const free = called(IWAI, 3, { soul: [G1], FR: YUSUKE }).pick('FR');
  expect([free.me.power('FR'), free.me.count('soul')]).toEqual([20_000, 1]);
});

describe('Ohya', () => {
  const look = (n: number): Scenario => called(OHYA, n, {}, { deck: [G3, G2] });

  test('shows her player the top card of the deck of the opponent', () => {
    const t = look(2);
    const { among, max } = t.expect('cards', 'me');
    expect([t.ids(among), max]).toEqual([[G3], 0]);
    expect(t.match.view(0).cards[among[0]!]!.def).toBe(G3);
    expect(t.match.view(1).cards[among[0]!]?.def).toBeUndefined();
    t.pick();
    expect([t.asking.kind, t.opp.zone('deck')[0]]).toEqual(['main', G3]);
  });

  test('may put it on the bottom with three markers', () => {
    const t = look(3).pick().yes();
    expect([t.opp.zone('deck')[0], t.opp.zone('deck').at(-1)]).toEqual([G2, G3]);
    expect(look(3).pick().no().opp.zone('deck')[0]).toBe(G3);
  });
});

describe('Oda', () => {
  const attack = (n: number, me: SideSetup = {}): Scenario =>
    called(ODA, n, { soul: [G1], FR: G2, ...me }, { hand: [G1, G2, G1], FL: G2 });

  test('lets the vanguard retire the first guardian that is put against it, once a turn', () => {
    const t = attack(2).yes().battle().attack('FR', 'V').guard(G1).noGuard();
    // The attack was not that of the vanguard.
    expect(t.opp.zone('drop')).toEqual([G1]);
    t.attack('V', 'V').guard(G2).yes();
    expect([t.opp.zone('drop'), t.attacking - t.defending]).toEqual([[G1, G2], 0]);
    t.guard(G1);
    expect([t.opp.zone('drop'), t.attacking - t.defending]).toEqual([[G1, G2], -5000]);
  });

  test('counts only the first', () => {
    const t = attack(3).battle().attack('V', 'V').guard(G1).no().guard(G2);
    expect([t.asking.kind, t.opp.zone('drop')]).toEqual(['guard', []]);
    // Of several that come together it is any one of them.
    const two = attack(3).battle().attack('V', 'V').guard(G1, G2).yes().pick(G2);
    expect(two.opp.zone('drop')).toEqual([G2]);
  });
});

test('Yoshida draws for a card from hand, or for a Counter-Blast with three markers', () => {
  const call = (n: number): Scenario => called(YOSHIDA, n, { damage: 1, hand: [G1], deck: [G3] });
  const t = call(2).pick(G1);
  expect([t.me.zone('hand'), t.me.zone('soul'), t.me.faceUpDamage]).toEqual([[G3], [G1], 1]);
  const paid = call(3).yes();
  expect([paid.me.zone('hand'), paid.me.count('soul'), paid.me.faceUpDamage]).toEqual([[G1, G3], 0, 0]);
  const kept = call(3).no().pick(G1);
  expect([kept.me.zone('hand'), kept.me.zone('soul'), kept.me.faceUpDamage]).toEqual([[G3], [G1], 1]);
});

test('every ally of P3 and P5 asks for its own protagonist', () => {
  for (const [id, { V, name }] of ALLIES) {
    if (V === P4) continue;
    const me = {
      V: V === P5 ? P3 : P5,
      hand: [G1],
      damage: 1,
      spent: 1,
      energy: 5,
      soul: 2,
      drop: [G1],
      FR: HARU,
    };
    const t = called(
      id,
      0,
      { ...me, order: markers(name), ...personas('FR', 'Milady') },
      { FL: G2, hand: 1 },
    );
    expect([id, t.asking.kind, t.me.count('hand'), t.me.count('soul'), t.me.energy]).toEqual([
      id,
      'main',
      1,
      2,
      5,
    ]);
  }
});
