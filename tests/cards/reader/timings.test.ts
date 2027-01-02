/** When [AUTO] abilities go off, where a text names two ways, a zone or whoever is behind it. */
import { describe, expect, test } from 'vitest';
import { cardDb } from '#cards';
import { act, auto, when } from '#engine/abilities.ts';
import { card, RECALLER } from '../../support/card.ts';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const BLANKS = [G0, G0, G1, G2];
/** A vanguard over which another one is ridden as it attacks. */
const riddenOver = (name: string): string =>
  card([auto(when.attacks('VC'), (c) => c.ride(c.hand()[0]!))], { grade: 3, name });
/** The card that asks its player something, if one does. */
const asker = (t: Scenario): string | null =>
  'source' in t.asking && t.asking.source ? t.asking.source.def : null;

describe('"when this unit is placed on (RC) or …"', () => {
  const riding = (id: string): Scenario => {
    const hand = [id, G0, G3, 'D-BT04/060'];
    const me = { V: BLANKS[cardDb.def(id).grade]!, soul: 8, damage: 4, energy: 9, drop: 5, hand };
    return scenario({ phase: 'ride', turn: 6, me }).ride(id);
  };

  test.each([
    'DZ-BT14/004',
    'DZ-BT14/022',
    'DZ-BT05/077',
    'DZ-BT11/028',
    'DZ-BT03/113',
    'DZ-BT14/015',
    'DZ-BT14/020',
    'D-PR/412',
  ])('%s has nothing to say when it is ridden', (id) => {
    expect(asker(riding(id))).toBe(null);
  });

  test('Dark Deceptive Diving, which names the vanguard circle as well, does', () => {
    expect(asker(riding('D-BT04/114'))).toBe('D-BT04/114');
  });

  test.each([
    ['DZ-BT11/028', '"placed on (RC) or (GC) from order zone"', { soul: 2 }],
    [
      'DZ-LBT01/046',
      '"placed on (RC) or put on (GC) during the battle phase"',
      { V: 'DZ-BT08/016', energy: 3 },
    ],
  ])('%s, %s, is about both circles: a call from hand in the main phase is not meant', (id, _, me) => {
    const t = scenario({ me: { V: G3, hand: [id], ...me } }).call(id, 'FL');
    expect([asker(t), t.me.at('FL')]).toEqual([null, id]);
  });
});

describe('"by your card\'s ability"', () => {
  /** Piercing Bullet of Dust Storm, Maynard retires a unit of mine on the opponent's turn. */
  const retired = (me: SideSetup, target: 'FL' | 'FR'): Scenario => {
    const opp = { V: G3, hand: ['D-BT03/057'], damage: 4 };
    return scenario({ active: 'opp', opp, me: { V: G3, soul: 4, FR: G1, ...me } })
      .call('D-BT03/057', 'FL')
      .yes()
      .pick(target);
  };

  test('is not what the opponent does to a unit of mine', () => {
    // "When your other grade 1 or less rear-guard is retired by your card's ability, [COST][Soul-Blast 2], and draw a card."
    const roderick = retired({ FL: 'D-BT10/034' }, 'FR');
    expect([roderick.me.at('FR'), asker(roderick)]).toEqual([null, null]);
    // "When this unit is retired from (RC) by your card's ability, choose one of your units, and it gets [Power] +10000"
    const signpost = retired({ V: 'D-BT05/053', FL: 'D-BT08/090' }, 'FL');
    expect([signpost.me.at('FL'), asker(signpost)]).toEqual([null, null]);
  });

  // "When your opponent's rear-guard … is retired by your card's ability"
  test.each(['DZ-BT15/068', 'D-BT07/003'])('is not what the opponent pays with, for %s', (id) => {
    // Sylvan Horned Beast, Agleo: "[COST][Retire this unit], choose two of your units, and they get [Power] +5000"
    const opp = { V: G3, FL: 'D-BT01/051', FR: G1 };
    const t = scenario({ active: 'opp', opp, me: { V: G3, damage: 1, FR: id } }).act('FL');
    expect([t.opp.at('FL'), asker(t)]).toEqual([null, null]);
  });
});

