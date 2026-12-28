import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const KRYSRAIN = 'DZ-BT01/016';
const CADENZA = 'DZ-BT11/016';
const TIPHAINE = 'DZ-BT01/139';
const MUSETTE = 'DZ-BT01/135';
const ANNES = 'DZ-BT01/017';
const FRANCETTE = 'DZ-BT02/017';
const ROCHELLE = 'DZ-BT04/018';
const FIORA = 'DZ-BT04/064';
const TOLMANA = 'DZ-BT05/041';
const EPHEMERE = 'DZ-BT10/042';
const ARMELLE = 'DZ-BT11/017';
const MARYLISE = 'DZ-BT11/042';
const TIVE = 'DZ-BT11/063';
const URTINEAS = 'DZ-BT13/018';
const RAUM = 'DZ-BT01/050';
const HIGH_FIVE = 'DZ-SS15/Re38';
const LISCIAFAEL = 'DZ-BT04/016';

describe('Fated One of Ever-changing, Krysrain', () => {
  test('performs one, two or all of her effects by the number of different names', () => {
    const effects = (me: SideSetup) => {
      const t = scenario({ me: { V: KRYSRAIN, damage: 1, ...me } });
      t.act('V');
      const d = t.asking;
      return d.kind === 'option' ? d.max : 'all';
    };
    expect(effects({ FL: FIORA, FR: FIORA, BL: ANNES })).toBe(1);
    expect(effects({ FL: FIORA, FR: ANNES, BL: RAUM })).toBe(2);
    expect(effects({ FL: FIORA, FR: ANNES, BL: RAUM, BR: TIVE })).toBe('all');
  });

  test('her Divine Skill lends her power and critical to a unit from hand, once per fight', () => {
    const t = scenario({
      me: { V: KRYSRAIN, FL: FIORA, BL: ANNES, hand: [G1], damage: 1 },
      opp: { hand: 0 },
    });
    t.act('V').choose(2).battle().attack('V', 'V').yes();
    expect([t.me.at('FL'), t.me.at('BL')]).toEqual([null, null]);
    t.pick(FIORA).to('FR');
    expect([t.me.power('FR'), t.me.critical('FR')]).toEqual([13_000, 2]);
    // The bonus is worked out once: it does not follow her afterwards, and lasts for the turn.
    t.attack('FR', 'V').until('main');
    expect(t.me.power('FR')).toBe(10_000);
    expect(t.match.game.s.players[0].fight.divine).toBe(1);
  });

  test('the Divine Skill needs an attack on a grade 3 or greater unit, and works without rear-guards', () => {
    const early = scenario({ me: { V: KRYSRAIN, FL: G2, hand: 1 }, opp: { V: G2 } });
    expect(early.battle().attack('V', 'V').until('battle', 'option').asking.kind).toBe('battle');
    const alone = scenario({ me: { V: KRYSRAIN, hand: [G2] } });
    alone.battle().attack('V', 'V').yes().pick(G2).to('FL');
    expect(alone.me.power('FL')).toBe(13_000);
  });
});

