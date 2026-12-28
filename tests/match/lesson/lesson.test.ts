import { expect, test } from 'vitest';
import { simpleAnswer } from '#ai/simple.ts';
import { findCard } from '#cards';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { type Answer, type AnswerOf, checkDeck, type Decision, type Match, type RearCircle } from '#engine';
import { nextFloat, seedRng } from '#engine/rng.ts';
import { HUMAN } from '#match/director.ts';
import { LESSON_DECK, NEXT_DECK, PARTNER_DECK } from '#match/lesson/decks.ts';
import { lesson } from '#match/lesson/lesson.ts';
import { LocalSession } from '#match/local/localSession.ts';
import type { Note, Saved, Update } from '#match/protocol.ts';
import { randomAnswer } from '../../support/randomPlayer.ts';

/** One question to the player, with what was said about it. */
interface Moment {
  turn: number;
  d: Decision;
  notes: Note[];
  view: Update['view'];
}

/** Plays the tutorial, with `you` making the player's choices, knowing what has been said so far. */
function play(
  you: (match: Match, d: Decision, moments: Moment[]) => Answer,
  saved?: Saved,
): { match: Match; moments: Moment[]; ids: string[] } {
  let latest: Update | undefined;
  const moments: Moment[] = [];
  const session = new LocalSession(
    lesson(saved?.told),
    (update) => {
      latest = update;
      const { decision: d, notes = [], view } = update;
      if (d) moments.push({ turn: view.turn, d, notes, view });
    },
    saved,
  );
  session.start();
  for (let i = 0; i < 3000 && latest?.decision; i++)
    session.answer(you(session.match, latest.decision, moments));
  const ids = moments.flatMap(({ notes }) => notes.map(({ id }) => id));
  // A note that stays until something is done comes with several questions.
  return { match: session.match, moments, ids: ids.filter((id, i) => id !== ids[i - 1]) };
}

/** What a note asks for, as an answer; `null` if it asks for nothing or only to go on. */
function asked(d: Decision, note: Note | undefined): Answer | null {
  const { take = [], to: [to] = [] } = note?.task ?? {};
  const [uid] = take;
  if (uid === undefined) return null;
  // A critical comes first, and the power after it.
  if (d.kind === 'trigger')
    return { kind: 'trigger', power: take.at(-1)!, ...(d.critical && { critical: uid }) };
  if (d.kind === 'guard') return { kind: 'guard', do: 'guard', cards: take };
  if (d.kind === 'battle' && to && 'uid' in to) return { kind: 'battle', attacker: uid, target: to.uid };
  if (d.kind !== 'main') return null;
  const act = d.act.find((a) => a.uid === uid);
  if (act) return { kind: 'main', do: 'act', uid, key: act.key };
  return to && 'circle' in to ? { kind: 'main', do: 'call', uid, circle: to.circle as RearCircle } : null;
}
/** Does what the notes ask for and nothing more. */
const asTold = (m: Match, d: Decision, moments: Moment[]): Answer => {
  const note = moments.at(-1)!.notes.at(-1);
  const answer = asked(d, note);
  if (answer) return answer;
  if (d.kind === 'main') return { kind: 'main', do: 'end' };
  if (d.kind === 'guard') return { kind: 'guard', do: 'done' };
  return simpleAnswer(m, HUMAN);
};

test('riding another unit of the same grade meets the same objection as not riding', () => {
  let tried: number | null = null;
  const { match, moments } = play((m, d) => {
    if (d.kind === 'ride' && tried === null) {
      const vanguard = m.game.grade(m.game.vanguard(HUMAN));
      const same = d.hand.find((uid) => m.game.grade(uid) === vanguard);
      if (same !== undefined && d.deck.length) {
        tried = same;
        return { kind: 'ride', uid: same };
      }
    }
    return simpleAnswer(m, HUMAN);
  });
  expect(tried).not.toBeNull();
  expect(moments.filter(({ notes }) => notes[0]?.id === 'noRide')).toHaveLength(1);
  expect(match.winner).toBe(HUMAN);
});

