import { describe, expect, test } from 'vitest';
import type { Circle } from '#engine';
import { G1, G2, G3, type Scenario, type Setup, scenario } from '../../support/scenario.ts';

const KING = 'D-SD04/001';
const LATTICE = 'D-SD04/002';
const CHARIS = 'D-SD04/003';
const PATRIARCH = 'DZ-BT08/013';
const ELDER = 'D-BT04/013';
const MASQUES = 'D-BT12/013';
const SEROLL = 'D-BT07/030';
const CATHAIR = 'DZ-BT10/036';
const GOILDOAT = 'D-BT09/014';
const WINNSAPOOH = 'D-BT09/FR33';
const COMADRETT = 'DZ-BT08/059';
const BIST = 'D-BT09/015';
const WILD_INTELLIGENCE = 'D-BT02/025';
const DAMAINARU = 'D-BT02/009';
const ENBARR = 'D-BT03/025';
const PANTHERO = 'D-BT04/028';
const ALPIN = 'D-BT07/015';
const FORCED_GROW = 'D-BT12/032';
const LEPCOR = 'D-BT12/054';
const NOOMALNU = 'D-PR/1275';
const FAIRY = 'D-PR/240';
const ILKENWIN = 'DZ-BT01/045';
const MERCY = 'DZ-BT01/121';
const MAYAARASY = 'DZ-BT04/036';
const LYNXKERRA = 'DZ-BT04/104';
const VOLDYAAR = 'DZ-BT08/037';
const RAGIKKA = 'DZ-BT08/099';
const MALEEVA = 'DZ-SS08/Re27';
const HULAPPOI = 'DZ-SS08/Re28';
const MARGHOR = 'DZ-SS15/Re29';

/** The shield a card adds when it guards King Magnolia. */
function guarding(id: string): number {
  const t = scenario({ active: 'opp', me: { V: KING, hand: [id, G1] }, opp: { FL: G3 } });
  return t.battle().attack('FL', 'V').guard(id).defending - 13_000;
}

/** Circles whose units could attack right now. */
const attackers = (t: Scenario): (Circle | null)[] =>
  t.expect('battle').attackers.map((a) => t.match.game.card(a.uid).circle);

describe('Sylvan Horned Beast King, Magnolia', () => {
  test('lets a unit in the back row attack after his own attack', () => {
    const t = scenario({ me: { V: KING, BL: G2, damage: 1 }, opp: { hand: 0 } });
    t.battle();
    expect(attackers(t)).toEqual(['V']);
    t.attack('V', 'V').yes();
    expect(attackers(t)).toEqual(['BL']);
    expect(t.me.power('BL')).toBe(15_000);
    expect(t.me.faceUpDamage).toBe(0);
  });

  test('lets three do so on a persona ride', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: KING, hand: [KING], BL: G2, BC: G1, BR: G2, damage: 1 },
      opp: { hand: 0 },
    });
    t.ride(KING).battle().attack('V', 'V').yes();
    expect(attackers(t).toSorted()).toEqual(['BC', 'BL', 'BR']);
  });

  test('brings a unit along with Lattice and Charis, or a card to hand or soul', () => {
    const top = (deck: string[], V: string, next: string) =>
      scenario({ phase: 'ride', me: { V, ride: [next], hand: 1, soul: [G1], deck } }).ride(next);
    const called = top([G2], LATTICE, KING).yes().pick(G1).to('FL');
    expect(called.me.at('FL')).toBe(G2);
    const taken = top([WILD_INTELLIGENCE], LATTICE, KING).yes().pick(G1);
    expect(taken.me.zone('hand')).toEqual([WILD_INTELLIGENCE]);
    // Charis asks for nothing, but a grade 3 goes to the soul.
    const swallowed = top([KING], CHARIS, LATTICE).yes();
    expect(swallowed.me.zone('soul')).toEqual([G1, CHARIS, KING]);
  });
});

