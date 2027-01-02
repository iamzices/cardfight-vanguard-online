/** The swords of the kind Uchigatana, as rear-guards. */
import { describe, expect, test } from 'vitest';
import type { Circle } from '#engine';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const HESHIKIRI = 'D-TTD01/008';
const IZUMINOKAMI = 'D-TB01/019';
const HORIKAWA = 'D-TB01/020';
const OOKURIKARA = 'D-TB01/023';
const NAGASONE = 'D-TB01/033';
const CHOUGI = 'D-TB01/039';
const NANKAI = 'D-TB01/041';
const SUISHINSHI = 'D-TB01/043';
const KIYOMARO = 'D-TB01/044';
const JIZOU = 'D-TB01/047';
const MURAMASA = 'D-TB01/061';
const KIKKOU = 'D-TB01/062';
const SOUZA = 'D-TB01/064';
const DOUDANUKI = 'D-TB01/076';
const NANSEN = 'D-TB01/082';
const BUZENGOU = 'D-TB01/084';
const KUWANAGOU = 'D-TB01/087';
const MATSUIGOU = 'D-TB01/088';
const SAMIDAREGOU = 'D-TB01/092';
/** Their Kiwame forms. */
const IZUMINOKAMI_KIWAME = 'D-TB04/011';
const NAGASONE_KIWAME = 'D-TB04/026';
const OOKURIKARA_KIWAME = 'D-TB04/029';
const HESHIKIRI_KIWAME = 'D-TB04/030';
const MURAMASA_KIWAME = 'D-TB04/041';
const KIKKOU_KIWAME = 'D-TB04/042';
const DOUDANUKI_KIWAME = 'D-TB04/044';
const INABAGOU = 'D-TB04/057';
const NAKIGITSUNE_KIWAME = 'D-TB04/064';
const SOUZA_KIWAME = 'D-TB04/065';
const NANSEN_KIWAME = 'D-TB04/067';
const MURAKUMOGOU = 'D-TB04/070';
/** In Ceremonial Attire. */
const OOKURIKARA_ATTIRE = 'DZ-TB02/009';
const CHOUGI_ATTIRE = 'DZ-TB02/010';
const SUISHINSHI_ATTIRE = 'DZ-TB02/013';
const NANKAI_ATTIRE = 'DZ-TB02/031';
const KIYOMARO_ATTIRE = 'DZ-TB02/032';
const MATSUIGOU_ATTIRE = 'DZ-TB02/033';
const GOKE_ATTIRE = 'DZ-TB02/060';
const MURAKUMOGOU_ATTIRE = 'DZ-TB02/116';
const INABAGOU_ATTIRE = 'DZ-TB02/118';
const MAGOROKU_ATTIRE = 'DZ-TB02/121';
const TOMITAGOU_ATTIRE = 'DZ-TB02/122';
const ISHIDA = 'DZ-TB02/147';
const HACHISUKA_ATTIRE = 'DZ-TB02/008';
const BUZENGOU_ATTIRE = 'DZ-TB02/011';
const TRIGGER = 'DZ-TB02/160';

/** A vanguard with the crest of the Uchigatana. */
const CRESTED: SideSetup = { V: 'D-TB04/030/changed', crest: ['D-TB04/092'] };
/** A Wakizashi, which the Kiwame forms want behind them. */
const NIKKARI = 'D-TTD01/010';

const attackWith = (me: SideSetup, opp: SideSetup = { hand: 1 }, boost = false): Scenario =>
  scenario({ me, opp }).battle().attack('FL', 'V', boost);
const powers = (t: Scenario, ...circles: Circle[]): number[] => circles.map((c) => t.me.power(c));

test('Heshikiri Hasebe puts the top two cards in order', () => {
  const t = scenario({ me: { hand: [HESHIKIRI], deck: [G0, G2, G3] } }).call(HESHIKIRI, 'FL');
  const { cards } = t.expect('arrange');
  expect(t.ids(cards)).toEqual([G0, G2]);
  t.answer({ kind: 'arrange', cards: cards.toReversed() });
  expect(t.me.zone('deck').slice(0, 3)).toEqual([G2, G0, G3]);
});

describe('Izuminokami Kanesada', () => {
  test('has to be guarded with two cards at once if Horikawa Kunihiro boosts it', () => {
    const t = attackWith({ FL: IZUMINOKAMI, BL: HORIKAWA, damage: 1 }, { hand: 2 }, true).yes();
    // Horikawa has nothing to pay with.
    expect([t.attacking, t.expect('guard').atLeast]).toEqual([23_000, 2]);
    const other = attackWith({ FL: IZUMINOKAMI, BL: G1, damage: 1 }, { hand: 2 }, true).yes();
    expect([other.attacking, other.expect('guard').atLeast]).toEqual([23_000, 1]);
  });

  test('has nothing to pay for while it attacks alone', () => {
    attackWith({ FL: IZUMINOKAMI, BL: HORIKAWA, damage: 1 }).expect('guard');
  });
});

