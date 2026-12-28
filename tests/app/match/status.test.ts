/** What is said about the connection, over the table or over the result. */
import { type ComponentProps, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { createStore } from 'zustand';
import { Status } from '#app/match/sheets/Status.tsx';
import { MatchContext } from '#app/match/state/context.ts';
import type { ConnectionStatus } from '#match/protocol.ts';

/** The notice in words, in a match with a friend that has been won or not. */
function notice(status: ConnectionStatus, winner: 0 | null, farewell?: string): string {
  const store = createStore(() => ({ status, view: { winner } }));
  const value = { match: { store, client: { mode: 'friend', farewell } } };
  const props: ComponentProps<typeof Status> = { board: null, onLeave: () => {} };
  const table = createElement(MatchContext, { value: value as never }, createElement(Status, props));
  return renderToStaticMarkup(table)
    .replace(/<[^>]+>/g, ' ')
    .trim();
}

test('a room that is lost for good says so after the match as well, because nobody can play again in it', () => {
  const why = 'It is open in another tab.';
  expect(notice('closed', null, why)).toContain(why);
  expect(notice('closed', 0, why)).toContain(why);
});

test('a friend who goes after the match is no news, and neither is a line that breaks then', () => {
  expect(notice('closed', null)).toContain('no longer available');
  for (const status of ['closed', 'away', 'reconnecting'] as const) expect(notice(status, 0)).toBe('');
});
