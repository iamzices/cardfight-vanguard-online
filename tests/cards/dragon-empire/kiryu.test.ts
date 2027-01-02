import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const DRAGON = 'DZ-BT16/EX37'; // "The Dragon of Dojima, Kazuma Kiryu", grade 0
const KIRYU = 'DZ-BT16/EX01'; // "Kazuma Kiryu", grade 3
const NISHIKIYAMA = 'DZ-BT16/EX02';
const MAKOTO_DATE = 'DZ-BT16/EX03';
const MAJIMA = 'DZ-BT16/EX04';
const KAORU_SAYAMA = 'DZ-BT16/EX05';
const RYUJI_GODA = 'DZ-BT16/EX06';
const MINE = 'DZ-BT16/EX07';
const DAIGO = 'DZ-BT16/EX08';
const KAZAMA = 'DZ-BT16/EX09';
const ARASE = 'DZ-BT16/EX12';
const KAZUKI = 'DZ-BT16/EX13';
const KASHIWAGI = 'DZ-BT16/EX16';
const TANAKA = 'DZ-BT16/EX21';
const MATSUSHIGE = 'DZ-BT16/EX23';
const YUYA = 'DZ-BT16/EX24';
const KANDA = 'DZ-BT16/EX33';
const [REVERSAL, CRITICAL] = ['DZ-BT16/EX36', 'DZ-BT16/EX39'];

// The cards that wait in a ride deck of "The Dragon of Dojima".
const [YUMI, THE_GIRL, REINA] = ['DZ-BT16/EX25', 'DZ-BT16/EX15', 'DZ-BT16/EX10'];
const [TAMIYO, JIN_GODA] = ['DZ-BT16/EX31', 'DZ-BT16/EX27'];
const [MORNING_GLORY, YAYOI, ELDEST_DAUGHTER] = ['DZ-BT16/EX35', 'DZ-BT16/EX29', 'DZ-BT16/EX32'];
const GENERATOR = 'DZ-TD01/005';

const grade = (t: Scenario): number => t.match.game.grade(t.me.uid('V'));

describe('The Dragon of Dojima, Kazuma Kiryu', () => {
  const rising = (me: SideSetup, turn = 6): Scenario =>
    scenario({ me: { V: DRAGON, noCrest: true, ...me }, turn, fresh: true });
  const nextTurn = (t: Scenario): Scenario => {
    for (const _ of ['theirs', 'mine']) {
      t.endTurn();
      if (t.asking.kind === 'ride') t.answer({ kind: 'ride', uid: null });
    }
    return t;
  };

  test('rises with each card that it takes from its ride deck, and is Kazuma Kiryu after the third', () => {
    const ride = [YUMI, THE_GIRL, REINA, GENERATOR];
    const t = rising({ ride, hand: [KIRYU, G1, G2], deck: [G1, G1, G1, MAKOTO_DATE, KIRYU] }, 2);
    expect([grade(t), t.me.power('V')]).toEqual([0, 6000]);
    t.pick(YUMI).pick(GENERATOR);
    expect([grade(t), t.me.power('V')]).toEqual([1, 8000]);
    expect([t.me.zone('crest'), t.me.energy]).toEqual([[GENERATOR], 3]);

    nextTurn(t).pick(THE_GIRL);
    expect([grade(t), t.me.power('V')]).toEqual([2, 10_000]);
    t.yes().pick(G1).pick(MAKOTO_DATE);
    expect(t.me.zone('hand')).toContain(MAKOTO_DATE);

    nextTurn(t).pick(REINA);
    expect([grade(t), t.me.power('V')]).toEqual([3, 12_000]);
    expect(t.expect('option').options).toEqual(['Your hand', 'Your deck']);
    t.choose('Your deck').pick(KIRYU);
    expect([t.me.at('V'), t.me.rested('V'), t.asking.kind]).toEqual([KIRYU, false, 'main']);
    expect(t.me.zone('soul')).toEqual([YUMI, THE_GIRL, G1, REINA, DRAGON]);
  });

  test('keeps its grade in the turn of the opponent, for cards of different names from the ride deck', () => {
    const t = scenario({ me: { V: DRAGON, fromRide: [YUMI, THE_GIRL, YUMI], soul: [KAZUKI, REINA] } });
    expect([grade(t), t.me.power('V')]).toEqual([2, 10_000]);
    expect([grade(t.endTurn()), t.me.power('V')]).toEqual([2, 10_000]);
  });

  test('brings no Energy for whoever went first, or without the Energy Generator', () => {
    expect(
      rising({ ride: [YUMI, GENERATOR] }, 3)
        .pick(YUMI)
        .pick(GENERATOR).me.energy,
    ).toBe(0);
    expect(rising({ ride: [YUMI] }, 2).pick(YUMI).me.energy).toBe(0);
    expect(
      rising({ ride: [YUMI, GENERATOR] }, 2)
        .pick(YUMI)
        .pick().me.energy,
    ).toBe(0);
  });

  test('looks for Kazuma Kiryu again in the next turn if it has not found him', () => {
    const t = rising({ fromRide: [YUMI, THE_GIRL], ride: [REINA], hand: [KIRYU] }).pick(REINA);
    t.choose('Your hand').pick();
    expect(t.me.at('V')).toBe(DRAGON);
    nextTurn(t).choose('Your hand').pick(KIRYU);
    expect(t.me.at('V')).toBe(KIRYU);
  });
});