test('Ookurikara is strongest once no damage card is face up', () => {
  const me = { FL: OOKURIKARA, BL: G1 };
  expect(attackWith({ ...me, damage: 2 }).yes().attacking).toBe(20_000);
  expect(attackWith({ ...me, damage: 1 }).yes().attacking).toBe(25_000);
  attackWith({ ...me, damage: 1 }, { hand: 1 }, true).expect('guard');
  attackWith({ ...me, damage: 1 }, { V: G2, hand: 1 }).expect('guard');
});

test('Nagasone Kotetsu wants another Kotetsu, be it the vanguard', () => {
  const power = (me: SideSetup): number =>
    scenario({ active: 'opp', me: { FL: NAGASONE, ...me } }).me.power('FL');
  expect([power({}), power({ BR: 'D-TB01/075' }), power({ V: 'D-TB01/009' })]).toEqual([
    9000, 14_000, 14_000,
  ]);
});

describe('Yamanbagiri Chougi', () => {
  const me = { FL: CHOUGI, FR: G2, soul: 1 };

  test('attacks alone in its column, and steps back after that', () => {
    const t = attackWith(me).yes();
    expect(t.attacking).toBe(15_000);
    t.noGuard().to('BC');
    expect([t.me.at('FL'), t.me.at('BC'), t.me.rested('BC')]).toEqual([null, CHOUGI, true]);
  });

  test('stays where it is if it is not alone, or does not pay', () => {
    attackWith({ ...me, BL: G1 }).expect('guard');
    const t = attackWith(me).no().noGuard();
    expect(t.me.at('FL')).toBe(CHOUGI);
  });
});

test('Nankaitarouchouson does both things once a back row rear-guard has been retired', () => {
  const me = { FL: NANKAI, soul: 1, hand: [G0], deck: [G2] };
  const strong = attackWith(me).yes().choose(0);
  expect([strong.attacking, strong.me.zone('hand')]).toEqual([14_000, [G0]]);
  const drawing = attackWith(me).yes().choose(1).pick(G0);
  expect([drawing.attacking, drawing.me.zone('hand')]).toEqual([9000, [G2]]);

  // Mutsunokami Yoshiyuki Kiwame retires a unit of the back row as it attacks.
  const both = scenario({ me: { ...me, V: 'D-TB01/007', damage: 1 }, opp: { BL: G1, hand: 1 } });
  both.battle().attack('V', 'V').yes().until('battle');
  both.attack('FL', 'V').yes();
  expect(both.me.power('FL')).toBe(14_000);
  const before = both.me.count('hand');
  both.pick(G0).expect('guard');
  expect(both.me.count('hand')).toBe(before - 1);
});

test('Suishinshi Masahide and Minamoto Kiyomaro call each other when your vanguard is placed', () => {
  for (const [here, there] of [
    [SUISHINSHI, KIYOMARO],
    [KIYOMARO, SUISHINSHI],
  ] as const) {
    const me = { V: G2, hand: [G3], FL: here, deck: [G0, there], damage: 1 };
    const t = scenario({ phase: 'ride', me }).ride(G3).yes().pick(there).to('FR');
    expect([t.me.at('FR'), t.me.faceUpDamage]).toEqual([there, 0]);
  }
});

test('Jizou Yukihira helps a unit when it rests for a cost, and not when it attacks', () => {
  const JUZUMARU = 'D-TB01/003';
  const t = scenario({ me: { FL: JUZUMARU, FR: JIZOU, damage: 1 }, opp: { FL: G2 } });
  t.act('FL').pick('V').pick('FL');
  expect(powers(t, 'FL', 'FR')).toEqual([15_000, 10_000]);
  attackWith({ FL: JIZOU }, { V: G2 }).expect('battle');
});

test('Sengo Muramasa has your opponent choose what to retire', () => {
  const t = scenario({ me: { hand: [MURAMASA], BL: G1, BC: G1, soul: 1 }, opp: { FL: G1, FR: G2 } });
  t.call(MURAMASA, 'FL').yes().expect('cards', 'opp');
  t.pick('FR');
  expect([t.opp.at('FL'), t.opp.at('FR')]).toEqual([G1, null]);
  expect([t.me.rested('BL'), t.me.rested('BC'), t.me.rested('FL')]).toEqual([true, true, false]);
  // It is not one of the two itself.
  scenario({ me: { hand: [MURAMASA], BL: G1, soul: 1 }, opp: { FL: G1 } })
    .call(MURAMASA, 'FL')
    .expect('main');
});