describe('Magnolia Patriarch', () => {
  const board = { V: G2, ride: [PATRIARCH], hand: 1, BL: G2, BR: G1 };

  test('calls a Sylvan Horned Beast from drop, and lets the back row attack and get stronger', () => {
    const t = scenario({ phase: 'ride', me: { ...board, drop: [LATTICE], damage: 1 } });
    t.ride(PATRIARCH).pick(LATTICE).to('FL').act('V').pick('BL', 'BR').battle();
    expect(attackers(t).toSorted()).toEqual(['BL', 'BR', 'FL', 'V']);
    // +5,000 for each rear-guard while the opponent is on grade 3; Lattice has nothing of its own here.
    expect([t.me.power('BL'), t.me.power('FL')]).toEqual([15_000, 15_000]);
  });

  test('pays nothing for that once Comadrett has gone to the soul', () => {
    const setup: Setup = { phase: 'ride', me: { ...board, drop: [COMADRETT] } };
    const called = scenario(setup).ride(PATRIARCH).first(COMADRETT).choose(0).to('FL');
    expect(called.me.power('FL')).toBe(20_000);
    expect(called.canAct('V')).toBe(false);
    const stored = scenario(setup).ride(PATRIARCH).first(COMADRETT).choose(1);
    expect(stored.me.zone('soul')).toContain(COMADRETT);
    expect(stored.canAct('V')).toBe(true);
  });

  test('only units with Intercept intercept from the back row', () => {
    const t = scenario({ active: 'opp', me: { V: PATRIARCH, BL: G2, BR: G1 }, opp: { FL: G2 } });
    t.battle().attack('FL', 'V');
    expect(t.expect('guard').intercept).toEqual([t.me.uid('BL')]);
  });
});

test('Magnolia Elder calls from the soul, and needs a Magnolia there or on (RC)', () => {
  const t = scenario({ phase: 'ride', me: { V: KING, hand: [ELDER], soul: [G2], BL: G1 }, opp: { hand: 0 } });
  t.ride(ELDER).pick(G2).to('FL').battle();
  expect(t.me.drive()).toBe(3);
  expect(attackers(t).toSorted()).toEqual(['BL', 'FL', 'V']);
  const alone = scenario({ me: { V: ELDER, BL: G1 } }).battle();
  expect(attackers(alone)).toEqual(['V']);
});

describe('Magnolia Masques', () => {
  test('strengthens units on Dragontree markers, and retires with their attacks', () => {
    const t = scenario({
      me: { V: MASQUES, soul: [KING], BL: G2, hand: [BIST], damage: 1 },
      opp: { FL: G2, FR: G2, hand: 0 },
    });
    t.call(BIST, 'FR').yes().to('BL');
    // Its own 10,000, 5,000 for the marker and 10,000 from the vanguard.
    expect(t.me.power('BL')).toBe(25_000);
    t.act('V');
    expect(t.me.zone('removed')).toEqual([KING]);
    t.battle().attack('BL', 'V').pick('FL');
    expect([t.opp.at('FL'), t.opp.at('FR')]).toEqual([null, G2]);
  });
});

test('persona ride reaches the back row once, however many units say so', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: KING, hand: [KING], BL: SEROLL, BR: CATHAIR, FL: G2 },
  });
  t.ride(KING);
  expect([t.me.power('FL'), t.me.power('BL'), t.me.power('BR')]).toEqual([20_000, 18_000, 20_000]);
  // It does not matter which of them comes first, the ride or the unit that speaks of it.
  const late = scenario({ phase: 'ride', me: { V: KING, hand: [KING, SEROLL], BR: G1, FL: G2 } });
  late.ride(KING).until('main');
  expect(late.me.power('BR')).toBe(8000);
  late.call(SEROLL, 'BL').no();
  expect([late.me.power('BL'), late.me.power('BR')]).toEqual([18_000, 18_000]);
  // Noomalnu is content with any Sylvan Horned Beast, the other two want a grade 3 Magnolia.
  const beast = (BL: string): number =>
    scenario({ phase: 'ride', me: { V: WINNSAPOOH, hand: [WINNSAPOOH], BL, BR: G1 } })
      .ride(WINNSAPOOH)
      .me.power('BR');
  expect([beast(NOOMALNU), beast(SEROLL), beast(CATHAIR)]).toEqual([18_000, 8000, 8000]);
});

test('Goildoat strengthens the vanguard from drop, and trades itself for a card in the centre', () => {
  const ride = scenario({ phase: 'ride', me: { V: G2, ride: [KING], hand: 1, drop: [GOILDOAT, GOILDOAT] } });
  ride.ride(KING).yes();
  // The second one stays: the soul already has a Goildoat.
  expect(ride.asking.kind).toBe('main');
  expect(ride.me.zone('soul')).toEqual([G2, GOILDOAT]);
  expect(ride.me.power('V')).toBe(18_000);

  const t = scenario({ me: { V: KING, BC: GOILDOAT, BL: GOILDOAT, damage: 1 }, opp: { hand: 0 } });
  t.battle().attack('V', 'V').yes().pick('BC');
  const cards = t.me.count('hand');
  t.attack('BC', 'V');
  expect(t.me.power('BC')).toBe(25_000);
  t.yes();
  expect(t.me.at('BC')).toBeNull();
  expect(t.me.count('hand')).toBe(cards + 1);
});