describe('the cards in the ride deck of Kazuma Kiryu', () => {
  /** The Dragon of Dojima puts the first of them into the soul. */
  const taken = (ride: string[], me: SideSetup): Scenario =>
    scenario({ me: { V: DRAGON, ride, hand: [G1, G2], ...me }, fresh: true }).pick(ride[0]!);

  test('find friends for him when they are put into the soul', () => {
    const tamiyo = taken([TAMIYO], { deck: [G1, KAORU_SAYAMA] })
      .yes()
      .pick(G2)
      .pick(KAORU_SAYAMA);
    expect([tamiyo.me.zone('soul'), tamiyo.me.zone('hand')]).toEqual([
      [TAMIYO, G2],
      [G1, KAORU_SAYAMA],
    ]);
    const glory = taken([MORNING_GLORY, ELDEST_DAUGHTER], { deck: [G1, KASHIWAGI] });
    expect(glory.yes().pick(KASHIWAGI).me.zone('soul')).toEqual([MORNING_GLORY, KASHIWAGI]);
  });

  test('need the one that is still to come, and the one before', () => {
    const soul = { fromRide: [YUMI], deck: [MAKOTO_DATE] };
    expect(taken([THE_GIRL, REINA], soul).asking.kind).toBe('option');
    expect(taken([THE_GIRL, JIN_GODA], soul).asking.kind).toBe('main');
    expect(taken([THE_GIRL, REINA], { ...soul, fromRide: [TAMIYO] }).asking.kind).toBe('main');
    expect(taken([MORNING_GLORY, REINA], { deck: [KASHIWAGI] }).asking.kind).toBe('main');
  });

  test('are bound from the soul to help the units on the field, each name once', () => {
    const helped = (from: string, me: SideSetup, opp: SideSetup = {}): Scenario => {
      const t = scenario({ me: { V: KIRYU, fromRide: [from], noCrest: true, ...me }, opp });
      return t.canAct(from) ? t.act(from) : t;
    };
    const yumi = helped(YUMI, { FL: NISHIKIYAMA });
    expect([yumi.me.zone('bind'), yumi.me.count('hand')]).toEqual([[YUMI], 1]);
    expect(helped(YUMI, { FL: RYUJI_GODA }).me.zone('bind')).toEqual([]);
    expect(helped(YUMI, { FL: NISHIKIYAMA, bind: [YUMI] }).me.count('hand')).toBe(0);

    const reina = helped(REINA, { FL: NISHIKIYAMA });
    expect(reina.me.power('FL')).toBe(15_000);
    expect(reina.endTurn().me.power('FL')).toBe(10_000);
    expect(helped(REINA, { FL: NISHIKIYAMA }, { V: G2 }).me.power('FL')).toBe(10_000);

    const jin = helped(JIN_GODA, { drop: [KAORU_SAYAMA, RYUJI_GODA], energy: 3 }).to('FR');
    expect([jin.me.at('FR'), jin.me.zone('soul'), jin.me.energy]).toEqual([KAORU_SAYAMA, [RYUJI_GODA], 0]);
  });

  test('Yayoi Dojima draws beside Ryuji Goda, or finds Daigo for a card from hand with Morning Glory', () => {
    const bound = (me: SideSetup): Scenario =>
      scenario({ me: { V: KIRYU, fromRide: [YAYOI], hand: [G1], deck: [G1, DAIGO], ...me } }).act(YAYOI);
    expect(bound({ FL: RYUJI_GODA }).me.count('hand')).toBe(2);
    const t = bound({ FL: RYUJI_GODA, fromRide: [YAYOI, MORNING_GLORY] });
    t.choose('Morning Glory').yes().pick(DAIGO).to('FR');
    expect([t.me.at('FR'), t.me.zone('soul'), t.me.count('hand')]).toEqual([DAIGO, [MORNING_GLORY, G1], 0]);
  });

  test('the eldest daughter goes back to the ride deck for another Kiryu', () => {
    const me = { V: KIRYU, hand: [G1], drop: [DRAGON, G2], deck: [KIRYU] };
    const t = scenario({ me: { ...me, fromRide: [MORNING_GLORY, ELDEST_DAUGHTER] } });
    t.act(ELDEST_DAUGHTER).choose('Your deck').pick(KIRYU);
    expect([t.me.zone('ride'), t.me.zone('soul')]).toEqual([[ELDEST_DAUGHTER], [MORNING_GLORY, G1]]);
    expect(t.me.zone('hand')).toEqual([KIRYU]);
    // One from the main deck has no ride deck to go back to.
    const other = scenario({ me: { ...me, soul: [MORNING_GLORY, ELDEST_DAUGHTER] } });
    expect(other.canAct(ELDEST_DAUGHTER)).toBe(false);
  });
});

