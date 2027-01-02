/** When the reader's conditions are asked, and what they have counted. */
import { describe, expect, test } from 'vitest';
import { auto, act as inMainPhase, when } from '#engine/abilities.ts';
import { card, RECALLER } from '../../support/card.ts';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';
import { act, attack, CRITICALS, cards, endTurn, power, through } from './support.ts';

const ZORGA = 'DZ-BT13/008';
const LAB = 'DZ-BT13/T03';
const ALK = 'DZ-LBT02/002';
const CURSED = 'D-LBT03/031';
const CORAL = 'DZ-LBT01/082';
const FANGS = 'D-BT05/008';
const FAVRNEEL = 'DZ-BT06/007';
const BLITZ = 'D-BT01/068';
const TITI = 'DZ-BT09/081';
const TOYS = 'DZ-BT09/050';
const RESEARCH = 'D-BT05/028';
const REVIVE = 'D-SS02/035';
const DARK = { 2: 'D-BT01/033', 3: 'D-BT01/003' };
const MYTHIARQ = ['D-BT11/098', 'D-BT11/099', 'D-BT11/094'];
const VELENO = { FR: 'DZ-BT01/067', BL: 'DZ-BT01/067', BC: 'DZ-BT01/067', BR: 'DZ-BT01/067' };

const opposing = (t: Scenario): number => (t.opp.at('FL') ? 1 : 0) + (t.opp.at('FR') ? 1 : 0);

