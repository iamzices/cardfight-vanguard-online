import { describe, expect, test } from 'vitest';
import { seedRng } from '#engine/rng.ts';
import { type UpdateMessage, UpdateReader, UpdateWriter } from '#match/friends/wire.ts';
import { MatchHost } from '#match/host.ts';
import type { Update } from '#match/protocol.ts';
import { someDeck } from '../../support/contestant.ts';
import { randomAnswer } from '../../support/randomPlayer.ts';

const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x));

/**
 * Plays a whole match and hands over what the engine had to say to each player, the messages made of it and
 * what was read from those. `worth` has only the updates that were worth a message.
 */
function journey(
  seed: string,
): { told: Update[]; worth: Update[]; messages: UpdateMessage[]; read: Update[] }[] {
  const setup = { seed, decks: [someDeck(`${seed}a`), someDeck(`${seed}b`)] as [never, never] };
  const host = new MatchHost(setup, [true, true]);
  const rng = seedRng(seed);
  const players = ([0, 1] as const).map((side) => ({
    side,
    writer: new UpdateWriter(),
    reader: new UpdateReader(0, null),
    told: [] as Update[],
    worth: [] as Update[],
    messages: [] as UpdateMessage[],
    read: [] as Update[],
  }));
  const report = (): void => {
    for (const p of players) {
      const update = host.takeUpdate(p.side);
      p.told.push(update);
      const message = p.writer.write(update);
      if (!message) continue;
      p.worth.push(update);
      p.messages.push(copy(message));
      p.read.push(p.reader.read(copy(message)));
    }
  };
  report();
  while (host.match.winner === null) {
    const d = host.match.decisions[0]!;
    host.answer(
      d.side,
      randomAnswer(d, rng, (a) => host.match.whyIllegal(d.side, a) === null),
    );
    report();
  }
  return players;
}

describe('updates', () => {
  const journeys = ['one', 'two', 'three', 'four'].flatMap(journey);

  test('arrive as they were sent', () => {
    for (const { told, worth, read } of journeys) {
      expect(read.flatMap((u) => u.steps)).toEqual(copy(told.flatMap((u) => u.steps)));
      expect(read.at(-1)!.view).toEqual(copy(told.at(-1)!.view));
      // Whenever something is asked, the picture has to be complete.
      const asked = (updates: Update[]) =>
        updates.filter((u) => u.decision).map(({ decision, view }) => ({ decision, view }));
      expect(asked(read)).toEqual(copy(asked(worth)));
      for (const u of read) expect(u.waiting).toBe(!u.decision && u.view.winner === null);
    }
  });

  test('are numbered without gaps', () => {
    for (const { messages } of journeys)
      expect(messages.map((m) => m.n)).toEqual(messages.map((_, i) => i + 1));
  });

  test('are small', () => {
    const sizes = journeys
      .flatMap((j) => j.messages.map((m) => JSON.stringify(m).length))
      .toSorted((a, b) => a - b);
    const whole = journeys
      .flatMap((j) => j.told.map((u) => JSON.stringify(u).length))
      .toSorted((a, b) => a - b);
    const middle = (xs: number[]): number => xs[xs.length >> 1]!;
    expect(middle(sizes)).toBeLessThan(1000);
    expect(sizes.at(-1)).toBeLessThan(12_000);
    expect(middle(whole) / middle(sizes)).toBeGreaterThan(10);
  });

  test('cannot be read out of order', () => {
    const { messages } = journeys[0]!;
    const reader = new UpdateReader(0, null);
    reader.read(messages[0]!);
    expect(() => reader.read(messages[0]!)).toThrow();
    expect(() => reader.read(messages[2]!)).toThrow();
    expect(reader.n).toBe(1);
    reader.read(messages[1]!);
  });
});