test('Music is "put on (RC)" once it has been resolved', () => {
  // KiLLKiSS: "look at the top five cards of your deck, choose up to one <Ave Mujica> from among them, …"
  const [KILLKISS, OBLIVIONIS] = ['DZ-BT09/EX45', 'DZ-BT09/EX15'];
  const t = scenario({ me: { hand: [KILLKISS], deck: [G1, OBLIVIONIS] } }).play(KILLKISS);
  expect([t.me.at('BC'), asker(t)]).toEqual([KILLKISS, KILLKISS]);
  expect(t.pick(OBLIVIONIS).me.zone('hand')).toEqual([OBLIVIONIS]);
});

describe('"placed on (RC) in the same column as this unit" is not said of a unit that is ridden', () => {
  test('Staticrack Dragon strengthens rear-guards alone', () => {
    const STATICRACK = 'D-BT08/018';
    const ridden = scenario({ phase: 'ride', me: { V: G2, BC: STATICRACK, hand: [G3] } }).ride(G3);
    expect([ridden.me.at('V'), ridden.me.power('V')]).toEqual([G3, 13_000]);
    const called = scenario({ me: { V: G3, BL: STATICRACK, hand: [G2] } }).call(G2, 'FL');
    expect(called.me.power('FL')).toBe(15_000);
  });
  test('Betina on BC takes nothing from the drop zone when a <Ghost> is ridden', () => {
    const [BETINA, GHOST, FELTYROSA] = ['D-LBT02/042', 'D-SS02/031', 'D-LBT01/035'];
    const me = { V: G1, BC: BETINA, hand: [GHOST], drop: [FELTYROSA] };
    const t = scenario({ phase: 'ride', me }).ride(GHOST);
    expect([t.me.at('V'), asker(t)]).toEqual([GHOST, null]);
  });
  test('Fangaon on BC retires nothing', () => {
    const me = { V: G2, BC: 'DZ-BT05/058', hand: [G3], damage: 1 };
    const t = scenario({ phase: 'ride', me, opp: { V: G3, BL: G1, BR: G1 } }).ride(G3);
    expect([t.me.at('V'), asker(t)]).toEqual([G3, null]);
  });
});

test('"when this unit is retired from front row (RC)" asks where it was: Badacohefty', () => {
  const BADACOHEFTY = 'DZ-BT11/043';
  const vanguard = card([act('VC', {}, (c) => void c.retire(c.rears()))], { grade: 3, race: 'Dinodragon' });
  const asked = (['FL', 'BL'] as const).map((circle) => {
    const t = scenario({ me: { V: vanguard, [circle]: BADACOHEFTY }, opp: { V: G3, FL: G1, FR: G1 } });
    return asker(t.act('V'));
  });
  expect(asked).toEqual([BADACOHEFTY, null]);
});

test('a card that is drawn is not "revealed from deck and put into hand": Cead Mile Failte', () => {
  const FAILTE = 'DZ-BT10/062';
  const named = { grade: 3, name: 'One Who Arrived at Paradise' };
  const asked = [
    card([act('VC', {}, (c) => void c.draw())], named),
    card(
      [
        act('VC', {}, (c) =>
          c.search({ filter: { name: 'Abloom in Paradise, Cead Mile Failte' }, into: 'hand' }),
        ),
      ],
      named,
    ),
  ].map((vanguard) => {
    const t = scenario({ me: { V: vanguard, deck: [FAILTE, G1, G2] } }).act('V');
    if (t.asking.kind === 'cards') t.pick(FAILTE);
    expect(t.me.zone('hand')).toEqual([FAILTE]);
    return asker(t);
  });
  expect(asked).toEqual([null, FAILTE]);
});

