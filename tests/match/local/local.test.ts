/** Matches that run in this browser, and what happens when they are interrupted. */
import { afterEach, expect, test, vi } from 'vitest';
import { fallback } from '#ai/fallback.ts';
import { simpleAnswer } from '#ai/simple.ts';
import { STARTER_DECKS, starterDeck } from '#cards/decks/index.ts';
import { type Answer, type DeckList, Match, type Side } from '#engine';
import { COMPUTER, type Director, HUMAN } from '#match/director.ts';
import { lesson } from '#match/lesson/lesson.ts';
import { LocalSession } from '#match/local/localSession.ts';
import type { Saved, Update } from '#match/protocol.ts';

/** A session as the interface sees it: whatever has been saved goes through storage, which only knows text. */
function open(director: Director, saved?: Saved) {
  const updates: Update[] = [];
  const session = new LocalSession(director, (update) => updates.push(update), saved);
  session.start();
  return {
    session,
    updates,
    get latest(): Update {
      return updates.at(-1)!;
    },
    stored: (): Saved => JSON.parse(JSON.stringify(session.save())),
  };
}
const against = (seed: string, decks?: [DeckList, DeckList]): Director => {
  const pick = (n: number): DeckList => STARTER_DECKS[(seed.length * n) % STARTER_DECKS.length]!;
  return {
    setup: { seed, decks: decks ?? [pick(3), pick(5)] },
    opponent: (match) => simpleAnswer(match, COMPUTER),
  };
};
/** Decisions are numbered afresh after an interruption; nothing else may differ. */
const asked = ({ decision }: Update): object | null => decision && { ...decision, id: 0 };

test('an interrupted match goes on exactly as it would have', () => {
  for (const seed of ['a', 'interrupted', 'another evening']) {
    const straight = open(against(seed));
    let broken = open(against(seed));
    for (let i = 0; i < 1000 && straight.latest.decision; i++) {
      expect(asked(broken.latest), `question ${i} of “${seed}”`).toEqual(asked(straight.latest));
      expect(broken.latest.view).toEqual(straight.latest.view);
      const answer = simpleAnswer(straight.session.match, HUMAN);
      straight.session.answer(answer);
      broken.session.answer(answer);
      if (i % 3 === 0) {
        broken = open(against(seed), broken.stored());
        // Everything up to here has been seen before the interruption.
        expect(broken.updates[0]!.steps).toEqual([]);
      }
    }
    expect(straight.session.match.winner).not.toBeNull();
    expect(broken.session.match.winner).toBe(straight.session.match.winner);
    expect(broken.session.match.game.s).toEqual(straight.session.match.game.s);
  }
});

test('decisions can be taken back one after the other, and the same ones lead to the same end', () => {
  const straight = open(against('second thoughts'));
  const wavering = open(against('second thoughts'));
  const made: { answer: Answer; before: Update }[] = [];
  for (let i = 1; i < 1000 && straight.latest.decision; i++) {
    const answer = simpleAnswer(straight.session.match, HUMAN);
    made.push({ answer, before: straight.latest });
    straight.session.answer(answer);
    wavering.session.answer(answer);
    if (i % 7) continue;
    const again = made.slice(-(i % 5) - 1);
    for (const { before } of again.toReversed()) {
      wavering.session.undo();
      const { latest } = wavering;
      expect(latest).toMatchObject({ steps: [], past: before.past, undone: true, practice: true });
      expect([asked(latest), latest.view]).toEqual([asked(before), before.view]);
    }
    for (const { answer } of again) wavering.session.answer(answer);
  }
  expect(straight.session.match.winner).not.toBeNull();
  expect(wavering.session.match.game.s).toEqual(straight.session.match.game.s);
  expect(straight.updates.some(({ practice }) => practice)).toBe(false);
  // It is still practice when it is continued another day, from where nothing can be taken back yet.
  const later = open(against('second thoughts'), wavering.stored());
  expect(later.latest).toMatchObject({ past: 0, practice: true });
});

test('what went without saying is not gone back to', () => {
  const play = open(against('second thoughts'));
  const [first] = play.updates;
  for (const settled of [false, true, true]) {
    expect(play.latest.past).toBe(settled ? 1 : 0);
    play.session.answer(simpleAnswer(play.session.match, HUMAN), settled);
  }
  play.session.undo();
  expect([asked(play.latest), play.latest.past]).toEqual([asked(first!), 0]);
  // There is nothing more to take back, and nothing changes.
  const { view } = play.latest;
  play.session.undo();
  expect(play.latest.view).toEqual(view);
});

