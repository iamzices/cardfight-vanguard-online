import { describe, expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const KAIRI = 'D-LTD01/001';
const LIVE = 'DZ-BT08/016';
const GRADE_4 = 'D-LBT02/001';
const KIYORA = 'D-LTD01/002';
const NANAMI = 'D-LTD01/003';
const PENELOPP = 'D-LBT04/011';
const APPELEILE = 'DZ-BT08/018';
const AIMANTINE = 'DZ-BT14/020';
const LATERNA = 'DZ-LBT02/025';
const RIEFA = 'DZ-LBT02/040';
const APPUIL = 'DZ-BT14/069';
const FRURU = 'DZ-LBT02/057';
const YASMIN = 'DZ-SS01/Re32';
const PRISM = 'DZ-BT07/150';
const CRITICAL = 'D-LTD01/011';

describe('Astesice, Kairi', () => {
  test('takes rear-guards back when she attacks, and after a persona ride calls one to each row', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: KAIRI, FL: G2, BL: G1, soul: 1, hand: [KAIRI], rested: ['FL', 'BL'] },
    });
    t.ride(KAIRI).battle().attack('V', 'V').yes().pick(G1);
    t.pick('FL', 'BL');
    expect([t.me.at('FL'), t.me.at('BL')]).toEqual([null, null]);
    t.pick(G2, G1).to('FL');
    // The second unit has to go to the other row.
    expect(t.expect('circle').circles).toEqual(['BL', 'BC', 'BR']);
    t.to('BL');
    expect([t.me.at('FL'), t.me.at('BL')]).toEqual([G2, G1]);
    // Persona ride also strengthens units that arrive later in the front row.
    expect(t.me.power('FL')).toBe(20_000);
  });

  test('does not call anyone without a persona ride', () => {
    const t = scenario({ me: { V: KAIRI, FL: G2, FR: G2, soul: 1 } });
    t.battle().attack('V', 'V').yes().pick('FL');
    expect(t.me.at('FL')).toBeNull();
    t.expect('battle');
  });
});