type Case = [
  id: string,
  me: SideSetup,
  use: (t: Scenario, id: string) => Scenario,
  seen: (t: Scenario) => unknown,
  what: unknown,
];
/** The cost takes a part of what the condition asks for, or this very card that it speaks of. */
const CASES: Case[] = [
  // "… and a card was not put into order zone this turn, [COST][put this card into order zone], and draw a card."
  ...['DZ-BT13/010', 'DZ-BT13/042', 'DZ-BT13/123', 'DZ-BT14/032'].map(
    (id): Case => [id, { V: ZORGA, hand: [id], order: [LAB] }, act, cards, 1],
  ),
  // "If your card with the same card name as this card was not bound this turn, [COST][bind this card]"
  [
    'DZ-BT13/123',
    { V: ZORGA, order: ['DZ-BT13/123'], bind: ['DZ-BT13/055'], FL: G2 },
    act,
    (t) => t.me.power('V'),
    18_000,
  ],
  ['DZ-BT12/007', { V: 'DZ-BT09/004', FL: 'DZ-BT12/007', drop: ['DZ-BT09/048'] }, act, power, 8000],
  [
    'DZ-SS15/Re04',
    { V: 'DZ-BT08/001', drop: ['DZ-SS15/Re04'], FL: G2 },
    (t, id) => through(act(t, id).battle().attack('V', 'V')),
    power,
    15_000,
  ],
  ['DZ-SS15/023', { V: 'DZ-TD06/001', soul: ['DZ-SS15/023'], FL: G2 }, act, power, 15_000],
  ['DZ-LBT02/021', { V: ALK, drop: ['DZ-LBT02/021'], deck: [ALK] }, act, cards, 1],
  [
    'DZ-LBT02/039',
    { V: 'D-SS05/012', drop: ['DZ-LBT02/039', 'D-LBT01/057'] },
    act,
    (t) => t.me.zone('order'),
    ['D-LBT01/057'],
  ],
  [
    'DZ-BT09/076',
    { V: 'D-BT13/011', hand: ['DZ-BT09/076'], soul: [G1, TITI], deck: [G1, G1, TOYS], damage: 2 },
    // Its vanguard calls it, and draws two cards
    (t) => through(t.act('V').until('circle').to('BC')),
    (t) => t.me.zone('hand').includes(TOYS),
    true,
  ],
  // "If this unit is on a (RC) with a Dragontree marker, [COST][retire this unit]"
  ['D-BT12/060', { FL: 'D-BT12/060', markers: { FL: ['Dragontree'] } }, endTurn, opposing, 1],
  [
    'D-BT12/079',
    { FL: 'D-BT12/079', markers: { FL: ['Dragontree'] }, drop: ['D-LBT01/022'] },
    endTurn,
    cards,
    1,
  ],
  ['D-BT12/053', { FL: 'D-BT12/053', markers: { FL: ['Dragontree'] }, drop: [G3] }, endTurn, cards, 1],
  // From here on with exactly the number that is asked for, which is one less once the cost is paid
  ['D-TD03/016', { FL: 'D-TD03/016', FR: G1, BR: G1, soul: 1 }, (t) => attack(t), cards, 1],
  ['DZ-BT02/060', { FL: 'DZ-BT02/060', ...VELENO, damage: 1, drop: [BLITZ, BLITZ] }, endTurn, cards, 2],
  [
    'DZ-BT14/038',
    { hand: ['DZ-BT14/038'], ...VELENO, drop: [BLITZ] },
    (t, id) => endTurn(through(t.call(id, 'FL'))),
    cards,
    1,
  ],
  [
    'DZ-SS08/Re29',
    { FL: 'DZ-SS08/Re29', FR: MYTHIARQ[0], BR: MYTHIARQ[1], drop: [MYTHIARQ[2]!] },
    endTurn,
    cards,
    1,
  ],
  ['DZ-LBT01/011', { FL: 'DZ-LBT01/011', soul: Array(4).fill(CORAL) }, endTurn, cards, 1],
  // Its attack ends before anybody can look at its power, so the soul has to do: what it paid came back with it.
  [
    'D-LBT03/059',
    { FL: 'D-LBT03/059', soul: [CURSED, CURSED] },
    (t) => attack(t),
    (t) => t.me.count('soul'),
    2,
  ],
  ['D-LBT03/064', { FL: 'D-LBT03/064', soul: [CURSED, CURSED] }, act, power, 20_000],
  [
    'D-SS12/106',
    { order: ['D-SS12/106', RESEARCH, RESEARCH, RESEARCH], drop: ['D-BT08/015'] },
    act,
    cards,
    1,
  ],
  ['D-BT02/069', { FL: 'D-BT02/069', FR: G2, soul: 4 }, act, (t) => t.me.power('V'), 18_000],
  [
    'DZ-BT10/037',
    { V: 'DZ-BT10/013', FL: 'DZ-BT10/037', FR: 'DZ-BT10/015', BR: 'DZ-BT10/015' },
    endTurn,
    cards,
    1,
  ],
  ['D-PR/1002', { FL: G2, BL: 'D-PR/1002', BR: G1, deck: [G2] }, (t) => attack(t, true), cards, 1],
  [
    'D-BT04/083',
    { FL: 'D-BT04/083', FR: G1, BL: G1 },
    (t) => attack(t, false, 'V'),
    (t) => t.me.count('soul'),
    2,
  ],
  [
    'D-BT11/FFR05',
    { V: 'D-BT11/FFR05', soul: [FANGS, ...CRITICALS] },
    act,
    (t) => [t.me.power('V'), t.me.critical('V')],
    [23_000, 2],
  ],
  // "If this unit was placed on (RC) by … this turn", which is no longer to be seen once it is gone
  [
    'D-BT12/033',
    { hand: [REVIVE], drop: ['D-BT12/033'], damage: 1 },
    (t) => attack(through(t.play(REVIVE))),
    (t) => t.me.zone('hand'),
    [REVIVE],
  ],
  [
    'DZ-BT07/012',
    { V: 'DZ-BT01/010', FL: G2, drop: ['DZ-BT07/012'], damage: 2 },
    (t) => {
      t.battle().attack('V', 'V').until('circle');
      return attack(through(t.to('BL')), true);
    },
    cards,
    3,
  ],
];
test.each(CASES)('%s does what it has been paid for', (id, me, use, seen, what) => {
  const t = scenario({ me: { V: G3, ...me }, opp: { V: G3, FL: G1, FR: G1 } });
  expect(seen(use(t, id))).toEqual(what);
});
test('in the battle, too, a cost may take what the condition has asked for', () => {
  // Unbreakable Ice Pillar, Jebinna, with ten cards in soul and [Soul-Blast 1] to pay
  const jebinna = scenario({ me: { V: G3, FL: 'D-BT02/072', soul: 10, damage: 1 }, opp: { hand: 3 } });
  jebinna.battle().attack('FL', 'V').yes();
  expect(through(jebinna).expect('guard').atLeast).toBe(2);
  // Fatale Demonic Spearman, Margars, who is himself a part of the thirteen grades in soul
  const margars = scenario({
    active: 'opp',
    phase: 'battle',
    me: { V: FAVRNEEL, soul: ['DZ-BT15/026', DARK[3], DARK[3], DARK[3], DARK[2]], hand: 1 },
    opp: { V: G3, FL: G2 },
  });
  margars.attack('V', 'V').yes();
  expect(through(margars).opp.power('FL')).toBe(0);
});