describe('Kikkou Sadamune', () => {
  const yourTurn = (): Scenario =>
    scenario({ active: 'opp', turn: 5, me: { FL: KIKKOU, FR: G2, rested: ['FL', 'FR'] } })
      .endTurn()
      .until('option');

  test('may stay rested, and then helps a unit', () => {
    const t = yourTurn();
    expect(t.active).toBe('me');
    t.yes();
    expect([t.me.rested('FL'), t.me.rested('FR')]).toEqual([true, false]);
    t.until('cards').pick('FR');
    expect(powers(t, 'FL', 'FR')).toEqual([10_000, 20_000]);
  });

  test('stands like any other unit otherwise', () => {
    const t = yourTurn().no();
    expect(t.me.rested('FL')).toBe(false);
    t.until('main');
    expect(powers(t, 'FL', 'FR')).toEqual([10_000, 10_000]);
  });
});

test('Souza Samonji draws if two units are resting', () => {
  const callWith = (rested: Circle[]): Scenario =>
    scenario({ me: { hand: [SOUZA], BL: G1, BC: G1, rested, damage: 1 } }).call(SOUZA, 'FL');
  expect(callWith(['V', 'BL']).yes().me.count('hand')).toBe(1);
  callWith(['BL']).expect('main');
});

test('Doudanuki Masakuni and Nansen Ichimonji pay for power', () => {
  const t = scenario({ me: { FL: DOUDANUKI, hand: [NANSEN], damage: 2, soul: 1 } });
  t.act('FL').call(NANSEN, 'FR').yes();
  expect(powers(t, 'FL', 'FR')).toEqual([20_000, 15_000]);
  expect(t.canAct('FL')).toBe(false);
  expect(scenario({ me: { FL: DOUDANUKI, damage: 1 }, opp: { V: G2 } }).canAct('FL')).toBe(false);
});

test('Buzengou goes into soul for the power of another', () => {
  const t = scenario({ me: { BL: BUZENGOU, FL: G2 } })
    .act('BL')
    .pick('FL');
  expect([t.me.power('FL'), t.me.zone('soul'), t.me.at('BL')]).toEqual([15_000, [BUZENGOU], null]);
});

test('Kuwanagou turns up damage or charges soul when it hits a vanguard', () => {
  const hit = (): Scenario => attackWith({ FL: KUWANAGOU, spent: 1, deck: [G0, G2] }, { V: G2 });
  const charged = hit().yes().choose('Counter-Charge');
  expect([charged.me.faceUpDamage, charged.me.count('soul')]).toEqual([1, 0]);
  const soul = hit().yes().choose('Soul-Charge');
  expect([soul.me.faceUpDamage, soul.me.zone('soul')]).toEqual([0, [G0, G2]]);
});

test('Matsuigou is strong in your turn against three damage', () => {
  const power = (damage: number, active: 'me' | 'opp' = 'me'): number =>
    scenario({ active, me: { FL: MATSUIGOU }, opp: { damage: 1, spent: damage - 1 } }).me.power('FL');
  expect([power(2), power(3), power(3, 'opp')]).toEqual([10_000, 15_000, 10_000]);
});

test('Samidaregou goes into soul to retire a unit, once its attack has hit', () => {
  const me = { FL: SAMIDAREGOU, damage: 1 };
  const t = attackWith(me, { V: G2, BL: G1 }).yes();
  expect([t.opp.at('BL'), t.me.zone('soul'), t.me.faceUpDamage]).toEqual([null, [SAMIDAREGOU], 0]);
  const missed = attackWith(me, { BL: G1 });
  expect([missed.asking.kind, missed.me.at('FL')]).toEqual(['battle', SAMIDAREGOU]);
});