describe('Astesice△Live, Kairi', () => {
  test('swaps tired units for fresh, stronger ones and gains a drive check', () => {
    const t = scenario({
      me: { V: LIVE, FL: G2, FR: G2, hand: [G3], damage: 1, rested: ['FL'] },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').pick('FL').yes().pick(G3, G2).to('FL');
    // Only open circles.
    expect(t.expect('circle').circles).toEqual(['BL', 'BC', 'BR']);
    t.to('BL');
    expect(t.me.drive()).toBe(3);
    expect([t.me.power('FL'), t.me.power('BL'), t.me.power('FR')]).toEqual([18_000, 15_000, 10_000]);
  });

  test('gives neither bonus against a vanguard below grade 3', () => {
    const t = scenario({
      me: { V: LIVE, FL: G2, hand: [G3], damage: 1 },
      opp: { V: G2, hand: 1 },
    });
    t.battle().attack('V', 'V').pick().yes().pick(G3).to('BL');
    expect(t.me.drive()).toBe(2);
    expect(t.me.power('BL')).toBe(13_000);
  });

  test('takes back one rear-guard at the end of the turn, or two after a persona ride', () => {
    const plain = scenario({ me: { V: LIVE, FL: G2, FR: G2 }, phase: 'battle' });
    plain.endTurn();
    expect(plain.expect('cards').max).toBe(1);
    const persona = scenario({ phase: 'ride', me: { V: LIVE, FL: G2, FR: G2, hand: [LIVE] } });
    persona.ride(LIVE).endTurn();
    expect(persona.expect('cards').max).toBe(2);
  });
});

test('Astesice×Live, Kairi returns two and must call two, all stronger for being new', () => {
  const t = scenario({
    me: { V: GRADE_4, soul: [KAIRI], FL: G2, FR: G3, hand: [G1] },
    opp: { hand: 1 },
  });
  // Exactly two cards are in hand then, so there is nothing to choose but their circles.
  t.battle().attack('V', 'V').pick('FL').to('BL').to('FL');
  expect([t.me.power('BL'), t.me.power('FL')]).toEqual([13_000, 15_000]);
  expect(t.me.drive()).toBe(3);
  const alone = scenario({ me: { V: GRADE_4, FL: G2, hand: 1 }, opp: { hand: 1 } });
  alone.battle().attack('V', 'V').expect('guard');
});

test('Astesice×Live, Kairi puts an order chosen for a call into the drop zone', () => {
  const SWEET = 'D-LBT02/011';
  const board = { V: GRADE_4, soul: [KAIRI] };
  // Both cards in hand have to be chosen, although only one of them can be called.
  const both = scenario({ me: { ...board, hand: [SWEET, G2] }, opp: { hand: 1 } });
  both.battle().attack('V', 'V').to('FL').expect('guard');
  expect([both.me.at('FL'), both.me.zone('drop'), both.me.count('hand')]).toEqual([G2, [SWEET], 0]);
  // With more orders at hand, nobody has to be called at all.
  const none = scenario({ me: { ...board, hand: [SWEET, SWEET, G2] }, opp: { hand: 1 } });
  none.battle().attack('V', 'V').pick(SWEET, SWEET).expect('guard');
  expect([none.me.zone('drop'), none.me.zone('hand')]).toEqual([[SWEET, SWEET], [G2]]);
});

test('Yasmin rides a grade 4 Kairi standing and goes back to the deck', () => {
  const board = { V: LIVE, FL: YASMIN, damage: 1, deck: [GRADE_4] };
  const t = scenario({ me: { ...board, drop: [GRADE_4] } });
  t.act('FL').pick(GRADE_4);
  expect(t.me.at('V')).toBe(GRADE_4);
  expect(t.me.rested('V')).toBe(false);
  expect(t.me.at('FL')).toBeNull();
  expect(t.me.zone('deck')).toContain(YASMIN);
  // Riding by an effect is not a persona ride.
  expect(t.me.count('hand')).toBe(0);
  expect(scenario({ me: board, opp: { V: G2 } }).canAct('FL')).toBe(false);
});

describe('Penelopp and Appeleile', () => {
  test('stand up their column when Kairi takes back the other front unit', () => {
    const t = scenario({
      me: {
        V: LIVE,
        FL: G2,
        FR: PENELOPP,
        BR: G1,
        BL: G1,
        soul: 1,
        rested: ['FL', 'FR', 'BR', 'BL'],
      },
    });
    expect(t.me.power('FR')).toBe(15_000);
    t.battle().attack('V', 'V').pick('FL').yes();
    expect([t.me.rested('FR'), t.me.rested('BR'), t.me.rested('BL')]).toEqual([false, false, true]);
  });

  test('ignore units that come back from the back row or by other means', () => {
    const t = scenario({
      me: { V: LIVE, FR: PENELOPP, BL: G2, BR: G1, soul: 1, rested: ['FR', 'BR'] },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').pick('BL').expect('guard');
    expect(t.me.rested('FR')).toBe(true);
  });

  test('stand up the column they came from when Kairi takes them back as well', () => {
    const t = scenario({
      me: {
        V: LIVE,
        FL: G2,
        FR: PENELOPP,
        BR: G1,
        BL: G1,
        soul: 1,
        rested: ['FL', 'FR', 'BR', 'BL'],
      },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').pick('FL', 'FR').yes();
    expect([t.me.at('FR'), t.me.rested('BR'), t.me.rested('BL')]).toEqual([null, false, true]);
  });

  test('stand up that column too when Kairi calls them to another one at once', () => {
    const t = scenario({
      me: {
        V: GRADE_4,
        FL: G2,
        FR: PENELOPP,
        BR: G1,
        BL: G1,
        soul: [KAIRI],
        rested: ['FL', 'FR', 'BR', 'BL'],
      },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').pick('FL', 'FR').to('BC').to('FL').yes();
    expect(t.me.at('FL')).toBe(PENELOPP);
    expect([t.me.rested('BR'), t.me.rested('BL')]).toEqual([false, true]);
  });

  test('Penelopp strengthens the front row for a grade 4 Kairi', () => {
    const t = scenario({
      me: { V: GRADE_4, soul: [KAIRI], FL: G2, FR: PENELOPP, rested: ['FR'] },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').pick('FL').to('BL').yes();
    expect([t.me.power('V'), t.me.power('FR')]).toEqual([18_000, 20_000]);
  });

  test('Appeleile looks for a Mermaid by showing the ride deck, or gets her Counter-Blast back', () => {
    const t = scenario({
      me: {
        V: KIYORA,
        ride: [LIVE],
        hand: [APPELEILE],
        damage: 1,
        deck: [G1, CRITICAL, 'D-LBT01/049'],
      },
    });
    // Neither triggers nor sentinels count.
    t.call(APPELEILE, 'FL').yes().pick();
    expect(t.me.faceUpDamage).toBe(1);
    const none = scenario({ me: { V: KIYORA, hand: [APPELEILE], damage: 1 } });
    none.call(APPELEILE, 'FL').expect('main');
  });
});

describe('Aimantine', () => {
  test('finds Prism Pearl when discarded for the ride', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: NANAMI, ride: [KIYORA], hand: [AIMANTINE], energy: 3, deck: [PRISM] },
    });
    t.ride(KIYORA).yes().pick(PRISM);
    expect([t.me.zone('hand'), t.me.energy]).toEqual([[PRISM], 0]);
  });

  test('brings another Mermaid from hand and draws, but not during the battle phase', () => {
    const t = scenario({ me: { V: LIVE, hand: [AIMANTINE, AIMANTINE, FRURU], damage: 1 } });
    t.call(AIMANTINE, 'FL').yes().choose(1);
    expect(t.expect('cards').from).toHaveLength(1);
    t.pick(FRURU).to('FR');
    expect(t.me.at('FR')).toBe(FRURU);
    expect(t.me.count('hand')).toBe(2);
    // On her own turn against a grade 3, and for being new.
    expect(t.me.power('FL')).toBe(20_000);
    const battle = scenario({
      me: { V: LIVE, FL: G2, hand: [AIMANTINE], damage: 2 },
      opp: { hand: 1 },
    });
    battle.battle().attack('V', 'V').pick('FL').yes().pick(AIMANTINE).to('FL').expect('guard');
  });
});

describe('Other friends of Kairi', () => {
  test('Laterna guards better for a Mermaid and charges the soul when she attacks', () => {
    const t = scenario({ me: { V: LIVE, FL: LATERNA }, opp: { hand: 1 } });
    expect(t.me.power('FL')).toBe(15_000);
    t.battle().attack('FL', 'V').yes();
    expect(t.me.count('soul')).toBe(1);
    const early = scenario({ me: { V: KIYORA, FL: LATERNA } });
    expect(early.me.power('FL')).toBe(10_000);
    early.battle().attack('FL', 'V').until('battle', 'main');
    expect(early.me.count('soul')).toBe(0);
  });

  test('Riefa returns to hand at the end of the turn only if Kairi called her', () => {
    const t = scenario({
      me: { V: LIVE, FL: G2, hand: [RIEFA, RIEFA], damage: 1 },
      opp: { hand: 0 },
    });
    t.call(RIEFA, 'BR');
    expect(t.me.power('BR')).toBe(18_000);
    t.battle().attack('V', 'V').pick().yes().pick(RIEFA).to('BL').until('battle').endTurn();
    t.until('option').yes();
    expect([t.me.at('BR'), t.me.at('BL')]).toEqual([RIEFA, null]);
  });

  test('Appuil draws for a unit leaving her column, and Fruru charges energy', () => {
    const t = scenario({
      me: { V: LIVE, FL: FRURU, BL: APPUIL, BR: APPUIL },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').pick('FL').until('option').yes();
    expect([t.me.at('BL'), t.me.at('BR')]).toEqual([null, APPUIL]);
    expect(t.me.energy).toBe(1);
    expect(t.me.count('hand')).toBe(2);
  });

  test('Azmie goes back and returns for a second attack', () => {
    const AZMIE = 'D-PR/162';
    const t = scenario({ me: { V: LIVE, FL: AZMIE, damage: 1, rested: ['FL'] }, opp: { hand: 1 } });
    t.battle().attack('V', 'V').first(AZMIE).yes().pick(AZMIE).to('FL').pick().expect('guard');
    expect(t.me.rested('FL')).toBe(false);
    expect(t.me.power('V')).toBe(18_000);
    // It works too if Kairi has taken her back before.
    const after = scenario({ me: { V: LIVE, FL: AZMIE, damage: 1, rested: ['FL'] }, opp: { hand: 1 } });
    after.battle().attack('V', 'V').first(LIVE).pick('FL').no().yes().pick(AZMIE).to('FR').expect('guard');
    expect([after.me.at('FR'), after.me.power('V')]).toEqual([AZMIE, 18_000]);
  });

  test('Laplume calls an Astesice card from the soul and stands it during the battle phase', () => {
    const LAPLUME = 'D-LBT02/022';
    const t = scenario({ me: { V: LIVE, soul: [KIYORA, LIVE], hand: [LAPLUME] } });
    t.call(LAPLUME, 'BL').pick(KIYORA).to('FL');
    expect([t.me.at('FL'), t.me.rested('FL')]).toEqual([KIYORA, true]);
    const battle = scenario({
      me: { V: LIVE, soul: [KIYORA], FR: G2, hand: [LAPLUME], damage: 1 },
      opp: { hand: 1 },
    });
    battle.battle().attack('V', 'V').pick().yes().pick(LAPLUME).to('BL').pick(KIYORA).to('FL');
    expect(battle.me.rested('FL')).toBe(false);
  });

  test('Kiyora boosts her attack with a booster and may take a unit back as vanguard', () => {
    const t = scenario({ me: { V: KIYORA, FL: KIYORA, BL: G1 }, opp: { hand: 1 } });
    t.battle().attack('FL', 'V', true);
    expect(t.me.power('FL')).toBe(15_000);
    t.noGuard().attack('V', 'V').pick('BL');
    expect(t.me.at('BL')).toBeNull();
  });

  test('Lucca, Loppil and Viatea help Kairi defend', () => {
    const [LUCCA, LOPPIL, VIATEA] = ['D-LBT04/040', 'D-LBT02/034', 'DZ-LBT01/046'];
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      me: { V: LIVE, hand: [LUCCA, LOPPIL, VIATEA, LIVE], energy: 3 },
      opp: { FL: G3 },
    });
    t.attack('FL', 'V').guard(LOPPIL).yes().guard(VIATEA).yes();
    expect(t.me.power('V')).toBe(23_000);
    const loppil = t.match.game.s.players[0].gc[0]!;
    expect(t.match.game.shield(loppil)).toBe(15_000);
    t.guard(LUCCA).noGuard().yes();
    expect(t.me.zone('soul')).toEqual([LUCCA]);
  });

  test('Huolette boosts and later returns a rear-guard, Tumuheren returns herself', () => {
    const [HUOLETTE, TUMUHEREN] = ['DZ-BT01/048', 'DZ-LBT01/036'];
    const t = scenario({
      me: {
        V: LIVE,
        FL: G2,
        BR: TUMUHEREN,
        FR: G2,
        hand: [HUOLETTE],
        damage: 1,
        soul: [KIYORA],
      },
    });
    t.call(HUOLETTE, 'BL');
    expect(t.me.power('BL')).toBe(20_000);
    t.battle().attack('FL', 'V', true).until('battle').attack('FR', 'V', true).yes();
    expect(t.me.at('BR')).toBeNull();
    t.endTurn().until('stack', 'option').first(HUOLETTE).yes().pick('FL');
    expect([t.me.at('BL'), t.me.at('FL')]).toEqual([null, null]);
  });

  test('Kinkee and Lezity refill the soul, Careria and Kaadya add power', () => {
    const [KINKEE, LEZITY, CARERIA, KAADYA] = ['D-LBT02/031', 'DZ-BT08/064', 'DZ-BT08/113', 'D-LBT02/058'];
    const t = scenario({
      me: {
        V: KAIRI,
        BC: CARERIA,
        hand: [KINKEE, LEZITY, KAADYA],
        damage: 1,
        drop: [KIYORA, LIVE, CRITICAL, G1],
      },
    });
    t.call(KINKEE, 'FL');
    // Normal units of grade 2 or less only.
    expect(t.expect('cards').from).toHaveLength(1);
    t.pick(KIYORA).yes();
    expect(t.me.power('FL')).toBe(23_000);
    t.call(LEZITY, 'BL');
    expect(t.expect('cards').from).toHaveLength(2);
    t.pick(CRITICAL);
    expect([t.me.zone('soul'), t.me.power('BL')]).toEqual([[KIYORA, CRITICAL], 10_000]);
    t.call(KAADYA, 'BR').act('BC');
    expect([t.me.power('BR'), t.me.power('V'), t.me.at('BC')]).toEqual([15_000, 18_000, null]);
  });

  test('Aerith brings a unit from hand when she attacks boosted, for the original Kairi only', () => {
    const AERITH = 'D-LBT01/013';
    const attack = (V: string, boost: boolean) =>
      scenario({ me: { V, FL: AERITH, BL: G1, hand: [G2], damage: 1 }, opp: { hand: 1 } })
        .battle()
        .attack('FL', 'V', boost);
    const t = attack(KAIRI, true).yes().pick(G2);
    expect(t.expect('circle').circles).toEqual(['FR', 'BC', 'BR']);
    attack(KAIRI, false).expect('guard');
    attack(LIVE, true).expect('guard');
  });
});