describe('Krysrain Cadenza', () => {
  const stage = { V: CADENZA, FL: FRANCETTE, FR: TIVE, BL: ROCHELLE, BR: RAUM, damage: 1 };

  test('performs everything for five chosen units with different names', () => {
    const t = scenario({ me: stage });
    t.act('V').pick('V', 'FL', 'FR', 'BL', 'BR').pick('FR').pick('BL').until('main');
    expect([t.me.count('hand'), t.me.energy, t.me.critical('V')]).toEqual([1, 3, 2]);
    // Francette gives Cadenza +10,000 for being chosen; Tive was chosen twice, once for +15,000.
    expect(t.me.power('V')).toBe(23_000);
    expect(t.me.power('FR')).toBe(13_000 + 15_000 + 5000 + 5000);
  });

  test('performs one if two chosen units share a name, and two for exactly four', () => {
    const twins = scenario({ me: { ...stage, BR: ROCHELLE } });
    twins.act('V').pick('V', 'FL', 'FR', 'BL', 'BR');
    expect(twins.expect('option').max).toBe(1);
    const four = scenario({ me: stage });
    four.act('V').pick('V', 'FL', 'FR', 'BL');
    expect(four.expect('option').max).toBe(2);
  });

  test('may let a rear-guard return at the end of the turn', () => {
    const t = scenario({ me: { V: CADENZA, FL: G2, FR: G1, damage: 1 }, phase: 'main' });
    t.act('V').pick().choose(3).pick('FL').battle().endTurn().yes();
    expect([t.me.at('FL'), t.me.at('FR')]).toEqual([null, G1]);
  });

  test('her Divine Skill takes back any number and lets Urtineas return from the drop zone', () => {
    const t = scenario({
      me: { V: CADENZA, FL: G2, FR: G3, soul: 1, damage: 1, drop: [URTINEAS], rested: ['FL'] },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').noGuard().yes().pick('FL').pick(G2).to('FL');
    expect([t.me.at('FL'), t.me.at('FR')]).toEqual([G2, G3]);
    expect(t.me.power('FL')).toBe(13_000);
    // Only now can Urtineas be used.
    t.yes().to('FR').attack('FR', 'V');
    // +10,000 against a grade 3 vanguard, and +5,000 more for the Divine Skill.
    expect([t.me.at('FR'), t.me.power('FR')]).toEqual([URTINEAS, 25_000]);
  });
});

test('Urtineas can return even if the unit called by the Divine Skill has just taken her circle', () => {
  const t = scenario({
    me: { V: CADENZA, FL: URTINEAS, hand: [G2], soul: 1, damage: 1, rested: ['FL'] },
    opp: { hand: 0 },
  });
  t.battle().attack('V', 'V').yes().pick().pick(G2).to('FL').yes().to('FR');
  expect([t.me.at('FL'), t.me.at('FR'), t.me.rested('FR')]).toEqual([G2, URTINEAS, false]);
});

test('Tive gets nothing for being chosen if the Divine Skill returns her and calls her as a new unit', () => {
  const t = scenario({ me: { V: CADENZA, FL: TIVE, soul: 1 }, opp: { hand: 0 } });
  t.battle().attack('V', 'V').yes().pick('FL').pick(TIVE).to('FL').until('battle');
  expect(t.me.power('FL')).toBe(13_000);
});

test('Urtineas is stronger when chosen by the vanguard, and more so against grade 3', () => {
  const attack = (oppV: string, chosen: boolean): number => {
    const t = scenario({
      me: { V: KRYSRAIN, FL: URTINEAS, damage: 1 },
      opp: { V: oppV, hand: 1 },
    });
    if (chosen) t.act('V').choose(1).pick('FL');
    const before = t.me.power('FL');
    t.battle().attack('FL', 'V');
    return t.me.power('FL') - before;
  };
  expect(attack(G3, false)).toBe(0);
  expect(attack(G2, true)).toBe(5000);
  expect(attack(G3, true)).toBe(10_000);
});

test('Tiphaine and Musette invite the top card of the deck', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: TIPHAINE, ride: [MUSETTE], hand: 1, deck: [G2] },
  });
  t.ride(MUSETTE).to('FL');
  expect(t.me.at('FL')).toBe(G2);
  const ride = (V: string, on: string, top: string) => {
    const s = scenario({ phase: 'ride', me: { V, ride: [on], hand: 1, deck: [top] } });
    return s.ride(on).until('circle', 'main');
  };
  expect(ride(TIPHAINE, MUSETTE, G3).me.zone('hand')).toEqual([G3]);
  expect(ride(MUSETTE, CADENZA, G3).asking.kind).toBe('circle');
  expect(ride(MUSETTE, CADENZA, 'D-LTD01/011').me.zone('hand')).toEqual(['D-LTD01/011']);
});

test('Raum makes the opponent guard with three different grades, but leaves sentinels alone', () => {
  const guard = (hand: string[]) => {
    const t = scenario({
      me: { V: CADENZA, BC: RAUM, FL: FIORA, FR: TIVE, energy: 3 },
      opp: { hand },
    });
    return t.battle().attack('V', 'V', true).yes();
  };
  const t = guard([G0, G1, G1, G2]);
  expect(t.me.power('BC')).toBe(13_000);
  expect(() => t.guard(G0, G1)).toThrow();
  t.guard(G0, G1, G2);
  expect(t.opp.count('gc')).toBe(3);
  const sentinel = guard(['D-LBT01/047', G1]);
  expect(sentinel.expect('guard').hand).toHaveLength(1);
});

