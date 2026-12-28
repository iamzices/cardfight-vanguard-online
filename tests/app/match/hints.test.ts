import { expect, test } from 'vitest';
import { Board } from '#app/match/core/board.ts';
import { hintFor } from '#app/match/notes/hints.ts';
import { needsHints, usePlayer } from '#app/state/player.ts';
import { cardDb } from '#cards';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { type Answer, type Decision, Match, type Side } from '#engine';
import { auto, when } from '#engine/abilities.ts';
import type { PlayerInfo } from '#match/protocol.ts';
import { card } from '../../support/card.ts';
import { scenario } from '../../support/scenario.ts';

const nobody: PlayerInfo = { name: '', nation: 'keter-sanctuary', deckName: '', cover: '' };
const [mine, theirs] = STARTER_DECKS;
const player = usePlayer.getInitialState();

test('explains what the tutorial has left out, once each, and is silent from the second turn on', () => {
  // A seed that lets this player decide who goes first.
  const match = Match.create({ seed: 'a', decks: [mine!, theirs!] }, cardDb, [true, false]);
  const plain = (d: Decision): Answer => {
    if (d.kind === 'first') return { kind: 'first', first: true };
    if (d.kind === 'mulligan') return { kind: 'mulligan', cards: [] };
    if (d.kind === 'ride') return { kind: 'ride', uid: null };
    if (d.kind === 'main') return { kind: 'main', do: 'end' };
    if (d.kind === 'battle') return { kind: 'battle', attacker: null };
    return { kind: 'guard', do: 'done' };
  };
  const hints: string[] = [];
  while (match.game.s.turn < 4)
    for (const side of [0, 1] satisfies Side[]) {
      const d = match.decisionFor(side);
      if (!d) continue;
      const hint = side === 0 && hintFor({ d, board: new Board(match.view(0), [nobody, nobody]) }, player);
      if (hint) hints.push(`${match.game.s.turn} ${hint.id}`);
      match.answer(side, plain(d));
    }
  expect(hints).toEqual(['0 first', '0 openingHand', '1 noBattle']);
});

test('explains the order of abilities once, in whichever match it comes up', () => {
  const both = card([
    auto(when.phaseStarts('main', 'RC'), {}, (c) => void c.draw()),
    auto(when.phaseStarts('main', 'RC'), {}, (c) => c.energyCharge(1)),
  ]);
  const t = scenario({ me: { FL: both }, fresh: true });
  const q = { d: t.expect('stack', 'me'), board: new Board(t.match.view(0), [nobody, nobody]) };
  expect(hintFor(q, { ...player, matches: 40, hinted: true })?.id).toBe('abilityOrder');
  expect(hintFor(q, { ...player, orderHinted: true })).toBeUndefined();
});

test('is for the first real match only', () => {
  expect(needsHints(player)).toBe(true);
  expect(needsHints({ ...player, matches: 1 })).toBe(true);
  expect(needsHints({ ...player, matches: 2 })).toBe(false);
  // The same match can be played again without counting as another.
  expect(needsHints({ ...player, matches: 1, hinted: true })).toBe(false);
});
