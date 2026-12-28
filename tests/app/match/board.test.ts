import { expect, test } from 'vitest';
import { Board } from '#app/match/core/board.ts';
import type { PlayerInfo } from '#match/protocol.ts';
import { scenario } from '../../support/scenario.ts';

const PLAYERS: [PlayerInfo, PlayerInfo] = [
  { name: 'Lena', nation: 'dragon-empire', deckName: '', cover: '' },
  { name: 'Tom', nation: 'keter-sanctuary', deckName: '', cover: '' },
];
const OVERLORD = 'D-BT02/001';
const BERSERK = 'D-BT02/028';
const CRITICAL = 'D-SD01/011';

test('a card is introduced with every number that can be seen on it', () => {
  const t = scenario({ me: { V: OVERLORD, FL: BERSERK, hand: [OVERLORD, CRITICAL], rested: ['FL'] } });
  const board = new Board(t.match.view(0), PLAYERS);
  const { hand, circles } = board.mine;
  expect([circles.FL!, ...hand].map((uid) => board.describe(uid))).toEqual([
    'Berserk Dragon, grade 2, 10,000 power, your front left, rested',
    'Dragonic Overlord, grade 3, 13,000 power, 0 shield',
    expect.stringMatching(/, grade 0, critical trigger, 5,000 power, 15,000 shield$/),
  ]);
});
