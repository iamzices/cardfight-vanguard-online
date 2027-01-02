/** What an ability has done, and what its later words mean by it: "if you retired a card", "that called unit". */
import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';
import { attack, CRITICALS, call, cards, endTurn, power, through } from './support.ts';

const CRITICAL = CRITICALS[0]!;
/** Trap Magic Specialist, Rufena cannot be retired by the opponent's abilities. */
const FIRM = 'DZ-BT12/096';

/** Attacks the vanguard with the unit on the front left circle, and uses whatever is offered. */
const strike = (t: Scenario): Scenario => through(t.battle().attack('FL', 'V'));

type Case = [
  id: string,
  what: string,
  me: SideSetup,
  use: (t: Scenario, id: string) => Scenario,
  seen: (t: Scenario) => unknown,
  expected: unknown,
  opp?: SideSetup,
];
const CASES: Case[] = [
  // "… and retire it. If you did not retire a card, …"
  ['D-SS05/005', 'retires a unit', { FL: 'D-SS05/005' }, strike, cards, 0, { FL: G1 }],
  ['D-SS05/005', 'finds nothing to retire', { FL: 'D-SS05/005' }, strike, cards, 1],
  ['D-SS05/005', 'cannot retire a unit', { FL: 'D-SS05/005' }, strike, cards, 1, { FL: FIRM }],
  ['DZ-BT07/103', 'retires a unit', {}, call, power, 5000, { FL: G1 }],
  ['DZ-BT07/103', 'cannot retire a unit', {}, call, power, 15_000, { FL: FIRM }],
  // "[Stand] this unit. If you [Stand] this unit, put this unit into your soul at the end of turn."
  ...([true, false] as const).map(
    (rested): Case => [
      'D-BT05/016',
      rested ? 'was at rest and stands' : 'stood already',
      { V: 'D-BT05/008', FL: 'D-BT05/016', soul: CRITICALS.slice(0, 9), rested: rested ? ['FL'] : [] },
      (t) => endTurn(attack(t, false, 'V')),
      (t) => t.me.at('FL'),
      rested ? null : 'D-BT05/016',
    ],
  ),
  // "… put it into hand if not. If you put a card into hand, choose a card from your hand, and discard it."
  [
    'D-LBT04/025',
    'puts a grade 3 card into hand',
    { V: 'D-LBT04/001', deck: ['D-LBT02/002', G0, G0, G0, G0, G0] },
    call,
    (t) => [cards(t), t.me.count('drop')],
    [0, 2],
  ],
  // "… put all of your rear-guards in the same column as this unit into your soul. If a unit with …"
  [
    'D-BT08/013',
    'puts Ririmi into the soul',
    { V: 'D-BT05/007', FL: 'D-BT08/012', BL: 'D-BT08/013' },
    (t) => attack(t, true),
    (t) => t.me.power('V'),
    18_000,
  ],
  [
    'D-BT08/013',
    'puts another unit into the soul',
    { V: 'D-BT05/007', FL: G2, BL: 'D-BT08/013' },
    (t) => attack(t, true),
    (t) => t.me.power('V'),
    13_000,
  ],
  // "You may [Soul-Charge 1]. If you did not [Soul-Charge 1], choose a card from your drop, and you may put it into soul."
  [
    'DZ-BT12/006',
    'soul-charges',
    { V: 'DZ-BT12/005', soul: 0, drop: [G2] },
    call,
    (t) => [t.me.zone('soul'), t.me.zone('drop')],
    [[G1], [G2]],
  ],
  [
    'DZ-BT12/006',
    'does not soul-charge',
    { V: 'DZ-BT12/005', soul: 0, drop: [G2] },
    (t) => through(t.call('DZ-BT12/006', 'FL').no()),
    (t) => [t.me.zone('soul'), t.me.zone('drop')],
    [[G2], []],
  ],
  // "discard the top card of your deck, if a trigger unit was discarded, … . If you did not …, +5000"
  ...[CRITICAL, G1].flatMap((top): Case[] => {
    const isTrigger = top === CRITICAL;
    const what = isTrigger ? 'discards a trigger' : 'discards another card';
    const deck = [top, G1];
    return [
      [
        'DZ-BT03/084',
        what,
        { FL: 'DZ-BT03/084', deck },
        strike,
        power,
        isTrigger ? 13_000 : 18_000,
        { FL: G1 },
      ],
      [
        'DZ-BT03/102',
        what,
        { FL: 'DZ-BT03/102', deck, drop: ['D-SS12/054'] },
        strike,
        (t) => [cards(t), power(t)],
        isTrigger ? [1, 13_000] : [0, 18_000],
      ],
      ['DZ-BT10/106', what, { deck }, call, (t) => t.me.power('V'), isTrigger ? 18_000 : 13_000],
    ];
  }),
];

