/** Rules that only a few cards bring into a match, each played through once as it is printed. */
import { describe, expect, test } from 'vitest';
import { CARDS } from '#cards';
import { isInName } from '#engine/types.ts';
import { G1, G2, G3, scenario } from '../support/scenario.ts';

const CRITICAL = 'D-BT01/063';
const RUNWAY = 'D-LBT01/056';
const WAVES = 'D-LBT01/057';
const NIGHT = 'D-BT01/043';

describe('songs', () => {
  test('are sung from the order zone, and turned face down after that', () => {
    const t = scenario({
      me: { V: 'D-LBT01/003', order: [WAVES], FL: G1, damage: 1 },
    });
    t.act('V');
    expect([t.me.power('V'), t.me.power('FL')]).toEqual([18_000, 13_000]);
    // There is nothing left to sing.
    expect(t.canAct('V')).toBe(false);
    expect(t.match.view(0).sides[0].order.map((uid) => t.match.view(0).cards[uid]!.up)).toEqual([false]);
  });
  test('are remembered by cards that ask for them', () => {
    // Authentic Melody, Esmeralda
    const t = scenario({
      me: { V: 'D-LBT01/003', order: [RUNWAY], FL: 'D-LBT02/035', damage: 1 },
      opp: { V: G3, hand: 1 },
    });
    t.act('V');
    expect(t.me.critical('V')).toBe(2);
    t.battle().attack('FL', 'V');
    expect(t.me.power('FL')).toBe(18_000);
  });
});

describe('riding', () => {
  test('from the ride deck can cost a unit instead of a card', () => {
    // Dragritter, Shihab
    const t = scenario({ phase: 'ride', me: { V: G2, FL: 'D-BT03/013', hand: [G1], ride: [G3] } });
    const { deck, instead } = t.expect('ride');
    expect(instead).toMatch(/into soul/);
    t.answer({ kind: 'ride', uid: deck[0]! });
    expect([t.me.at('V'), t.me.at('FL'), t.me.count('hand')]).toEqual([G3, null, 1]);
  });
  test('or four energy', () => {
    // Light Elemental, Popowa
    const t = scenario({
      phase: 'ride',
      me: { V: G2, FL: 'D-PR/412', hand: [G1], ride: [G3], energy: 5 },
    });
    t.answer({ kind: 'ride', uid: t.expect('ride').deck[0]! });
    expect([t.me.at('V'), t.me.count('hand')]).toEqual([G3, 1]);
    expect(t.me.energy).toBeLessThan(5);
  });
  test('as a persona ride can strengthen everybody', () => {
    // Sword Saint Knight Dragon, Gramgrace
    const GRAMGRACE = 'D-BT08/026';
    const t = scenario({ phase: 'ride', me: { V: GRAMGRACE, hand: [GRAMGRACE], FL: G1, BL: G1 } });
    t.ride(GRAMGRACE);
    expect([t.me.power('FL'), t.me.power('BL')]).toEqual([18_000, 18_000]);
  });
  test('or give more, and draw two cards', () => {
    // Glittering Just Magic, Nenerss
    const THEGREA = 'D-BT05/010';
    const t = scenario({ phase: 'ride', me: { V: THEGREA, hand: [THEGREA], BL: 'D-PR/1233', FL: G1 } });
    t.ride(THEGREA);
    expect([t.me.power('FL'), t.me.count('hand')]).toEqual([23_000, 2]);
  });
});

test('units move within their row while somebody allows it', () => {
  // Maiden of Deep Impression, Urjula
  const t = scenario({ me: { V: G3, BL: 'D-BT02/023', FL: G1 } });
  t.answer({ kind: 'main', do: 'move', from: 'FL', to: 'FR' });
  expect([t.me.at('FL'), t.me.at('FR')]).toEqual([null, G1]);
  const usual = scenario({ me: { V: G3, FL: G1 } });
  expect(() => usual.answer({ kind: 'main', do: 'move', from: 'FL', to: 'FR' })).toThrow();
});