describe('Izuminokami Kanesada Kiwame', () => {
  test('is stronger in your turn with a low grade in its column', () => {
    const power = (BL: string, active: 'me' | 'opp' = 'me'): number =>
      scenario({ active, me: { FL: IZUMINOKAMI_KIWAME, BL } }).me.power('FL');
    expect([power(G1), power(G2), power(G1, 'opp')]).toEqual([15_000, 10_000, 10_000]);
  });

  test('goes under the deck for a card and the attack of Mutsunokami Yoshiyuki or Kashuu Kiyomitsu', () => {
    for (const V of ['D-TB01/007', 'D-TTD01/001']) {
      const t = scenario({
        me: { V, FL: IZUMINOKAMI_KIWAME, deck: [G0], spent: 1 },
        opp: { hand: 1, BL: G1 },
      });
      const power = t.me.power('V');
      t.battle().attack('V', 'V').yes();
      expect(t.attacking).toBe(power + 5000);
      expect([t.me.at('FL'), t.me.zone('deck').at(-1), t.me.zone('hand')]).toEqual([
        null,
        IZUMINOKAMI_KIWAME,
        [G0],
      ]);
    }
    const behind = scenario({ me: { V: 'D-TTD01/001', BL: IZUMINOKAMI_KIWAME }, opp: { hand: 1 } });
    behind.battle().attack('V', 'V').expect('guard');
    const low = scenario({ me: { V: 'D-TTD01/002', FL: IZUMINOKAMI_KIWAME }, opp: { V: G2, hand: 1 } });
    low.battle().attack('V', 'V').expect('guard');
  });
});

test('Nagasone Kotetsu Kiwame is strong, and comes last', () => {
  const t = scenario({ me: { FL: NAGASONE_KIWAME, FR: G2, BL: NAGASONE_KIWAME, deck: 30 }, opp: { V: G2 } });
  expect(powers(t, 'FL', 'BL')).toEqual([20_000, 20_000]);
  const attackers = (): (Circle | null)[] =>
    t.expect('battle').attackers.map(({ uid }) => t.match.game.card(uid).circle);
  t.battle();
  expect(attackers()).toEqual(['V', 'FR']);
  t.attack('V', 'V').until('battle');
  // Two attacks are not enough.
  t.attack('FR', 'V').expect('main', 'opp');

  const third = scenario({ me: { FL: NAGASONE_KIWAME, V: G2, FR: G2 }, opp: { V: G2, hand: 1 } });
  third.afterAttacks(3).battle().attack('FL', 'V');
  expect(third.attacking).toBe(20_000);
});

test('Ookurikara Kiwame needs three damage, and is strongest once none is face up', () => {
  const me = { FL: OOKURIKARA_KIWAME, BL: G1 };
  expect(attackWith({ ...me, spent: 2 }).attacking).toBe(10_000);
  expect(attackWith({ ...me, damage: 1, spent: 2 }).attacking).toBe(20_000);
  expect(attackWith({ ...me, spent: 3 }).attacking).toBe(25_000);
  expect(attackWith({ ...me, spent: 3 }, { hand: 1 }, true).attacking).toBe(18_000);
});

test('Heshikiri Hasebe Kiwame is very strong in the front row with the crest', () => {
  const begin = (me: SideSetup): Scenario => scenario({ fresh: true, me });
  const rears = { FL: HESHIKIRI_KIWAME, BR: HESHIKIRI_KIWAME };
  expect(powers(begin({ ...CRESTED, ...rears }), 'FL', 'BR')).toEqual([25_000, 10_000]);
  expect(powers(begin(rears), 'FL', 'BR')).toEqual([10_000, 10_000]);
});

test('Sengo Muramasa Kiwame retires a unit as it attacks a vanguard', () => {
  const me = { FL: MURAMASA_KIWAME, damage: 3 };
  const t = attackWith(me, { FL: G1, BC: G0, hand: 1 }).yes().pick('BC');
  expect([t.opp.at('FL'), t.opp.at('BC'), t.me.faceUpDamage]).toEqual([G1, null, 2]);
  attackWith({ ...me, damage: 2 }, { FL: G1, hand: 1 }).expect('guard');
  const rear = scenario({ me, opp: { FL: G1, BC: G0, hand: 1 } });
  rear.battle().attack('FL', 'FL').expect('guard');
});

describe('Kikkou Sadamune Kiwame', () => {
  const me = { FL: KIKKOU_KIWAME, BL: NIKKARI, FR: G2, deck: 30 };

  test('may be much stronger with a Wakizashi, and does not stand in your next turn then', () => {
    const t = attackWith(me, { hand: 1, deck: 30 }, true).yes();
    expect(t.attacking).toBe(28_000);
    t.noGuard();
    expect(t.me.power('FL')).toBe(10_000);
    t.endTurn().until('main').endTurn().until('main');
    expect([t.active, t.me.rested('FL'), t.me.rested('BL')]).toEqual(['me', true, false]);
    // The turn after that it stands again.
    t.endTurn().until('main').endTurn().until('main');
    expect([t.active, t.me.rested('FL')]).toEqual(['me', false]);
  });

  test('stands as ever if you do not want it, or if another unit boosts it', () => {
    const t = attackWith(me, { hand: 1, deck: 30 }, true).no();
    expect(t.attacking).toBe(18_000);
    t.noGuard().endTurn().until('main').endTurn().until('main');
    expect(t.me.rested('FL')).toBe(false);
    attackWith({ ...me, BL: G1 }, { hand: 1 }, true).expect('guard');
  });
});

