import { expect, test } from 'vitest';
import { abilityText, Board } from '#app/match/core/board.ts';
import type { PlayerInfo } from '#match/protocol.ts';
import { markers, P3 } from '../../cards/persona-series/support.ts';
import { scenario } from '../../support/scenario.ts';

const PLAYERS: [PlayerInfo, PlayerInfo] = [
  { name: 'Lena', nation: 'dragon-empire', deckName: '', cover: '' },
  { name: 'Tom', nation: 'keter-sanctuary', deckName: '', cover: '' },
];
const OVERLORD = 'D-BT02/001';
const BERSERK = 'D-BT02/028';
const CRITICAL = 'D-SD01/011';
/** An order that can guard. */
const HELP = 'DZ-TB01/076';
const DAYLIGHT = 'DZ-BT01/EX36';
const CHARM = 'DZ-TB02/064';

test('the Buddy Soul of a unit lies beneath it, apart from the gauges of its player', () => {
  const t = scenario({ me: { FL: BERSERK, buddySoul: { FL: [CRITICAL, HELP] }, gauges: { gauge: 3 } } });
  for (const side of [0, 1] as const) {
    const board = new Board(t.match.view(side), PLAYERS);
    const { gauge, circles } = board.view.sides[0];
    const unit = circles.FL!;
    expect([gauge.length, board.beneath(unit).length]).toEqual([3, 2]);
    expect(board.beneath(unit).map((uid) => board.above(uid))).toEqual([unit, unit]);
    expect(board.describe(unit)).toMatch(/, Buddy Soul: .+ and Buddy Help$/);
  }
});

test('a card is introduced with every number that can be seen on it', () => {
  const t = scenario({ me: { V: OVERLORD, FL: BERSERK, hand: [OVERLORD, CRITICAL, HELP], rested: ['FL'] } });
  const board = new Board(t.match.view(0), PLAYERS);
  const { hand, circles } = board.mine;
  expect([circles.FL!, ...hand].map((uid) => board.describe(uid))).toEqual([
    'Berserk Dragon, grade 2, 10,000 power, your front left, rested',
    'Dragonic Overlord, grade 3, 13,000 power, 0 shield',
    expect.stringMatching(/, grade 0, critical trigger, 5,000 power, 15,000 shield$/),
    'Buddy Help, grade 0, draw trigger, trigger order, 5,000 shield',
  ]);
});

test('Music on a circle has no numbers', () => {
  const board = new Board(scenario({ me: { BC: DAYLIGHT } }).match.view(0), PLAYERS);
  expect(board.describe(board.mine.circles.BC!)).toBe('Daylight, grade 1, normal order, your back centre');
});

test('a unit that is armed has no power to speak of', () => {
  const t = scenario({ me: { V: 'D-TB02/006', arms: ['D-TB02/019'] } });
  const board = new Board(t.match.view(0), PLAYERS);
  expect(board.describe(board.mine.beside[0]!)).toMatch(/, grade 1, armed$/);
});

test('whoever arms the vanguard with a unit can read all that it says', () => {
  expect(abilityText({ def: 'D-TB02/019', text: null })).toMatch(
    /^\[Völundr\] - .*\n.*\n•\[ACT\].*\n•\[AUTO\]/,
  );
  expect(abilityText({ def: BERSERK, text: null })).toBeNull();
});

test('a unit that takes another one along to the guardian circle guards with the shield of both', () => {
  const me = { FL: 'DZ-SS05/016', BL: 'DZ-SS05/076', FR: BERSERK };
  const t = scenario({ active: 'opp', phase: 'battle', me }).attack('V', 'V');
  const board = new Board(t.match.view(0), PLAYERS);
  const { V, FL, BL, FR } = board.mine.circles;
  expect([board.guards([FL!]), board.shieldFor(V!, [FL!])]).toEqual([[FL, BL], 10_000]);
  expect([board.guards([FL!, BL!, FR!]), board.shieldFor(V!, [FR!])]).toEqual([[FL, BL, FR], 5000]);
});

test('a unit is introduced with the gauges of its own', () => {
  const gauges = { 'Protection Charm': [CHARM, CHARM] };
  const t = scenario({ me: { V: OVERLORD, FL: BERSERK, gauges, gaugesOn: 'FL' } });
  const board = new Board(t.match.view(1), PLAYERS);
  const { FL, V } = board.view.sides[0].circles;
  expect(board.describe(FL!)).toMatch(/opposing front left, Protection Charm gauge$/);
  expect(board.gaugesOf(FL!)).toEqual([['Protection Charm gauge', 2]]);
  expect(board.gaugesOf(V!)).toEqual([]);
});

test('the gauges of a rear-guard lie beneath it, and those of the vanguard in a pile of their own', () => {
  for (const gaugesOn of ['FL', 'V'] as const) {
    const t = scenario({ me: { V: OVERLORD, FL: BERSERK, gauges: { charm: [CHARM, CHARM] }, gaugesOn } });
    const board = new Board(t.match.view(0), PLAYERS);
    const { gauge, circles } = board.mine;
    const [beneath, apart] = gaugesOn === 'FL' ? [gauge, []] : [[], gauge];
    expect([board.beneath(circles.FL!), board.pile(0, 'gauge')]).toEqual([beneath, apart]);
  }
});

test('a unit shows its Arcana, and how many markers of that name its player has', () => {
  const order = [...markers('The Lovers'), ...markers('The Magician', 1)];
  const t = scenario({ me: { V: P3, FL: 'DZ-TBP02/006', FR: BERSERK, order } });
  const board = new Board(t.match.view(1), PLAYERS);
  const { V, FL, FR } = board.view.sides[0].circles;
  expect([V, FL, FR].map((uid) => board.signs(uid!))).toEqual([
    ['The Fool', 'Judgement'],
    ['The Lovers ×3'],
    [],
  ]);
});