describe('Alchemagic', () => {
  const ZORGA = 'D-BT01/009';
  const PRAYER = 'D-BT03/067';
  test('is cheaper after Rogue Headhunter', () => {
    const t = scenario({ me: { V: 'D-BT02/109', hand: [PRAYER, 'D-BT02/010'], drop: [PRAYER], damage: 1 } });
    t.call('D-BT02/010', 'FL');
    t.play(PRAYER).pick(PRAYER);
    // Two Counter-Blasts of one, and one of them is spared.
    expect(t.me.faceUpDamage).toBe(0);
  });
  test('needs the same name for Iron Anchor', () => {
    const t = scenario({ me: { V: 'D-BT02/109', hand: [PRAYER], drop: ['D-BT10/040'], damage: 4 } });
    t.play(PRAYER);
    expect(t.me.faceUpDamage).toBe(3);
  });
  test('is known to both orders, the one that is played and the one that is added', () => {
    const MIASMA = 'D-SS02/035';
    const front = (hand: string, drop: string): number => {
      const me = { V: ZORGA, FL: G1, hand: [hand], drop: [drop, G2, G2, G2], damage: 4 };
      const t = scenario({ me }).play(hand).pick(drop);
      while (t.asking.kind !== 'main') t.asking.kind === 'cards' ? t.pick(G2) : t.to('BL');
      return t.me.power('FL');
    };
    expect([front(MIASMA, PRAYER), front(PRAYER, MIASMA)]).toEqual([13_000, 13_000]);
  });
  test('is still what it was for Zorga', () => {
    const t = scenario({ me: { V: ZORGA, hand: [PRAYER], drop: ['D-BT10/040'], damage: 4 } });
    t.play(PRAYER).pick();
    expect(t.me.faceUpDamage).toBe(3);
  });
});

describe('triggers', () => {
  test('activate twice for Nordlinger Masques', () => {
    const METEOR = 'D-BT03/094';
    const t = scenario({
      me: {
        V: 'D-BT12/FFR08',
        FL: G1,
        order: [METEOR, METEOR, METEOR, METEOR],
        damage: 1,
        hand: [],
        deck: [G1, CRITICAL, G1],
      },
      opp: { V: G3, hand: 1 },
    });
    t.battle().attack('V', 'V').yes().pick(METEOR, METEOR, METEOR, METEOR).noGuard();
    // The same trigger asks twice.
    t.trigger('V').trigger('V');
    expect(t.me.critical('V')).toBe(3);
    expect(t.me.power('V')).toBe(33_000);
  });
  test('of a kind that lies in the bind zone give no power against Ominagruzio', () => {
    const t = scenario({
      me: { V: 'D-BT12/FFR04', soul: 1, drop: [CRITICAL] },
      opp: { V: G3, hand: 0, deck: [CRITICAL, G1] },
    });
    t.act('V').pick(CRITICAL);
    t.battle().attack('V', 'V').noGuard();
    expect(t.opp.power('V')).toBe(13_000);
  });
});

describe('Sinastery', () => {
  test('is used by the unit itself, for its own cost', () => {
    // Mamen of Flagellation Sin
    const t = scenario({
      me: { V: 'DZ-BT17/004', FL: 'DZ-BT17/025', energy: 3 },
      opp: { V: G3, FL: G1, hand: 1 },
    });
    t.battle().attack('FL', 'V').yes().yes();
    expect(t.opp.at('FL')).toBeNull();
    expect(t.me.energy).toBe(0);
    expect(t.me.power('FL')).toBe(15_000);
  });
  test('or by Seza, who takes over what was Soul-Blast', () => {
    const t = scenario({
      me: { V: 'DZ-BT17/004', soul: ['DZ-BT17/088'], energy: 2 },
      opp: { V: G3, hand: 1 },
    });
    t.battle().attack('V', 'V').yes().yes().yes().yes();
    expect(t.me.power('V')).toBe(13_000 + 5000 + 10_000);
  });
});

test('a deleted vanguard has neither text nor printed power until its own turn ends', () => {
  // Enlightening of Extirpation, Anlarcciæl
  const t = scenario({
    me: { V: 'DZ-BT16/010', soul: ['DZ-BT16/059'], damage: 1 },
    opp: { V: 'D-BT08/026', FL: G1, hand: 0 },
  });
  t.act('V', '6');
  expect([t.opp.power('V'), t.opp.at('FL'), t.opp.boundFaceDown]).toEqual([0, null, 1]);
  expect(t.opp.states('V')).toContain('Deleted');
});

