/** Which cards a description means. */
import { describe, expect, test } from 'vitest';
import { cardDb } from '#cards';
import { act } from '#engine/abilities.ts';
import { isOfRace } from '#engine/types.ts';
import { card } from '../../support/card.ts';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';
import { CRITICALS } from './support.ts';

const CRITICAL = CRITICALS[0]!;

describe('"with the … ability" means the cards on which it is printed, not those that speak of it', () => {
  test('Crokel finds cards with DressUp', () => {
    const [CROKEL, WITH, WITHOUT] = ['D-SS05/030', 'D-SS05/010', 'DZ-BT08/040'];
    const deck = [WITHOUT, WITH, CROKEL, G1, G2, G3, G0, G0];
    const t = scenario({ me: { V: G3, damage: 1, hand: [CROKEL], deck } })
      .call(CROKEL, 'FL')
      .yes();
    expect(t.ids(t.expect('cards').from)).toEqual([WITH]);
  });
  test('Aelquilibra draws for units with Overcharge', () => {
    // Gatling Kanone Dragon gets something from a unit with Overcharge, the other two have it.
    const hands = ['DZ-BT04/068', 'DZ-BT07/031', 'DZ-BT04/022'].map((unit) => {
      const t = scenario({ me: { V: 'DZ-BT04/002', soul: 2, FL: unit, FR: unit, BL: G1 } });
      return t.act('DZ-BT04/002').until('main').me.count('hand');
    });
    expect(hands).toEqual([0, 1, 1]);
  });
  test('Youth is rode upon by the grade 3 with DrægDress, and not by another that speaks of it', () => {
    const [YOUTH, WITH, WITHOUT] = ['DZ-BT14/074', 'DZ-BT14/001', 'DZ-BT14/002'];
    const asked = [WITH, WITHOUT].map((id) => {
      const me = { V: YOUTH, energy: 3, drop: [G3], hand: [id, G3] };
      return scenario({ phase: 'ride', turn: 5, me }).ride(id).asking.source?.def === YOUTH;
    });
    expect(asked).toEqual([true, false]);
  });
});

describe('"or" stands between two whole descriptions', () => {
  const [NORMAL, BLITZ, SET] = ['D-BT01/068', 'D-BT01/067', 'D-SS12/054'];
  const placed = (t: Scenario, id: string): Scenario => t.call(id, 'FL');
  const attacking = (t: Scenario): Scenario => t.battle().attack('FL', 'V');
  type Case = [
    id: string,
    what: string,
    me: SideSetup,
    use: (t: Scenario, id: string) => Scenario,
    offered: string[],
  ];
  const CASES: Case[] = [
    [
      'DZ-BT16/067',
      'a Crimson Moon card or a critical trigger',
      { V: 'D-BT09/004', deck: [CRITICAL, G3, G1, G1, G1, G1, G1] },
      placed,
      [CRITICAL],
    ],
    [
      'DZ-BT16/070',
      'a grade 3 card or a critical trigger',
      { V: 'D-BT09/004', FL: 'DZ-BT16/070', deck: [CRITICAL, G3, G1, G1, G1, G1, G1, G1] },
      (t) => attacking(t).noGuard(),
      [CRITICAL, G3],
    ],
    [
      'DZ-BT17/039',
      'a Crimson Moon card or a Gran Magick card',
      { V: 'DZ-BT14/016', deck: ['DZ-BT13/098', G1, G1] },
      placed,
      ['DZ-BT13/098'],
    ],
    [
      'DZ-LBT01/038',
      'a grade 3 card with a name or a Gem card',
      { V: 'D-LBT01/004', FL: 'DZ-LBT01/038', energy: 3, drop: ['D-LBT01/055', 'D-SS05/032', G1] },
      (t) => t.endTurn(),
      ['D-LBT01/055', 'D-SS05/032'],
    ],
    [
      'DZ-BT03/079',
      'a normal order or a blitz order',
      { FL: 'DZ-BT03/079', deck: [CRITICAL, G1], drop: [NORMAL, BLITZ, SET] },
      attacking,
      [NORMAL, BLITZ],
    ],
    [
      'DZ-BT16/016',
      'one of two races, with a low grade and another name',
      { V: 'DZ-BT16/015', damage: 1, deck: ['DZ-BT16/016', 'DZ-BT12/045', 'D-BT03/113', G1, G1, G1, G1] },
      placed,
      ['DZ-BT12/045', 'D-BT03/113'],
    ],
  ];
  test.each(CASES)('%s: %s', (id, _, me, use, offered) => {
    const hand = me.FL ? [] : [id];
    const t = use(scenario({ me: { V: G3, hand, ...me }, opp: { V: G3 } }), id);
    if (t.asking.kind === 'option') t.yes();
    expect(t.ids(t.expect('cards').from).sort()).toEqual([...offered].sort());
  });
});

