import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const LEADER = 'D-LBT01/001';
const HOLY_EGG = 'D-SS05/010';
const AIM = 'D-LBT01/021';
const EVELYN = 'D-LBT01/010';
const KATALYN = 'D-LBT01/033';
const LEONA = 'D-LBT01/016';
const NECCELA = 'D-SS05/018';
const PAYTON = 'D-SS05/031';
const READETTA = 'DZ-LBT01/034';
const PIRESSO = 'DZ-LBT01/050';
const CHIAARO = 'DZ-LBT02/023';
const TUADINE = 'DZ-LBT02/033';
const FIELNE = 'DZ-LBT02/048';
const ORTIIMO = 'DZ-SS15/Re34';
const SENTINEL = 'D-LBT01/047';
/** Elementaria Sanctitude, a sentinel that is an order. */
const SANCTITUDE = 'D-SS08/023';

/** Five differently named Earnescorrect units that do nothing by themselves when the order is played. */
const STAGE = { V: LEADER, FL: EVELYN, FR: FIELNE, BL: PAYTON, BR: NECCELA };

describe('Aim to be the Strongest Idol!', () => {
  test('lets Clarissa battle three units in either row and draw for each one she hits', () => {
    const t = scenario({
      me: { ...STAGE, hand: [AIM] },
      opp: { FL: G3, FR: G3, BC: G1 },
    });
    t.play(AIM);
    expect([t.me.power('V'), t.me.power('FL')]).toEqual([18_000, 13_000]);
    t.battle().attack('V', 'V').pick('FL', 'BC');
    // Three hits: three cards drawn, and three times +5,000 for one of the members.
    t.pick('FL').pick('FL').pick('FL');
    expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BC')]).toEqual([null, G3, null]);
    expect(t.me.power('FL')).toBe(28_000);
    expect(t.me.count('hand')).toBe(2 + 3);
  });

  test('needs five different Earnescorrect names, and DressUp shares the name of the Leader', () => {
    const four = scenario({ me: { ...STAGE, BR: PAYTON, hand: [AIM] } });
    expect(four.expect('main').order).toHaveLength(0);
    const twins = scenario({ me: { ...STAGE, V: HOLY_EGG, FL: LEADER, hand: [AIM] } });
    expect(twins.expect('main').order).toHaveLength(0);
    const dressedUp = scenario({ me: { ...STAGE, V: HOLY_EGG, hand: [AIM] } });
    expect(dressedUp.expect('main').order).toHaveLength(1);
  });

  test('gives only power while the opposing vanguard is below grade 3', () => {
    const t = scenario({ me: { ...STAGE, hand: [AIM] }, opp: { V: G2, FL: G1 } });
    t.play(AIM).battle().attack('V', 'V');
    expect(t.opp.at('FL')).toBe(G1);
    expect(t.opp.count('damage')).toBe(1);
  });
});

test('Earnescorrect Leader, Clarissa finds the order when she rides Accurate Interval, Clarissa', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: 'D-LBT01/036', ride: [LEADER], hand: 1, damage: 1, deck: [G1, AIM] },
  });
  t.ride(LEADER).yes().pick(AIM);
  expect(t.me.zone('hand')).toEqual([AIM]);
  expect(t.me.faceUpDamage).toBe(0);
});

test('Accurate Interval and Serious Challenger scout seven cards, and are stronger alone', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: 'D-LBT01/090', ride: ['D-LBT01/036'], hand: 1, soul: 1, deck: [G1, LEADER, EVELYN] },
  });
  expect(t.me.power('V')).toBe(13_000);
  t.ride('D-LBT01/036').yes().pick(G1);
  // Grade 3 cards are not among the choices.
  expect(t.expect('cards').from).toHaveLength(1);
  t.pick(EVELYN);
  expect(t.me.zone('hand')).toEqual([EVELYN]);
  expect(t.me.count('soul')).toBe(1);
  expect(t.me.power('V')).toBe(15_000);

  const first = scenario({
    phase: 'ride',
    me: {
      V: 'D-LBT01/102',
      ride: ['D-LBT01/090'],
      hand: 1,
      deck: [G1, READETTA, EVELYN, KATALYN, G1, G1, G1, PAYTON],
    },
  });
  first.ride('D-LBT01/090').first('D-LBT01/090');
  // Among the seven cards, only Readetta is of grade 1 or less.
  expect(first.expect('cards').from).toHaveLength(1);
  first.pick(READETTA);
  // The others went to the bottom, so Dignified Will then draws the eighth card.
  expect(first.me.zone('hand')).toEqual([READETTA, PAYTON]);
});