describe('Friends of Krysrain', () => {
  test('Annes calls a new name from five cards', () => {
    const t = scenario({
      me: {
        V: KRYSRAIN,
        FR: FIORA,
        hand: [ANNES],
        damage: 1,
        energy: 3,
        deck: [FIORA, ANNES, KRYSRAIN, TIVE],
      },
    });
    t.call(ANNES, 'FL').yes();
    expect(t.ids(t.expect('cards').from)).toEqual([TIVE, G1]);
    t.pick(TIVE).to('BL');
    expect([t.me.faceUpDamage, t.me.energy]).toEqual([0, 0]);
  });

  test('Francette strengthens herself and may take another unit back', () => {
    const t = scenario({ me: { V: CADENZA, FL: FRANCETTE, FR: TIVE, BL: G1 }, opp: { hand: 0 } });
    t.battle().attack('FL', 'V');
    // The offer comes after the battle, and leaves out Francette herself.
    expect(t.expect('cards').from).toHaveLength(2);
    t.pick('BL');
    expect([t.me.at('FL'), t.me.at('BL')]).toEqual([FRANCETTE, null]);
    expect(t.me.power('FL')).toBe(15_000);
  });

  test('Rochelle draws and stands a unit Krysrain has chosen, unless something stood before', () => {
    const t = scenario({
      me: { V: KRYSRAIN, FL: FIORA, FR: TIVE, BC: ROCHELLE, damage: 1, energy: 3 },
      opp: { hand: 1 },
    });
    t.act('V').choose(0, 1).pick('FL').battle().attack('FL', 'V').noGuard();
    t.attack('V', 'V').yes();
    expect(t.me.rested('FL')).toBe(false);
    expect(t.me.at('BC')).toBeNull();
    // Nobody was chosen here, so she only draws.
    const idle = scenario({
      me: { V: KRYSRAIN, FL: FIORA, BC: ROCHELLE, energy: 3, rested: ['FL'] },
      opp: { hand: 1 },
    });
    idle.battle().attack('V', 'V').yes();
    expect([idle.me.rested('FL'), idle.me.count('hand')]).toEqual([true, 1]);
  });

  test('Tolmana calls a grade 1 without Sentinel for two differently named soul cards', () => {
    const t = scenario({
      me: {
        V: KRYSRAIN,
        FR: ROCHELLE,
        hand: [TOLMANA],
        soul: [TIPHAINE, TIPHAINE, MUSETTE],
        deck: [ROCHELLE, 'D-LBT01/049', RAUM],
      },
    });
    t.call(TOLMANA, 'FL').yes().pick(TIPHAINE, MUSETTE);
    const names = t.ids(t.expect('cards').from);
    expect(new Set(names)).toEqual(new Set([RAUM, G1]));
    t.pick(RAUM).to('BL');
    expect(t.me.power('BL')).toBe(13_000);
    // Copies of Mikani have different names when an ability counts them, which is not how a cost is paid.
    const MIKANI = 'D-BT08/014';
    const counted = scenario({ me: { V: KRYSRAIN, hand: [TOLMANA], soul: [MIKANI, MIKANI] } });
    counted.call(TOLMANA, 'FL').expect('main');
    const same = scenario({ me: { V: KRYSRAIN, hand: [TOLMANA], soul: [TIPHAINE, TIPHAINE] } });
    same.call(TOLMANA, 'FL').expect('main');
  });

  test('Ephemere strengthens a unit even when she leaves with the others, and trades a card', () => {
    const t = scenario({
      me: { V: KRYSRAIN, FL: EPHEMERE, FR: G2, hand: [G3] },
      opp: { hand: 0 },
    });
    t.battle().attack('V', 'V').yes().pick(G3).to('FL');
    // Both of her abilities wait now.
    t.until('option', 'cards', 'stack');
    const waiting = t.expect('stack').items.map((i) => i.text);
    expect(waiting.toSorted()).toEqual([1, 2]);
    t.answer({ kind: 'stack', pick: waiting.indexOf(1) })
      .yes()
      .pick('V')
      .yes();
    expect(t.me.power('V')).toBe(18_000);
    // The card for the soul must have another name than hers.
    const names = t.ids(t.expect('cards').from);
    expect(names).toContain(G2);
    expect(names).not.toContain(EPHEMERE);
    const hand = t.me.count('hand');
    t.pick(G2);
    expect([t.me.zone('soul'), t.me.count('hand')]).toEqual([[G2], hand]);
  });

  test('Armelle: "Then" depends on Krysrain, and an order brings a grade 1 back', () => {
    const t = scenario({
      me: { V: CADENZA, hand: [ARMELLE, HIGH_FIVE], damage: 1, energy: 3, drop: [RAUM, 'D-LBT01/049'] },
    });
    t.call(ARMELLE, 'FL').yes().pick('FL').yes();
    expect(t.me.power('FL')).toBe(20_000);
    expect([t.me.count('soul'), t.me.faceUpDamage]).toEqual([1, 0]);
    expect(t.canAct('FL')).toBe(false);
    t.play(HIGH_FIVE).pick(G1).to('FR').act('FL').to('BL');
    expect(t.me.at('BL')).toBe(RAUM);
    const without = scenario({ me: { V: G3, hand: [ARMELLE], damage: 1 } });
    without.call(ARMELLE, 'FL').no().expect('main');
  });

  test('Marylise waits in the soul for the grade 3 ride', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: MUSETTE, ride: [CADENZA], hand: 1, soul: [MARYLISE], energy: 3, deck: ['D-LTD01/011'] },
    });
    t.ride(CADENZA).first(MARYLISE).yes().to('FL');
    expect(t.me.at('FL')).toBe(MARYLISE);
    const discarded = scenario({
      phase: 'ride',
      me: { V: TIPHAINE, ride: [MUSETTE], hand: [MARYLISE], deck: ['D-LTD01/011'] },
    });
    discarded.ride(MUSETTE, MARYLISE).first(MARYLISE).yes();
    expect(discarded.me.zone('soul')).toContain(MARYLISE);
  });

  test('Rinlijk leaves with her neighbour, Aveladenna sings after the Divine Skill', () => {
    const [RINLIJK, AVELADENNA] = ['DZ-BT11/066', 'DZ-BT05/120'];
    const t = scenario({
      me: {
        V: CADENZA,
        FL: G2,
        BL: RINLIJK,
        FR: G2,
        BR: AVELADENNA,
        soul: 2,
        hand: [G3],
      },
      opp: { hand: 1 },
    });
    t.battle().attack('V', 'V').noGuard().yes().pick(G1).pick('FL').pick(G3).to('FL').yes();
    expect(t.me.at('BL')).toBeNull();
    t.attack('FR', 'V', true);
    expect([t.me.power('BR'), t.attacking]).toEqual([18_000, 28_000]);
  });

  test("Aveladenna does not sing after another vanguard's Divine Skill", () => {
    const t = scenario({ me: { V: KRYSRAIN, BC: 'DZ-BT05/120' } });
    t.match.game.count(0, 'divine', 1, 'fight');
    t.battle().attack('V', 'V', true);
    expect(t.me.power('BC')).toBe(8000);
  });

  test('Weasmay and Fiora attack harder, while Albina and Placie boost them', () => {
    const [WEASMAY, ALBINA, PLACIE] = ['DZ-BT01/071', 'DZ-BT01/137', 'DZ-BT10/114'];
    const t = scenario({
      me: { V: CADENZA, FL: WEASMAY, FR: FIORA, BL: ALBINA, BR: PLACIE, damage: 1 },
      opp: { hand: 1 },
    });
    expect(t.me.power('BL')).toBe(13_000);
    t.battle().attack('FL', 'V', true).yes();
    expect(t.me.power('FL')).toBe(28_000);
    t.noGuard().attack('FR', 'V', true);
    expect([t.me.power('FR'), t.attacking]).toEqual([20_000, 30_000]);
  });
});