describe('Kazuma Kiryu', () => {
  test('is stronger in his turn for each <Yakuza> in the soul and bind zone', () => {
    const t = scenario({ me: { V: KIRYU, soul: [YUMI, G1, KAZUKI], bind: [REINA], drop: [MINE] } });
    expect(t.me.power('V')).toBe(16_000);
    expect(t.endTurn().me.power('V')).toBe(13_000);
  });

  test('puts a <Yakuza> into the soul to find another one among seven cards, except for a sentinel', () => {
    const deck = [G1, REVERSAL, ARASE, G2, G3, REINA, CRITICAL, MINE];
    const t = scenario({ me: { V: KIRYU, FR: MATSUSHIGE, hand: [G1, KAZUKI], deck } }).act('V');
    expect(t.ids(t.expect('cards').from)).toEqual([MATSUSHIGE, KAZUKI]);
    t.pick('FR');
    expect(t.ids(t.expect('cards').from)).toEqual([ARASE, REINA, CRITICAL]);
    t.pick(ARASE);
    expect([t.me.at('FR'), t.me.zone('hand')]).toEqual([null, [G1, KAZUKI, ARASE]]);
    expect(t.canAct('V')).toBe(false);
  });

  test('stands after his attack for a Counter-Blast, with one drive check less', () => {
    const t = scenario({ me: { V: KIRYU, damage: 2 }, opp: { hand: 0 }, phase: 'battle' });
    t.attack('V', 'V').until('option').yes();
    expect([t.me.rested('V'), t.me.drive(), t.me.faceUpDamage]).toEqual([false, 1, 1]);
    expect(t.attack('V', 'V').until('option', 'battle', 'main').active).toBe('opp');
  });
});

/** Kazuma Kiryu attacks, and stands again for a Counter-Blast. */
function kiryuStands(me: SideSetup, opp: SideSetup = {}): Scenario {
  const t = scenario({
    me: { V: KIRYU, damage: 2, noCrest: true, ...me },
    opp: { hand: 0, ...opp },
    phase: 'battle',
  });
  return t.attack('V', 'V').until('option').yes();
}

describe('Akira Nishikiyama', () => {
  test('comes out of the soul, and finds one of his family or gets the Counter-Blast back', () => {
    const called = (deck: string[]): Scenario => {
      const t = scenario({ me: { V: KIRYU, soul: [NISHIKIYAMA, G1, G2], deck, damage: 2 } });
      return t.act(NISHIKIYAMA).pick(G1).to('FL').yes();
    };
    const t = called([G1, ARASE, KIRYU, MATSUSHIGE]);
    expect([t.me.power('FL'), t.ids(t.expect('cards').from)]).toEqual([15_000, [ARASE, MATSUSHIGE]]);
    t.pick(ARASE);
    expect([t.me.zone('hand'), t.me.faceUpDamage]).toEqual([[ARASE], 1]);
    expect(called([G1, KIRYU]).pick().me.faceUpDamage).toBe(2);
    // He does not pay for himself.
    expect(scenario({ me: { V: KIRYU, soul: [NISHIKIYAMA] } }).canAct(NISHIKIYAMA)).toBe(false);
  });

  test('stands on the left together with Kiryu, if Reina was in the ride deck', () => {
    const t = kiryuStands({ FL: NISHIKIYAMA, fromRide: [REINA], energy: 3, rested: ['FL'] }).yes();
    expect([t.me.rested('FL'), t.me.power('FL'), t.me.energy]).toEqual([false, 15_000, 0]);
    for (const me of [
      { FR: NISHIKIYAMA, fromRide: [REINA], energy: 3 },
      { FL: NISHIKIYAMA, soul: [REINA], energy: 3 },
      { FL: NISHIKIYAMA, fromRide: [JIN_GODA], energy: 3 },
      { FL: NISHIKIYAMA, fromRide: [REINA], energy: 2 },
    ])
      expect(kiryuStands(me).asking.kind).toBe('battle');
  });
});