describe('Holy Egg Festival Praxis Committee Chief, Clarissa', () => {
  test('persona rides over the Leader and may then pay with the soul', () => {
    const t = scenario({ phase: 'ride', me: { V: LEADER, hand: [HOLY_EGG], drop: [AIM] } });
    t.ride(HOLY_EGG);
    expect(t.me.power('V')).toBe(23_000);
    t.act('V').choose(0).pick(AIM);
    expect(t.me.zone('hand')).toEqual([G1, AIM]);
    expect(t.me.zone('drop')).toEqual([LEADER]);
  });

  test('searches either the drop zone or the deck, and shuffles only the deck', () => {
    const board = { V: HOLY_EGG, hand: [LEADER], drop: [AIM], deck: [G0, AIM] };
    const drop = scenario({ me: board });
    drop.act('V').choose(0);
    expect(drop.expect('cards').from.map((u) => drop.match.game.card(u).zone)).toEqual(['drop']);
    drop.pick(AIM);
    expect(drop.me.zone('deck').slice(0, 2)).toEqual([G0, AIM]);
    const deck = scenario({ me: board });
    deck.act('V').choose(1);
    const { from, among } = deck.expect('cards');
    expect([from.length, from.length + among.length]).toEqual([1, 20]);
    deck.pick(AIM);
    expect(deck.me.zone('drop')).toEqual([AIM, LEADER]);
  });

  test('otherwise discards a grade 3 Clarissa, and draws two once per turn when she hits', () => {
    const board = { V: HOLY_EGG, FL: EVELYN, FR: G2, deck: [AIM] };
    expect(scenario({ me: { ...board, hand: [G3], soul: 1 } }).canAct('V')).toBe(false);
    const t = scenario({ me: { ...board, hand: [LEADER] } });
    t.act('V').pick(AIM);
    expect(t.me.zone('drop')).toEqual([LEADER]);
    t.battle().attack('V', 'V').yes();
    expect(t.me.count('hand')).toBe(1 + 2 + 2);
    expect([t.me.power('FL'), t.me.power('FR')]).toEqual([13_000, 10_000]);
  });
});

test('Evelyn calls a member who is not on the field yet to an open circle', () => {
  const t = scenario({
    me: { V: LEADER, FR: KATALYN, hand: [EVELYN], damage: 1, deck: [KATALYN, EVELYN, READETTA, LEADER] },
  });
  t.call(EVELYN, 'FL').yes();
  expect(t.expect('cards').from).toHaveLength(1);
  t.pick(READETTA);
  expect(t.expect('circle').circles).toEqual(['BL', 'BC', 'BR']);
  t.to('BL');
  expect(t.me.at('BL')).toBe(READETTA);
});

test('Leona takes back a member retired on the opposing turn', () => {
  const board = { V: LEADER, FL: KATALYN, BL: LEONA, hand: 1, soul: 1 };
  const t = scenario({ active: 'opp', phase: 'battle', me: board, opp: { FL: G3 } });
  t.attack('FL', 'FL').noGuard().yes();
  expect(t.me.zone('hand')).toEqual([KATALYN]);
  expect(t.me.count('soul')).toBe(0);
});

test('Leona cannot take back a card that has left the drop zone in between', () => {
  const t = scenario({
    active: 'opp',
    phase: 'battle',
    me: { V: LEADER, FL: KATALYN, FR: EVELYN, BL: LEONA, BR: LEONA, hand: [G0], soul: 4 },
    opp: { V: G3 },
  });
  t.match.game.modify({ on: [t.opp.uid('V')], flags: ['attacksAllFront'] }, 'turn', 1);
  t.attack('V', 'V').noGuard();
  // Katalyn comes back for the blank card, then Evelyn for Katalyn. Both have been in hand by now.
  t.yes().until('option').yes().until('battle', 'option');
  expect(t.asking.kind).toBe('battle');
  expect(t.me.count('soul')).toBe(2);
});

test('Katalyn and Readetta stand up when Clarissa hits, Readetta only from the back row', () => {
  const t = scenario({
    me: {
      V: LEADER,
      FL: KATALYN,
      BL: READETTA,
      FR: READETTA,
      damage: 1,
      hand: 1,
      rested: ['FL', 'BL', 'FR'],
    },
  });
  t.battle().attack('V', 'V').until('battle');
  expect([t.me.rested('FL'), t.me.rested('BL'), t.me.rested('FR')]).toEqual([false, false, true]);
});

test('Neccela works from hand and stands a rear-guard on the turn the order was played', () => {
  const t = scenario({
    me: { ...STAGE, BR: TUADINE, hand: [NECCELA, AIM], damage: 1, rested: ['FL'] },
    opp: { V: G2 },
  });
  t.act(NECCELA);
  expect(t.me.zone('soul')).toEqual([NECCELA]);
  t.play(AIM).battle().attack('V', 'V').pick('FL');
  expect(t.me.rested('FL')).toBe(false);
});