test('an outerDress that is bound has not been retired: Bilskil', () => {
  // Judgment Blades Equip, Ars Vairina puts its originalDress into drop when it goes anywhere else.
  const [BILSKIL, VAIRINA] = ['D-BT06/037', 'DZ-BT11/001'];
  const vanguard = card(
    [act('VC', {}, (c) => void c.retire(c.oppRears())), act('VC', {}, (c) => c.toBind(c.oppRears()))],
    { grade: 3 },
  );
  const asked = ['1', '2'].map((way) => {
    const me = { V: G3, FL: VAIRINA, under: { FL: [BILSKIL] }, soul: 2 };
    const t = scenario({ active: 'opp', me, opp: { V: vanguard } }).act('V', way);
    expect([t.me.at('FL'), t.me.zone('drop').includes(BILSKIL)]).toEqual([null, true]);
    return asker(t);
  });
  expect(asked).toEqual([BILSKIL, null]);
});

test('a unit that has been called again is in no state any more: Sybilt', () => {
  const SYBILT = 'DZ-BT09/001';
  const mortal = card([auto(when.phaseStarts('end', 'RC'), (c) => void c.retire(c.self))]);
  const asked = [false, true].map((back) => {
    const me = { V: SYBILT, FL: mortal, FR: RECALLER, soul: 1 };
    const t = scenario({ me, opp: { V: G3 } })
      .act('V')
      .pick('FL');
    if (back) t.act('FR').until('main');
    t.battle().endTurn();
    expect(t.me.at('FL')).toBe(null);
    return asker(t);
  });
  expect(asked).toEqual([SYBILT, null]);
});

test('the top of the deck is not its bottom: Cowlina and Sylphia', () => {
  const [COWLINA, SYLPHIA] = ['D-LBT03/049', 'D-LBT03/040'];
  const leaving = [
    card([auto(when.attacks('RC'), (c) => c.toTop(c.self))]),
    card([auto(when.attacks('RC'), (c) => c.toBottom(c.self))]),
  ];
  const answers = leaving.map((FL) => {
    const me = { V: card([], { grade: 3, name: 'Haseritt' }), FL, soul: 1 };
    const left = [COWLINA, SYLPHIA].map((FR) =>
      scenario({ phase: 'battle', me: { ...me, FR }, opp: { V: G3 } }).attack('FL', 'V'),
    );
    expect(left.map((t) => t.me.at('FL'))).toEqual([null, null]);
    return [left[0]!.me.power('FR'), asker(left[1]!)];
  });
  expect(answers).toEqual([
    [6000, null],
    [11_000, SYLPHIA],
  ]);
});

describe('"at the end of the battle this unit boosted a …" asks what it boosted, even if that has left', () => {
  test('a rear-guard that is retired in the battle: Wearbolt Dragon', () => {
    const WEARBOLT = 'DZ-SS08/021';
    const mortal = card([auto(when.attacks('RC'), (c) => void c.retire(c.self))]);
    const asked = [G2, mortal].map((FL) => {
      const me = { V: card([], { grade: 3, name: 'Triumph Dragon' }), FL, BL: WEARBOLT, FR: G2, soul: 1 };
      const t = scenario({ phase: 'battle', me, opp: { V: G3 } }).attack('FL', 'V', true);
      return [asker(t.noGuard()), t.me.at('FL')];
    });
    expect(asked).toEqual([
      [WEARBOLT, G2],
      [WEARBOLT, null],
    ]);
  });
  test('a vanguard over which another one is ridden: Lavamane Wyvern', () => {
    const LAVAMANE = 'D-BT07/033';
    const asked = ['Nirvana', 'Triumph Dragon'].map((name) => {
      const me = { V: riddenOver(name), BC: LAVAMANE, FL: G2, under: { FL: [G1] }, hand: [G3] };
      const t = scenario({ phase: 'battle', me, opp: { V: G3 } }).attack('V', 'V', true);
      return [t.me.at('V'), asker(t.noGuard())];
    });
    expect(asked).toEqual([
      [G3, LAVAMANE],
      [G3, null],
    ]);
  });
});

