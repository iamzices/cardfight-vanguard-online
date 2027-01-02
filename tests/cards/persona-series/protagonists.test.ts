import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type Scenario, scenario } from '../../support/scenario.ts';
import { arcana, markers, P3, P3P, P4, P5, personas, personasOf, token } from './support.ts';

const SHINJIRO = 'DZ-TBP02/033';
const KANJI = 'DZ-TBP02/039';
const HARU = 'DZ-TBP02/051';
const FUUKA = 'DZ-TBP02/060';
const RISE = 'DZ-TBP02/067';
const FUTABA = 'DZ-TBP02/074';
const MEROPE = 'DZ-TBP02/084';
const ELIZABETH = 'DZ-TBP02/024';
const MIYAMOTO = 'DZ-TBP02/100';
const EBIHARA = 'DZ-TBP02/042';
const IWAI = 'DZ-TBP02/124';

/** What the protagonists find is the same in every game, apart from whom they know. */
const LINES = [
  {
    line: ['DZ-TBP02/089', 'DZ-TBP02/087', 'DZ-TBP02/085', P3],
    team: 'SEES',
    persona: 'Orpheus (Male)',
    member: SHINJIRO,
    sentinel: FUUKA,
    ally: MIYAMOTO,
  },
  {
    line: ['DZ-TBP02/090', 'DZ-TBP02/088', 'DZ-TBP02/086', P3P],
    team: 'SEES',
    persona: 'Orpheus (Female)',
    member: SHINJIRO,
    sentinel: FUUKA,
    ally: MIYAMOTO,
  },
  {
    line: ['DZ-TBP02/110', 'DZ-TBP02/109', 'DZ-TBP02/108', P4],
    team: 'Investigation Team',
    persona: 'Izanagi',
    member: KANJI,
    sentinel: RISE,
    ally: EBIHARA,
  },
  {
    line: ['DZ-TBP02/123', 'DZ-TBP02/122', 'DZ-TBP02/121', P5],
    team: 'The Phantom Thieves of Hearts',
    persona: 'Arsène',
    member: HARU,
    sentinel: FUTABA,
    ally: IWAI,
  },
] as const;

describe.each(LINES)('the ride line to $line.3', ({ line, team, persona, member, sentinel, ally }) => {
  const [start, first, second, last] = line;

  test('puts the team and the first persona, and then finds a normal unit', () => {
    const t = scenario({ phase: 'ride', me: { V: start, ride: [first, second, last], hand: 4 } });
    t.ride(first).first(start).yes();
    // One card for the ride, two drawn.
    expect(t.me.count('hand')).toBe(5);
    expect(t.me.zone('order')).toEqual([token(team)]);
    expect(personasOf(t.me, 'V')).toEqual([persona]);

    const later = scenario({
      phase: 'ride',
      me: {
        V: first,
        ride: [second, last],
        hand: 1,
        deck: [G1, sentinel, member, ally],
        order: [token(team)],
        ...personas('V', persona),
      },
      opp: { V: G2 },
    });
    later.ride(second).yes();
    expect(later.ids(later.expect('cards').from)).toEqual([member, ally]);
    later.pick(member);
    expect(later.me.zone('hand')).toEqual([member]);
    expect(personasOf(later.me, 'V')).toEqual([persona]);
    expect(later.me.zone('order')).toEqual([token(team), token('The Fool')]);
  });

  test('does neither without the grade 3 in the ride deck', () => {
    const t = scenario({ phase: 'ride', me: { V: start, ride: [first, second], hand: 4 } }).ride(first);
    expect(t.asking.kind).toBe('main');
    expect([t.me.zone('order'), personasOf(t.me, 'V')]).toEqual([[], []]);
    t.endTurn().until('ride').ride(second);
    expect(t.asking.kind).toBe('main');
  });

  test('calls a companion and somebody who supports the team', () => {
    const t = scenario({
      me: { V: last, FL: G2, damage: 1, deck: [G1, member, sentinel, ally, MEROPE, G2, G3, member] },
      opp: { hand: 0 },
    });
    t.act('V');
    expect(t.ids(t.expect('cards').from)).toEqual([member, sentinel]);
    t.pick(member);
    expect(t.ids(t.expect('cards').from)).toEqual([ally, MEROPE]);
    t.pick(MEROPE).to('BC').to('FR');
    expect([t.me.at('BC'), t.me.at('FR')].toSorted()).toEqual([member, MEROPE].toSorted());
    expect(t.me.faceUpDamage).toBe(0);
    expect(t.canAct('V')).toBe(false);
  });

  test('lets the back row center of the team attack and intercept, stronger after a persona ride', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: last, hand: [last], BL: member, BC: member, damage: 1, deck: 20 },
      opp: { FL: G2, hand: 0 },
    });
    t.ride(last).until('main').act('V', '2').pick();
    expect([t.me.power('BL'), t.me.power('BC')]).toEqual([10_000, 20_000]);
    t.battle().attack('BC', 'FL').noGuard();
    expect(t.opp.at('FL')).toBeNull();
    expect(() => t.attack('BL', 'V')).toThrow();
    // The turn of the opponent is not the one in which the persona ride took place.
    t.endTurn().until('main').battle().attack('V', 'V');
    expect(t.me.power('BC')).toBe(10_000);
    expect(t.ids(t.expect('guard', 'me').intercept)).toEqual([member]);
    t.noGuard().endTurn().until('main');
    expect(() => t.battle().attack('BC', 'V')).toThrow();
  });
});