describe('Ryuji Goda', () => {
  test('is called from the soul to the front row on the left', () => {
    const t = scenario({ me: { V: KIRYU, soul: [RYUJI_GODA, G1] } }).act(RYUJI_GODA);
    expect([t.me.at('FL'), t.me.power('FL'), t.me.zone('drop')]).toEqual([RYUJI_GODA, 15_000, [G1]]);
  });

  test('draws for Energy when he attacks there, and gets stronger for having paid', () => {
    const attacked = (me: SideSetup): Scenario =>
      scenario({ me: { V: KIRYU, FL: RYUJI_GODA, energy: 3, noCrest: true, ...me }, phase: 'battle' });
    const t = attacked({}).attack('FL', 'V').yes().yes();
    expect([t.me.energy, t.me.count('hand'), t.me.power('FL')]).toEqual([0, 1, 15_000]);
    const skipped = attacked({}).attack('FL', 'V').yes().no();
    expect([skipped.me.energy, skipped.me.power('FL')]).toEqual([3, 10_000]);
    const early = attacked({ V: DRAGON }).attack('FL', 'V').yes().yes();
    expect([early.me.count('hand'), early.me.power('FL')]).toEqual([1, 10_000]);
    expect(attacked({ FL: G1, FR: RYUJI_GODA }).attack('FR', 'V').asking.kind).toBe('battle');
  });

  test('makes a drive check instead after Kiryu has stood, if Jin Goda was in the ride deck', () => {
    const attacked = (me: SideSetup, opp?: SideSetup): Scenario =>
      kiryuStands({ FL: RYUJI_GODA, hand: [G1, G2], energy: 3, ...me }, opp)
        .attack('FL', 'V')
        .yes();
    const t = attacked({ fromRide: [JIN_GODA], deck: [G1, G1, G3] });
    expect(t.expect('option').options).toHaveLength(2);
    t.choose('drive checks').yes().pick(G2);
    expect([t.me.power('FL'), t.me.zone('drop')]).toEqual([15_000, [G2]]);
    // Two cards for the first attack, and one for this.
    expect([t.me.count('hand'), t.me.zone('hand').at(-1)]).toEqual([4, G3]);
    const offers = (from: Scenario): string | undefined => from.expect('option').cost;
    expect(offers(attacked({ soul: [JIN_GODA] }))).toBe('Energy-Blast 3');
    expect(offers(attacked({ fromRide: [JIN_GODA] }, { V: G2 }))).toBe('Energy-Blast 3');
  });
});