test('Piresso stops sentinels, but only against the vanguard and only without opposing rear-guards', () => {
  const me = { ...STAGE, FR: PIRESSO, hand: [AIM] };
  const guards = (rear: SideSetup, from: 'V' | 'FL'): string[] => {
    const t = scenario({ me, opp: { ...rear, hand: [SENTINEL, G0, SANCTITUDE] } });
    t.play(AIM).battle().attack(from, 'V').until('guard');
    const { hand, blitz } = t.expect('guard');
    return t.ids([...hand, ...blitz]);
  };
  // Neither the unit nor the order.
  expect(guards({}, 'V')).toEqual([G0]);
  expect(guards({}, 'FL')).toEqual([SENTINEL, G0, SANCTITUDE]);
  expect(guards({ BC: G1 }, 'V')).toEqual([SENTINEL, G0, SANCTITUDE]);
});

test('Tuadine joins a new grade 3 Clarissa and pays for the next Earnescorrect ability', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: 'D-LBT01/036', ride: [LEADER], hand: [TUADINE, EVELYN], deck: [AIM, KATALYN] },
  });
  t.ride(LEADER, TUADINE).yes().to('BL').yes();
  // No face-up damage at all, yet Clarissa's ability can be used once.
  t.yes().pick(AIM);
  expect(t.me.zone('hand')).toEqual([EVELYN, AIM]);
  t.call(EVELYN, 'FL').expect('main');
  t.battle().attack('FL', 'V', true).yes().until('battle');
  expect(t.me.at('BL')).toBeNull();
});

test('Chiaaro sends a rear-guard back to hand at the end of a turn in which the vanguard hit', () => {
  const play = (guarded: boolean) => {
    const t = scenario({ me: { V: LEADER, FL: G2, drop: [CHIAARO] }, opp: { hand: [SENTINEL] } });
    t.battle().attack('V', 'V');
    if (guarded) t.guard(SENTINEL);
    return t.noGuard().until('battle').endTurn();
  };
  const t = play(false).yes();
  expect(t.me.at('FL')).toBeNull();
  expect(t.me.zone('bind')).toEqual([CHIAARO]);
  expect(play(true).asking.kind).not.toBe('option');
});

test('Chiaaro replaces herself when she is discarded on your turn', () => {
  const discard = (V: string) =>
    scenario({
      phase: 'ride',
      me: { V, ride: ['D-LBT01/036'], hand: [CHIAARO], energy: 3, deck: [G3] },
    }).ride('D-LBT01/036', CHIAARO);
  const t = discard('D-LBT01/090').until('option').yes().until('main');
  expect(t.me.zone('hand')).toContain(G3);
  expect(t.me.energy).toBe(0);
});

test('Ortiimo strengthens her column when the order is played', () => {
  const t = scenario({ me: { ...STAGE, FR: ORTIIMO, hand: [AIM] } });
  const before = (['V', 'FL', 'FR', 'BR'] as const).map((at) => t.me.power(at));
  t.play(AIM).until('main');
  const gained = (['V', 'FL', 'FR', 'BR'] as const).map((at, i) => t.me.power(at) - before[i]!);
  // The order gives everyone +5,000, and Ortiimo the same again to herself and the unit behind her.
  expect(gained).toEqual([5000, 5000, 10_000, 10_000]);
});

test('Ortiimo and Fielne bring back members or the order, never a card of their own name', () => {
  const t = scenario({
    me: { V: LEADER, hand: [ORTIIMO, FIELNE], energy: 3, drop: [KATALYN, ORTIIMO, FIELNE, AIM] },
  });
  t.call(ORTIIMO, 'FL').yes().choose(0);
  expect(t.ids(t.expect('cards').from)).toEqual([KATALYN, FIELNE]);
  t.pick(KATALYN).to('FR');
  expect(t.me.rested('FR')).toBe(true);
  t.call(FIELNE, 'BC').act('BC').choose(1);
  expect(t.me.zone('hand')).toEqual([AIM]);
});

test('Payton returns another member when she is discarded, even on the opposing turn', () => {
  const t = scenario({
    active: 'opp',
    phase: 'battle',
    me: { V: LEADER, hand: [SENTINEL, PAYTON, G1], drop: [KATALYN, PAYTON], damage: 1 },
    opp: { FL: G3 },
  });
  t.attack('FL', 'V').guard(SENTINEL).pick(PAYTON).yes();
  t.pick(KATALYN);
  expect(t.me.zone('hand')).toEqual([G1, KATALYN]);
});