describe('P3 Protagonist and P3P Protagonist', () => {
  test('let Elizabeth fight from the back row center as well', () => {
    for (const V of [P3, P3P]) {
      const t = scenario({ me: { V, BC: ELIZABETH, damage: 1 }, opp: { hand: 1 } });
      t.act('V').pick().battle().attack('BC', 'V');
      expect(t.attacking).toBe(18_001);
    }
    const other = scenario({ me: { V: P4, BC: ELIZABETH, damage: 1 }, opp: { hand: 1 } });
    other.act('V').pick().battle();
    expect(() => other.attack('BC', 'V')).toThrow();
  });

  test('choose which of their two Arcana markers is put', () => {
    for (const V of [P3, P3P]) {
      const t = scenario({ phase: 'ride', me: { V, hand: [V], order: [token('SEES')] } }).ride(V);
      expect(t.expect('option').options).toEqual(['The Fool', 'Judgement']);
      t.choose('Judgement');
      expect([arcana(t, 'The Fool'), arcana(t, 'Judgement')]).toEqual([0, 1]);
    }
    // There can be three of a name, so that only one of the two is left.
    const t = scenario({
      phase: 'ride',
      me: { V: P3, hand: [P3], order: [token('SEES'), ...markers('Judgement')] },
    });
    expect(t.ride(P3).asking.kind).toBe('main');
    expect([arcana(t, 'The Fool'), arcana(t, 'Judgement')]).toEqual([1, 3]);
  });

  test('gain power for each marker, and Messiah with two personas and three markers of Judgement', () => {
    const say = (V: string, marker: string, ...had: string[]): Scenario => {
      const order = [token('SEES'), ...markers('Judgement', 2), token('The Sun')];
      const t = scenario({ phase: 'ride', me: { V, hand: [V], order, ...personas('V', ...had) } });
      return t.ride(V).choose(marker).act('V', '3');
    };
    // 13000, 10000 for the persona ride, and 1000 for each Arcana marker. SEES is none.
    const t = say(P3, 'The Fool', 'Thanatos', 'Orpheus (Male)');
    expect(t.me.power('V')).toBe(13_000 + 10_000 + 4000 + 5000);
    expect(personasOf(t.me, 'V')).toEqual(['Thanatos', 'Orpheus (Male)']);
    for (const [V, orpheus] of [
      [P3, 'Orpheus (Male)'],
      [P3P, 'Orpheus (Female)'],
    ] as const) {
      expect(personasOf(say(V, 'Judgement', orpheus).me, 'V')).toEqual([orpheus]);
      const both = say(V, 'Judgement', orpheus, 'Thanatos');
      expect(personasOf(both.me, 'V')).toEqual([orpheus, 'Thanatos', 'Messiah']);
      // Thanatos and Messiah add 5000 each.
      expect(both.me.power('V')).toBe(13_000 + 10_000 + 4000 + 5000 + 5000);
      both.endTurn().until('main');
      expect(both.me.power('V')).toBe(13_000);
    }
  });

  test('say Persona only in the turn of a persona ride', () => {
    for (const V of [P3, P3P, P4, P5])
      expect(scenario({ me: { V, BC: HARU, ...personas('BC', 'Milady') } }).canAct('V')).toBe(false);
  });
});

