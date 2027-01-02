import { describe, expect, test } from 'vitest';
import { findCard } from '#cards';
import { act, auto, defineCards, play, when } from '#engine/abilities.ts';
import { card } from '../../support/card.ts';
import { extraCards, G0, G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const GALLMAGEHELD = 'D-BT01/016';
const CRUCIAL = 'D-SS05/006';
const CRITICAL = 'D-BT01/077';
const BAROMAGNES = 'DZ-BT04/004';

test('Gallmageheld strengthens whichever vanguard you have, on your turns for the whole fight', () => {
  const t = scenario({ me: { V: BAROMAGNES, hand: [G3], deck: [GALLMAGEHELD] }, opp: { hand: 0 } });
  t.battle().attack('V', 'V').until('main');
  expect(t.me.zone('removed')).toEqual([GALLMAGEHELD]);
  expect(t.active).toBe('opp');
  expect(t.me.power('V')).toBe(13_000);
  t.endTurn().until('ride');
  expect(t.me.power('V')).toBe(23_000);
  t.ride(G3);
  expect(t.me.at('V')).toBe(G3);
  expect([t.me.power('V'), t.me.critical('V')]).toEqual([23_000, 2]);
});

test('Jovial Juggler joins another grade 1 when Luquier calls different grades from the soul', () => {
  const [LUQUIER, JUGGLER] = ['D-BT08/003', 'D-BT11/FR11'];
  const soul = [JUGGLER, JUGGLER, G0, G1, G2];
  const show = () => scenario({ me: { V: LUQUIER, hand: [G3], damage: 1, soul } }).act('V');
  const t = show().pick(JUGGLER, G1, G2);
  t.to('FL').to('FR').to('BC').no();
  expect([t.me.at('FL'), t.me.at('FR'), t.me.at('BC')]).toEqual([JUGGLER, G1, G2]);
  // One of three such cards would have to be another grade 0 or 1.
  expect(() => show().pick(JUGGLER, JUGGLER, G0)).toThrow('do not go together');
});

test('Future Discontinuing Evil Thoughts helps by the grade of the card put from soul into drop', () => {
  const EVIL_THOUGHTS = 'DZ-BT05/085';
  const guarded = (soul: string, strode: string[] = []) => {
    const me = { V: G3, hand: [EVIL_THOUGHTS, G1], soul: [soul], energy: 2 };
    const t = scenario({ active: 'opp', me, opp: { V: G3, strode } })
      .battle()
      .attack('V', 'V');
    return t.blitz(EVIL_THOUGHTS).me.power('V') - 13_000;
  };
  expect(guarded(BAROMAGNES)).toBe(15_000);
  expect(guarded('D-BT11/FR11')).toBe(5000);
  expect(guarded(BAROMAGNES, ['D-SS03/017'])).toBe(30_000);
});

describe('Causality Dragon, Crucial Dragon', () => {
  test('answers a trigger your opponent revealed this turn, on the field and as a guardian', () => {
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      me: { V: G3, FL: CRUCIAL, hand: [CRUCIAL, G1] },
      opp: { V: G3, FL: G2, deck: [CRITICAL] },
    });
    expect(t.me.power('FL')).toBe(13_000);
    t.attack('V', 'V').noGuard().until('battle');
    expect(t.me.power('FL')).toBe(23_000);
    t.attack('FL', 'V').guard(CRUCIAL);
    expect(t.defending).toBe(23_000);
  });
  test('locks higher grades out of the guardian circle for an over trigger from the drop zone', () => {
    const t = scenario({
      me: { V: G3, FL: CRUCIAL, BL: G1, drop: [GALLMAGEHELD] },
      opp: { V: G3, FR: G2, hand: [G1, G0, G2] },
    });
    t.battle().attack('FL', 'V').yes().yes();
    expect(t.me.zone('soul')).toEqual([G1]);
    expect(t.me.zone('removed')).toEqual([GALLMAGEHELD]);
    expect(t.opp.at('FR')).toBeNull();
    expect(t.me.power('FL')).toBe(18_000);
    expect(t.expect('guard').hand).toHaveLength(1);
  });
});

describe('Desire Devil, Bubetsuu', () => {
  test('refills one circle when the vanguard swallows a unit, once per turn', () => {
    const t = scenario({
      me: { V: BAROMAGNES, FL: 'D-BT04/005', FR: G2, BL: G2, hand: [G3], soul: 15, damage: 2 },
      opp: { hand: 0 },
    });
    t.battle().attack('V', 'V').yes().pick('FR', 'BL').pick().yes().pick(G3).to('FR');
    expect(t.me.at('FR')).toBe(G3);
    // Drew for the attack and for the ten cards in soul.
    t.until('main');
    expect(t.me.count('hand')).toBe(1 + 1 + 2);
  });
});