describe('Astral Planes', () => {
  const VALKERION = 'DZ-SS15/LG20';
  const URANUS = 'DZ-SS15/15thSP09';
  test('carry the deity, whatever its grade, and nobody else', () => {
    const t = scenario({ me: { V: URANUS, hand: [VALKERION, G1] } });
    expect(t.expect('main').only).toBeDefined();
    expect(() => t.call(G1, 'BC')).toThrow();
    expect(() => t.call(VALKERION, 'FL')).toThrow();
    t.call(VALKERION, 'BC');
    expect(t.me.at('BC')).toBe(VALKERION);
    expect(t.me.power('BC')).toBe(70_000);
  });
  test('let it attack from there with drive checks that fill the soul, and take it back in the end', () => {
    const t = scenario({
      me: { V: URANUS, BC: VALKERION, deck: [G2, G1] },
      opp: { V: G3, hand: 0 },
    });
    t.battle().attack('BC', 'V').noGuard();
    expect(t.me.zone('soul')).toEqual([G2]);
    t.endTurn();
    expect(t.me.at('BC')).toBeNull();
  });
});

test('an attack can cost a card', () => {
  // Absolute Zero, Sagitta
  const t = scenario({ me: { V: 'DZ-LBT01/001', FL: G1, hand: [G1, G2] }, opp: { V: G3, hand: 0 } });
  t.battle().afterAttacks(3).attack('FL', 'V').pick(G2);
  expect(t.me.zone('hand')).toEqual([G1]);
});

test('the next set order is free after Habitable Zone', () => {
  // Sickle Blade of Inquest, Habitable Zone, and a set order that costs a Soul-Blast
  const HABITABLE = 'D-BT10/008';
  const VANGUARD = 'D-BT08/026';
  const t = scenario({
    phase: 'ride',
    me: { V: VANGUARD, hand: [VANGUARD, HABITABLE], damage: 1, deck: [G1, NIGHT, G1] },
  });
  t.ride(VANGUARD).call(HABITABLE, 'FL').yes().pick(NIGHT).play(NIGHT);
  expect(t.me.zone('order')).toEqual([NIGHT]);
  expect(t.me.count('soul')).toBe(1);
});

test('Descorda hits a guard with low grades, whatever its shield', () => {
  const DESCORDA = 'D-BT07/010';
  const t = scenario({
    me: { V: G3, FL: DESCORDA, FR: G3, BL: G3, BC: G3, BR: G3, damage: 1 },
    opp: { V: G3, hand: [G1, G1, G1], damage: 0 },
  });
  t.battle().attack('FL', 'V').yes().guard(G1, G1).noGuard();
  expect(t.opp.count('damage')).toBe(1);
});

test('a Masque can pay one removal less thanks to Eleme Daat', () => {
  const t = scenario({ me: { V: 'D-BT12/FFR08', drop: ['DZ-BT12/017', 'D-BT03/094'] } });
  // Nothing named Nordlinger is at hand, so the ability cannot be paid for yet.
  expect(t.canAct('V')).toBe(false);
  t.act('DZ-BT12/017');
  expect(t.canAct('V')).toBe(true);
});

describe('two orders played together', () => {
  const PRAYER = 'D-BT03/067';
  test('have one cost, which every reduction makes smaller', () => {
    // Two Rogue Headhunters spare the Counter-Blast of both.
    const HUNTER = 'D-BT02/010';
    const t = scenario({
      me: { V: 'D-BT02/109', hand: [PRAYER, HUNTER, HUNTER], drop: [PRAYER], damage: 2 },
    });
    t.call(HUNTER, 'FL').call(HUNTER, 'FR').play(PRAYER).pick(PRAYER);
    expect(t.me.faceUpDamage).toBe(2);
  });
  test('share what one of them has no use for', () => {
    // Death-inviting Black-magic: five bound cards, one more than it costs
    const MAGIC = 'D-BT03/055';
    const t = scenario({
      me: { V: 'D-BT01/009', hand: [PRAYER], drop: [MAGIC], bind: [G1, G1, G1, G1, G1], damage: 1 },
    });
    t.play(PRAYER).pick(MAGIC);
    expect(t.me.faceUpDamage).toBe(1);
  });
});

test('Myun pays for her Sinastery', () => {
  const MYUN = 'DZ-BT17/019';
  const t = scenario({ me: { V: MYUN, energy: 5 }, opp: { V: G3, FL: G1, hand: 0 } });
  t.act('V').yes();
  expect(t.me.energy).toBe(2);
  expect(t.opp.at('FL')).toBeNull();
});

test('Seza borrows it, and what attacked leaves at the end of its own battle', () => {
  const t = scenario({
    me: { V: 'DZ-BT17/004', soul: ['DZ-BT17/019'], energy: 3 },
    opp: { V: G3, FL: G1, hand: 1 },
  });
  t.battle().attack('V', 'V').yes().yes().yes().yes();
  // First Seza's own battle, then the one she has ordered.
  t.noGuard();
  expect(t.opp.at('FL')).toBe(G1);
  t.noGuard();
  expect(t.opp.at('FL')).toBeNull();
});