test('P4 Protagonist gains power and drive', () => {
  const t = scenario({ phase: 'ride', me: { V: P4, hand: [P4] } })
    .ride(P4)
    .act('V', '3');
  expect([t.me.power('V'), t.me.drive()]).toEqual([13_000 + 10_000 + 5000, 3]);
  expect(t.canAct('V')).toBe(false);
  t.endTurn().until('main');
  expect([t.me.power('V'), t.me.drive()]).toEqual([13_000, 2]);
});

describe('P5 Protagonist (Joker)', () => {
  const ridden = (...had: string[]): Scenario => {
    const t = scenario({
      phase: 'ride',
      me: { V: P5, hand: [P5], FL: HARU, BC: HARU, damage: 1, ...(had.length && personas('BC', ...had)) },
      opp: { FL: G2, hand: 1 },
    });
    return t.ride(P5);
  };

  test('lets a unit with a persona in the back row center check its drive when it attacks a vanguard', () => {
    const against = (target: 'V' | 'FL'): Scenario => {
      const t = ridden('Milady').act('V', '3').act('V').pick().battle();
      // The persona ride drew a card.
      expect(t.me.count('hand')).toBe(1);
      return t.attack('BC', target).noGuard();
    };
    expect(against('V').me.count('hand')).toBe(2);
    expect(against('FL').me.count('hand')).toBe(1);
  });

  test('needs a unit with a persona right there', () => {
    const t = ridden().act('V', '3');
    t.act('V').pick().battle().attack('BC', 'V').noGuard();
    expect(t.me.count('hand')).toBe(1);
  });
});

describe('the [Ace Units]', () => {
  const ACES = ['DZ-TBP02/001', 'DZ-TBP02/002', 'DZ-TBP02/003', 'DZ-TBP02/023'];

  test('search for a card with persona ride, once a fight among all of them', () => {
    for (const ace of ACES) {
      const t = scenario({ me: { hand: [ace, ACES[0]!, ACES[1]!], deck: [G1, P5, HARU, P3] } });
      t.call(ace, 'FL').yes();
      expect(t.ids(t.expect('cards').from)).toEqual([P5, P3]);
      t.pick(P3);
      expect(t.me.zone('hand')).toEqual([ACES[0], ACES[1], P3]);
      t.call(ACES[0]!, 'FR').call(ACES[1]!, 'FL');
      expect(t.asking.kind).toBe('main');
    }
  });

  test('attack with 5000 more against a grade 3, and 5000 more again after a persona ride', () => {
    const attack = (phase: 'ride' | 'main', V: string): number => {
      const t = scenario({ phase, me: { V: P5, hand: [P5], FL: ACES[0] }, opp: { V, hand: 1 } });
      if (phase === 'ride') t.ride(P5);
      const before = t.battle().me.power('FL');
      return t.attack('FL', 'V').attacking - before;
    };
    expect([attack('main', G2), attack('main', G3), attack('ride', G3)]).toEqual([0, 5000, 10_000]);
  });
});