test('Oriens finds a unit or an order after a normal order was played', () => {
  const ORDER = 'DZ-BT12/027'; // Stacked Grand Erudition
  const setup = { V: BAROMAGNES, hand: [ORDER, 'D-BT11/FFR06'], soul: [G1] };
  const t = scenario({ me: { ...setup, deck: [G2, G2, G2, G3, ORDER] } });
  t.play(ORDER).pick(G2).pick();
  expect(t.me.zone('soul')).toEqual([G1, ORDER, G2]);
  t.call('D-BT11/FFR06', 'FL').yes().pick(G1).pick(G3).to('FR');
  expect(t.me.at('FR')).toBe(G3);
  const without = scenario({ me: setup });
  without.call('D-BT11/FFR06', 'FL').expect('main');
});

test('Oriens remembers the order even when it lies face down by now', () => {
  const [ORDER, NEXUS] = ['DZ-BT12/027', 'DZ-BT08/004'];
  const t = scenario({ me: { V: NEXUS, hand: [ORDER, 'D-BT11/FFR06'], soul: 4 } });
  // The order goes to the soul by itself, and Blangdmire binds it from there.
  t.play(ORDER).pick().pick().act('V').pick(ORDER, G1, G1, G1).pick().no();
  expect(t.me.zone('bind')).toContain(ORDER);
  expect(t.call('D-BT11/FFR06', 'FL').asking.kind).toBe('option');
});

test("Oriens does not mind an order, but a unit's ability, even one that an order gave to the unit", () => {
  const LENDING = 'MADE/lending';
  const script = defineCards({
    [LENDING]: {
      abilities: [play((c) => c.grant(c.vg, 'calls', 'turn'))],
      grants: { calls: act('VC', {}, (c) => c.callFrom(c.hand())) },
    },
  })[LENDING]!;
  extraCards.set(LENDING, { def: { ...findCard('DZ-BT12/027')!, id: LENDING, text: [] }, script });
  const board = scenario({ me: { V: G3, hand: [LENDING, 'D-BT11/FFR06'], soul: 1 } }).play(LENDING);
  // "Other than by a unit card's ability": the vanguard has this one now, wherever it is printed.
  board.act('V').to('FL').expect('main');
  expect(board.me.at('FL')).toBe('D-BT11/FFR06');
});

test('Forcalor draws after a big energy blast by any of your cards', () => {
  const FORCALOR = 'DZ-BT03/008';
  const setup = { V: BAROMAGNES, FL: G2, hand: [FORCALOR] };
  const t = scenario({ me: { ...setup, energy: 6 }, opp: { hand: 0 } });
  // Seven energy buy a card from the Energy Generator.
  t.call(FORCALOR, 'BL').act('DZ-TD01/005');
  t.battle().attack('FL', 'V', true).until('option').yes();
  expect(t.me.at('BL')).toBeNull();
  expect(t.me.count('hand')).toBe(2);
  const idle = scenario({ me: setup, opp: { hand: 0 } });
  idle.call(FORCALOR, 'BL').battle().attack('FL', 'V', true).until('battle');
  expect(idle.me.at('BL')).toBe(FORCALOR);
});

test('Brainwash Swirler feeds on every soul charge', () => {
  const t = scenario({ me: { V: BAROMAGNES, hand: ['D-BT04/006', 'DZ-BT14/053'] } });
  t.call('D-BT04/006', 'BL');
  expect(t.me.power('BL')).toBe(13_000);
  t.call('DZ-BT14/053', 'BR');
  expect(t.me.power('BL')).toBe(28_000);
});

test('Flauros slips from hand into the soul, even as the discard for a ride', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: 'DZ-BT04/078', hand: ['DZ-SS11/008'], ride: [BAROMAGNES] },
  });
  t.ride(BAROMAGNES);
  t.until('option').yes();
  expect(t.me.zone('soul')).toContain('DZ-SS11/008');
});

test('Selfish Engraver charges for hits and repairs a damage with a full soul', () => {
  const t = scenario({
    me: { V: BAROMAGNES, FL: 'D-BT01/069', BL: G1, soul: 9, spent: 1 },
    opp: { hand: 0 },
  });
  t.battle().attack('FL', 'V', true).until('option').yes();
  expect([t.me.count('soul'), t.me.faceUpDamage, t.me.at('FL')]).toEqual([11, 1, null]);
});

test('Oriens draws for her attack on a grade 3', () => {
  const t = scenario({ me: { V: G3, FL: 'D-BT11/FFR06', soul: 3 }, opp: { V: G3, hand: 1 } });
  t.battle().attack('FL', 'V').yes();
  expect([t.me.count('hand'), t.me.power('FL'), t.me.count('soul')]).toEqual([1, 15_000, 0]);
});

test('Flauros feeds the soul with every attack and is stronger against a grade 3', () => {
  const attack = (V: string) => {
    const t = scenario({ me: { V: G3, FL: 'DZ-SS11/008', drop: [G1] }, opp: { V, hand: 1 } });
    t.battle().attack('FL', 'V').yes().pick(G1);
    return [t.me.power('FL'), t.me.count('soul')];
  };
  expect([attack(G3), attack(G2)]).toEqual([
    [15_000, 1],
    [10_000, 1],
  ]);
});