test('Doudanuki Masakuni Kiwame and Nakigitsune Kiwame want a Wakizashi behind them', () => {
  const boosted = (FL: string, BL: string): number => attackWith({ FL, BL }, { hand: 1 }, true).attacking;
  for (const id of [DOUDANUKI_KIWAME, NAKIGITSUNE_KIWAME])
    expect([boosted(id, NIKKARI), boosted(id, G1)]).toEqual([23_000, 18_000]);
  // The crest will do as well for one of them.
  const crested = (FL: string): number => attackWith({ ...CRESTED, FL }).attacking;
  expect([crested(DOUDANUKI_KIWAME), crested(NAKIGITSUNE_KIWAME)]).toEqual([15_000, 10_000]);
});

test('Inabagou guards better against a grade 3 vanguard', () => {
  const guardWith = (V: string): number =>
    scenario({ active: 'opp', me: { V: G2, hand: [INABAGOU, G1] }, opp: { V } })
      .battle()
      .attack('V', 'V')
      .guard(INABAGOU).me.shield;
  expect([guardWith(G3), guardWith(G2)]).toEqual([20_000, 15_000]);
});

test('Souza Samonji Kiwame finds two Samonji, or gets a damage card back', () => {
  const [SAYO, KOUSETSU] = ['D-TB01/065', 'D-TB01/018'];
  const callWith = (deck: string[]): Scenario =>
    scenario({ me: { hand: [SOUZA_KIWAME], deck, damage: 2 } })
      .call(SOUZA_KIWAME, 'FL')
      .yes();
  const two = callWith([G1, SAYO, KOUSETSU, SOUZA]).pick(SAYO, SOUZA);
  expect([two.me.zone('hand'), two.me.faceUpDamage]).toEqual([[SAYO, SOUZA], 0]);
  const one = callWith([G1, SAYO]).pick(SAYO);
  expect([one.me.zone('hand'), one.me.faceUpDamage]).toEqual([[SAYO], 1]);
  const none = callWith([SAYO]).pick();
  expect([none.me.count('hand'), none.me.faceUpDamage]).toEqual([0, 1]);
});

test('Nansen Ichimonji Kiwame puts two trigger units from drop into soul', () => {
  const [DRAW, CRITICAL] = ['D-TB01/052', 'D-TB01/053'];
  const callWith = (drop: string[]): Scenario =>
    scenario({ me: { hand: [NANSEN_KIWAME], drop, damage: 1 } })
      .call(NANSEN_KIWAME, 'FL')
      .yes()
      .until('main');
  const t = callWith([G1, DRAW, CRITICAL]);
  expect([t.me.zone('soul'), t.me.zone('drop'), t.me.power('FL')]).toEqual([[DRAW, CRITICAL], [G1], 15_000]);
  const one = callWith([G1, DRAW]);
  expect([one.me.zone('soul'), one.me.power('FL')]).toEqual([[DRAW], 15_000]);
});

describe('Murakumogou', () => {
  test('comes from drop next to Samidaregou, or goes into soul after it', () => {
    const me = { drop: [MURAKUMOGOU], damage: 1, deck: [G0] };
    const both = scenario({ me: { ...me, FL: SAMIDAREGOU, soul: [SAMIDAREGOU] } }).act(MURAKUMOGOU);
    both.choose(0).to('FR');
    expect([both.me.at('FR'), both.me.faceUpDamage]).toEqual([MURAKUMOGOU, 0]);
    const soul = scenario({ me: { ...me, soul: [SAMIDAREGOU] } }).act(MURAKUMOGOU);
    expect(soul.me.zone('soul')).toEqual([SAMIDAREGOU, MURAKUMOGOU, G0]);
  });

  test('has no use without it', () => {
    const t = scenario({ me: { drop: [MURAKUMOGOU], damage: 1 } });
    expect(t.acts(MURAKUMOGOU).every(({ idle }) => idle)).toBe(true);
  });
});