test('Winnsapooh counts as grade 2 in hand under a grade 2 Sylvan Horned Beast', () => {
  const callable = (V: string): number =>
    scenario({ me: { V, hand: [WINNSAPOOH] } }).expect('main').call.length;
  expect([callable(LATTICE), callable(G2)]).toEqual([1, 0]);
  const t = scenario({ phase: 'ride', me: { V: G2, ride: [KING], hand: 1, FL: WINNSAPOOH } }).ride(KING);
  expect(t.me.power('FL')).toBe(23_000);
});

describe('units that attack from the back row', () => {
  test('Damainaru sends one there, and grows when the vanguard chooses it', () => {
    const t = scenario({
      me: { V: KING, hand: [DAMAINARU], BL: G1, soul: 1, damage: 1 },
      opp: { hand: 0 },
    });
    t.call(DAMAINARU, 'BR').yes().pick('BL');
    expect(t.me.power('BL')).toBe(13_000);
    t.battle().attack('V', 'V').yes().pick('BR').yes();
    expect(attackers(t).toSorted()).toEqual(['BL', 'BR']);
    expect(t.me.power('BR')).toBe(20_000);
  });

  test('Enbarr returns to the hand afterwards, and guards well', () => {
    const t = scenario({ me: { V: KING, hand: [ENBARR], damage: 1 }, opp: { hand: 0 } });
    t.call(ENBARR, 'BL').battle().attack('V', 'V').yes().attack('BL', 'V');
    expect(t.me.power('BL')).toBe(18_000);
    t.yes();
    expect(t.me.at('BL')).toBeNull();
    expect(t.me.zone('hand')).toContain(ENBARR);
    expect(guarding(ENBARR)).toBe(10_000);
  });

  test('Charis is stronger while she attacks from there', () => {
    const t = scenario({ me: { V: KING, BL: CHARIS, damage: 1 }, opp: { hand: 1 } });
    t.battle().attack('V', 'V').noGuard().yes().attack('BL', 'V');
    // 8,000 of her own, 5,000 from Magnolia and 5,000 for the attack.
    expect(t.attacking).toBe(18_000);
    t.noGuard();
    expect(t.me.power('BL')).toBe(8000);
  });

  test('Ragikka and Voldyaar like it there', () => {
    const t = scenario({
      me: { V: KING, BC: RAGIKKA, FL: VOLDYAAR, damage: 1 },
      opp: { FL: G2, hand: 1 },
    });
    t.battle().attack('FL', 'V');
    const guard = t.expect('guard');
    expect([guard.targets[0]!.attack, guard.intercept]).toEqual([15_000, []]);
    t.noGuard().attack('V', 'V');
    // Only until the end of that battle.
    expect(t.expect('guard').intercept).toEqual([t.opp.uid('FL')]);
    t.noGuard().yes().pick('BC').attack('BC', 'V').noGuard();
    expect(t.me.power('BC')).toBe(18_000);
    t.endTurn().yes();
    expect(t.me.at('FL')).toBeNull();
    expect(t.me.zone('soul')).toEqual([VOLDYAAR]);
    const quiet = scenario({ me: { V: KING, FL: VOLDYAAR } })
      .endTurn()
      .until('main');
    expect(quiet.me.at('FL')).toBe(VOLDYAAR);
  });
});

test('Ragikka intercepts although it is grade 3', () => {
  const t = scenario({ active: 'opp', me: { V: KING, FL: RAGIKKA, hand: 1 }, opp: { FL: G3 } });
  t.battle().attack('FL', 'V').guard('FL');
  expect(t.defending).toBe(18_000);
  const other = scenario({ active: 'opp', me: { FL: RAGIKKA, hand: 1 }, opp: { FL: G3 } });
  expect(other.battle().attack('FL', 'V').expect('guard').intercept).toEqual([]);
});