describe('a number that a condition has counted, and a later one asks about again', () => {
  const SET = 'D-SS12/054';
  const attacking = (me: SideSetup): Scenario =>
    scenario({ me: { V: G3, damage: 1, ...me }, opp: { V: G3, hand: [G1] } }).battle();
  const rears = (id: string, n: number): SideSetup =>
    Object.fromEntries((['FL', 'FR', 'BL', 'BC', 'BR'] as const).slice(0, n).map((at) => [at, id]));

  test.each([
    // "If order zone has one or more set orders, …. If it has three or more set orders, … instead of +5000."
    ['DZ-BT03/062', (n: number) => ({ order: Array(n).fill(SET) }), [8000, 13_000, 13_000, 23_000]],
    ['D-BT05/017', (n: number) => ({ order: Array(n).fill(SET) }), [13_000, 18_000, 18_000, 23_000]],
    // "If damage zone has three or more face down cards, …. If it has five or more": face up damage is no part of it.
    [
      'DZ-BT11/115',
      (n: number) => ({ damage: 5 - n, spent: n }),
      [10_000, 10_000, 10_000, 15_000, 15_000, 20_000],
    ],
    // "(RC) and drop have a total of four or more …. If they have a total of eight or more …"
    [
      'DZ-BT14/038',
      (n: number) => ({ V: 'DZ-BT01/013', drop: Array(n).fill('DZ-BT14/038') }),
      [10_000, 10_000, 10_000, 10_000, 15_000, 15_000, 15_000, 15_000, 25_000],
    ],
  ])('%s', (id, me, powers) => {
    const seen = powers.map((_, n) =>
      attacking({ FL: id, ...me(n) })
        .attack('FL', 'V')
        .me.power('FL'),
    );
    expect(seen).toEqual(powers);
  });

  test('of units: Lascaria Veleno, Alfred, Gargrex and Mirade', () => {
    const lascaria = [1, 2, 4].map((n) => attacking({ V: 'DZ-BT01/013', ...rears('DZ-BT01/067', n) }).me);
    expect(lascaria.map((me) => [me.power('V'), me.critical('V')])).toEqual([
      [13_000, 1],
      [18_000, 1],
      [18_000, 2],
    ]);
    const alfred = [2, 3, 4].map((n) => {
      const t = scenario({
        phase: 'ride',
        me: { V: 'DZ-SS13/001', hand: ['DZ-SS13/001'], ...rears(G1, n) },
      });
      return through(t.ride('DZ-SS13/001')).me;
    });
    expect(alfred.map((me) => [me.drive('V'), me.critical('V')])).toEqual([
      [2, 1],
      [3, 1],
      [3, 2],
    ]);
    const mirade = [2, 3, 5].map((n) => {
      const t = scenario({
        active: 'opp',
        phase: 'battle',
        me: { V: G3, ...rears(G1, n), hand: ['DZ-BT11/117', G1] },
      });
      return t.attack('V', 'V').guard('DZ-BT11/117').me.shield;
    });
    expect(mirade).toEqual([5000, 10_000, 15_000]);
  });

  test('Roxella counts the other Friends, and returns one of them from five on', () => {
    // Boisterous High Tension, Roxella: units with a unit of theirs in the same column are Friends.
    const others = { BL: 'D-LBT02/007', FR: 'D-LBT02/007', BR: 'D-LBT02/016', BC: 'D-LBT02/037' };
    const t = attacking({ V: 'D-LBT02/004', FL: 'D-LBT03/013', ...others }).attack('FL', 'V');
    expect([t.me.power('FL'), t.ids(t.expect('cards').from)]).toEqual([
      15_000,
      ['D-LBT02/007', 'D-LBT02/037', 'D-LBT02/016'],
    ]);
  });
});