describe('"different" cards have different names', () => {
  const ORDERS = ['D-SS12/054', 'DZ-BT06/050', 'DZ-BT12/077'];
  const DINOS = ['D-BT01/059', 'D-BT04/033', 'D-BT05/021'];
  const same = (ids: string[]): string[] => ids.map(() => ids[0]!);

  test('for Silberkes, who asks for three set orders', () => {
    const asked = [ORDERS, same(ORDERS)].map((order) => {
      const t = scenario({ me: { V: G3, FL: 'D-BT08/073', soul: 1, order }, opp: { V: G3, hand: [G0] } });
      return t.battle().attack('FL', 'V').asking.kind;
    });
    expect(asked).toEqual(['option', 'guard']);
  });
  test('for Diemetria Dragon, which looks at one card for each', () => {
    const RESEARCH = ['D-BT05/028', 'D-BT08/025', 'D-BT08/045'];
    const seen = [RESEARCH, same(RESEARCH)].map((order) => {
      const t = scenario({ me: { V: G3, hand: ['D-BT08/072', G1], order } });
      return t.call('D-BT08/072', 'FL').yes().until('cards', 'main').me.count('hand');
    });
    expect(seen).toEqual([0, 1]);
  });
  test('for Gargrex, which counts its rear-guards further', () => {
    // "If you have two or more different …, if you have three or more, …"
    const powers = [DINOS, DINOS.slice(1), same(DINOS)].map(([FL, FR, BL]) => {
      const t = scenario({ me: { V: 'DZ-BT12/042', FL, FR, BL, damage: 1 }, opp: { V: G3, hand: [G0] } });
      t.battle().attack('V', 'V').until('guard');
      return [t.me.power('V'), t.me.drive('V')];
    });
    expect(powers).toEqual([
      [23_000, 3],
      [23_000, 2],
      [13_000, 2],
    ]);
  });
});

describe('"original card names" are the printed ones', () => {
  // Each pair shares a name through DressUp.
  test.each([
    ['D-SS05/021', 'D-LBT01/004', 'D-SS05/013'],
    ['D-SS05/026', 'D-LBT01/003', 'D-SS05/012'],
  ])('%s takes %s and %s', (id, one, other) => {
    const me = { V: one, hand: [id, G0], damage: 1, deck: [G1, one, other, G1, G1] };
    const t = scenario({ me }).call(id, 'FL').yes().pick(one, other);
    expect(t.me.zone('hand')).toEqual(expect.arrayContaining([one, other]));
  });
  test('Kawakobooshi finds Rarami, and not another one of itself, which passes for a friend of hers', () => {
    const [KAWAKO, RARAMI] = ['D-PR/1261', 'D-BT08/013'];
    const me = { V: 'D-BT05/007', hand: ['DZ-BT16/051', KAWAKO], deck: [G1, KAWAKO, RARAMI] };
    const t = scenario({ me }).call('DZ-BT16/051', 'FL').yes().yes();
    expect(t.ids(t.expect('cards').from)).toEqual([RARAMI]);
  });
});