describe('Ookurikara Ceremonial Attire', () => {
  test('goes under the deck for a card when it is discarded for a ride', () => {
    const me = { V: G2, ride: [G3], hand: [OOKURIKARA_ATTIRE], deck: [G0, G1] };
    const t = scenario({ phase: 'ride', me }).ride(G3).yes();
    expect([t.me.zone('hand'), t.me.zone('deck').at(-1), t.me.count('drop')]).toEqual([
      [G0],
      OOKURIKARA_ATTIRE,
      1,
    ]);
  });

  describe('called after a persona ride', () => {
    const call = (more: SideSetup): Scenario => {
      const me = { V: BUZENGOU_ATTIRE, hand: [BUZENGOU_ATTIRE, OOKURIKARA_ATTIRE], deck: [G0, G1], ...more };
      return scenario({ phase: 'ride', me }).ride(BUZENGOU_ATTIRE).call(OOKURIKARA_ATTIRE, 'FL').yes();
    };

    test('is bound to return a rear-guard to your hand', () => {
      const t = call({ FR: G2, damage: 1 });
      expect([t.me.zone('bind'), t.me.at('FR'), t.me.zone('hand')]).toEqual([
        [OOKURIKARA_ATTIRE],
        null,
        [G0, G2],
      ]);
    });

    test('or swaps an order in the damage zone for the top card', () => {
      const ORDER = 'DZ-TB02/172';
      const t = call({ damage: [G2, ORDER] }).choose('order card');
      expect([t.me.zone('hand'), t.me.zone('damage')]).toEqual([
        [G0, ORDER],
        [G2, G1],
      ]);
    });
  });

  test('does nothing without a persona ride', () => {
    scenario({ me: { V: BUZENGOU_ATTIRE, hand: [OOKURIKARA_ATTIRE], FR: G2, damage: 1 } })
      .call(OOKURIKARA_ATTIRE, 'FL')
      .expect('main');
  });
});

describe('Yamanbagiri Chougi Ceremonial Attire', () => {
  const YAMANBAGIRI = 'DZ-TB02/007';
  const opp = { hand: 1 };

  test('draws, or checks the top card as it attacks a vanguard first', () => {
    const begin = (V: string): Scenario =>
      scenario({ me: { V, FR: G2, hand: [CHOUGI_ATTIRE], damage: 1, deck: [G0, G2] }, opp }).call(
        CHOUGI_ATTIRE,
        'FL',
      );
    expect(begin(YAMANBAGIRI).yes().choose('Draw').me.zone('hand')).toEqual([G0]);
    begin(G3).expect('main');
    const checks = (...attacks: ['FL' | 'FR', 'V'][]): number => {
      const t = begin(YAMANBAGIRI).yes().choose('drive checks').battle();
      for (const [from, target] of attacks) t.attack(from, target).until('battle');
      return t.me.count('hand');
    };
    expect([checks(['FL', 'V']), checks(['FR', 'V'], ['FL', 'V'])]).toEqual([1, 0]);
  });

  test('stands for energy as Yamanbagiri Kunihiro attacks, unless a unit has stood before', () => {
    // With five damage it stands as it attacks.
    const MIKAZUKI = 'D-TB01/001';
    const me: SideSetup = { FL: CHOUGI_ATTIRE, FR: MIKAZUKI, rested: ['FL'], damage: 5, soul: 1, energy: 6 };
    const begin = (V: string): Scenario => scenario({ me: { ...me, V }, opp }).battle();
    const t = begin(YAMANBAGIRI).attack('V', 'V').yes();
    expect([t.me.rested('FL'), t.me.energy]).toEqual([false, 3]);
    begin(G3).attack('V', 'V').expect('guard');
    begin(YAMANBAGIRI).attack('FR', 'V').until('battle').attack('V', 'V').expect('guard');
  });
});

describe('Suishinshi Masahide Ceremonial Attire', () => {
  test('takes one of the top two cards, and puts the other under the deck or into soul', () => {
    const call = (V: string): Scenario =>
      scenario({ me: { V, hand: [SUISHINSHI_ATTIRE], damage: 1, deck: [G0, G2] } }).call(
        SUISHINSHI_ATTIRE,
        'FL',
      );
    const t = call(HACHISUKA_ATTIRE).yes().pick(G2).choose('soul');
    expect([t.me.zone('hand'), t.me.zone('soul')]).toEqual([[G2], [G0]]);
    const under = call(HACHISUKA_ATTIRE).yes().pick(G2).choose('bottom');
    expect(under.me.zone('deck').at(-1)).toBe(G0);
    call(G3).expect('main');
  });

  test('weakens the vanguard whose damage check reveals a trigger unit', () => {
    const attack = (me: SideSetup, top: string): Scenario =>
      scenario({ me: { V: HACHISUKA_ATTIRE, soul: 1, ...me }, opp: { deck: [top] } })
        .battle()
        .attack('V', 'V')
        .until('option', 'battle', 'main');
    const t = attack({ FL: SUISHINSHI_ATTIRE }, TRIGGER).yes();
    expect([t.opp.power('V'), t.me.count('soul')]).toEqual([18_000, 0]);
    expect(attack({ FL: SUISHINSHI_ATTIRE }, G0).asking.kind).toBe('battle');
    expect(attack({ BL: SUISHINSHI_ATTIRE }, TRIGGER).asking.kind).toBe('main');
  });
});