test('an [ACT] ability cannot be used without what it asks for, whatever else it says', () => {
  const MARLEAN = 'DZ-TD06/001';
  // Imagine This! Snapshot with Marlean! Miss Downer: "… was not bound this turn, …. If you persona rode this turn, …"
  const downer = scenario({
    phase: 'ride',
    me: { V: MARLEAN, hand: [MARLEAN], soul: ['DZ-SS15/023', 'DZ-SS15/023'], spent: 2 },
  });
  through(downer.ride(MARLEAN));
  act(downer, 'DZ-SS15/023');
  expect([downer.me.zone('soul'), downer.canAct('DZ-SS15/023')]).toEqual([['DZ-SS15/023', MARLEAN], false]);
  // Stealth Fiend, Kawasohime: "If you have … "Tamayura" …. If your vanguard was placed during the ride phase …"
  const kawasohime = scenario({ phase: 'ride', me: { V: G2, ride: [G3], hand: [G1], FL: 'DZ-SS08/Re05' } });
  expect(through(kawasohime.ride(G3)).canAct('FL')).toBe(false);
});

test('what follows "[Glitter]-Eva" needs a [Glitter] vanguard of that name (14.47.3)', () => {
  const [OBSCUDEID, FOUNTAIN, CRAVES] = ['D-BT05/017', 'D-BT05/009', 'D-BT05/072'];
  const intercepts = (V: string): boolean => scenario({ me: { V, FL: OBSCUDEID } }).me.has('FL', 'intercept');
  expect([FOUNTAIN, CRAVES, G3].map(intercepts)).toEqual([true, false, false]);
});

describe('the place that a card came from, or went to', () => {
  const CRITICAL = CRITICALS[0]!;

  // "If you put a card from damage zone, put the top card of the deck into damage zone."
  test.each<[id: string, wanted: string, me: SideSetup, use: 'call' | 'act' | 'ride']>([
    ['DZ-BT07/036', 'D-BT01/067', { V: 'DZ-BT05/005' }, 'call'],
    ['DZ-BT09/024', TOYS, {}, 'call'],
    ['D-BT13/027', 'D-SS12/054', {}, 'call'],
    ['DZ-BT05/033', 'D-BT06/011', {}, 'call'],
    ['DZ-BT02/091', 'DZ-BT02/054', { FL: 'DZ-BT02/091' }, 'act'],
    ['DZ-BT16/019', CRITICAL, { V: 'DZ-BT16/018', FL: 'DZ-BT16/019' }, 'act'],
    ['DZ-LBT02/039', 'D-LBT01/057', { V: 'D-SS05/012', FL: 'DZ-LBT02/039' }, 'act'],
    ['DZ-BT14/110', 'DZ-BT13/055', { V: 'DZ-BT14/110', hand: ['DZ-BT14/016'] }, 'ride'],
  ])('%s takes %s from the damage zone, and leaves as much damage there as before', (id, wanted, me, use) => {
    const t = scenario({
      phase: use === 'ride' ? 'ride' : 'main',
      me: { V: G3, hand: [id, G1], soul: 3, energy: 5, damage: [wanted, G1, G1], ...me },
    });
    if (use === 'call') t.call(id, 'FL');
    else if (use === 'act') t.act('FL');
    else t.ride('DZ-BT14/016').choose(0);
    through(t);
    expect([t.me.count('damage'), t.me.zone('damage').includes(wanted)]).toEqual([3, false]);
  });

  test.each(['DZ-BT12/099', 'DZ-BT08/109'])('%s guards better after damage in the same turn', (id) => {
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      me: { V: G3, hand: [id, G1], soul: 1, energy: 2 },
      opp: { V: G3, FL: G3, FR: G3 },
    });
    through(t.attack('FL', 'V').noGuard());
    expect(t.attack('FR', 'V').guard(id).yes().me.shield).toBe(15_000);
  });

  test('Turan=Dyna draws for a trigger from the deck, not for one from the drop zone', () => {
    const boss = 'DZ-BT16/018';
    const drawn = [0, 1].map((where) => {
      const me = { V: 'DZ-BT16/118', hand: [boss], drop: [CRITICAL], deck: [CRITICAL, G1, G1] };
      return cards(through(scenario({ phase: 'ride', me }).ride(boss).choose(where)));
    });
    expect(drawn).toEqual([0, 1]);
  });

  test('Scrub Foamy sees a set order go into the soul, and not only into the drop zone', () => {
    // Blue Deathster, "Skyrender" Avantgarda pays with a Strategy card from the order zone, and draws a card.
    const t = scenario({
      me: { V: 'D-BT09/007', FL: 'DZ-BT08/089', soul: ['D-BT09/078'], order: ['D-BT09/080'] },
    });
    expect([cards(act(t, 'V')), t.me.at('FL')]).toEqual([2, null]);
  });
});