describe('<Dinodragon>', () => {
  const FURYSHOT = 'DZ-BT10/044';
  test('is the race of Furyshot Dragon, too, which is printed as a "Dino Dragon"', () => {
    // Iron Emperor Dragon, Gargrex: "all of your front row <Dinodragon> rear-guards get [Power] +5000"
    const t = scenario({ me: { V: 'DZ-BT12/042', FL: FURYSHOT }, opp: { V: G3, hand: [G0] } });
    expect(t.me.power('FL')).toBe(15_000);
    // "If you have a grade 3 or greater <Dinodragon> vanguard, …, this unit gets [Power] +5000"
    expect(t.battle().attack('FL', 'V').attacking).toBe(20_000);
  });
  test('has <Dragon> in it: Uathaach', () => {
    const intercepts = [4, 5].map((dinos) =>
      scenario({ me: { V: G3, FL: 'DZ-BT14/004', drop: Array(dinos).fill('D-BT01/059') } }).me.has(
        'FL',
        'intercept',
      ),
    );
    expect(intercepts).toEqual([false, true]);
  });
});

describe('Vandalism Dragon counts as two of the cards with <Dragon> in their races in drop', () => {
  const [VANDALISM, DRAGON] = ['DZ-BT14/073', 'D-BT02/028'];
  test('for Uathaach, who asks for five', () => {
    const intercepts = [
      [VANDALISM, DRAGON, DRAGON],
      [VANDALISM, DRAGON, DRAGON, DRAGON],
    ].map((drop) => scenario({ me: { V: G3, FL: 'DZ-BT14/004', drop } }).me.has('FL', 'intercept'));
    expect(intercepts).toEqual([false, true]);
  });
  test('for Youthberk, who gets [Power] +1000 for each', () => {
    // Furyshot Dragon is a <Dinodragon>
    const me = { V: 'DZ-BT14/001', drop: [VANDALISM, DRAGON, 'DZ-BT10/044', G1] };
    const t = scenario({ phase: 'ride', me, opp: { V: G3, hand: [G1] } }).until('main');
    expect(t.battle().attack('V', 'V').attacking).toBe(13_000 + 4000);
  });
});

test('cards of two nations are of the one that a card asks for', () => {
  // Servant Falcracia: "choose up to one <Dark States> from your drop"
  const [FALCRACIA, MARGARS, ROVEENA] = ['DZ-SS01/Re08', 'DZ-BT15/026', 'DZ-SS15/031'];
  const t = scenario({ me: { V: G3, FL: FALCRACIA, drop: [MARGARS, ROVEENA, G2] }, opp: { V: G3 } });
  t.battle().attack('FL', 'V');
  expect(t.ids(t.expect('cards').from)).toEqual([MARGARS, ROVEENA]);
  // Mythisch of Zero, Grivardhy, from Dark States: "This card is also from <Keter Sanctuary>."
  const nations = ['Dark States', 'Keter Sanctuary', 'Brandt Gate'];
  expect(nations.map((nation) => isOfRace(cardDb.def('DZ-BT14/007'), nation))).toEqual([true, true, false]);
});

describe('"original [Power]" is what an effect has made of it', () => {
  /** Makes the original [Power] of the other rear-guards 15000. */
  const helper = card([
    act('RC', {}, (c) => c.original(c.rears({ other: true }), { power: 15_000 }, 'turn')),
  ]);
  const [BUDS, POMPILIDIO] = ['D-BT12/056', 'DZ-BT03/038'];

  test('for all units with 5000 or less: Blessing to the Flowering Buds', () => {
    const small = card([], { power: 5000 });
    const powers = [false, true].map((raised) => {
      const t = scenario({ me: { V: G3, FL: small, FR: helper, hand: [BUDS] } });
      if (raised) t.act('FR');
      return t.play(BUDS).me.power('FL');
    });
    expect(powers).toEqual([15_000, 15_000]);
  });
  test('for a unit that loses as much: Hurtful Pompilidio', () => {
    const opp = { V: G3, FL: G2, FR: helper };
    const t = scenario({ active: 'opp', me: { V: G3, FL: POMPILIDIO }, opp }).act('FR');
    expect(t.battle().attack('FL', 'V').yes().pick('FL').opp.power('FL')).toBe(0);
  });
});