describe('Friends of the Earnescorrect', () => {
  const JERRY = 'D-LBT01/063';
  const HILDA = 'D-LBT01/069';
  const EVELINA = 'D-LBT01/071';
  const GEEZYA = 'D-LBT02/017';

  test('Hilda, Evelina, Geezya and Jerry protect members on the opposing turn', () => {
    const attack = (me: SideSetup) =>
      scenario({
        active: 'opp',
        phase: 'battle',
        me: { V: LEADER, FL: KATALYN, soul: 1, ...me },
        opp: { FL: G3 },
      }).attack('FL', 'FL');
    const hilda = attack({ hand: [HILDA] })
      .guard(HILDA)
      .pick('FL')
      .until('battle');
    expect(hilda.me.zone('hand')).toEqual([KATALYN]);
    const evelina = attack({ hand: [EVELINA, G1] })
      .guard(EVELINA)
      .yes()
      .pick('FL');
    expect(evelina.me.power('FL')).toBe(20_000);
    const geezya = attack({ hand: [GEEZYA, EVELYN, G1] }).guard(GEEZYA, EVELYN);
    // Evelyn is the one who guards last.
    expect(geezya.me.shield).toBe(15_000);
    expect(geezya.until('battle').me.at('FL')).toBe(KATALYN);
    const jerry = attack({ BL: JERRY, hand: 1 }).yes();
    expect([jerry.me.power('FL'), jerry.me.at('BL')]).toEqual([20_000, null]);
  });

  test('Rugena and Lija leave after their battle for a card', () => {
    const t = scenario({
      me: {
        V: LEADER,
        FL: KATALYN,
        BL: 'D-LBT02/009',
        FR: 'D-LBT01/028',
        soul: 1,
        damage: 1,
        deck: [EVELYN],
      },
    });
    t.battle().attack('FL', 'V', true).yes().pick(EVELYN);
    expect([t.me.zone('hand'), t.me.at('BL')]).toEqual([[EVELYN], null]);
    t.attack('FR', 'V').yes().pick('V');
    expect([t.me.at('FR'), t.me.power('V'), t.me.count('hand')]).toEqual([null, 18_000, 2]);
    expect(t.me.zone('deck').at(-1)).toBe('D-LBT01/028');
  });

  test('Ilta strengthens herself and Clarissa, then goes to the bottom of the deck', () => {
    const t = scenario({ me: { V: LEADER, FL: 'D-LBT02/053' }, opp: { hand: 1 } });
    t.battle().attack('FL', 'V').yes();
    expect([t.me.power('FL'), t.me.power('V')]).toEqual([15_000, 18_000]);
    t.noGuard();
    expect([t.me.at('FL'), t.me.power('V')]).toEqual([null, 18_000]);
  });

  test('Cucca calls a member from seven cards, and Hester takes two', () => {
    const t = scenario({
      me: {
        V: LEADER,
        FL: 'D-LBT02/029',
        FR: 'D-LBT04/049',
        soul: 1,
        damage: 1,
        deck: [G1, KATALYN, EVELYN, KATALYN],
      },
    });
    t.match.game.stackDeck(0, [G1, G1, KATALYN]);
    t.act('FL').pick(KATALYN).to('BL');
    expect(t.me.at('BL')).toBe(KATALYN);
    t.match.game.stackDeck(0, [KATALYN, EVELYN]);
    t.act('FR').pick(KATALYN, EVELYN);
    expect(t.me.zone('hand')).toEqual([KATALYN, EVELYN]);
    expect(t.me.faceUpDamage).toBe(0);
  });

  test('Hester recovers damage for twins', () => {
    const t = scenario({ me: { V: LEADER, FL: 'D-LBT04/049', damage: 1, deck: [KATALYN, KATALYN] } });
    t.act('FL').pick(KATALYN, KATALYN);
    expect(t.me.faceUpDamage).toBe(1);
  });

  test('Melria trades herself for an order while five members sing', () => {
    const t = scenario({ me: { ...STAGE, BC: 'D-LBT02/030', drop: [AIM] } });
    t.act('BC');
    expect([t.me.zone('hand'), t.me.at('BC')]).toEqual([[AIM], null]);
    // She may leave without one just as well.
    const empty = scenario({ me: { ...STAGE, BC: 'D-LBT02/030' } });
    empty.act('BC');
    expect([empty.me.at('BC'), empty.me.zone('deck').at(-1)]).toEqual([null, 'D-LBT02/030']);
  });

  test('Trilby grows when Clarissa hits, and Pecoree on her own turn', () => {
    const t = scenario({ me: { V: LEADER, BC: 'D-LBT01/053', BL: 'D-LBT01/081', FL: G2 } });
    expect(t.me.power('BL')).toBe(10_000);
    t.battle().attack('V', 'V', true).until('battle');
    // Her own bonus, and the one Clarissa hands out.
    expect(t.me.power('BC')).toBe(5000 + 5000 + 5000);
  });
});