test('cards in the damage zone are not units: Sterilize Angel has none face up, or too many', () => {
  const attackWith = (damage: number): number =>
    scenario({ me: { FL: 'D-BT02/021', damage, spent: 1 }, opp: { hand: 1 } })
      .battle()
      .attack('FL', 'V').attacking;
  expect([attackWith(1), attackWith(0)]).toEqual([10_000, 15_000]);
});

test('rear-guards that were placed this turn count even if they have gone again', () => {
  const CERATOUCHIA = 'DZ-BT17/020';
  const power = [[G1], [G1, G2]].map((hand) => {
    const t = scenario({ me: { V: G3, FR: CERATOUCHIA, hand }, opp: { V: G3, hand: [G0] } });
    // The second one takes the circle of the first.
    for (const id of hand) t.call(id, 'FL');
    return t.battle().attack('FR', 'V').me.power('FR');
  });
  expect(power).toEqual([10_000, 20_000]);
});

test('a vanguard that rides from the deck is not placed on (RC) from there: Dianna', () => {
  const [LEUHAN, LEUHANMARIS, MARRIS, DIANNA] = ['D-SS12/030', 'D-SS12/031', 'D-SS12/073', 'DZ-BT02/097'];
  const me = { V: LEUHAN, FL: DIANNA, BL: MARRIS, deck: [G1, G1, LEUHANMARIS], damage: 1 };
  const t = attack(scenario({ phase: 'battle', me, opp: { V: G3 } }), false, 'V');
  expect([t.me.at('V'), power(t)]).toEqual([LEUHANMARIS, 10_000]);
});

test('a unit that was placed from the soul counts even if it is back in there: Maika', () => {
  const [GRHYAUNDRA, AUNDRA, GRHY, MAIKA] = ['DZ-BT02/001', 'DZ-BT02/068', 'DZ-BT02/070', 'DZ-BT08/022'];
  const visitor = card([
    auto(when.attacks('RC'), function* (c) {
      c.toSoul(yield* c.call(c.soul({ grade: 2 }), { to: ['BC'] }));
    }),
  ]);
  const remains = [false, true].map((visited) => {
    const me = { V: GRHYAUNDRA, FL: MAIKA, BL: G1, FR: visitor, soul: [AUNDRA, GRHY], damage: 1 };
    const t = scenario({ phase: 'battle', me, opp: { V: G3 } });
    if (visited) through(through(t.attack('FR', 'V')).noGuard());
    return attack(t, false, 'V').me.at('FL') === MAIKA;
  });
  expect(remains).toEqual([false, true]);
});

test('an order that was played this turn counts even if it has been shuffled into the deck: Romana', () => {
  const [ROMANA, RUBY, SAPPHIRE] = ['D-LBT01/065', 'D-LBT01/055', 'D-LBT01/116'];
  // Allows both orders in one turn, and then hides them in the deck.
  const helper = card([
    inMainPhase('RC', {}, (c) => {
      if (!c.soul().length) return c.rule('me', { ordersPerTurn: 2 }, 'turn');
      c.toBottom(c.soul());
      c.shuffle();
    }),
  ]);
  const me = { V: G3, FL: ROMANA, FR: helper, hand: [RUBY, SAPPHIRE], damage: 1 };
  const t = through(through(act(scenario({ me }), 'FR').play(SAPPHIRE)).play(RUBY));
  const before = power(t);
  expect([before, power(act(t, 'FR'))]).toEqual([before, before]);
  expect(t.me.count('soul')).toBe(0);
});

test('Mischief Sticker goes into the soul if its attack does not hit', () => {
  const STICKER = 'DZ-BT13/113';
  const souls = [[], [G0, G0]].map((guards) => {
    const me = { V: G3, FL: STICKER };
    const t = scenario({ me, opp: { V: G3, hand: [G0, G0, G0] } })
      .battle()
      .attack('FL', 'V');
    if (guards.length) t.guard(...guards);
    return through(t.noGuard()).me.zone('soul');
  });
  expect(souls).toEqual([[], [STICKER]]);
});

