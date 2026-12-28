import { expect, test } from 'vitest';
import { Board } from '#app/match/core/board.ts';
import { heightOf } from '#app/match/core/frame.ts';
import { type Layout, layout } from '#app/match/core/layout.ts';
import { startDraft } from '#app/match/modes/index.ts';
import type { Q } from '#app/match/modes/types.ts';
import { nextPick, rectOf } from '#app/match/notes/pointing.ts';
import type { DecisionOf } from '#engine';
import type { PlayerInfo } from '#match/protocol.ts';
import { type Setup, scenario } from '../../support/scenario.ts';

const OVERLORD = 'D-BT02/001';
const RINO = 'D-SD01/003';
const CRITICAL = 'D-SD01/011';
const PHONE = { width: 390, height: 844 };
const DESK = { width: 1280, height: 720 };
const nobody: PlayerInfo = { name: '', nation: 'dragon-empire', deckName: '', cover: '' };

/** A question on screen, with nothing chosen but what is chosen for the player. */
function asked(setup: Setup, window = PHONE): Q & { l: Layout } {
  const { match } = scenario(setup);
  const [view, d] = [match.view(0), match.decisionFor(0)!];
  const board = new Board(view, [nobody, nobody]);
  return { d, board, draft: startDraft(d, board), l: layout(view, window) };
}

test('points at the part of a hand card that its neighbour leaves in view', () => {
  const { board, l } = asked({ me: { V: OVERLORD, hand: [RINO, RINO, RINO, RINO, RINO, RINO] } });
  const [first, second] = l.hand.map((uid) => rectOf({ uid }, l, board)!);
  const { w } = l.cards.find(({ uid }) => uid === l.hand[0])!;
  expect(first!.w).toBeLessThan(w * 0.8);
  expect(first!.x + first!.w).toBeCloseTo(second!.x);
  // Nothing covers the last one.
  expect(rectOf({ uid: l.hand.at(-1)! }, l, board)!.w).toBe(w);
});

test('finds a rested unit on its side, and a card that a phone only shows as a number', () => {
  const setup: Setup = { me: { V: OVERLORD, FL: RINO, rested: ['FL'], energy: 9 } };
  for (const window of [PHONE, DESK]) {
    const { board, l } = asked(setup, window);
    const uid = board.unitAt(0, 'FL')!;
    const place = l.cards.find((c) => c.uid === uid)!;
    expect(rectOf({ uid }, l, board)).toMatchObject({ w: heightOf(place.w), h: place.w });
    expect(rectOf({ zone: 'crest' }, l, board)).toEqual(l.zones[0].crest);
  }
});

test('goes on from the card to its place once it has been picked up', () => {
  const q = asked({ me: { V: OVERLORD, hand: [RINO, RINO] } });
  const [take] = q.board.mine.hand;
  expect(nextPick({ take: [take!] }, q)).toBe(take);
  expect(nextPick({ take: [take!] }, { ...q, draft: { ...q.draft, held: take! } })).toBeNull();
  expect(nextPick({}, q)).toBeNull();
});

test('goes on from the unit for a critical to the one for the power, which may be the same', () => {
  const { board } = asked({ me: { V: OVERLORD, FL: RINO } });
  const [V, FL] = [board.unitAt(0, 'V')!, board.unitAt(0, 'FL')!];
  const d: DecisionOf<'trigger'> = {
    ...{ id: 1, side: 0, source: null, kind: 'trigger', trigger: 'critical', power: 10_000 },
    ...{ units: [V, FL], critical: true },
  };
  const q: Q<'trigger'> = { d, board, draft: startDraft(d, board) };
  const next = { ...q, draft: { ...q.draft, target: V } };
  for (const power of [FL, V]) {
    expect(nextPick({ take: [V, power] }, q)).toBe(V);
    expect(nextPick({ take: [V, power] }, next)).toBe(power);
  }
});

test('is content with another guard than the one it proposes, as long as it holds', () => {
  const guard: Setup = {
    active: 'opp',
    turn: 7,
    phase: 'battle',
    me: { V: OVERLORD, hand: [CRITICAL, CRITICAL, RINO] },
    opp: { V: OVERLORD },
  };
  const { match } = scenario(guard);
  const vanguard = (side: 0 | 1): number => match.game.vanguard(side);
  match.answer(1, { kind: 'battle', attacker: vanguard(1), target: vanguard(0) });
  const board = new Board(match.view(0), [nobody, nobody]);
  const d = match.decisionFor(0)!;
  const q = { d, board, draft: startDraft(d, board) };
  const [one, other, small] = board.mine.hand;
  const choosing = (...cards: number[]): Q => ({ ...q, draft: { ...q.draft, cards } });
  expect(nextPick({ take: [one!] }, q)).toBe(one);
  expect(nextPick({ take: [one!] }, choosing(other!))).toBeNull();
  // 5,000 more than the same power is enough here.
  expect(nextPick({ take: [one!] }, choosing(small!))).toBeNull();
});
