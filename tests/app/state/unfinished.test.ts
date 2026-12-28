/** The match of this browser that is not over yet, and when it may go on. */
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { keepMatch, type Unfinished, unfinishedMatch } from '#app/state/unfinished.ts';

const match = (name: string): Unfinished => ({
  id: name,
  game: { mode: 'lesson', playerName: name },
  saved: { match: { state: {} as never, since: [] } },
});
/** One of the two stores of a browser tab. */
const pretendStore = () => {
  const kept = new Map<string, string>();
  return {
    kept,
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  };
};

describe('an unfinished match', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', pretendStore());
    vi.stubGlobal('sessionStorage', pretendStore());
    vi.stubEnv('VITE_RULES', 'today');
  });

  test('goes on after a reload and on the next visit', () => {
    keepMatch(match('Ann'));
    expect(unfinishedMatch()?.game).toEqual(match('Ann').game);
    vi.stubGlobal('sessionStorage', pretendStore());
    expect(unfinishedMatch()?.game).toEqual(match('Ann').game);
  });

  test('is over once the rules or the cards have changed', () => {
    keepMatch(match('Ann'));
    vi.stubEnv('VITE_RULES', 'tomorrow');
    expect(unfinishedMatch()).toBeNull();
    keepMatch(match('Ben'));
    expect(unfinishedMatch()?.game).toEqual(match('Ben').game);
  });
});