describe('Yoshitaka Mine and Tsuyoshi Kanda', () => {
  test('Mine draws on the left, for Energy or for a card from hand, with Morning Glory in the soul', () => {
    const called = (circle: 'FL' | 'FR', soul: string[]): Scenario => {
      const t = scenario({ me: { V: KIRYU, hand: [MINE, G1, G2], soul, energy: 3, noCrest: true } });
      return t.call(MINE, circle);
    };
    const t = called('FL', [MORNING_GLORY]).yes().choose('from hand').pick(G1);
    expect([t.me.zone('soul'), t.me.energy, t.me.count('hand')]).toEqual([[MORNING_GLORY, G1], 3, 2]);
    expect(called('FL', [MORNING_GLORY]).yes().choose('Energy').me.energy).toBe(0);
    expect(called('FR', [MORNING_GLORY]).asking.kind).toBe('main');
    expect(called('FL', [YUMI]).asking.kind).toBe('main');
  });

  test('Kanda attacks and intercepts from behind Mine, as a unit with an original 15000 power', () => {
    const attacker = { V: KIRYU, FL: MINE, BL: KANDA };
    const t = scenario({ me: attacker, opp: { hand: 1 }, phase: 'battle' });
    expect([t.me.power('BL'), t.attack('BL', 'V').attacking]).toEqual([15_000, 20_000]);
    const alone = scenario({ me: { ...attacker, FL: G2 }, opp: { hand: 1 }, phase: 'battle' });
    expect([alone.me.power('BL'), alone.expect('battle').attackers.length]).toEqual([10_000, 2]);
    const guarding = { ...attacker, BR: KANDA, hand: 1 };
    const d = scenario({ active: 'opp', me: guarding, phase: 'battle' }).attack('V', 'V');
    expect(d.expect('guard').intercept).toEqual([d.me.uid('FL'), d.me.uid('BL')]);
    expect(d.guard('BL').defending).toBe(18_000);
  });

  test('Kanda is stronger still after a persona ride', () => {
    const me = { V: KIRYU, FL: MINE, BL: KANDA, hand: [KIRYU] };
    const t = scenario({ me, opp: { hand: 1 }, phase: 'ride' })
      .ride(KIRYU)
      .until('main')
      .battle();
    expect(t.attack('BL', 'V').attacking).toBe(30_000);
  });

  test("Mine gets Kanda's original power when Kiryu stands by himself, and binds him for a drive", () => {
    const t = kiryuStands({ FL: MINE, BL: KANDA });
    expect(t.me.power('FL')).toBe(25_000);
    t.yes();
    expect([t.me.zone('bind'), t.me.at('BL'), t.me.drive()]).toEqual([[KANDA], null, 2]);
    // He is not bound twice, nor from another column, nor against a low grade.
    for (const t of [
      kiryuStands({ FL: MINE, BL: KANDA, bind: [KANDA] }),
      kiryuStands({ FL: MINE, BR: KANDA }),
      kiryuStands({ FL: MINE, BL: KANDA }, { V: G2 }),
    ])
      expect([t.asking.kind, t.me.drive()]).toEqual(['battle', 1]);
    // An over trigger that stands Kiryu is not his own ability.
    const OVER = 'DZ-BT16/EX38';
    const over = scenario({ me: { V: KIRYU, FL: MINE, BL: KANDA, deck: [OVER] }, phase: 'battle' });
    over.attack('V', 'V').until('battle');
    expect([over.me.rested('V'), over.me.power('FL')]).toEqual([false, 10_000]);
  });
});