describe('what an ability has done', () => {
  test.each(CASES)('%s %s', (id, _, me, use, seen, expected, opp) => {
    const hand = me.FL ? [] : [id];
    const t = scenario({
      me: { V: G3, hand, soul: 3, damage: 2, ...me },
      opp: { V: G3, hand: [G0], ...opp },
    });
    expect(seen(use(t, id))).toEqual(expected);
  });

  test('Bunyip charges the soul only if the card on top was discarded', () => {
    // "… call it to (RC) if it is a grade 3 or less unit card, and discard it if it is not. If you discarded …"
    const souls = ['D-BT01/067', G0].map((top) => {
      const me = { V: 'DZ-BT10/069', hand: ['DZ-BT10/068', G1], deck: [top, G1, G1, G1] };
      return through(scenario({ phase: 'ride', me }).ride('DZ-BT10/068')).me.count('soul');
    });
    expect(souls).toEqual([3, 1]);
  });
});

describe('the cards that it names by what it did with them', () => {
  // "If you revealed a card, draw a card, and put that revealed card on the top of the deck."
  test.each(['D-BT10/028', 'D-BT10/087'])('%s puts back the card revealed, not the one drawn', (id) => {
    const t = call(scenario({ me: { V: 'D-BT10/010', hand: [id, G2], deck: [CRITICAL, G1] } }), id);
    expect([t.me.zone('hand'), t.me.zone('deck')[0]]).toEqual([[CRITICAL], G2]);
  });

  test('Corleanis puts back the card revealed, whatever became of the unit chosen after it', () => {
    const V = 'DZ-BT09/012'; // Glistening Nebula Knightlord, Serius
    const me = { V, FL: V, BL: 'DZ-BT09/094', hand: [G1], deck: [CRITICAL, G1] };
    const t = scenario({ me, opp: { V: G3, FL: G2, FR: G2, hand: [G0] } }).battle();
    through(t.attack('FL', 'V', true));
    expect([t.opp.at('FR'), t.me.zone('deck').at(-1)]).toEqual([null, CRITICAL]);
  });

  test('Heavenly Bright and Vitalize Queen’s Shield strengthen the unit that they called', () => {
    const guards = (id: string, me: SideSetup): Scenario =>
      scenario({ active: 'opp', phase: 'battle', me: { hand: [id, G1], energy: 2, ...me }, opp: { V: G3 } })
        .attack('V', 'V')
        .blitz(id);
    const bright = guards('DZ-BT01/119', { V: G3, deck: [G2, G1] });
    expect(bright.until('option').choose(0).me.shield).toBe(15_000);
    // "If you called "Lielua", it gets [Shield] +10000 instead of +5000."
    const queen = guards('DZ-BT12/050', { V: 'DZ-BT12/005', soul: ['DZ-BT12/047'] });
    expect(through(queen.no()).me.shield).toBe(30_000);
  });

  test('what happens at the end of the turn happens to the units that were called', () => {
    // Inexpiable Dragon: "If you called a card, choose a card …, bind it, and at the end of that turn, retire that called unit."
    const me = { V: 'DZ-BT02/004', damage: 2, hand: ['DZ-BT14/035'], bind: [G2], drop: [G0] };
    const t = scenario({ me }).call('DZ-BT14/035', 'FL').until('circle').to('FR');
    expect([through(t).me.at('FR'), endTurn(t).me.at('FR'), t.me.at('FL')]).toEqual([
      G2,
      null,
      'DZ-BT14/035',
    ]);
  });

  test('Vivacious Girl draws only if Preciosa came from hand', () => {
    const PRECIOSA = 'DZ-BT01/108';
    const drawn = (['hand', 'drop'] as const).map((from) => {
      const t = scenario({
        me: { V: G3, FL: 'DZ-BT01/035', BL: 'DZ-SS08/Re15', [from]: [PRECIOSA] },
        opp: { V: G3 },
      });
      return [t.me.count('order'), cards(attack(t, true)), t.me.count('order')];
    });
    expect(drawn).toEqual([
      [0, 1, 1],
      [0, 0, 1],
    ]);
  });

  test('Squarrol stands only if it could move to a marked circle', () => {
    const rested = [{}, { BC: G1, BR: G1 }].map((others) => {
      const markers = { BL: ['Infinity Eyes#0'], BR: ['Infinity Eyes#0'], BC: ['Infinity Eyes#0'] };
      const me = { V: G3, FL: G2, BL: 'DZ-BT05/039', soul: 1, markers, ...others };
      const t = attack(scenario({ me, opp: { V: G3 } }), true);
      return (['BL', 'BC', 'BR'] as const).filter(
        (circle) => t.me.at(circle) === 'DZ-BT05/039' && t.me.rested(circle),
      );
    });
    expect(rested).toEqual([[], ['BL']]);
  });
});