test('"the unit retired by this effect" is none if that one cannot be retired: Arumdeas', () => {
  // Kivlugh cannot be retired by the opponent's card effects.
  const [ARUMDEAS, KIVLUGH] = ['DZ-SS08/008', 'DZ-BT12/096'];
  const attacks = [G3, KIVLUGH].map((target) => {
    const me = { V: G3, FL: ARUMDEAS, damage: 4, energy: 3 };
    const t = scenario({ me, opp: { V: G3, FL: target, hand: [G0] } }).battle();
    return [t.attack('FL', 'V').yes().until('guard').attacking, t.opp.at('FL')];
  });
  expect(attacks).toEqual([
    [33_000, null],
    [18_000, KIVLUGH],
  ]);
});

describe('a card that lies face down has no name, grade, or trigger icon', () => {
  test('that is one of a unit: Salvaar Dragon', () => {
    const powers = (['boundFaceDown', 'bind'] as const).map((way) =>
      scenario({ me: { V: G3, FL: 'DZ-BT02/055', FR: G2, [way]: [G2] } }).me.power('FL'),
    );
    expect(powers).toEqual([13_000, 23_000]);
  });
  test('that a rear-guard would have to differ from: Time Stamping Dragon', () => {
    const offered = (['boundFaceDown', 'bind'] as const).map((way) => {
      const me = { V: 'DZ-SS01/FFR03', FL: G2, FR: G3, BL: G1, damage: 1, [way]: [G2] };
      const t = scenario({ me, opp: { V: G2, hand: [G0] } });
      return t.ids(t.battle().attack('V', 'V').yes().expect('cards').from);
    });
    expect(offered).toEqual([
      [G2, G3, G1],
      [G3, G1],
    ]);
  });
  test.each([
    ['Misery Wing Dragon', 'D-BT12/021', 10_000, 20_000],
    ['Cragbull Decoupler', 'DZ-BT11/078', 8000, 13_000],
  ])('that counts as a type of trigger icon: %s', (_, id, without, more) => {
    const triggers = ['D-BT01/077', 'D-BT01/078'];
    const powers = (['boundFaceDown', 'bind'] as const).map((way) =>
      scenario({ me: { V: G3, FL: id, [way]: triggers } }).me.power('FL'),
    );
    expect(powers).toEqual([without, more]);
  });
  test('that keeps "bind only has odd grades" from being true: Malibuel', () => {
    const MALIBUEL = 'D-LBT01/097';
    const wings = [{ boundFaceDown: [G2] }, { bind: [G1], boundFaceDown: [G2] }, { bind: [G1, G2] }];
    const powers = wings.map((bound) => scenario({ me: { V: G3, FL: MALIBUEL, ...bound } }).me.power('FL'));
    expect(powers).toEqual([5000, 15_000, 5000]);
  });
});

test('a token is no normal unit: Erosion Fantôme Cage', () => {
  // "All of your <Fantôme> normal units … get "Intercept" and "Boost", and can intercept from the back row."
  const [CAGE, UNIT, TOKEN] = ['DZ-BT17/T02', 'DZ-BT14/110', 'TOKEN/zerith-fantome'];
  const intercepts = [UNIT, TOKEN].map((BC) =>
    scenario({ me: { V: G3, BC, order: [CAGE] } }).me.has('BC', 'intercept'),
  );
  expect(intercepts).toEqual([true, false]);
});