describe('High Five!', () => {
  test.each([KRYSRAIN, CADENZA, LISCIAFAEL])('costs nothing with a Divine Skill vanguard (%s)', (V) => {
    const t = scenario({ me: { V, hand: [HIGH_FIVE, G2], damage: 0 } }).play(HIGH_FIVE);
    expect(t.me.zone('bind')).toEqual([HIGH_FIVE]);
  });

  test('is free with a Divine Skill vanguard, calls a card and rewards its farewell', () => {
    const t = scenario({
      me: { V: CADENZA, hand: [HIGH_FIVE, G2], soul: 1 },
      opp: { hand: 0 },
    });
    t.play(HIGH_FIVE).pick(G2).to('FL');
    expect(t.me.zone('bind')).toEqual([HIGH_FIVE]);
    expect(t.me.power('FL')).toBe(15_000);
    t.battle().attack('V', 'V').yes().pick('FL').pick(G2).to('FR');
    // Leaving the field pays off once more.
    t.pick('V');
    expect(t.me.power('V')).toBe(18_000);
  });

  test('can be played from the drop zone, and discards what cannot be called', () => {
    const t = scenario({ me: { V: G2, hand: [G3], drop: [HIGH_FIVE], damage: 1 } });
    t.play(HIGH_FIVE).pick(G3);
    expect(t.me.zone('drop')).toEqual([G3]);
    expect([t.me.zone('bind'), t.me.faceUpDamage]).toEqual([[HIGH_FIVE], 0]);
    expect(t.expect('main').order).toHaveLength(0);
  });
});