test('the tutorial can be interrupted anywhere and still teaches everything once', () => {
  let play = open(lesson());
  const taught = new Set<string>();
  const repeated: string[] = [];
  let before: string[] = [];
  for (let i = 0; i < 1000 && play.latest.decision; i++) {
    const notes = play.latest.notes?.map((note) => note.id) ?? [];
    // What asks for something stays until that is done. Once it has gone it does not come back.
    repeated.push(...notes.filter((id) => taught.has(id) && !before.includes(id)));
    before = notes;
    for (const id of notes) taught.add(id);
    const saved = play.stored();
    play = open(lesson(saved.told), saved);
    // Whoever comes back is told again what the open question is about.
    expect(play.latest.notes?.map((note) => note.id) ?? []).toEqual(notes);
    play.session.answer(simpleAnswer(play.session.match, HUMAN));
  }
  expect(play.session.match.winner).toBe(HUMAN);
  expect(repeated).toEqual([]);
  for (const id of ['ride', 'call', 'attack', 'trigger', 'guard', 'blade', 'column', 'grade3', 'finale'])
    expect(taught).toContain(id);
});

test('what is stored stays small enough to be written after every step', () => {
  const play = open(against('size'));
  let largest = 0;
  for (let i = 0; i < 1000 && play.latest.decision; i++) {
    largest = Math.max(largest, JSON.stringify(play.session.save()).length);
    play.session.answer(simpleAnswer(play.session.match, HUMAN));
  }
  expect(largest).toBeLessThan(200_000);
});

test('every move of the computer is shown as soon as it is decided, and only its last one need be stored', () => {
  let decided = 0;
  let shown = 0;
  let last: boolean | null = null;
  const director = against('step by step');
  const session = new LocalSession(
    {
      ...director,
      opponent: (match) => {
        // Nothing of what it decided before is still to be shown.
        expect(shown).toBeGreaterThanOrEqual(decided++);
        return director.opponent(match);
      },
    },
    (update, passing) => {
      if (decided) shown = decided;
      // Whenever the player is asked something, the match could go on from there another day.
      if (update.decision) expect(passing).toBe(false);
      last = passing;
    },
  );
  session.start();
  for (let i = 0; i < 1000 && session.match.winner === null; i++) {
    session.answer(simpleAnswer(session.match, HUMAN));
    expect(last).toBe(false);
  }
  expect(decided).toBeGreaterThan(20);
});

/** Has certain answers run into a mistake in a card's script. */
function breakWhere(isBroken: (match: Match, side: Side, given: Answer) => boolean): void {
  const { answer } = Match.prototype;
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(Match.prototype, 'answer').mockImplementation(function (this: Match, side, given) {
    if (isBroken(this, side, given)) throw new Error('A mistake');
    answer.call(this, side, given);
  });
}
afterEach(() => {
  vi.restoreAllMocks();
});

test.each([
  ['the player', HUMAN],
  ['the computer', COMPUTER],
])('a mistake in a card costs %s what was begun with it, and never the match', (_, who) => {
  let mistakes = 0;
  // As when an ability asks for payment and then breaks down, whatever it has been paid with.
  breakWhere((_match, side, given) => {
    const isBroken = side === who && given.kind === 'cards' && mistakes < 5;
    if (isBroken) mistakes++;
    return isBroken;
  });
  // With this deck on both sides, either player has to choose cards often enough.
  const deck = starterDeck('seza')!;
  const play = open(against('a broken card', [deck, deck]));
  for (let i = 0; i < 1000 && play.latest.decision; i++) {
    const { match } = play.session;
    // Whoever is told that it did not work does something else.
    play.session.answer(play.latest.refused ? fallback(match, HUMAN) : simpleAnswer(match, HUMAN));
  }
  expect(mistakes).toBe(5);
  expect(play.updates.filter(({ refused }) => refused)).toHaveLength(who === HUMAN ? 5 : 0);
  expect(play.session.match.winner).not.toBeNull();
});

test('nobody goes back into the middle of what a mistake in a card has called off', () => {
  const play = open(against('a broken card'));
  let isBroken = false;
  breakWhere((_match, side, given) => isBroken && side === HUMAN && given.kind === 'cards');
  for (let i = 0; i < 1000 && play.latest.decision; i++) {
    const { match } = play.session;
    const { state, since } = match.save();
    const { past } = play.latest;
    const answer = simpleAnswer(match, HUMAN);
    // Something that the player has begun in this very action is about to break down.
    isBroken = answer.kind === 'cards' && since.length > 0 && match.game.s.active === HUMAN;
    play.session.answer(answer);
    if (!isBroken) continue;
    expect(play.latest.refused).toBeDefined();
    expect(play.latest.past).toBeLessThan(past!);
    play.session.undo();
    expect(play.session.match.save().state).not.toEqual(state);
    return;
  }
  expect.unreachable('nothing broke down');
});

test('the computer gives up when nothing it could do works any more', () => {
  breakWhere((match, side) => side === COMPUTER && match.game.s.turn > 1);
  const play = open(against('nothing works'));
  for (let i = 0; i < 1000 && play.latest.decision; i++)
    play.session.answer(simpleAnswer(play.session.match, HUMAN));
  expect(play.latest.view).toMatchObject({ winner: HUMAN, reason: 'concede' });
});