test('Panthero calls its twin, and Alpin leaves for a face-up damage and a card in the soul', () => {
  const t = scenario({
    me: { V: KING, hand: [PANTHERO], drop: [PANTHERO], FL: G2, soul: 1 },
    opp: { hand: 0 },
  });
  t.call(PANTHERO, 'FR').yes();
  expect(t.expect('circle').circles).not.toContain('FL');
  t.to('BL').battle().attack('FR', 'V');
  expect(t.me.at('BL')).toBe(PANTHERO);

  const alpin = scenario({ me: { V: KING, FL: ALPIN, FR: G2, BL: G2, BR: G1, spent: 1 }, opp: { hand: 1 } });
  alpin.battle().attack('FL', 'V');
  // Four units of grade 2 or greater, the vanguard among them.
  expect(alpin.attacking).toBe(20_000);
  alpin.noGuard().yes();
  expect([alpin.me.at('FL'), alpin.me.faceUpDamage, alpin.me.count('soul')]).toEqual([null, 1, 1]);
  expect(alpin.me.zone('bind')).toEqual([ALPIN]);
});

describe('support for Magnolia Masques', () => {
  const marked = (setup: Setup): Scenario =>
    scenario({ ...setup, me: { ...setup.me, markers: { BL: ['Dragontree'], BR: ['Dragontree'] } } });

  test('Lepcor joins when he is ridden', () => {
    const t = scenario({ phase: 'ride', me: { V: KING, hand: [MASQUES], drop: [LEPCOR] } });
    t.ride(MASQUES).yes().to('FL');
    expect([t.me.at('FL'), t.me.power('FL')]).toEqual([LEPCOR, 13_000]);
  });

  test('Forced Grow Dragon calls a unit for each marker', () => {
    const t = marked({ me: { V: MASQUES, hand: [FORCED_GROW], drop: [G1, G2, G3, ELDER], damage: 1 } });
    t.call(FORCED_GROW, 'FL').yes();
    expect(t.expect('cards')).toMatchObject({ min: 0, max: 2 });
    // Everything but the grade 4.
    expect(t.expect('cards').from).toHaveLength(3);
    t.pick(G2, G3).to('BL').to('BR').battle().attack('FL', 'V');
    expect([t.me.at('BL'), t.me.at('BR'), t.me.power('V')]).toEqual([G2, G3, 18_000]);
  });

  test('Maleeva guards from the back row, and turns a damage face up', () => {
    const t = marked({ me: { V: MASQUES, hand: [MALEEVA], soul: 1, spent: 1 } });
    t.call(MALEEVA, 'BL').yes();
    // 10,000, its own 5,000, the marker's 5,000 and the vanguard's 10,000.
    expect([t.me.power('BL'), t.me.faceUpDamage]).toEqual([30_000, 1]);
    expect(t.match.game.shield(t.me.uid('BL'))).toBe(15_000);
    const plain = scenario({ me: { V: KING, hand: [MALEEVA], soul: 1, spent: 1 } }).call(MALEEVA, 'BL');
    expect(plain.asking.kind).toBe('main');
  });

  test('Hulappoi Lilikkoi finds a Dragontree or a Beast, and shields Beasts', () => {
    const board = { hand: [HULAPPOI], energy: 3, drop: [BIST, LATTICE] };
    const tree = scenario({ me: { V: MASQUES, ...board } })
      .call(HULAPPOI, 'FL')
      .yes()
      .choose(1)
      .to('BL');
    expect(tree.me.at('BL')).toBe(BIST);
    const beast = scenario({ me: { V: KING, ...board } })
      .call(HULAPPOI, 'FL')
      .yes()
      .to('BL');
    expect(beast.me.at('BL')).toBe(LATTICE);
    const saved = scenario({ active: 'opp', me: { V: KING, FR: HULAPPOI }, opp: { FL: G3 } });
    saved.battle().attack('FL', 'V').yes();
    expect([saved.me.at('FR'), saved.me.count('damage')]).toEqual([null, 0]);
  });
});