test('Heidemarie joins in time for what the trigger gives', () => {
  const HEIDEMARIE = 'DZ-LBT02/024';
  const t = scenario({
    me: { V: 'D-LBT01/008', drop: [HEIDEMARIE, HEIDEMARIE], deck: [G1, 'D-LBT01/103', G1] },
    opp: { V: G3, hand: 1 },
  });
  t.battle().attack('V', 'V').noGuard().yes().to('FL').trigger('FL');
  expect(t.me.at('FL')).toBe(HEIDEMARIE);
  expect(t.me.power('FL')).toBeGreaterThanOrEqual(20_000);
});

test('a Soul-Charge can be asked about twice', () => {
  // Quagmire of Solace, Kheios: a trigger draws, and a normal unit lets a card be called
  const KHEIOS = 'D-BT05/008';
  const ride = (top: string) =>
    scenario({ phase: 'ride', me: { V: 'D-BT05/041', hand: [KHEIOS], deck: [top, G1, G1] } }).ride(KHEIOS);
  expect(ride(CRITICAL).me.count('hand')).toBe(1);
  const called = ride(G2).pick(G2).to('FL');
  expect([called.me.at('FL'), called.me.count('hand')]).toEqual([G2, 0]);
});

test('a card on top of the deck can lie face up', () => {
  // Planetary Replication
  const t = scenario({ me: { V: G3, order: ['DZ-BT16/020'], deck: [G2, G1] } });
  t.act('DZ-BT16/020', '3').choose(0);
  expect(t.match.view(1).sides[0].top).toBe(G2);
});

test('a card that lay open on top of the deck comes back face down', () => {
  // Planetary Replication draws the card that it has turned up, and Solrairon Masques puts it back.
  const me = { V: 'DZ-BT06/014', order: ['DZ-BT16/020'], deck: [G2, G1, G1], damage: 1, energy: 3 };
  const t = scenario({ me });
  t.act('DZ-BT16/020', '3').choose(0);
  t.act('DZ-BT16/020', '4').act('V');
  expect([t.me.zone('deck')[0], t.match.view(1).sides[0].top]).toEqual([G2, null]);
});

test('whatever became a plant gauge can pay for a Plant token', () => {
  // Shawa-Shawa Caboure puts any cards there, and Burst Peas wants a token.
  const t = scenario({
    me: {
      V: 'D-BT09/013',
      BC: 'D-BT09/T01',
      FL: 'DZ-SS15/Re32',
      FR: 'D-BT09/089',
      deck: [G2, G2, G2, G1],
      soul: 1,
      damage: 1,
    },
    opp: { V: G3, hand: 1 },
  });
  t.act('FL').choose(1);
  expect(t.me.count('gauge')).toBe(3);
  const before = t.me.power('FR');
  t.battle().attack('FR', 'V').yes().pick(G2);
  expect(t.me.count('gauge')).toBe(2);
  expect(t.me.power('FR')).toBe(before + 10_000);
});

describe('words that are easily misread', () => {
  test('the unit that was attacked is strengthened, not the attacker', () => {
    // Battle Beast Machine, Kujakumaru
    const t = scenario({
      me: { V: 'DZ-BT16/008', hand: ['DZ-BT16/096', G1] },
      opp: { V: G3 },
      active: 'opp',
    });
    t.battle().attack('V', 'V').yes();
    expect([t.me.power('V'), t.opp.power('V')]).toEqual([23_000, 13_000]);
  });
  test('a race in quotation marks is no name', () => {
    // Rondo of Plenilune, Feltyrosa
    const [ghost] = CARDS.filter((c) => c.race === 'Ghost' && c.nation === 'lyrical-monasterio');
    const t = scenario({ me: { V: 'D-SS05/014', soul: ['D-LBT01/008'], FL: ghost!.id } });
    expect(t.me.power('FL')).toBe(ghost!.power + 10_000);
  });
  test('a nation in angle brackets is no race', () => {
    // Purgatory Dragon Deity, Favrneel stands with thirteen grades of <Dark States> cards in soul.
    const t = scenario({
      me: { V: 'D-SS07/001', soul: Array(5).fill('D-SS07/001'), damage: 1, hand: [G1, G1] },
      opp: { V: G3, hand: 1 },
    });
    const { text } = t.match.game.db.def('D-SS07/001');
    expect(text.join()).toContain('"Dark States"');
    expect(t.match.game.matches(t.me.uid('V'), { race: 'Dark States' })).toBe(true);
  });
  test('a name can be part of a longer word, but not of every word with the same letters', () => {
    expect(isInName('Vairina', 'Blazing Holy Sword Equip, Stravairina')).toBe(true);
    expect(isInName('Aundra', 'Dragconnector, Grhyaundra')).toBe(true);
    expect(isInName('Eva', 'Scarlet Flame Marshal Dragon, Gandeeva')).toBe(false);
    expect(isInName('Adam', 'God of Conquest, Adamas')).toBe(false);
    expect(isInName('Mic', 'Archangel, Michael')).toBe(false);
    expect(isInName('Mic', 'Jaguar, Mic')).toBe(true);
    expect(isInName('Severin', 'Keel Severing')).toBe(false);
  });
  test('a normal call can need a token on the circle, a call by an effect does not', () => {
    // Mellifluous Dragon
    const t = scenario({ me: { V: G3, hand: ['DZ-BT06/099'], FL: 'DZ-BT06/T01' } });
    const { only } = t.expect('main');
    expect(Object.values(only ?? {})).toEqual([['FL']]);
  });
});