test('"when the attack of your … does not hit" asks what attacked, even if that has left (10.7.1.7): Anna', () => {
  // Goddess of Victory, Anna Kyoyama
  const ANNA = 'D-TB03/004';
  const asked = ['Yoh Asakura', 'Tao Ren'].map((name) => {
    const me = { V: riddenOver(name), BC: ANNA, hand: [G3], damage: 1 };
    const t = scenario({ phase: 'battle', me, opp: { V: G3 } }).attack('V', 'V');
    return [t.me.at('V'), asker(t.noGuard())];
  });
  expect(asked).toEqual([
    [G3, ANNA],
    [G3, null],
  ]);
});

describe("a release from the opponent's Prison is an ability of the opponent's card", () => {
  const PRISON = 'DZ-BT11/093';
  /** On my turn, my unit gets out of the opponent's Prison and comes to FL. */
  const released = (id: string, ours: SideSetup = {}, theirs: SideSetup = {}): Scenario => {
    const t = scenario({
      phase: 'ride',
      me: { V: G2, hand: [G3], drop: [id], soul: 4, damage: 2, ...ours },
      opp: { V: G3, order: [PRISON], ...theirs },
    });
    const { game } = t.match;
    game.move(game.s.players[0].drop.slice(), 'order', { side: 1 });
    t.ride(G3).act(PRISON, '1').pick(G1).to('FL');
    expect(t.me.at('FL')).toBe(id);
    return t;
  };

  test.each([
    ['Champion of Loss', 'D-BT10/055'],
    ['Bringer of Fervor, Liir', 'D-BT13/051'],
  ])('%s asks for nothing', (_, id) => {
    expect(asker(released(id))).toBe(PRISON);
  });
  test('Sacrosanct Dragon does not grow', () => {
    expect(released('D-BT10/030').me.power('FL')).toBe(10_000);
  });
  test('Bel-Fiore, Apprena does not grow when the opponent plays an order', () => {
    const PRAYERS = 'D-BT01/068';
    const t = released('DZ-BT14/062', {}, { hand: [PRAYERS], damage: 3 })
      .no()
      .battle();
    expect(t.attack('V', 'V').blitz(PRAYERS).me.power('FL')).toBe(8000);
  });
  test('Flight Robo, Erial Haeli answers for the opponent, whose Prison it is', () => {
    const ERIAL = 'D-BT10/076';
    const { items } = released(G2, {}, { FR: ERIAL }).expect('stack');
    expect(items.map((item) => item.def)).toEqual([ERIAL, PRISON]);
  });
});

// "When a set order you played from hand is put into order zone", "when your … is played from hand and put into …"
test.each(['DZ-BT09/009', 'DZ-BT11/045'])('%s comes back for no order played from the drop zone', (id) => {
  const [JUSTINA, SPRINGS] = ['DZ-BT02/021', 'DZ-BT06/050'];
  const me = { V: G3, damage: 1, energy: 3, drop: [id] };
  expect(asker(scenario({ me: { ...me, hand: [SPRINGS] } }).play(SPRINGS))).toBe(id);
  // Justina discards one from the deck, which can then be played from the drop zone.
  const t = scenario({ me: { ...me, hand: [JUSTINA, G0], deck: [G1, SPRINGS] } });
  t.call(JUSTINA, 'FL').yes().pick(SPRINGS).play(SPRINGS);
  expect([t.me.zone('order'), asker(t)]).toEqual([[SPRINGS], null]);
});

test('Estreei answers units that stand in the battle phase of their own player, and in no other', () => {
  const ESTREEI = 'DZ-BT08/114';
  /** One that stands whenever somebody attacks. */
  const tireless = card([auto(when.event('guardStep', 'RC'), (c) => void c.stand(c.self))]);
  const answers = (active: 'me' | 'opp'): string | null => {
    const me = { V: G3, FL: ESTREEI, soul: 1, damage: 1, hand: 1 };
    const opp: SideSetup = { V: G3, FL: tireless, rested: ['FL'], hand: 1 };
    const t = scenario({ active, phase: 'battle', me, opp }).attack('V', 'V');
    expect(t.opp.rested('FL')).toBe(false);
    return asker(t);
  };
  expect([answers('opp'), answers('me')]).toEqual([ESTREEI, null]);
});