test('Flauros and Stacked Grand Erudition may go to the soul when discarded', () => {
  for (const id of ['DZ-SS11/008', 'DZ-BT12/027']) {
    const discarded = () => scenario({ phase: 'ride', me: { V: G2, hand: [id], ride: [G3] } }).ride(G3, id);
    expect(discarded().yes().me.zone('soul').toSorted()).toEqual([G2, id]);
    expect(discarded().no().me.zone('drop')).toEqual([id]);
  }
});

test('Philya boosts harder against an empty field or after an order, and leaves for a card', () => {
  const [PHILYA, ORDER] = ['D-PR/722', 'D-SD02/015'];
  const setup = (opp: SideSetup) =>
    scenario({ me: { FL: G2, BL: PHILYA, hand: [ORDER], damage: 1 }, opp: { hand: 1, ...opp } });
  const t = setup({ FL: G1 }).battle().attack('FL', 'V', true);
  expect(t.attacking).toBe(23_000);
  t.noGuard().yes();
  expect([t.me.at('BL'), t.me.zone('soul'), t.me.count('hand')]).toEqual([null, [PHILYA], 2]);
  const crowded = { FL: G1, FR: G1 };
  expect(setup(crowded).battle().attack('FL', 'V', true).attacking).toBe(18_000);
  expect(setup(crowded).play(ORDER).battle().attack('FL', 'V', true).attacking).toBe(23_000);
});

test('Upstream Dragon goes into the deck after its battle and leaves its place to a grade 1', () => {
  const [UPSTREAM, BREATH, CHRONOJET] = ['DZ-SS15/FFR09', 'DZ-SS15/LG16', 'DZ-SS15/15thSP05'];
  const after = (attacks: number) => {
    const t = scenario({ me: { V: CHRONOJET, FL: UPSTREAM, deck: [G1, BREATH] }, opp: { hand: 1 } });
    t.battle().afterAttacks(attacks).attack('FL', 'V').yes();
    expect(t.attacking).toBe(15_000);
    t.noGuard();
    expect([t.me.at('FL'), t.me.zone('deck').at(-1)]).toEqual([null, UPSTREAM]);
    return t.pick(BREATH);
  };
  // To a front row circle only from the first battle.
  expect(after(0).to('FL').me.at('FL')).toBe(BREATH);
  expect(() => after(1).to('FL')).toThrow();
});

test('Penetration Gargoyle, Venesgalza arms Lielua during your own battle phase only', () => {
  const [VENESGALZA, LIELUA, ALCASAL] = ['DZ-BT12/026', 'DZ-BT12/047', 'DZ-BT12/005'];
  const summoner = card([
    auto(
      when.event('attacked', 'RC', () => true),
      (c) => c.callFrom(c.hand({ name: 'Lielua' }), { to: ['FL'] }),
    ),
  ]);
  const me = { V: ALCASAL, BL: VENESGALZA, BR: summoner, hand: [LIELUA], soul: 3 };
  const t = scenario({ me, opp: { hand: 0 } })
    .battle()
    .attack('V', 'V');
  t.until('option').yes();
  expect([t.me.at('BL'), t.me.has('FL', 'resist')]).toEqual([null, true]);
  const theirs = scenario({ active: 'opp', phase: 'battle', me }).attack('V', 'V').until('guard');
  expect([theirs.me.at('FL'), theirs.me.at('BL')]).toEqual([LIELUA, VENESGALZA]);
});

test('Tangle Venerer goes into the soul after boosting, to strengthen a unit', () => {
  const VENERER = 'BCS2022/VGS02';
  const me = { V: G3, FL: G2, BC: VENERER };
  const t = scenario({ me, opp: { hand: 0 } })
    .battle()
    .attack('V', 'V', true);
  t.yes().pick('FL');
  expect([t.me.power('FL'), t.me.at('BC'), t.me.zone('soul')]).toEqual([15_000, null, [VENERER]]);
});

test('Balance Wiggler grows beside up to two opposing rear-guards, and retires one of three or more', () => {
  const WIGGLER = 'BSF2022/VGD01';
  const placed = (opp: SideSetup) =>
    scenario({ me: { hand: [WIGGLER], damage: 1 }, opp })
      .call(WIGGLER, 'FL')
      .yes();
  expect(placed({ FL: G1, BL: G1 }).me.power('FL')).toBe(13_000);
  const t = placed({ FL: G1, FR: G2, BL: G1 });
  expect(t.expect('cards').from).toEqual([t.opp.uid('FL'), t.opp.uid('FR')]);
  t.pick('FR');
  expect([t.opp.at('FR'), t.me.power('FL')]).toEqual([null, 8000]);
});