test('both decks are legal', () => {
  expect(checkDeck(LESSON_DECK, findCard)).toEqual([]);
  expect(checkDeck(PARTNER_DECK, findCard)).toEqual([]);
});

test('the deck for the match after it is built around the same vanguard', () => {
  const next = STARTER_DECKS.find(({ id }) => id === NEXT_DECK)!;
  expect(next.ride.slice(2)).toEqual(LESSON_DECK.ride.slice(2));
});

test('it opens with the first explanation, not with the opponent’s turn', () => {
  const updates: Update[] = [];
  new LocalSession(lesson(), (update) => updates.push(update)).start();
  expect(updates).toHaveLength(1);
  expect(updates[0]).toMatchObject({ steps: [], decision: { kind: 'ride' } });
  expect(updates[0]!.notes!.map(({ id }) => id)).toEqual(['vanguard', 'ride']);
});

test('whoever does as they are told learns everything in order, and wins', () => {
  const { match, ids, moments } = play(asTold);
  expect(ids).toEqual([
    'vanguard',
    'ride',
    'call',
    'battle',
    'attack',
    'drive',
    'trigger',
    'guard',
    'letThrough',
    'blade',
    'counterBlast',
    'column',
    'order',
    'again',
    'perfect',
    'grade3',
    'energy',
    'finish',
    'finale',
  ]);
  expect(match.winner).toBe(HUMAN);
  expect(match.game.s.turn).toBe(6);
  // It starts with the first ride, and leaves out what can wait.
  const kinds = moments.map(({ d }) => d.kind);
  expect(kinds[0]).toBe('ride');
  expect(kinds).not.toContain('mulligan');
  expect(kinds).not.toContain('stack');
});

test('a player who does the obvious things wins as well', () => {
  const { match, ids } = play((m) => simpleAnswer(m, HUMAN));
  expect(match.winner).toBe(HUMAN);
  expect(match.game.s.turn).toBeLessThanOrEqual(8);
  expect(new Set(ids).size).toBe(ids.length);
});

test('a note stays until what it asks for has been done, and is not repeated later', () => {
  let elsewhere = false;
  const { moments } = play((m, d, now) => {
    // The first card goes behind the vanguard instead of beside it.
    if (now.at(-1)!.notes[0]?.id === 'call' && !elsewhere && d.kind === 'main') {
      elsewhere = true;
      return { kind: 'main', do: 'call', uid: d.call[0]!, circle: 'BC' };
    }
    return asTold(m, d, now);
  });
  const calls = moments.filter(({ notes }) => notes.some(({ id }) => id === 'call'));
  expect(calls.map(({ turn, view }) => [turn, view.sides[HUMAN].circles.BC !== null])).toEqual([
    [2, false],
    [2, true],
  ]);
});

test('whoever comes back in the middle is told once more what the open question is about', () => {
  let latest: Update;
  const open = (saved?: Saved): LocalSession => {
    const session = new LocalSession(lesson(saved?.told), (update) => (latest = update), saved);
    session.start();
    return session;
  };
  let session = open();
  const idsNow = (): string[] => latest.notes?.map(({ id }) => id) ?? [];
  let repeated = 0;
  for (let before: string[] = []; latest!.decision; before = idsNow()) {
    const ids = idsNow();
    repeated += Number(ids.length > 0 && ids.join() === before.join());
    session = open(JSON.parse(JSON.stringify(session.save())));
    expect(idsNow()).toEqual(ids);
    const { decision: d, notes = [], view } = latest!;
    session.answer(asTold(session.match, d!, [{ turn: view.turn, d: d!, notes, view }]));
  }
  // Several units are called before the last battle.
  expect(repeated).toBeGreaterThan(0);
  expect(session.match.winner).toBe(HUMAN);
});