describe('a sentence that goes on from another one', () => {
  test('happens without it if it has a price of its own (11.2.2): Bolt Blamer Dragon retires a unit', () => {
    const seen = ['Scarlet Flame', 'Triumph Dragon'].map((name) => {
      const me = { V: card([], { grade: 3, name }), FL: 'DZ-SS01/Re03', damage: 1 };
      const t = scenario({ phase: 'battle', me, opp: { V: G3, FR: G2, hand: 1 } }).attack('FL', 'V');
      return [t.me.power('FL'), t.noGuard().yes().opp.at('FR')];
    });
    expect(seen).toEqual([
      [15_000, null],
      [10_000, null],
    ]);
  });
  test('happens without it if it has a price of its own (11.2.2): Resilience Dragon guards for the price', () => {
    const DRAGON = 'DZ-BT16/005';
    const shields = ['Gabwelius', 'Triumph Dragon'].map((name) => {
      const me = { V: card([], { grade: 3, name }), hand: [DRAGON, G1], soul: 1 };
      const t = scenario({ active: 'opp', phase: 'battle', me }).attack('V', 'V').guard(DRAGON);
      return [t.me.shield, t.yes().me.shield];
    });
    expect(shields).toEqual([
      [10_000, 15_000],
      [0, 5000],
    ]);
  });
  test('does not happen without it if it comes after a price (11.9.5.1): Esunono gets no [Power] for free', () => {
    const powers = ['Hexaorb Sorceress', 'Triumph Dragon'].map((name) => {
      const me = { V: card([], { grade: 3, name }), FL: 'D-BT04/099', hand: [G1] };
      const t = scenario({ phase: 'battle', me, opp: { V: G3, hand: 1 } }).attack('FL', 'V');
      return through(t).me.power('FL');
    });
    expect(powers).toEqual([20_000, 10_000]);
  });
  test('does not happen without it if it begins with "Then" (11.2.5): Fenelle needs the three orders', () => {
    const [FENELLE, TREAT] = ['DZ-LBT02/005', 'D-LBT04/091'];
    const stands = [2, 3].map((orders) => {
      const hand = [FENELLE, TREAT, TREAT, TREAT];
      const me = { V: FENELLE, FL: G3, rested: ['FL' as const], hand, damage: 4, deck: [G1, G2, G1, G2] };
      const t = through(scenario({ phase: 'ride', me, opp: { V: G3 } }).ride(FENELLE));
      for (let i = 0; i < orders; i++) through(t.play(TREAT));
      return !attack(t, false, 'V').me.rested('FL');
    });
    expect(stands).toEqual([false, true]);
  });
  test('does not happen without it if it is about what was chosen or called there (11.2.4)', () => {
    const [CHAOS_BREAKER, PALLADIUM, TSUKASA] = ['DZ-BT15/010', 'DZ-BT15/029', 'DZ-BT15/033'];
    const me: SideSetup = { V: CHAOS_BREAKER, FL: PALLADIUM, FR: PALLADIUM, rested: ['FL', 'FR'] };
    // The second Palladium chooses nobody, because a rear-guard has stood already.
    expect(attack(scenario({ me }), false, 'V').me.power('V')).toBe(13_000);
    const t = scenario({ me: { V: CHAOS_BREAKER, hand: [TSUKASA] } }).call(TSUKASA, 'BL');
    expect(t.battle().expect('battle').attackers).toHaveLength(1);
  });
  test('happens with it if the ability only begins there: Chivalzerd puts the rest under the deck', () => {
    const CHIVALZERD = 'DZ-SS08/011';
    const caller = card([inMainPhase('RC', {}, (c) => c.callFrom(c.hand()))]);
    const me = { V: G2, FR: caller, hand: [CHIVALZERD], damage: 4, deck: [G1, G0, G2, G3] };
    const t = scenario({ me }).act(caller).to('FL').pick(G1).to('BL');
    expect(t.me.zone('deck').filter((id) => id !== G1)).toEqual([G3, G0, G2]);
  });
  test('happens with it if that one only chooses: Abent Robust', () => {
    const [ROBUST, PRISON, GATE] = ['D-BT08/023', 'D-SD05/015', 'DZ-BT07/081'];
    const powers = [PRISON, GATE].map((order) => {
      const me = { V: G3, FL: ROBUST, order: [PRISON, order] };
      return scenario({ me, opp: { hand: 1 } })
        .battle()
        .attack('FL', 'V').attacking;
    });
    expect(powers).toEqual([23_000, 13_000]);
  });
  test.each([
    ['D-BT10/025', 13_000],
    ['D-BT12/074', 30_000],
  ])('happens with it if that one only chooses: %s lets a prisoner go', (id, strong) => {
    const me = { hand: [id], order: ['D-SD05/015'] };
    const t = scenario({ me, opp: { hand: [G2], drop: [G0] } });
    const { game } = t.match;
    game.move(game.s.players[1].hand.slice(), 'order', { side: 0, by: null });
    t.call(id, 'FL').pick(G2).until('main');
    expect([t.me.zone('order').includes(G2), power(t)]).toEqual([false, strong]);
  });
});