describe('finding cards', () => {
  test('Noomalnu, when it pays for the ride', () => {
    const deck = [G1, KING, COMADRETT, WILD_INTELLIGENCE, NOOMALNU];
    const t = scenario({ phase: 'ride', me: { V: G2, ride: [KING], hand: [NOOMALNU], deck } }).ride(KING);
    // Magnolias and orders, not the other Beasts.
    expect(t.expect('cards').from).toHaveLength(2);
    t.pick(WILD_INTELLIGENCE);
    expect(t.me.zone('hand')).toEqual([WILD_INTELLIGENCE]);
    expect(guarding(NOOMALNU)).toBe(15_000);
  });

  test('Ilkenwin, in deck or drop, but no second copy of the vanguard', () => {
    const deck = [ELDER, KING, WILD_INTELLIGENCE, ...Array<string>(17).fill(G1)];
    const call = (drop: string[]): Scenario =>
      scenario({ me: { V: KING, hand: [ILKENWIN, G1], soul: 1, deck, drop } })
        .call(ILKENWIN, 'FL')
        .yes();
    const found = call([MASQUES]).choose('deck');
    expect(found.expect('cards').from).toHaveLength(2);
    expect(found.pick(ELDER).me.zone('hand')).toEqual([ELDER]);
    // A deck that was not searched keeps its order.
    const taken = call([MASQUES]).choose('drop').pick(MASQUES);
    expect([taken.me.zone('hand'), taken.me.zone('deck')]).toEqual([[MASQUES], deck]);
    // With nothing in the drop there is only one place to look.
    expect(call([KING]).expect('cards').from).toHaveLength(2);
  });

  test('Mercy Lattice takes a grade 3 back from the drop when Magnolia is ridden on it', () => {
    const t = scenario({ phase: 'ride', me: { V: MERCY, ride: [KING], hand: [G3], soul: [G1], drop: [G2] } });
    t.ride(KING).yes().pick(G1);
    expect(t.me.zone('hand')).toEqual([G3]);
    expect(scenario({ me: { V: KING, FL: MERCY } }).me.power('FL')).toBe(15_000);
  });

  test('Marghor, for a damage card, looking at one card per Beast', () => {
    const board = { V: KING, hand: [MARGHOR], FL: LATTICE, damage: 1 };
    const t = scenario({ me: { ...board, deck: [G1, KING, G2, G3] } }).call(MARGHOR, 'FR');
    expect(t.expect('cards').from).toHaveLength(3);
    t.pick(KING).yes();
    expect(t.me.zone('hand')).toEqual([KING]);
    const kept = scenario({ me: { ...board, deck: [G1, KING] } })
      .call(MARGHOR, 'FR')
      .pick(KING)
      .no();
    expect([kept.me.zone('hand'), kept.me.zone('drop')]).toEqual([[], [KING]]);
  });
});

describe('attacking', () => {
  test('Marghor strengthens another Beast: with Magnolia for a soul, before him for nothing', () => {
    const attack = (V: string, oppV = G3) =>
      scenario({ me: { V, FL: MARGHOR, FR: LATTICE, soul: 1 }, opp: { V: oppV, hand: 1 } })
        .battle()
        .attack('FL', 'V');
    const paid = attack(KING).yes().pick('FR');
    expect([paid.me.power('FL'), paid.me.power('FR')]).toEqual([15_000, 15_000]);
    const declined = attack(KING).no();
    expect([declined.me.power('FL'), declined.me.power('FR')]).toEqual([10_000, 10_000]);
    // Nothing to pay for, so nothing to decline either.
    const early = attack(LATTICE).pick('FR');
    expect([early.me.power('FL'), early.me.power('FR'), early.me.count('soul')]).toEqual([10_000, 15_000, 1]);
    expect(attack(LATTICE, G2).asking.kind).toBe('guard');
  });

  test('Lynxkerra shares its strength; Mayaarasy stands up only to boost', () => {
    const t = scenario({
      me: { V: KING, FL: LYNXKERRA, FR: G2, BL: G1, BR: G1, energy: 2 },
      opp: { hand: 0 },
    });
    t.battle().attack('FL', 'V').yes().pick('FR', 'BR');
    expect((['FL', 'FR', 'BL', 'BR'] as const).map((c) => t.me.power(c))).toEqual([
      10_000, 15_000, 8000, 13_000,
    ]);
    const m = scenario({ me: { V: KING, FL: MAYAARASY, energy: 3 }, opp: { hand: 0 } });
    m.battle().attack('FL', 'V').yes();
    expect([m.me.rested('FL'), attackers(m)]).toEqual([false, ['V']]);
  });

  test('Friendship Fairy turns King into Emperor in the main phase', () => {
    const t = scenario({ me: { V: KING, FL: FAIRY, hand: [ELDER], damage: 1 } });
    t.act('FL').pick(ELDER).pick(FAIRY).to('FR');
    expect([t.me.at('V'), t.me.at('FL'), t.me.at('FR')]).toEqual([ELDER, null, FAIRY]);
  });
});