test('a unit bound for a cost comes back at the end of the turn', () => {
  // Will-o-wisp Daybreak, Tamayura
  const t = scenario({
    me: { V: 'D-BT11/FFR01', soul: ['D-BT05/007'] },
    opp: { V: G3, hand: 1 },
  });
  t.battle().attack('V', 'V').yes().noGuard().endTurn();
  expect(t.me.at('V')).toBe('D-BT05/007');
});

test('Lava Wire Dragon lets a unit attack down its column', () => {
  const t = scenario({ me: { V: G3, FL: 'D-BT04/065' }, opp: { V: G3, BR: G1, BL: G1 } });
  t.battle();
  const { attackers } = t.expect('battle');
  const mine = attackers.find(({ uid }) => uid === t.me.uid('FL'))!;
  expect(mine.targets).toContain(t.opp.uid('BR'));
  expect(mine.targets).not.toContain(t.opp.uid('BL'));
});

test('a unit that counts as two pays for two all by itself', () => {
  // Shadowthorn Mage, Corbriar, for Evil Eye Dragon Emperor, Ominagruzio Masques
  const t = scenario({
    me: { V: 'D-BT12/FFR05', BL: 'DZ-BT11/025', damage: 1 },
    opp: { V: G3, hand: 1 },
  });
  t.battle().attack('V', 'V').noGuard().yes();
  expect(t.me.at('BL')).toBeNull();
  expect(t.me.rested('V')).toBe(false);
});

test('prisoners that Seza puts into the soul count as [Soul-Charge]d', () => {
  const t = scenario({ me: { V: 'DZ-BT17/004', FL: 'D-BT04/006', FR: 'DZ-BT17/019' } });
  // Brainwash Swirler gets stronger with every card.
  t.act('V').until('main');
  expect([t.me.zone('soul'), t.me.power('FL')]).toEqual([['DZ-BT17/019'], 13_000]);
});

describe('a vanguard with only one clan, and no cards in the G zone', () => {
  const NIGHTROSE = 'DZ-SS03/001';
  const SPARE = 'DZ-SS03/017';
  const CUTLASS = 'DZ-BT06/019';

  test('lets Dancing Cutlass and Battle Sister, Cocoa do more', () => {
    for (const [gzone, does] of [
      [[], true],
      [[SPARE], false],
    ] as const) {
      const me = { V: NIGHTROSE, gzone: [...gzone] };
      const cutlass = scenario({ me: { ...me, drop: [CUTLASS, CUTLASS], spent: 1 } });
      expect(cutlass.expect('main').act.some(({ def }) => def === CUTLASS)).toBe(does);
      const cocoa = scenario({ me: { ...me, hand: ['DZ-BT06/015', G1] } }).call('DZ-BT06/015', 'FL');
      expect(cocoa.asking.kind).toBe(does ? 'option' : 'main');
    }
  });
  test('Dancing Cutlass is one of the two that it removes', () => {
    const t = scenario({ me: { V: NIGHTROSE, drop: [CUTLASS, CUTLASS, G1], spent: 1 } });
    t.act(CUTLASS);
    expect([t.me.zone('drop'), t.me.faceUpDamage]).toEqual([[G1], 1]);
    // But another one is another one: Adoring Dragon cannot bind itself.
    expect(scenario({ me: { V: G3, drop: ['DZ-BT14/085'] } }).expect('main').act).toEqual([]);
  });
});
