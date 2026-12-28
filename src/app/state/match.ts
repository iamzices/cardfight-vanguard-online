/** The match in progress. It lives here rather than in a screen, so that moving around never ends it. */
import { create } from 'zustand';
import type { Side } from '#engine';
import type { Friend } from '#match/friends/room.ts';
import { NEXT_DECK } from '#match/lesson/decks.ts';
import { LessonMatch, LocalMatch } from '#match/local/local.ts';
import type { Contestant, MatchClient } from '#match/protocol.ts';
import { newSecret } from '#match/secret.ts';
import { anyOf } from './anyOf.ts';
import { coverOf, type Deck, findDeck, findPlayable, listOf } from './decks.ts';
import { countMatch, usePlayer } from './player.ts';
import { rivalsOf } from './rivals.ts';
import { go, here } from './router.ts';
import { type TurnOrder, useSettings } from './settings.ts';
import {
  forgetMatch,
  keepMatch,
  type LocalGame,
  reclaimPlace,
  type Unfinished,
  unfinishedMatch,
} from './unfinished.ts';

interface RunningMatch {
  /** Tells it from every other match this page has shown. */
  id: number;
  client: MatchClient;
  /** Leaving loses nothing any more: somebody has won, the player has decided to go, or it is closed for this page. */
  over: boolean;
  /** It runs in this browser, which could not store it. */
  unsaved?: boolean;
  /** Plays again: at once against the computer, by asking first against a friend. */
  again: () => void;
  friend?: Friend;
  /** For a match in this browser: deletes what was stored of it. */
  forget?: () => void;
  /** Gives the match up if it is still running, and frees everything. */
  end: () => void;
}

interface Matches {
  running: RunningMatch | null;
  /** A match in this browser was interrupted and can be continued. */
  unfinished: boolean;
}

export const useMatches = create<Matches>(() => ({ running: null, unfinished: unfinishedMatch() !== null }));
const lookForUnfinished = (): void => useMatches.setState({ unfinished: unfinishedMatch() !== null });
// The match may have been played on, or to its end, in another tab.
window.addEventListener('storage', (event) => {
  reclaimPlace(event);
  lookForUnfinished();
});

/** Whether leaving now would lose the match. One in this browser can be continued, unless it could not be stored. */
export const isAtStake = ({ running }: Matches): boolean =>
  running !== null && !running.over && (running.client.mode === 'friend' || running.unsaved === true);

/** Whether there is a match to go on with. One that has just been started is none while its screen is on the way. */
export const canContinue = ({ running, unfinished }: Matches): boolean =>
  unfinished && (running === null || running.over);

let shown = 0;

/**
 * Shows a match and keeps hold of it. `replace` drops the screen it was started from out of the history, for
 * screens that make no sense to go back to.
 *
 * Nothing here listens to what happens in the match: whoever does so first is told everything there has been so far,
 * and that has to be the screen that shows it.
 */
export function showMatch(
  match: Omit<RunningMatch, 'id' | 'over'>,
  { replace = false }: { replace?: boolean } = {},
): void {
  useMatches.setState({ running: { ...match, id: ++shown, over: false } });
  match.client.onStatus((status) => {
    const { running } = useMatches.getState();
    if (status === 'closed' && running?.client === match.client)
      useMatches.setState({ running: { ...running, over: true } });
  });
  go({ screen: 'match' }, { replace });
}

/** The end of the running match has been shown. */
export function finishMatch(won: boolean): void {
  const { running } = useMatches.getState();
  if (!running) return;
  useMatches.setState({ running: { ...running, over: true } });
  running.forget?.();
  if (running.client.mode === 'lesson' && won) usePlayer.getState().set({ lessonDone: true });
}

/** The player goes. The match ends as soon as its screen has made way for the next one. */
export function quitMatch(): void {
  const { running } = useMatches.getState();
  if (running) useMatches.setState({ running: { ...running, over: true } });
}

/** Reloads the page to go on from where things are, without the browser asking about it first. */
export function reload(): void {
  quitMatch();
  // By then the screens know that nothing is at stake.
  setTimeout(() => window.location.reload());
}

/** Ends whatever is running. */
export function endMatch(): void {
  const { running } = useMatches.getState();
  useMatches.setState({ running: null });
  running?.end();
}

export function contestant(deck: Deck, name: string): Contestant {
  return {
    info: {
      name,
      nation: deck.nation,
      deckName: deck.name,
      cover: coverOf(deck) ?? '',
    },
    deck: listOf(deck),
  };
}

/** Whether a match is on show, or its screen on the way: the address leads there at once. */
function isUnderWay(): boolean {
  const { running } = useMatches.getState();
  return here().screen === 'match' && running !== null && !running.over;
}

/** Runs a match in this browser and keeps it until it is over. Returns whether it has been started. */
function run(game: LocalGame, options: { from?: Unfinished; replace?: boolean } = {}): boolean {
  // A double click means one match, not two.
  if (isUnderWay()) return false;
  endMatch();
  const { id = newSecret(), saved } = options.from ?? {};
  const client =
    game.mode === 'computer'
      ? new LocalMatch({ ...game.options, ...(saved && { saved }) })
      : new LessonMatch(game.playerName, saved);
  client.onSave = (now) => {
    const unsaved = !keepMatch({ id, game, saved: now });
    const { running, unfinished } = useMatches.getState();
    if (running?.client === client && running.unsaved !== unsaved)
      useMatches.setState({ running: { ...running, unsaved } });
    if (unfinished === unsaved) lookForUnfinished();
  };
  const forget = (): void => {
    forgetMatch(id);
    lookForUnfinished();
  };
  client.onUnplayable = forget;
  showMatch({ client, again: () => run(game), forget, end: () => client.close() }, options);
  // One that is continued has been counted already.
  if (game.mode === 'computer' && !options.from) countMatch();
  return true;
}

/** Which side goes first. When that is random, whoever wins the toss decides. */
const GOES_FIRST: Record<TurnOrder, Side | undefined> = { random: undefined, first: 0, second: 1 };

/** Starts a match against the computer, remembering the choices for next time. */
export function playComputer(deck: Deck): void {
  const { playerName, level, turnOrder } = useSettings.getState();
  const { opponentDeck, set } = usePlayer.getState();
  const opponent = findPlayable(opponentDeck) ?? anyOf(rivalsOf(deck, level)) ?? deck;
  const options = {
    you: contestant(deck, playerName),
    computer: contestant(opponent, 'Computer'),
    level,
    first: GOES_FIRST[turnOrder],
  };
  if (run({ mode: 'computer', options })) set({ lastDeck: deck.id, friendDeck: null });
}

/** Starts the tutorial. `replace` as in `showMatch`. */
export function playLesson(options: { replace?: boolean } = {}): void {
  run({ mode: 'lesson', playerName: useSettings.getState().playerName }, options);
}

/** The first real match, with the deck the tutorial was won with. */
export const playAfterLesson = {
  label: `Play ${findDeck(NEXT_DECK)!.name}`,
  run: (): void => playComputer(findDeck(NEXT_DECK)!),
};

/** Goes on with the match that was interrupted, if there still is one. */
export function continueMatch(options: { replace?: boolean } = {}): void {
  const from = unfinishedMatch();
  if (from) run(from.game, { ...options, from });
  else useMatches.setState({ unfinished: false });
}