describe('Nankaitarouchouson Ceremonial Attire', () => {
  const [MUTSUNOKAMI, FORGE, TOKEN] = ['DZ-TB02/006', 'D-TB04/091', 'DZ-TB02/T01'];

  test('finds a Forge, and may lay the first one of the turn with Mutsunokami Yoshiyuki', () => {
    const begin = (V: string): Scenario => {
      const hand = [NANKAI_ATTIRE, NANKAI_ATTIRE];
      const me = { V, hand, damage: 2, deck: [FORGE, FORGE] };
      return scenario({ me }).call(NANKAI_ATTIRE, 'FL').yes().pick(FORGE);
    };
    const t = begin(MUTSUNOKAMI).yes();
    expect(t.me.zone('order')).toEqual([FORGE]);
    t.call(NANKAI_ATTIRE, 'FR').yes().pick(FORGE).expect('main');
    expect([t.me.zone('order'), t.me.zone('hand')]).toEqual([[FORGE], [FORGE]]);
    const other = begin(G3);
    other.expect('main');
    expect(other.me.zone('hand')).toEqual([NANKAI_ATTIRE, FORGE]);
  });

  test('is stronger with one Forge, and more so with three', () => {
    const attacking = (order: string[]): number => attackWith({ FL: NANKAI_ATTIRE, order }).attacking;
    expect([attacking([]), attacking([FORGE, TOKEN]), attacking([FORGE, TOKEN, TOKEN])]).toEqual([
      10_000, 15_000, 20_000,
    ]);
  });
});

test('Minamoto Kiyomaro Ceremonial Attire is strong once Suishinshi Masahide has attacked twice', () => {
  const me = { V: HACHISUKA_ATTIRE, FL: SUISHINSHI, FR: KIYOMARO_ATTIRE, BR: KIYOMARO_ATTIRE, damage: 1 };
  const t = scenario({ me }).battle().attack('FL', 'V').until('battle');
  // Hachisuka Kotetsu stands a rear-guard as he attacks.
  t.attack('V', 'V').yes().pick('FL').until('battle');
  expect(powers(t, 'FR', 'BR')).toEqual([10_000, 10_000]);
  t.attack('FL', 'V').until('battle');
  expect(powers(t, 'FR', 'BR')).toEqual([20_000, 10_000]);
});

describe('Matsuigou Ceremonial Attire', () => {
  test('draws for Kasen Kanesada or Buzengou, and is stronger with any grade 3 vanguard', () => {
    const call = (V: string): Scenario =>
      scenario({ me: { V, hand: [MATSUIGOU_ATTIRE], soul: 2 } }).call(MATSUIGOU_ATTIRE, 'FL');
    const t = call(BUZENGOU_ATTIRE).yes();
    expect([t.me.count('hand'), t.me.count('soul'), t.me.power('FL')]).toEqual([1, 0, 15_000]);
    // The second sentence has a condition of its own.
    expect([call(G3).me.power('FL'), call(G2).me.power('FL')]).toEqual([15_000, 10_000]);
    expect(call(BUZENGOU_ATTIRE).no().me.power('FL')).toBe(10_000);
  });

  test('stands as one of them attacks', () => {
    const KASEN = 'DZ-TB02/005';
    const begin = (V: string): Scenario =>
      scenario({ me: { V, FL: MATSUIGOU_ATTIRE, rested: ['FL'], damage: 1 }, opp: { hand: 1 } }).battle();
    expect(begin(KASEN).attack('V', 'V').yes().me.rested('FL')).toBe(false);
    begin(G3).attack('V', 'V').expect('guard');
  });
});

test('Goke Kanemitsu Ceremonial Attire comes from drop behind Himetsuru Ichimonji to boost', () => {
  const HIMETSURU = 'DZ-TB02/016';
  const me = { hand: [HIMETSURU], drop: [GOKE_ATTIRE], damage: 1 };
  const t = scenario({ me }).call(HIMETSURU, 'FL').yes();
  expect([t.me.at('BL'), t.me.power('BL'), t.me.has('BL', 'boost')]).toEqual([GOKE_ATTIRE, 15_000, true]);
  // The other circle of the center column is that of the vanguard.
  expect(scenario({ me }).call(HIMETSURU, 'BC').expect('option').idle).toBe(true);
});