describe('units that a card counts', () => {
  test('"your units" are guardians, too: Utilizing Wizard makes a pair with the vanguard', () => {
    const [BASTION, WIZARD] = ['D-BT12/010', 'DZ-BT04/031'];
    const me = { V: BASTION, energy: 2, hand: [WIZARD, G1] };
    const t = scenario({ active: 'opp', me, opp: { V: G3 } });
    expect(t.battle().attack('V', 'V').guard(WIZARD).yes().me.shield).toBe(10_000);
  });
  test('"no other rear-guards" looks at those of the opponent, too: Nuadha', () => {
    const attacks = [{}, { BL: G1 }].map((opp) => {
      const t = scenario({ me: { V: G3, FL: 'D-BT04/049' }, opp: { V: G3, ...opp } });
      t.battle().attack('FL', 'V').until('battle');
      return [t.me.power('FL'), t.me.rested('FL')];
    });
    expect(attacks).toEqual([
      [18_000, false],
      [13_000, true],
    ]);
  });
  test('"no other units in the same column" as well: Fionnuala', () => {
    const facing = [{}, { FL: G1 }, { FR: G1 }].map((opp) =>
      scenario({ me: { V: G3, BL: 'D-BT04/052' }, opp: { V: G3, ...opp } }).me.power('BL'),
    );
    expect(facing).toEqual([18_000, 18_000, 8000]);
  });
});

test('Annes shows all five cards she looks at, not only those that she may choose', () => {
  const [ANNES, KRYSRAIN] = ['DZ-BT01/017', 'DZ-BT01/016'];
  const me = { V: KRYSRAIN, damage: 1, energy: 3, hand: [ANNES], deck: [ANNES, G1, G2, KRYSRAIN, G0] };
  const t = scenario({ me }).call(ANNES, 'FL').yes();
  const { from, among } = t.expect('cards');
  expect([t.ids(from), t.ids(among)]).toEqual([
    [G1, G2, G0],
    [ANNES, KRYSRAIN],
  ]);
});

describe('a card that has been taken is not "among them" any more', () => {
  test('Bifrons takes one card, and puts another into soul', () => {
    const BIFRONS = 'DZ-BT02/006';
    const me = { V: G3, damage: 1, hand: [BIFRONS], deck: [G0, G1, G2, G3] };
    const t = scenario({ me }).call(BIFRONS, 'FL').yes().pick(G0);
    expect(t.ids(t.expect('cards').from)).toEqual([G1, G2]);
  });
  test('Uranus calls the card that did not become a gauge', () => {
    const URANUS = 'DZ-SS15/15thSP09';
    const me = { V: URANUS, soul: [G0, G0], drop: [G1, G2, G3] };
    const t = scenario({ me }).act(URANUS).pick(G1, G2).pick(G2).to('FL');
    expect([t.me.at('FL'), t.me.zone('drop')]).toEqual([G1, [G3, G0, G0]]);
  });
  test('Benalmia takes one of the revealed cards, and may put the other into soul', () => {
    const [BENALMIA, SQUEELA, PECERNE] = ['DZ-LBT02/084', 'DZ-LBT02/072', 'DZ-LBT02/085'];
    const me = { V: BENALMIA, hand: [G0], ride: [SQUEELA], deck: [BENALMIA, PECERNE] };
    const t = scenario({ phase: 'ride', me }).ride(SQUEELA).pick(BENALMIA, PECERNE).pick(BENALMIA);
    expect(t.ids(t.expect('cards').from)).toEqual([PECERNE]);
  });
  test('Soul Rinsing Spring of Dragons calls one of two units, and puts the other under the deck', () => {
    const [SPRING, LEUHAN] = ['D-SS12/076', 'D-SS12/030'];
    const t = scenario({ me: { V: LEUHAN, damage: 1, hand: [SPRING], drop: [G1, G2] } });
    t.play(SPRING).pick(G1, G2).pick(G1).to('FL');
    expect([t.me.at('FL'), t.me.zone('drop'), t.me.zone('deck').at(-1)]).toEqual([G1, [SPRING], G2]);
  });
});