test('what the vanguard has done this turn stays its doing once another one is ridden', () => {
  const [ROVANIA, MUNTAZHAR] = ['D-BT13/020', 'DZ-BT05/069'];
  const vanguard = card(
    [
      inMainPhase('VC', {}, function* (c) {
        c.retire(c.oppRears());
        yield* c.callFrom(c.hand({ grade: 1 }), { to: ['BL'] });
      }),
      inMainPhase('VC', {}, (c) => c.ride(c.hand()[0]!)),
    ],
    { grade: 3 },
  );
  const me = { V: vanguard, BC: ROVANIA, FL: MUNTAZHAR, hand: [G1, G3] };
  const t = through(scenario({ me, opp: { V: G3, FL: G2, FR: G2 } }).act('V', '1'));
  const powers = (): unknown[] => [t.me.at('V'), power(t), t.me.power('BL')];
  expect(powers()).toEqual([vanguard, 20_000, 13_000]);
  through(t.act('V', '2'));
  expect(powers()).toEqual([G3, 20_000, 13_000]);
});

describe('what was done to a unit this turn counts no more once the same card has been called again', () => {
  test('chosen by the vanguard: Raketenwerfer', () => {
    const [AELQUILIBRA, RAKETENWERFER] = ['DZ-BT04/002', 'DZ-BT04/074'];
    const me = { V: AELQUILIBRA, soul: 2, FL: RAKETENWERFER, FR: RECALLER, BL: G1 };
    const t = act(scenario({ me }), 'V');
    expect(power(t)).toBe(23_000);
    expect(power(through(t.act('FR').pick('FL')))).toBe(8000);
  });
  test('chosen by a card in the order zone: Bertrand', () => {
    const [BERTRAND, FIELD] = ['DZ-SS01/016', 'DZ-SS01/017'];
    const t = scenario({
      fresh: true,
      me: { V: G3, BL: BERTRAND, FL: RECALLER, order: [FIELD] },
      opp: { V: G3 },
    });
    through(t.battle());
    expect(t.me.power('BL')).toBe(15_000);
    through(t.attack('FL', 'V'));
    expect(t.me.power('BL')).toBe(10_000);
  });
  test('stood by the vanguard: Bludgeon Buffalo', () => {
    const [BELGR, BUFFALO] = ['DZ-BT09/015', 'DZ-BT12/040'];
    const powers = [false, true].map((back) => {
      const me = { V: BELGR, FL: BUFFALO, FR: RECALLER, damage: 1, drop: Array(16).fill(G1) };
      const t = scenario({ phase: 'battle', me: { ...me, rested: ['FL'] }, opp: { V: G3, hand: [G1] } });
      through(t.attack('V', 'V').noGuard());
      if (back) through(through(t.attack('FR', 'V')).noGuard());
      return t.attack('FL', 'V').me.power('FL');
    });
    expect(powers).toEqual([25_000, 15_000]);
  });
  test('used for the third time: Masurea', () => {
    const [MASUREA, ARMY] = ['D-BT04/008', 'TOKEN/shadow-army'];
    const criticals = [false, true].map((back) => {
      const t = scenario({ me: { V: G3, FL: MASUREA, FR: ARMY, BL: ARMY, BR: ARMY, BC: RECALLER } });
      act(act(t, 'FL'), 'FL');
      if (back) through(t.act('BC').pick('FL'));
      return act(t, 'FL').me.critical('FL');
    });
    expect(criticals).toEqual([2, 1]);
  });
});