describe('Murakumogou Ceremonial Attire', () => {
  test('charges soul with Buzengou, and is stronger then if it is grade 3', () => {
    const TOKU = 'DZ-TB02/143';
    const call = (V: string): number[] => {
      const t = scenario({ me: { V, hand: [MURAKUMOGOU_ATTIRE] } }).call(MURAKUMOGOU_ATTIRE, 'FL');
      return [t.me.count('soul'), t.me.power('FL')];
    };
    expect([call(BUZENGOU_ATTIRE), call(TOKU), call(G3)]).toEqual([
      [1, 15_000],
      [1, 10_000],
      [0, 10_000],
    ]);
  });

  test('turns a damage card up for a copy of itself if Buzengou returns it', () => {
    const me = { V: BUZENGOU_ATTIRE, FL: MURAKUMOGOU_ATTIRE, hand: [G0], damage: 1 };
    const t = scenario({ me, opp: { hand: 1 } })
      .battle()
      .attack('V', 'V')
      .yes()
      .pick('FL')
      .pick(G0)
      .to('FL');
    expect(t.me.faceUpDamage).toBe(0);
    t.yes().expect('guard');
    expect([t.me.faceUpDamage, t.me.zone('soul'), t.me.count('hand')]).toEqual([1, [MURAKUMOGOU_ATTIRE], 0]);
  });
});

describe('Inabagou and Tomitagou in Ceremonial Attire', () => {
  const [VILLAGE, RETIRES_COLUMN] = ['DZ-TB02/171', 'D-BT10/040'];

  test('are stronger together with the Hidden Treasure Village, boost, and stay whatever your opponent does', () => {
    const begin = (order: string[]): Scenario => {
      const me = { FL: INABAGOU_ATTIRE, BL: TOMITAGOU_ATTIRE, order };
      const opp = { hand: [RETIRES_COLUMN], damage: 3, soul: 3, energy: 5 };
      return scenario({ active: 'opp', me, opp });
    };
    const t = begin([VILLAGE]);
    expect([...powers(t, 'FL', 'BL'), t.me.has('BL', 'boost')]).toEqual([15_000, 15_000, true]);
    t.play(RETIRES_COLUMN).until('main');
    expect([t.me.at('FL'), t.me.at('BL')]).toEqual([INABAGOU_ATTIRE, TOMITAGOU_ATTIRE]);
    const without = begin([]);
    expect([...powers(without, 'FL', 'BL'), without.me.has('BL', 'boost')]).toEqual([10_000, 10_000, false]);
  });

  test('guard better together', () => {
    const guard = (me: SideSetup, ...cards: string[]): number =>
      scenario({ active: 'opp', phase: 'battle', me: { order: [VILLAGE], ...me } })
        .attack('V', 'V')
        .guard(...cards).me.shield;
    expect(guard({ FL: INABAGOU_ATTIRE, hand: [TOMITAGOU_ATTIRE, G0] }, TOMITAGOU_ATTIRE)).toBe(10_000);
    const both = [INABAGOU_ATTIRE, TOMITAGOU_ATTIRE];
    expect(guard({ hand: [...both, G0] }, ...both)).toBe(10_000);
    expect(guard({ hand: [TOMITAGOU_ATTIRE, G0] }, TOMITAGOU_ATTIRE)).toBe(5000);
  });
});

test('Magoroku Kanemoto Ceremonial Attire stands after a duel, and is stronger for winning it', () => {
  const KASHUU = 'DZ-TB02/004';
  const duel = (V: string, isWon: boolean): Scenario => {
    const me = { V, FL: MAGOROKU_ATTIRE, soul: 1 };
    const t = scenario({ me, opp: { FL: G2, hand: [G0, G0] } })
      .battle()
      .attack('FL', 'FL');
    return isWon ? t.noGuard() : t.guard(G0).noGuard();
  };
  const result = (t: Scenario): unknown[] => [t.me.rested('FL'), t.me.power('FL')];
  expect(result(duel(KASHUU, true).yes())).toEqual([false, 15_000]);
  expect(result(duel(KASHUU, false).yes())).toEqual([false, 10_000]);
  expect(result(duel(KASHUU, true).no())).toEqual([true, 10_000]);
  // The second sentence has a condition of its own.
  expect(result(duel(G3, true).yes())).toEqual([true, 15_000]);
  duel(G3, false).expect('battle');
});

test('Ishida Masamune allows no intercepting and no blitz orders with a Masamune', () => {
  const PERSONA_SHIELD = 'D-PR/772';
  const defend = (V: string): number[] => {
    const t = attackWith({ V, FL: ISHIDA }, { FL: G2, hand: [PERSONA_SHIELD, G0] });
    const { hand, intercept, blitz } = t.expect('guard');
    return [hand.length, intercept.length, blitz.length];
  };
  expect([defend('DZ-TB02/018'), defend(G3)]).toEqual([
    [1, 0, 0],
    [1, 1, 1],
  ]);
});
