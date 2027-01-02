/**
 * How the interface talks to a match, wherever that match runs. `MatchClient` is all the match screen knows: behind it
 * sits a worker in the same browser or in a friend's.
 */
import type {
  Answer,
  Beat,
  Circle,
  Decision,
  DeckList,
  Nation,
  PlayerView,
  SavedMatch,
  Side,
  Zone,
} from '#engine';
import { inRideDeck } from '#engine/deck.ts';

/** One visible happening and how things look right after it. */
export interface Step {
  beat: Beat;
  view: PlayerView;
}

/** Something to point at: a card wherever it lies, one of your circles or zones, or the main button. */
export type Landmark = { uid: number } | { circle: Circle } | { zone: Zone } | { button: 'main' };

/** What a note asks for, so that it can be lit and shown. */
export interface Task {
  /** Cards to pick, one after the other. */
  take?: number[];
  /** Where to go with them. Any of these will do. */
  to?: Landmark[];
  /** A card to open and read. */
  read?: number;
}

/** Something said in the tutorial. */
export interface Note {
  id: string;
  title: string;
  text: string;
  /** The same for somebody with a mouse, where that does things differently. */
  mouse?: string;
  /** What it is about. */
  at?: Landmark;
  /** What it asks for. It then stays until that is done, and gets in nobody's way. Others have to be read first. */
  task?: Task;
}

export interface Update {
  /** Play these in order before showing `view` and `decision`. */
  steps: Step[];
  view: PlayerView;
  /** What you are being asked, if anything. */
  decision: Decision | null;
  /** The opponent is deciding. */
  waiting: boolean;
  /** Why the last answer led nowhere. The same decision is still open, or one before it. */
  refused?: string;
  /** How many decisions the player has made, where they can be taken back. */
  past?: number;
  /** The last of them has just been taken back, and nothing that came of it has happened. */
  undone?: true;
  /** One has been taken back at some time, so the match is only for practice. */
  practice?: true;
  /**
   * Only in the tutorial: what there is to say about the question, one after the other. At most the last asks for
   * something.
   */
  notes?: Note[];
}

/**
 * Stands for the rules, the cards and how matches are run. A match only goes on under the version it has begun with, and
 * friends only play if both have the same one. The build works it out; see `vite.config.ts`.
 */
export const version = (): string => import.meta.env?.VITE_RULES ?? 'none';

/** What it takes to continue a match in this browser later. Plain data. */
export interface Saved {
  match: SavedMatch;
  /** Notes of the tutorial that need not be given again. */
  told?: string[];
  /** A decision has been taken back. */
  practice?: true;
}

export interface PlayerInfo {
  name: string;
  nation: Nation;
  deckName: string;
  /** Card id shown as the player's picture. */
  cover: string;
}

export type ConnectionStatus =
  | 'live'
  /** The way to the friend is lost, and being looked for. */
  | 'reconnecting'
  /** The friend is not there, for whatever reason. The match waits for them. */
  | 'away'
  /** The match is no longer available. */
  | 'closed';

/** What counts in a room besides the rules of the game. Whoever opens the room decides, and it stays that way. */
export interface RoomRules {
  /** Both players may have help with guarding, if they want it. */
  guardHelp: boolean;
  /** Only decks that the ban list allows can be played. */
  banList: boolean;
}
export const STANDARD_RULES: Readonly<RoomRules> = { guardHelp: true, banList: true };

export interface MatchClient {
  readonly mode: 'computer' | 'friend' | 'lesson';
  readonly players: [PlayerInfo, PlayerInfo];
  readonly you: Side;
  readonly status: ConnectionStatus;
  /** Only against a friend: those of the room. */
  readonly rules?: RoomRules;
  /** Nothing has happened in it yet, unlike in one that is continued. */
  readonly fresh?: boolean;
  /** Why the match is no longer available, if there is anything to say about it. */
  readonly farewell?: string;
  /**
   * Ids of printed cards that will or may come up, as far as this player may know, so that their pictures can be
   * fetched early: their own deck, and the computer's.
   */
  readonly cards?: readonly string[];
  /**
   * Calls back with every update. The first to listen hears everything from the start of the match on, whoever comes
   * later only how things stand. Returns an unsubscribe function.
   */
  subscribe(listener: (update: Update) => void): () => void;
  onStatus(listener: (status: ConnectionStatus) => void): () => void;
  /** `settled` if it went without saying: then it is no decision of the player's, and is never gone back to. */
  answer(answer: Answer, settled?: boolean): void;
  /** Takes back the player's last decision. Only a match that allows it has this. */
  undo?(): void;
  concede(): void;
}

export interface Contestant {
  info: PlayerInfo;
  deck: DeckList;
}

/** The printed cards of a deck, each once. */
export const cardsOf = (deck: DeckList): string[] => [
  ...new Set([...inRideDeck(deck), ...Object.keys({ ...deck.main, ...deck.stride })]),
];