test('letting an attack through is only proposed for a new one, with no card in its way yet', () => {
  const { moments } = play(asTold);
  const at = moments.findIndex(({ notes }) => notes.some(({ id }) => id === 'letThrough'));
  const { view } = moments[at]!;
  expect(view.sides[HUMAN].gc).toEqual([]);
  // The attack before is over: somebody else is attacking now.
  const guarded = moments.find(({ notes }) => notes.some(({ id }) => id === 'guard'))!;
  expect(view.battle!.attacker).not.toBe(guarded.view.battle!.attacker);
});

test('what a trigger is for can be practised a turn later, with a unit that has yet to attack', () => {
  const { moments } = play(asTold);
  const triggers = moments.filter(({ d, view }) => d.kind === 'trigger' && view.active === HUMAN);
  expect(triggers.slice(0, 2).map(({ turn }) => turn)).toEqual([2, 4]);
  for (const { d, notes, view } of triggers.slice(0, 2)) {
    const { power } = asked(d, notes.at(-1)) as AnswerOf<'trigger'>;
    expect(view.cards[power]!.rest).toBe(false);
  }
  // The first one is a critical, which is for the attack that is going on.
  const { d, notes, view } = triggers[0]!;
  expect(asked(d, notes.at(-1))).toMatchObject({ critical: view.sides[HUMAN].circles.V });
});

test('whatever a note asks for is allowed, and points at something in view', () => {
  for (let i = 0; i < 40; i++) {
    const rng = seedRng(`asks ${i}`);
    const { match } = play((m, d, moments) => {
      const { notes, view } = moments.at(-1)!;
      for (const note of notes) {
        for (const uid of [...(note.task?.take ?? []), note.task?.read ?? 0].filter(Boolean))
          expect(view.cards[uid]?.def, note.id).toBeDefined();
        const answer = asked(d, note);
        if (answer) expect(m.whyIllegal(HUMAN, answer), `${note.id} in match ${i}`).toBeNull();
      }
      return randomAnswer(d, rng, (a) => m.whyIllegal(HUMAN, a) === null);
    });
    expect(match.winner).not.toBeNull();
  }
});

test('a player who would rather not guard is shown when it matters, and does not lose their first match', () => {
  let insisted = 0;
  for (let i = 0; i < 40; i++) {
    const rng = seedRng(`never guards ${i}`);
    const { match, moments } = play((m, d, now) => {
      const simple = simpleAnswer(m, HUMAN);
      if (d.kind === 'ride' && d.deck.length)
        return {
          kind: 'ride',
          uid: d.deck[0]!,
          discard: d.discard[Math.floor(nextFloat(rng) * d.discard.length)]!,
        };
      if (d.kind !== 'guard') return simple;
      const [note] = now.at(-1)!.notes;
      return note?.id === 'lastDamage' ? asked(d, note)! : { kind: 'guard', do: 'done' };
    });
    insisted += Number(moments.some(({ notes }) => notes[0]?.id === 'lastDamage'));
    expect(match.winner, `match ${i}`).toBe(HUMAN);
  }
  expect(insisted).toBeGreaterThan(0);
});

test('nothing breaks when the player does as they please', () => {
  for (let i = 0; i < 60; i++) {
    const rng = seedRng(`free${i}`);
    const { match } = play((m, d) => randomAnswer(d, rng, (a) => m.whyIllegal(HUMAN, a) === null));
    expect(match.winner).not.toBeNull();
  }
});

test('notes are brief', () => {
  const { moments } = play(asTold);
  for (const { id, text, mouse = text } of moments.flatMap(({ notes }) => notes))
    for (const words of [text, mouse]) {
      expect(words.split(/\s+/).length, id).toBeLessThanOrEqual(22);
      expect(words.split(/[.!?](?=\s)/).length, id).toBeLessThanOrEqual(2);
    }
});