describe('those who stand by Kazuma Kiryu', () => {
  /** He is ridden with somebody waiting in the drop zone. */
  const arrival = (drop: string[], me: SideSetup = {}): Scenario =>
    scenario({
      me: { V: G3, hand: [KIRYU], drop, energy: 3, damage: 1, noCrest: true, ...me },
      phase: 'ride',
    }).ride(KIRYU);

  test('the police come from the drop zone in the turn he arrives, to whom they belong', () => {
    for (const [officer, friend] of [
      [MAKOTO_DATE, NISHIKIYAMA],
      [KAORU_SAYAMA, RYUJI_GODA],
    ] as const) {
      const t = arrival([officer], { FL: friend }).act(officer).to('FR');
      expect([t.me.at('FR'), t.me.energy]).toEqual([officer, 0]);
      expect(arrival([officer], { FL: G2 }).canAct(officer)).toBe(false);
      const later = scenario({ me: { V: KIRYU, FL: friend, drop: [officer], energy: 3 } });
      expect(later.canAct(officer)).toBe(false);
    }
  });

  test('they guard better for him, and better still at grade 3', () => {
    const shield = (officer: string, V: string): number =>
      scenario({ active: 'opp', phase: 'battle', me: { V, hand: [officer, G1] } })
        .attack('V', 'V')
        .guard(officer).me.shield;
    expect([shield(MAKOTO_DATE, KIRYU), shield(KAORU_SAYAMA, KIRYU)]).toEqual([10_000, 15_000]);
    expect([shield(MAKOTO_DATE, DRAGON), shield(KAORU_SAYAMA, DRAGON)]).toEqual([10_000, 10_000]);
    const power = (V: string): number => scenario({ me: { V, FR: MAKOTO_DATE } }).me.power('FR');
    expect([power(KIRYU), power(DRAGON)]).toEqual([15_000, 10_000]);
  });

  test('Goro Majima lends his power from the back row, and may follow the others into the soul', () => {
    const t = scenario({
      me: { V: KIRYU, FL: G2, BC: MAJIMA, drop: [MATSUSHIGE, G1] },
      opp: { hand: 1 },
      phase: 'battle',
    });
    expect(t.attack('V', 'V').yes().attacking).toBe(28_000);
    t.noGuard().until('option').yes();
    expect([t.me.at('BC'), t.me.zone('soul')]).toEqual([null, [MAJIMA, MATSUSHIGE]]);
    expect(t.me.power('V')).toBe(15_000);
    const front = scenario({ me: { V: KIRYU, FL: MAJIMA }, opp: { hand: 1 }, phase: 'battle' });
    expect(front.attack('V', 'V').attacking).toBe(13_000);
  });

  test('Daigo Dojima answers his arrival, and brings somebody of the Tojo Clan along', () => {
    const t = arrival([DAIGO, MAKOTO_DATE, MATSUSHIGE, G1]).yes().to('FR').yes().to('BR');
    expect([t.me.at('FR'), t.me.at('BR')]).toEqual([DAIGO, MATSUSHIGE]);
    expect(t.me.zone('drop')).toEqual([MAKOTO_DATE, G1]);
    const boosted = (BR: string, me: SideSetup = {}): number => {
      const t = scenario({ me: { V: KIRYU, FR: DAIGO, BR, ...me }, opp: { hand: 1 }, phase: 'battle' });
      return t.attack('FR', 'V', true).attacking;
    };
    expect([boosted(MATSUSHIGE), boosted(G1)]).toEqual([23_000, 18_000]);
    // Osamu Kashiwagi raises his original power from the soul, as long as there is no second Kashiwagi.
    expect(boosted(MATSUSHIGE, { soul: [KASHIWAGI] })).toBe(28_000);
    expect(boosted(MATSUSHIGE, { soul: [KASHIWAGI], drop: [KASHIWAGI] })).toBe(23_000);
  });

  test('those in the soul, and Shinji Tanaka from hand, protect him when he is attacked', () => {
    const attacked = (me: SideSetup, target: 'V' | 'FL' = 'V'): Scenario =>
      scenario({ active: 'opp', phase: 'battle', me: { V: KIRYU, hand: 1, ...me } }).attack('V', target);
    for (const soul of [[KAZAMA], [KASHIWAGI]])
      expect(attacked({ soul }).yes().me.zone('bind')).toEqual(soul);
    expect(attacked({ soul: [KAZAMA] }).yes().defending).toBe(23_000);
    expect(attacked({ soul: [KAZAMA], FL: G2 }, 'FL').asking.kind).toBe('guard');
    expect(attacked({ hand: [TANAKA, G1] }).yes().defending).toBe(23_000);
    expect(attacked({ hand: 1, BR: TANAKA }).yes().defending).toBe(23_000);
    // Yuya guards himself, and better with Kazuki in the soul.
    expect(attacked({ soul: [YUYA] }).yes().defending).toBe(23_000);
    expect(attacked({ soul: [YUYA, KAZUKI] }).yes().defending).toBe(28_000);
  });

  test('Shinji Tanaka stands again after he has boosted Kiryu or Nishikiyama', () => {
    const boosted = (me: SideSetup, from: 'V' | 'FL', booster: 'BC' | 'BL'): boolean =>
      scenario({ me: { V: KIRYU, ...me }, opp: { hand: 0 }, phase: 'battle' })
        .attack(from, 'V', true)
        .until('battle')
        .me.rested(booster);
    expect(boosted({ BC: TANAKA, FL: G2 }, 'V', 'BC')).toBe(false);
    expect(boosted({ BL: TANAKA, FL: NISHIKIYAMA }, 'FL', 'BL')).toBe(false);
    expect(boosted({ BL: TANAKA, FL: RYUJI_GODA }, 'FL', 'BL')).toBe(true);
  });

  test('Il Yu-jin goes back to the deck after five attacks in vain, one of them in a turn', () => {
    const IL_YU_JIN = 'DZ-BT16/EX30';
    const survived = (attacks: number): Scenario => {
      const me = { V: KIRYU, soul: [IL_YU_JIN, IL_YU_JIN], hand: [REVERSAL], noCrest: true };
      const t = scenario({ active: 'opp', phase: 'battle', me });
      t.afterAttacks(attacks - 1, 'V')
        .attack('V', 'V')
        .guard(REVERSAL);
      return t.until('option', 'main');
    };
    const t = survived(5).yes();
    expect([t.me.zone('deck').at(-1), t.me.zone('soul')]).toEqual([IL_YU_JIN, [IL_YU_JIN]]);
    expect([t.active, t.asking.kind]).toEqual(['me', 'main']);
    expect(survived(4).me.count('soul')).toBe(2);
  });
});
